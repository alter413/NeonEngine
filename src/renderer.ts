import type { Lighting,ObjectConfig,Quality,SceneConfig,Vec3 } from './config.js';
import { objectPixelSize,rgb } from './config.js';
import { Program,Target,texture } from './gl.js';
import { FluidGPU } from './fluid.js';
import type { FluidState,LiquidImpulse } from './fluid.js';
import type { ShapeField } from './shape.js';
import { liquidPaint,solidPaint,composePaint,blurPaint,surfacePaint } from './render-shaders.js';
import { ParticlePrograms,Particles,paintParticles } from './particles.js';
import { sampleIllumination,temperatureColor } from './lighting.js';
import type { LightSample } from './lighting.js';

export interface RenderResource {
  field:ShapeField;stateSize:number;
  snapshot():FluidState|undefined;
  replace(state:FluidState):void;
  impulse(impulse:LiquidImpulse):void;
  dispose():void;
}
export interface DrawItem {
  config:ObjectConfig;resource:RenderResource;
  power:number;hit:[number,number,number,number];
}
export interface Backend {
  readonly kind:'webgl2-hdr'|'canvas2d';
  readonly bytes:number;
  readonly passes:number;
  alloc(field:ShapeField,state?:FluidState):RenderResource;
  simulate(item:DrawItem,dt:number,clock:number,gravity:Vec3,q:Quality):void;
  render(items:DrawItem[],scene:SceneConfig,light:LightSample[],width:number,height:number,scale:number,clock:number):void;
  dispose():void;
}

class GPUResource implements RenderResource {
  readonly fluid?:FluidGPU;
  particles?:Particles;
  particleCapacity=0;
  get stateSize(){return this.fluid?.size??0;}
  constructor(readonly gl:WebGL2RenderingContext,readonly field:ShapeField,readonly mask:WebGLTexture,program:Program,state?:FluidState){
    if(state) this.fluid=new FluidGPU(gl,program,state.size,state);
  }
  snapshot(){return this.fluid?.read();}
  replace(state:FluidState){this.fluid?.write(state);}
  impulse(impulse:LiquidImpulse){const pending=this.fluid?.pending;if(pending&&pending.length<48) pending.push(impulse);}
  dispose(){this.fluid?.dispose();this.particles?.dispose();}
}

