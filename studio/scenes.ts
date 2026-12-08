import { bridgeLiquidGlass,connectedShape,getPreset,parseConfig } from '../src/index.js';
import type { NeonEngine,ObjectPatch,SceneConfig,Shape } from '../src/index.js';

interface Scene {
  id:string; title:string; summary:string;
  setup:(engine:NeonEngine,viewport:HTMLElement)=>void|(()=>void)|Promise<void|(()=>void)>;
}
const add=(engine:NeonEngine,id:string,override:ObjectPatch={})=>{
  const preset=getPreset(id)!;
  return engine.add({...preset.object,...override,material:{...preset.object.material,...override.material},
    physics:{...preset.object.physics,...override.physics}});
};
const gradientBackground=(ctx:CanvasRenderingContext2D,w:number,h:number)=>{
  const grad=ctx.createRadialGradient(w*.52,h*.42,0,w*.5,h*.5,h*.74);
  grad.addColorStop(0,'#2d3748');grad.addColorStop(1,'#11161e');
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#49556b';ctx.lineWidth=1;
  for(let x=0;x<w;x+=34){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for(let y=0;y<h;y+=34){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
};
export function defaultScene():SceneConfig {
  const preset=getPreset('chem-blue')!;
  return parseConfig({background:null,objects:[{id:'sample',...preset.object,
    shape:{type:'circle'},width:.73,height:.73,y:.48}],lighting:preset.lighting,
    quality:{renderScale:1,simulation:120},interaction:{inject:true}});
}
export const scenes:Scene[]=[
  {id:'chemical',title:'Chemical solution',summary:'A transparent shallow vessel with an active cyan front.',
    setup:(e,view)=>{
      const sample=e.get('sample');
      sample?.update({material:{distribution:'interface',feed:0,decay:.21}});
      const button=document.createElement('button');button.className='demo-button reagent-button';button.textContent='Mix reagents';
      button.onclick=()=>{
        sample?.impulse({x:.61,y:.43,radius:.17,force:[-.78,.62],primary:.53,secondary:.65,emission:.52,wave:.95,suspension:.2});
        sample?.impulse({x:.35,y:.64,radius:.13,force:[.53,-.42],secondary:.47,emission:.29,wave:.63});
        if(e.paused)e.step(36);
      };
      view.append(button);return()=>button.remove();
    }},
  {id:'tilt',title:'Tilt and shake',summary:'A half-filled vessel responds to three-axis input and inertial forces.',
    setup:(e)=>{e.get('sample')?.update({material:{fill:.49,mode:'motion',motionGlow:2.5},physics:{pressure:1.04,gravity:1.6}});
      e.sensors.emulate({alpha:0,beta:22,gamma:34},[.48,-.31,.2]);}},
  {id:'mix',title:'Mixing solutes',summary:'Two colors share one carrier. Drag through their separate concentrations.',
    setup:(e)=>{e.remove('sample');const o=add(e,'dichroic',{width:.72,height:.65,physics:{miscibility:.72},material:{fill:.71}});
      o.impulse({x:.24,y:.33,radius:.17,force:[.36,.18],primary:1.6,emission:.11});
      o.impulse({x:.73,y:.63,radius:.16,force:[-.32,-.18],secondary:1.24,emission:.13});}},
  {id:'connected',title:'Connected vessels',summary:'Uneven levels flow through one open channel under pressure and tilt.',
    setup:(e)=>{e.remove('sample');
      const a=add(e,'chem-blue',{x:.274,y:.48,width:.40,height:.50,material:{fill:.88},physics:{gravity:1.31}});
      const b=add(e,'chem-blue',{x:.725,y:.48,width:.40,height:.50,material:{fill:.16}});
      e.connect(a.id,b.id,.16);e.setGravity([.48,.04,.94]);}},
  {id:'button',title:'Interactive liquid button',summary:'A keyboard-focusable control contains a directly stirred liquid material.',
    setup:(e,view)=>{e.remove('sample');
      const o=add(e,'bioluminescence',{x:.5,y:.48,width:.57,height:.26,shape:{type:'rectangle',radius:.36},
        material:{mode:'whole',fill:.61,opacity:.87}});
      const button=document.createElement('button');button.className='demo-button';button.textContent='Activate sample';
      button.onclick=()=>o.impulse({x:.52,y:.52,wave:1.1,radius:.28,emission:.55,secondary:.7,suspension:.27});
      view.append(button);return()=>button.remove();}},
  {id:'sign',title:'Classic neon sign',summary:'Warm tube lettering with color spill on a nearby sign plate.',
    setup:(e)=>{e.remove('sample');add(e,'sign',{y:.43,width:.67,height:.26});
      e.addSurface({x:.5,y:.51,width:.88,height:.58,color:'#292537',roughness:.71,reflectivity:.65});}},
  {id:'text',title:'Pulse typography',summary:'Traveling illumination follows the contour of each glyph.',
    setup:(e)=>{e.remove('sample');add(e,'text',{shape:{type:'text',text:'IMPULSE',weight:690},width:.84,height:.22,material:{pulse:2,pulseSpeed:.43}});}},
  {id:'lights',title:'Multiple light sources',summary:'Three independent colored sources reflect on registered opaque and transparent surfaces.',
    setup:(e)=>{e.remove('sample');
      add(e,'spectrum',{x:.27,y:.47,width:.29,height:.39});
      add(e,'gel',{x:.73,y:.38,width:.30,height:.43});
      add(e,'minimal',{x:.63,y:.70,width:.33,height:.11,material:{color:'#ff6f36'}});
      e.configure({lighting:{range:.64,reflections:.93,influence:1.4}});
      e.addSurface({x:.5,y:.57,width:.69,height:.46,roughness:.26,reflectivity:.84,color:'#273443'});
      e.addSurface({x:.72,y:.41,width:.24,height:.48,roughness:.22,transmission:.53,reflectivity:.91,color:'#6e7c99'});}},
  {id:'glass',title:'Through Liquid Glass',summary:'Neon is sampled by a second WebGL engine as a dynamic refracted backdrop.',
    setup:async(e,view)=>{
      const { LiquidGlassEngine,mediaBackground }=await import('./vendor/liquid-glass.js');
      if(!view.isConnected)return;
      e.get('sample')?.update({width:.66,height:.55,x:.47,y:.51});
      add(e,'classic',{x:.54,y:.49,width:.84,height:.40,material:{pulse:.5,emission:1.35}});
      const visible=document.createElement('canvas');visible.className='glass-demo';view.append(visible);
      const bg=document.createElement('canvas'),ctx=bg.getContext('2d')!;
      const glass=new LiquidGlassEngine(visible,{autoStart:false,preserveDrawingBuffer:false,background:mediaBackground(bg,{dynamic:true})});
      const lens=glass.add({x:0,y:0,width:1,height:1,shape:{type:'capsule'},material:{thickness:42,ior:1.54,
        curvature:.67,distortion:1.18,refractionWidth:31,edgeRadius:18,dispersion:.21,highlight:.93,reflection:.72}});
      const align=()=>{
        const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
        lens.update({x:w*.23,y:h*.34,width:w*.54,height:h*.35});
      };
      const composite=()=>{
        const w=e.canvas.width,h=e.canvas.height;
        if(bg.width!==w||bg.height!==h){bg.width=w;bg.height=h;}
        gradientBackground(ctx,w,h);ctx.drawImage(e.canvas,0,0);
      };
      const observer=new ResizeObserver(align);observer.observe(view);align();
      e.addEventListener('render',composite);
      const bridge=bridgeLiquidGlass(e,glass);
      e.render();
      return ()=>{e.removeEventListener('render',composite);bridge.dispose();observer.disconnect();glass.dispose();visible.remove();};
    }},
  {id:'stress',title:'Stress test',summary:'Thirty-six contours and six liquid vessels exercise the shared renderer.',
    setup:(e)=>{e.remove('sample');
      for(let y=0;y<6;y++)for(let x=0;x<7;x++){
        const variant=(x+y)%7===0?'oil':(x*3+y)%4===0?'electric':'soft-ui';
        add(e,variant,{x:(x+.5)/7,y:(y+.52)/6,width:.117,height:.14,seed:x+y*7,material:{emission:1.37,sparks:0,particles:13}});
      }
      e.configure({quality:{simulation:72,adaptive:true},lighting:{range:.15,radius:.63}});}},
  {id:'svg',title:'SVG reservoir and obstacle',summary:'A compound vessel with a custom silhouette and a solid interior hole.',
    setup:(e)=>{
      const shape:Shape={type:'compound',parts:[
        {shape:{type:'path',d:'M50 0 C75 16 97 17 100 48 C100 81 72 97 50 100 C23 97 0 81 0 48 C3 17 25 16 50 0 Z',viewBox:[0,0,100,100]},box:[0,0,1,1]},
        {shape:{type:'ellipse'},box:[.42,.37,.22,.21],hole:true},
      ]};
      e.get('sample')?.update({shape,width:.70,height:.68,material:{fill:.61}});}},
  {id:'inputs',title:'External forces and sensors',summary:'Manual yaw, pitch and roll, synthetic acceleration, keyboard impulses and detected sensors.',
    setup:(e)=>{e.get('sample')?.update({material:{fill:.64,mode:'motion',motionGlow:2.8}});
      e.sensors.emulate({alpha:0,beta:-18,gamma:18});
      const stop=e.addForceSource((t)=>({acceleration:[0,0,0],angular:[0,0,Math.sin(t*.61)*32]}));
      return stop;}},
];
export { connectedShape };
