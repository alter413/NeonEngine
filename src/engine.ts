import { bounded,clamp,configureObject,configureSurface,interactionRanges,lightingRanges,normalize,objectPixelSize,parseConfig,qualityRanges,vector } from './config.js';
import type { Interaction,Lighting,ObjectConfig,ObjectPatch,Quality,SceneConfig,Surface,Vec2,Vec3 } from './config.js';
import { connectedShape,rasterShape,shapeContains } from './shape.js';
import type { ShapeField } from './shape.js';
import { fluidDiagnostics,remapFluid,seedFluid } from './fluid.js';
import type { FluidState,LiquidImpulse } from './fluid.js';
import { Renderer } from './renderer.js';
import type { Backend,DrawItem } from './renderer.js';
import { FallbackRenderer } from './fallback.js';
import { PerformanceManager } from './performance.js';
import type { EngineStats } from './performance.js';
import { SensorEngine } from './sensors.js';
import type { SensorSample } from './sensors.js';
import { PointerInteraction } from './interaction.js';
import { objectLights,sampleIllumination } from './lighting.js';

export interface EngineOptions {
  scene?:Partial<SceneConfig>; autoStart?:boolean; observe?:boolean; inputs?:boolean;
  prefer?:'webgl2'|'canvas2d'; preserveDrawingBuffer?:boolean; powerPreference?:WebGLPowerPreference;
}
export interface ExternalSample { gravity?:Vec3; acceleration?:Vec3; angular?:Vec3; shake?:number }
export type ForceSource=(time:number,dt:number)=>ExternalSample|undefined;
export interface Checkpoint { config:SceneConfig; time:number; fluids:Record<string,FluidState> }
type Runtime=DrawItem&{id:string;elapsed:number;field:ShapeField;power:number;extra:number};