const modes={solute:0,whole:1,particles:2,reaction:3,motion:4};
type Specimen=DrawItem&{resource:GPUResource};
export class Renderer implements Backend {
  readonly kind='webgl2-hdr';
  private programs:Record<'liquid'|'solid'|'surface'|'blur'|'compose'|'fluid',Program>;
  private particles:ParticlePrograms;
  private vao:WebGLVertexArrayObject;
  private scene?:Target;
  private blurTargets?:[Target,Target,Target,Target];
  private zero:WebGLTexture;
  private resources=new Set<GPUResource>();
  private masks=new Map<ShapeField,{tex:WebGLTexture;refs:number}>();
  private simulationPasses=0;
  private source=new Float32Array(64);
  private sourceColor=new Float32Array(64);
  private section=new Float32Array(32);
  private ranges=new Float32Array(32);
  passes=0;
  get bytes(){
    let total=(this.scene?.width??0)*(this.scene?.height??0)*8;
    this.blurTargets?.forEach(t=>total+=t.width*t.height*8);
    this.masks.forEach((_,field)=>total+=field.size**2*4);
    this.resources.forEach(r=>total+=r.stateSize**2*64+r.particleCapacity*32);
    return total;
  }
  constructor(readonly gl:WebGL2RenderingContext,private canvas:HTMLCanvasElement) {
    this.programs={
      liquid:new Program(gl,liquidPaint),solid:new Program(gl,solidPaint),surface:new Program(gl,surfacePaint),
      blur:new Program(gl,blurPaint),compose:new Program(gl,composePaint),fluid:FluidGPU.program(gl),
    };
    this.particles=new ParticlePrograms(gl);
    this.vao=gl.createVertexArray()!;gl.bindVertexArray(this.vao);
    this.zero=texture(gl,64,32,gl.RGBA8,new Uint8Array(64*32*4));
  }
  alloc(field:ShapeField,state?:FluidState){
    const mask=this.masks.get(field)??{tex:texture(this.gl,field.size,field.size,this.gl.RGBA8,field.data,true),refs:0};
    this.masks.set(field,mask);
    mask.refs++;
    const releaseMask=()=>{
      if(--mask.refs===0){this.gl.deleteTexture(mask.tex);this.masks.delete(field);}
    };
    let r:GPUResource;
    try{r=new GPUResource(this.gl,field,mask.tex,this.programs.fluid,state);}
    catch(error){releaseMask();throw error;}
    this.resources.add(r);
    const dispose=r.dispose.bind(r);
    r.dispose=()=>{if(this.resources.delete(r)){dispose();releaseMask();}};
    return r;
  }
  simulate(item:DrawItem,dt:number,clock:number,gravity:Vec3,q:Quality){
    const resource=item.resource as GPUResource, fluid=resource.fluid;
    if(!fluid)return;
    const gl=this.gl;
    gl.bindVertexArray(this.vao);
    this.simulationPasses+=fluid.step(dt,clock,item.config,gravity,resource.mask,q.iterations);
    const m=item.config.material;
    const density=Math.min(m.particles,q.particles);
    if(!density&&resource.particles){resource.particles.dispose();resource.particles=undefined;resource.particleCapacity=0;}
    if(density>resource.particleCapacity){
      resource.particles?.dispose();
      resource.particles=new Particles(gl,this.particles,Math.ceil(density/64)*64);
      resource.particleCapacity=resource.particles.capacity;
    }
    if(resource.particles){
      resource.particles.step(fluid.current.textures[0],resource.mask,dt*item.config.physics.speed,clock,item.config.seed);
      this.simulationPasses++;
    }
  }
  private fit(width:number,height:number,scale:number,maxPixels:number,bloom:boolean){
    const gl=this.gl;
    const limited=Math.min(scale,Math.sqrt(maxPixels/Math.max(1,width*height)),4096/Math.max(1,width,height));
    const w=Math.max(1,Math.round(width*limited)),h=Math.max(1,Math.round(height*limited));
    if(this.scene?.width!==w||this.scene.height!==h) {
      this.scene?.dispose();this.scene=new Target(gl,w,h,gl.RGBA16F,1,true);
      this.blurTargets?.forEach(t=>t.dispose());this.blurTargets=undefined;
      this.canvas.width=w;this.canvas.height=h;
    }
    if(!bloom&&this.blurTargets){
      this.blurTargets.forEach(t=>t.dispose());this.blurTargets=undefined;
    }
    if(bloom&&!this.blurTargets){
      const size=(n:number,step:number)=>Math.max(1,Math.ceil(n/step));
      const make=(scale:number)=>new Target(gl,size(w,scale),size(h,scale),gl.RGBA16F,1,true);
      this.blurTargets=[make(2),make(2),make(6),make(6)];
    }
  }
  private region(item:ObjectConfig,width:number,height:number){
    const target=this.scene!,a=item.rotation*Math.PI/180, cos=Math.abs(Math.cos(a)),sin=Math.abs(Math.sin(a));
    const [w,h]=objectPixelSize(item,width,height);
    const margin=item.kind==='solid'?1.31:1.04;
    const rx=(w*cos+h*sin)*.5*margin,ry=(w*sin+h*cos)*.5*margin;
    const x=item.x*width,y=(1-item.y)*height;
    const left=Math.max(0,Math.floor((x-rx)/width*target.width));
    const bottom=Math.max(0,Math.floor((y-ry)/height*target.height));
    const right=Math.min(target.width,Math.ceil((x+rx)/width*target.width));
    const top=Math.min(target.height,Math.ceil((y+ry)/height*target.height));
    this.gl.scissor(left,bottom,Math.max(0,right-left),Math.max(0,top-bottom));
  }
  private blur(source:WebGLTexture,target:Target,dx:number,dy:number,cut:number,softness:number){
    target.bind();
    const p=this.programs.blur.use();p.texture('image',source,0);p.v2('direction',dx,dy);
    p.f('cut',cut);p.f('softness',softness);p.draw();this.passes++;
  }
  private drawSceneSurfaces(scene:SceneConfig,lights:LightSample[],width:number,height:number){
    if(!scene.surfaces.length)return;
    const p=this.programs.surface.use(),l=scene.lighting;
    p.v2('viewport',width,height);
    const amb=l.lightScene?l.ambient*2.7:l.ambient;
    p.v3('ambient',amb,amb,amb);
    p.f('quality',scene.quality.lightQuality);
    const n=scene.quality.lightQuality===0?0:Math.min(lights.length,[0,4,8,16][scene.quality.lightQuality]);
    p.i('count',n);
    for(let i=0;i<n;i++){
      const s=lights[i];this.source.set([s.x,s.y,s.range,s.softness],i*4);this.sourceColor.set([...s.rgb,s.intensity],i*4);
    }
    if(n){p.array('sources[0]',this.source);p.array('sourceColor[0]',this.sourceColor);}
    for(const s of scene.surfaces){
      p.v4('area',s.x,s.y,s.width,s.height);p.v4('surface',...rgb(s.color),s.roughness);
      p.f('ellipse',Number(s.ellipse));p.f('reflectivity',s.reflectivity*l.reflections);
      p.f('transmissionFactor',s.transmission);
      p.draw();this.passes++;
    }
  }
  private material(item:Specimen,l:Lighting,q:Quality,width:number,height:number,clock:number,lights:LightSample[]) {
    const o=item.config,m=o.material,r=item.resource,solid=o.kind==='solid';
    const p=(solid?this.programs.solid:this.programs.liquid).use();
    p.v2('viewport',width,height);p.v2('center',o.x*width,o.y*height);p.v2('size',...objectPixelSize(o,width,height));
    p.f('angle',o.rotation*Math.PI/180);p.f('clock',clock);
    p.v3('primary',...rgb(m.color));p.v3('secondary',...rgb(m.secondary));p.v3('accent',...rgb(m.accent));
    p.texture('mask',r.mask,0);
    const incident=q.lightQuality===0?[]:lights.filter(s=>s.id!==o.id);
    p.v3('incoming',...sampleIllumination(incident,o.x,o.y,width/height));
    if(solid){
      p.v4('matA',m.width,m.emission*item.power*l.brightness,m.opacity,m.core*l.inner);
      p.v4('matB',m.edge,m.pulse,m.pulseSpeed,m.flicker);
      p.v4('matC',m.arcs,m.sparks,l.outer*l.scattering,m.interior);
      p.v4('matD',m.direction,m.taper,0,0);
      p.v4('hit',...item.hit);
      p.i('sectionsCount',o.sections.length);
      p.f('reflectivity',l.reflections);
      p.f('ellipseContour',Number(o.shape.type==='ellipse'||o.shape.type==='circle'));
      p.f('tubeStroke',o.shape.type==='curve'?o.shape.stroke??.025:o.shape.type==='path'&&o.shape.stroke?o.shape.stroke/Math.max(...(o.shape.viewBox?.slice(2)??[1,1])):0);
      o.sections.forEach((s,i)=>{this.section.set([...rgb(s.color),s.intensity],i*4);this.ranges.set([s.start,s.end,0,0],i*4);});
      if(o.sections.length){p.array('sections[0]',this.section);p.array('sectionRanges[0]',this.ranges);}
    } else {
      p.texture('flow',r.fluid!.current.textures[0],1);p.texture('dye',r.fluid!.current.textures[1],2);
      p.v4('matA',m.opacity,m.emission*item.power,m.density,m.depth);
      p.v4('matB',m.variation,m.saturation,m.concentration,m.motionGlow);
      p.v4('matC',m.rim,m.spread,0,0);
      p.v4('optics',l.inner,l.scattering,l.reflections,0);
      p.f('exposureScale',l.brightness);p.f('analyticEllipse',Number(o.shape.type==='ellipse'||o.shape.type==='circle'));
      p.i('mode',modes[m.mode]);p.i('samples',q.economy?3:[2,3,5,8][q.lightQuality]);
    }
    p.draw();this.passes++;
    const count=solid?Math.round(m.sparks*190):r.particles?Math.min(m.particles,r.particleCapacity):0;
    const n=Math.min(count,q.economy?Math.round(q.particles*.48):q.particles);
    if(n>0) {
      const gl=this.gl;
      gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      paintParticles(this.particles.paint,o,{target:this.scene!,mask:r.mask,dye:r.fluid?.current.textures[1]??this.zero,
        positions:r.particles?.position??this.zero,count:n,clock,width,height,intensity:item.power*l.brightness*m.emission*m.particleGlow*(solid?1.:m.mode==='particles'?1.5:1.)});
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      this.passes++;
    }
  }
  render(items:DrawItem[],scene:SceneConfig,lights:LightSample[],width:number,height:number,scale:number,clock:number){
    const gl=this.gl,l=scene.lighting,q=scene.quality;
    const bloom=l.bloom>0&&q.bloomQuality>0&&l.outer>0;
    this.passes=this.simulationPasses;this.simulationPasses=0;
    gl.bindVertexArray(this.vao);
    this.fit(width,height,scale,q.maxPixels,bloom);
    const t=this.scene!;
    gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);
    t.bind();gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    this.drawSceneSurfaces(scene,lights,width,height);
    gl.enable(gl.SCISSOR_TEST);
    for(const item of items) {
      this.region(item.config,width,height);
      this.material(item as Specimen,l,q,width,height,clock,lights);
    }
    gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);
    let near=this.zero,wide=this.zero;
    if(this.blurTargets){
      const [a,b,c,d]=this.blurTargets;
      const radius=l.radius*(.8+l.softness*.4);
      this.blur(t.textures[0],a,0,radius/a.height,.19,l.softness*.35);
      this.blur(a.textures[0],b,radius/b.width,0,0,0);
      near=b.textures[0];
      if(q.bloomQuality>=2&&!q.economy){
        this.blur(near,c,0,radius/c.height*1.6,0,0);
        this.blur(c.textures[0],d,radius/d.width*1.6,0,0,0);
        wide=d.textures[0];
      }
      if(q.bloomQuality===3&&!q.economy){
        this.blur(wide,c,0,radius/c.height*2,0,0);
        this.blur(c.textures[0],d,radius/d.width*2,0,0,0);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);
    const p=this.programs.compose.use();
    p.texture('image',t.textures[0],0);p.texture('nearBloom',near,1);p.texture('wideBloom',wide,2);
    p.v3('temperature',...temperatureColor(l.temperature));p.v4('optics',l.exposure,l.bloom*l.outer*(l.lightScene?.52:1),0,0);
    p.v4('background',...rgb(scene.background??'#000000'),Number(!!scene.background));p.draw();gl.flush();this.passes++;
  }
  dispose(){
    this.resources.forEach(r=>r.dispose());
    this.scene?.dispose();this.blurTargets?.forEach(t=>t.dispose());
    Object.values(this.programs).forEach(p=>p.dispose());this.particles.dispose();
    this.gl.deleteTexture(this.zero);this.gl.deleteVertexArray(this.vao);
  }
}