export class NeonObject {
  constructor(private engine:NeonEngine,readonly id:string){}
  get config(){return this.engine.objectConfig(this.id);}
  get kind(){return this.config.kind;}
  update(patch:ObjectPatch){this.engine.update(this.id,patch);return this;}
  remove(){return this.engine.remove(this.id);}
  pulse(x=.5,y=.5,strength=1){this.engine.pulse(this.id,x,y,strength);return this;}
  impulse(impulse:LiquidImpulse){this.engine.impulse(this.id,impulse);return this;}
  inject(x=.5,y=.5,amount=1,channel:'primary'|'secondary'|'emission'|'suspension'='emission',radius=.08){
    this.impulse({x,y,radius,[channel]:amount});return this;
  }
  diagnostics(){return this.engine.diagnostics(this.id);}
}
export class NeonEngine extends EventTarget {
  readonly sensors=new SensorEngine();
  private state:SceneConfig;
  private backend:Backend;
  private objects=new Map<string,Runtime>();
  private handles=new Map<string,NeonObject>();
  private forceSources=new Set<ForceSource>();
  private props:EngineOptions;
  private sceneWidth=1;
  private sceneHeight=1;
  private monitor=new PerformanceManager();
  private clock=0;
  private raf=0;
  private lastTick=0;
  private nextFrameAt=0;
  private fields=new Map<string,ShapeField>();
  private lastStats=-Infinity;
  private accumulator=0;
  private input?:PointerInteraction;
  private resizeObserver?:ResizeObserver;
  private visibilityObserver?:IntersectionObserver;
  private savedFluids?:Record<string,FluidState>;
  private savedTime=0;
  private active=true;
  private externalGravity?:Vec3;
  private running=false;
  private visible=true;
  private lost=false;
  private disposed=false;
  private laterId=1;
  readonly canvas:HTMLCanvasElement;
  constructor(canvas:HTMLCanvasElement,options:EngineOptions={}){
    super();
    this.canvas=canvas;this.props=options;
    this.state=parseConfig({background:null,...options.scene});
    this.backend=this.attachBackend(true);
    this.resize();
    this.canvas.addEventListener('webglcontextlost',this.contextLost);
    this.canvas.addEventListener('webglcontextrestored',this.contextRestored);
    document.addEventListener('visibilitychange',this.visibilityChanged);
    if(options.observe!==false){
      this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);
      if(typeof IntersectionObserver!=='undefined'){
        this.visibilityObserver=new IntersectionObserver(entries=>{
          this.visible=entries[0]?.isIntersecting??true;
          this.resetCadence();
        });
        this.visibilityObserver.observe(canvas);
      }
    }
    if(options.inputs!==false)this.input=new PointerInteraction(canvas,this);
    for(const config of this.state.objects)this.install(config);
    this.render();
    if(options.autoStart!==false)this.start();
  }
  get stats():EngineStats {
    return {fps:this.monitor.fps,frameMs:this.monitor.frameMs,cpuMs:this.monitor.cpuMs,
      renderScale:this.monitor.render(this.state.quality),backend:this.backend.kind,objects:this.objects.size,
      liquidObjects:[...this.objects.values()].filter(o=>o.config.kind==='liquid').length,gpuBytes:this.backend.bytes,passes:this.backend.passes};
  }
  get time(){return this.clock;}
  get paused(){return !this.active;}
  get valid(){return !this.disposed&&!this.lost;}
  get all(){return [...this.handles.values()];}
  pointerSettings(){return this.state.interaction;}
  lights(){return objectLights([...this.objects.values()].map(o=>({config:o.config,power:o.power*o.config.material.emission*(o.config.kind==='liquid'?.34+o.extra*.25:1)})),this.state.lighting);}
  sampleLight(x:number,y:number){return sampleIllumination(this.lights(),x,y,this.sceneWidth/this.sceneHeight);}
  private event(type:string,detail?:unknown){this.dispatchEvent(new CustomEvent(type,{detail}));}
  private check(){if(this.disposed)throw new Error('NeonEngine has been disposed');}
  private attachBackend(probe:boolean):Backend {
    if(this.props.prefer!=='canvas2d'){
      const attributes:WebGLContextAttributes={alpha:true,premultipliedAlpha:true,antialias:false,
        depth:false,stencil:false,powerPreference:this.props.powerPreference??'default',
        preserveDrawingBuffer:this.props.preserveDrawingBuffer??false};
      const hasHDR=()=>{
        const gl=document.createElement('canvas').getContext('webgl2',attributes);
        if(!gl)return false;
        const hdr=!!gl.getExtension('EXT_color_buffer_float');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return hdr;
      };
      if(!probe||hasHDR()){
        const gl=this.canvas.getContext('webgl2',attributes);
        if(gl&&gl.getExtension('EXT_color_buffer_float'))return new Renderer(gl,this.canvas);
      }
    }
    return new FallbackRenderer(this.canvas);
  }
  private contextLost=(e:Event)=>{
    e.preventDefault();this.lost=true;this.event('contextlost');
  };
  private contextRestored=()=>{
    if(this.disposed)return;
    try {
      this.backend.dispose();
      this.backend=this.attachBackend(false);this.lost=false;
      for(const o of this.objects.values()){
        const n=o.config.kind==='liquid'?this.fitLiquidGrid(o.field,this.resolution(this.stats.liquidObjects)):0;
        const saved=this.savedFluids?.[o.id];
        const state=o.config.kind==='liquid' ? saved?remapFluid(saved,n,o.field):seedFluid(n,o.field,o.config) : undefined;
        o.resource=this.backend.alloc(o.field,state);
      }
      this.clock=this.savedFluids?this.savedTime:0;this.render();
      this.event('contextrestored');
    }catch(error){this.lost=true;this.event('error',error);}
  };
  private resetCadence(){this.lastTick=0;this.nextFrameAt=0;}
  private visibilityChanged=()=>this.resetCadence();
  private resolution(count:number,quality=this.state.quality){
    const n=this.monitor.simulation(quality,count);
    return this.backend.kind==='canvas2d'?Math.min(n,48):n;
  }
  private getShapeField(config:ObjectConfig) {
    const key=config.kind+JSON.stringify(config.shape);
    let field=this.fields.get(key);
    if(!field){
      field=rasterShape(config.shape,config.kind==='liquid'?192:276);
      if(this.fields.size>=24)this.fields.delete(this.fields.keys().next().value!);
      this.fields.set(key,field);
    }
    return field;
  }
  private fitLiquidGrid(field:ShapeField,resolution:number){
    const fits=(n:number)=>{
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=Math.floor((y+.5)*field.size/n),b=Math.floor((x+.5)*field.size/n);
        if(field.inside[a*field.size+b])return true;
      }
      return false;
    };
    if(fits(resolution))return resolution;
    const maximum=this.backend.kind==='canvas2d'?48:192;
    if(resolution!==maximum&&fits(maximum))return maximum;
    throw new RangeError('Liquid vessel requires a nonempty interior at simulation resolution');
  }
  private install(config:ObjectConfig,saved?:FluidState){
    const field=this.getShapeField(config);
    const n=config.kind==='liquid'?this.fitLiquidGrid(field,this.resolution(this.stats.liquidObjects+1)):0;
    const initial=config.kind==='liquid'?saved?remapFluid(saved,n,field):seedFluid(n,field,config):undefined;
    const handle=new NeonObject(this,config.id);
    const o:Runtime={id:config.id,config,field,elapsed:0,resource:this.backend.alloc(field,initial),
      power:config.material.on?1:0,extra:0,hit:[.5,.5,0,0]};
    this.objects.set(o.id,o);this.handles.set(o.id,handle);
    return handle;
  }
  private obtain(id:string){
    this.check();
    const item=this.objects.get(id);
    if(!item)throw new RangeError(`Unknown neon object "${id}"`);
    return item;
  }
  objectConfig(id:string){return structuredClone(this.obtain(id).config);}
  add(patch:ObjectPatch):NeonObject {
    this.check();if(this.lost)throw new Error('Wait for the WebGL context to be restored');
    if(this.objects.size>=64)throw new RangeError('A scene supports up to 64 objects');
    const config=configureObject(patch);
    if(!config.id){do {config.id=`neon-${this.laterId++}`;}while(this.objects.has(config.id));}
    if(this.objects.has(config.id))throw new RangeError(`Duplicate object ID "${config.id}"`);
    const handle=this.install(config);
    this.event('objectadd',handle);this.renderIfStopped();
    return handle;
  }
  get(id:string){return this.handles.get(id);}
  update(id:string,patch:ObjectPatch){
    const old=this.obtain(id),prior=old.config,config=configureObject(patch,prior);
    const reconfigure=patch.shape!==undefined||prior.kind!==config.kind;
    const fill=prior.material.fill!==config.material.fill;
    const reseed=prior.seed!==config.seed||prior.material.distribution!==config.material.distribution;
    if(!this.lost&&(reconfigure||fill||reseed)){
      const field=reconfigure?this.getShapeField(config):old.field;
      const previous=!reseed?old.resource.snapshot():undefined;
      const n=config.kind==='liquid'?this.fitLiquidGrid(field,this.resolution(this.stats.liquidObjects+Number(prior.kind==='solid'))):0;
      let state:FluidState|undefined;
      if(config.kind==='liquid'){
        state=previous?remapFluid(previous,n,field):seedFluid(n,field,config);
        if(previous&&fill){
          if(prior.material.fill<=0)state=seedFluid(n,field,config);
          else {
            const ratio=config.material.fill/prior.material.fill;
            for(let i=0;i<state.flow.length;i++){state.flow[i]*=ratio;state.dye[i]*=ratio;}
          }
        }
      }
      const resource=this.backend.alloc(field,state);
      old.resource.dispose();old.resource=resource;old.field=field;
    }else if(this.lost&&reconfigure){
      const field=this.getShapeField(config);
      if(config.kind==='liquid')this.fitLiquidGrid(field,old.resource.stateSize||48);
      old.field=field;
    }
    old.config=config;
    if(!this.active)old.power=config.material.on?1:0;
    this.event('objectchange',this.handles.get(id));this.renderIfStopped();
  }
  remove(id:string){
    const o=this.objects.get(id);
    if(!o)return false;
    o.resource.dispose();this.handles.delete(id);this.objects.delete(id);
    if(this.savedFluids)delete this.savedFluids[id];
    this.event('objectremove',id);this.renderIfStopped();return true;
  }
  /**
   * Joins two reservoirs into a contiguous simulation grid. The first object
   * supplies the resulting material. Both reservoirs' liquid is remapped.
   */
  connect(a:string,b:string,radius=.075):NeonObject {
    if(a===b)throw new RangeError('Choose two different reservoirs');
    const one=this.obtain(a),two=this.obtain(b),items=[one,two];
    if(this.lost||items.some(r=>r.config.kind!=='liquid'||r.config.rotation!==0))
      throw new RangeError('Connect two available liquid reservoirs at zero rotation');
    const bounds=items.map(({config:c})=>{
      const [width,height]=objectPixelSize(c,this.sceneWidth,this.sceneHeight);
      const w=width/this.sceneWidth,h=height/this.sceneHeight;
      return [c.x-w/2,c.y-h/2,c.x+w/2,c.y+h/2];
    });
    const x=Math.min(...bounds.map(r=>r[0])),y=Math.min(...bounds.map(r=>r[1]));
    const w=Math.max(bounds[0][2],bounds[1][2])-x,h=Math.max(bounds[0][3],bounds[1][3])-y;
    if(w>4||h>4)throw new RangeError('Reservoirs are too far apart to join');
    const part=({config:c}:Runtime,index:number)=>({shape:c.shape,box:[(bounds[index][0]-x)/w,(bounds[index][1]-y)/h,(bounds[index][2]-bounds[index][0])/w,(bounds[index][3]-bounds[index][1])/h] as [number,number,number,number]});
    const [partA,partB]=items.map(part);
    const shape=connectedShape(partA,partB,bounded(radius,.075,.025,.5));
    const data=items.map(o=>o.resource.snapshot()!);
    this.update(a,{shape,x:x+w/2,y:y+h/2,width:w,height:h});
    const joined=this.obtain(a),n=joined.resource.stateSize;
    const first=remapFluid(data[0],n,joined.field,(u,v)=>[partA.box[0]+u*partA.box[2],partA.box[1]+v*partA.box[3]]);
    const second=remapFluid(data[1],n,joined.field,(u,v)=>[partB.box[0]+u*partB.box[2],partB.box[1]+v*partB.box[3]]);
    const alpha=partA.box[2]*partA.box[3],beta=partB.box[2]*partB.box[3];
    for(let i=0;i<first.flow.length;i++){
      first.flow[i]=first.flow[i]*alpha+second.flow[i]*beta;
      first.dye[i]=first.dye[i]*alpha+second.dye[i]*beta;
    }
    joined.resource.replace(first);this.remove(b);this.renderIfStopped();
    return this.handles.get(a)!;
  }
  addSurface(input:Partial<Surface>){
    this.check();
    if(this.state.surfaces.length>=16)throw new RangeError('A scene supports up to 16 surfaces');
    let index=this.state.surfaces.length;
    while(this.state.surfaces.some(s=>s.id===`surface-${index}`))index++;
    const surface=configureSurface(input,index);
    if(this.state.surfaces.some(s=>s.id===surface.id))throw new RangeError('Duplicate surface ID');
    this.state.surfaces.push(surface);this.renderIfStopped();
    return structuredClone(surface);
  }
  updateSurface(id:string,patch:Partial<Surface>){
    const index=this.state.surfaces.findIndex(s=>s.id===id);
    if(index<0)throw new RangeError('Unknown surface');
    this.state.surfaces[index]=configureSurface({...this.state.surfaces[index],...patch,id},index);this.renderIfStopped();
  }
  removeSurface(id:string){const s=this.state.surfaces;this.state.surfaces=s.filter(x=>x.id!==id);this.renderIfStopped();}
  configure(settings:{lighting?:Partial<Lighting>;interaction?:Partial<Interaction>;quality?:Partial<Quality>;background?:string|null}){
    this.check();
    if(settings.lighting)this.state.lighting=normalize(this.state.lighting,lightingRanges,settings.lighting);
    if(settings.interaction)this.state.interaction=normalize(this.state.interaction,interactionRanges,settings.interaction);
    if(settings.quality){
      const prior=this.state.quality;
      this.state.quality=normalize(prior,qualityRanges,settings.quality);
      if(prior.maxFPS!==this.state.quality.maxFPS||prior.economy!==this.state.quality.economy)this.resetCadence();
    }
    if(settings.background!==undefined)this.state.background=parseConfig({background:settings.background}).background;
    this.event('scenechange');this.renderIfStopped();
  }
  setGravity(g:Vec3){this.check();this.state.gravity=vector(g,[0,0,1],4);}
  setExternalGravity(g?:Vec3){this.externalGravity=g&&vector(g,[0,0,1],4);}
  addForceSource(source:ForceSource){
    this.check();this.forceSources.add(source);
    return ()=>this.forceSources.delete(source);
  }
  impulse(id:string,input:LiquidImpulse){
    const o=this.obtain(id);
    if(o.config.kind!=='liquid'||this.lost)return;
    const x=bounded(input.x,.5,-1,2),y=bounded(input.y,.5,-1,2), val=(v:unknown)=>bounded(v,0,-12,12);
    const force:Vec2=[val(input.force?.[0]),val(input.force?.[1])];
    o.resource.impulse({x,y,radius:bounded(input.radius,.10,.01,.8),force,wave:val(input.wave),
      primary:val(input.primary),secondary:val(input.secondary),emission:val(input.emission),suspension:val(input.suspension)});
    o.extra=Math.min(2,o.extra+Math.abs(val(input.emission))*.24+Math.abs(val(input.wave))*.12);
  }
  pulse(id:string,x=.5,y=.5,strength=1){
    const o=this.obtain(id),p=bounded(strength,1,0,4);
    o.hit=[bounded(x,.5,-1,2),bounded(y,.5,-1,2),p,0];
    if(o.config.kind==='liquid')this.impulse(id,{x,y,radius:.085,wave:p*.34,emission:p*.16});
    this.event('pulse',{id,x,y,strength:p});
  }
  hitTest(x:number,y:number){
    const arr=[...this.objects.values()];
    for(let i=arr.length-1;i>=0;i--){
      const o=arr[i],c=o.config;
      if(!c.visible)continue;
      const dx=(x-c.x)*this.sceneWidth,dy=(y-c.y)*this.sceneHeight;
      const rad=c.rotation*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
      const [width,height]=objectPixelSize(c,this.sceneWidth,this.sceneHeight);
      const u=.5+(dx*cos+dy*sin)/width,v=.5+(-dx*sin+dy*cos)/height;
      if(shapeContains(o.field,u,v))return {object:this.handles.get(o.id)!,local:[u,v] as Vec2};
    }
    return undefined;
  }
  private wanted(o:Runtime){
    const c=o.config;if(!c.visible)return false;
    const area=Math.hypot(...objectPixelSize(c,this.sceneWidth,this.sceneHeight))*.69;
    return c.x*this.sceneWidth+area>0&&c.x*this.sceneWidth-area<this.sceneWidth&&c.y*this.sceneHeight+area>0&&c.y*this.sceneHeight-area<this.sceneHeight;
  }
  private sequence(dt:number){
    const list=[...this.objects.values()].filter(o=>this.wanted(o)),q=this.state.quality;
    const sample=this.sensors.update(dt);
    const motion=this.externalSample(dt,sample);
    this.clock+=dt;
    const resolution=this.resolution(list.filter(o=>o.config.kind==='liquid').length);
    for(const o of list) {
      const c=o.config,m=c.material;
      o.elapsed+=dt;
      const target=Number(m.on);
      o.power+=(target-o.power)*(1-Math.exp(-m.switchSpeed*dt));
      o.extra*=Math.exp(-dt*2);
      o.hit[2]*=Math.exp(-dt*2.35);o.hit[3]+=dt;
      if(c.kind==='solid')continue;
      if(o.resource.stateSize!==resolution&&o.elapsed>.23){
        const n=this.fitLiquidGrid(o.field,resolution);
        if(o.resource.stateSize!==n){
          const replacement=this.backend.alloc(o.field,remapFluid(o.resource.snapshot()!,n,o.field));
          o.resource.dispose();o.resource=replacement;
        }
        o.elapsed=0;
      }
      const cos=Math.cos(c.rotation*Math.PI/180),sin=Math.sin(c.rotation*Math.PI/180);
      const [x,y,z]=motion.gravity;
      const local:Vec3=[x*cos+y*sin,-x*sin+y*cos,z];
      if(motion.shake>.04||Math.abs(motion.angular[2])>2){
        const spin=clamp(motion.angular[2]/260,-.62,.62);
        const disturbance=clamp(motion.shake*.62,0,1.3);
        o.resource.impulse({x:.36,y:.5,radius:.26,wave:disturbance,force:[0,-spin],emission:disturbance*dt*m.motionGlow*.3});
        o.resource.impulse({x:.64,y:.5,radius:.26,wave:disturbance,force:[0,spin]});
        o.extra=Math.max(o.extra,disturbance);
      }
      this.backend.simulate(o,dt,this.clock,local,q);
    }
  }
  private externalSample(dt:number,sensors:SensorSample){
    let gravity=this.externalGravity??this.state.gravity;
    if(!this.externalGravity&&sensors.source!=='none')
      gravity=[gravity[0]+sensors.gravity[0],gravity[1]+sensors.gravity[1],gravity[2]*sensors.gravity[2]];
    const acc=[...sensors.acceleration],angular=[...sensors.angular];
    let shake=sensors.shake;
    for(const source of this.forceSources){
      try {
        const s=source(this.clock,dt);
        if(!s)continue;
        if(s.gravity)gravity=vector(s.gravity,gravity,4);
        const a=vector(s.acceleration,[0,0,0],4),r=vector(s.angular,[0,0,0],720);
        for(let i=0;i<3;i++){acc[i]+=a[i];angular[i]+=r[i];}
        shake+=bounded(s.shake,0,0,4);
      }catch(error){this.event('error',error);}
    }
    return {gravity:gravity.map((x,i)=>clamp(x+acc[i]*.85,-5,5)) as unknown as Vec3,
      shake:clamp(shake+Math.hypot(angular[0],angular[1])*.002,0,3),angular};
  }
  resize(width?:number,height?:number){
    const bounds=this.canvas.getBoundingClientRect();
    this.sceneWidth=Math.max(1,width??(bounds.width||this.canvas.width));
    this.sceneHeight=Math.max(1,height??(bounds.height||this.canvas.height));
    this.renderIfStopped();
  }
  render(){
    this.check();if(this.lost)return;
    const items=[...this.objects.values()].filter(o=>this.wanted(o));
    const quality=this.state.quality;
    const scale=this.monitor.render(quality)*Math.min(1.7,globalThis.devicePixelRatio||1);
    const lights=objectLights(items.map(o=>({config:o.config,power:o.power*o.config.material.emission*(o.config.kind==='liquid'?.34+o.extra*.25:1)})),this.state.lighting);
    this.backend.render(items,this.state,lights,this.sceneWidth,this.sceneHeight,scale,this.clock);
    this.event('render',this.clock);
  }
  step(frames=1){
    this.check();if(this.lost)return;
    for(let i=0;i<Math.round(bounded(frames,1,1,120));i++)this.sequence(1/60);
    this.render();
  }
  private renderIfStopped(){if(this.backend&&!this.lost&&(!this.running||!this.active))this.render();}
  private loop=(now:number)=>{
    if(!this.running)return;
    this.raf=requestAnimationFrame(this.loop);
    if(this.lost||!this.visible||document.hidden){this.resetCadence();return;}
    const period=1000/this.monitor.fpsLimit(this.state.quality);
    if(!this.nextFrameAt||now-this.nextFrameAt>period)this.nextFrameAt=now;
    if(now+.50<this.nextFrameAt)return;
    const elapsed=this.lastTick?now-this.lastTick:period;
    this.nextFrameAt+=period;
    this.lastTick=now;
    this.sensors.update(this.active?0:Math.min(elapsed,.1*1000)/1000,now/1000);
    if(this.active){
      const start=performance.now();
      this.accumulator=Math.min(.052,this.accumulator+elapsed/1000);
      while(this.accumulator>=1/60-1e-5){this.sequence(1/60);this.accumulator-=1/60;}
      this.render();this.monitor.measure(elapsed,performance.now()-start,this.state.quality);
    }
    if(now-this.lastStats>350){this.lastStats=now;this.event('stats',this.stats);}
  };
  start(){this.check();if(this.running)return;this.running=true;this.resetCadence();this.raf=requestAnimationFrame(this.loop);}
  stop(){this.running=false;cancelAnimationFrame(this.raf);this.resetCadence();}
  pause(paused=true){this.check();this.active=!paused;this.accumulator=0;this.event('pause',paused);}
  reset(id?:string){
    this.check();if(this.lost)return;
    const items=id?[this.obtain(id)]:[...this.objects.values()];
    for(const o of items){
      if(o.config.kind==='liquid')o.resource.replace(seedFluid(o.resource.stateSize,o.field,o.config));
      o.power=Number(o.config.material.on);o.extra=0;o.hit=[.5,.5,0,0];o.elapsed=0;
    }
    if(!id){this.clock=0;this.savedFluids=undefined;}
    this.render();
  }
  serialize():SceneConfig {
    return structuredClone({...this.state,objects:[...this.objects.values()].map(o=>o.config)});
  }
  diagnostics(id:string){
    const state=this.lost?undefined:this.obtain(id).resource.snapshot();
    return state?fluidDiagnostics(state):undefined;
  }
  capture():Checkpoint {
    this.check();
    if(this.lost)throw new Error('WebGL context is unavailable');
    const fluids:Record<string,FluidState>=Object.create(null);
    for(const o of this.objects.values()){const s=o.resource.snapshot();if(s)fluids[o.id]=s;}
    const copy=structuredClone(fluids);
    this.savedFluids=copy;this.savedTime=this.clock;
    return {config:this.serialize(),time:this.clock,fluids};
  }
  load(input:unknown,fluids?:Record<string,FluidState>){
    this.check();if(this.lost)throw new Error('WebGL context is unavailable');
    const next=parseConfig(input),former=this.objects,handles=this.handles,oldState=this.state;
    if(fluids){
      for(const id of Object.keys(fluids)){
        const s=fluids[id],n=s?.size;
        if(!Number.isInteger(n)||n<16||n>192||!(s.flow instanceof Float32Array)||!(s.dye instanceof Float32Array)||
          s.flow.length!==n*n*4||s.dye.length!==s.flow.length||!fluidDiagnostics(s).finite||s.flow.some((v,i)=>i%4===0&&(v<0||v>32)))
          throw new RangeError('Invalid liquid checkpoint');
      }
    }
    this.objects=new Map();this.handles=new Map();this.state=next;
    try {
      for(const config of next.objects)this.install(config,fluids&&Object.hasOwn(fluids,config.id)?fluids[config.id]:undefined);
    }catch(error){
      this.objects.forEach(o=>o.resource.dispose());this.objects=former;this.handles=handles;this.state=oldState;throw error;
    }
    former.forEach(o=>o.resource.dispose());
    this.clock=0;this.savedFluids=undefined;this.event('load');this.render();
  }
  restore(checkpoint:Checkpoint){
    this.load(checkpoint.config,checkpoint.fluids);
    this.clock=bounded(checkpoint.time,0,0,1e9);this.savedFluids=structuredClone(checkpoint.fluids);this.savedTime=this.clock;this.render();
  }
  dispose(){
    if(this.disposed)return;
    this.stop();this.sensors.dispose();this.input?.dispose();
    this.resizeObserver?.disconnect();this.visibilityObserver?.disconnect();
    this.canvas.removeEventListener('webglcontextlost',this.contextLost);
    this.canvas.removeEventListener('webglcontextrestored',this.contextRestored);
    document.removeEventListener('visibilitychange',this.visibilityChanged);
    this.objects.forEach(o=>o.resource.dispose());this.backend.dispose();
    this.objects.clear();this.handles.clear();this.forceSources.clear();this.fields.clear();this.savedFluids=undefined;
    this.disposed=true;this.event('dispose');
  }
}
