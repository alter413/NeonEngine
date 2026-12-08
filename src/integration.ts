import type { NeonEngine,NeonObject } from './engine.js';
import type { Vec2 } from './config.js';

interface GlassScene {
  setLights(lights:{type:'point';x:number;y:number;z:number;color:string;intensity:number;softness:number}[]):void;
  refreshBackground():void;
  render(time:number):void;
}
const encode=(value:number)=>Math.round(Math.min(1,Math.max(0,value**(1/2.2)))*255).toString(16).padStart(2,'0');
/** Configure Glass with NeonEngine's canvas as its dynamic media background. */
export function bridgeLiquidGlass(engine:NeonEngine,glass:GlassScene) {
  function sync(time=performance.now()){
    glass.setLights(engine.lights().slice(0,8).map(l=>({type:'point',x:l.x,y:l.y,z:.23,
      color:'#'+l.rgb.map(encode).join(''),intensity:l.intensity,softness:l.softness})));
    glass.refreshBackground();glass.render(time);
  }
  const listener=()=>sync();
  engine.addEventListener('render',listener);
  return {sync,dispose:()=>engine.removeEventListener('render',listener)};
}
/** Position a material over a DOM element, in viewport CSS coordinates. */
export function bindElement(engine:NeonEngine,object:NeonObject,element:Element){
  const align=()=>{
    const c=engine.canvas.getBoundingClientRect(),r=element.getBoundingClientRect();
    if(c.width&&c.height)object.update({x:(r.left+r.width/2-c.left)/c.width,y:(r.top+r.height/2-c.top)/c.height,
      width:r.width/c.width,height:r.height/c.height});
  };
  const observer=new ResizeObserver(align);
  observer.observe(element);observer.observe(engine.canvas);window.addEventListener('scroll',align,true);
  align();
  return {align,dispose(){observer.disconnect();window.removeEventListener('scroll',align,true);}};
}
/** DOM light receives ink in a CSS custom property. Host CSS owns blending and styling. */
export function bindSurface(engine:NeonEngine,element:HTMLElement,property='--neon-light'){
  const prior=element.style.getPropertyValue(property);
  const position=():Vec2=>{
    const a=element.getBoundingClientRect(),b=engine.canvas.getBoundingClientRect();
    return [(a.left+a.width/2-b.left)/Math.max(1,b.width),(a.top+a.height/2-b.top)/Math.max(1,b.height)];
  };
  const update=()=>{
    const rgb=engine.sampleLight(...position());
    element.style.setProperty(property,`#${rgb.map(encode).join('')}`);
  };
  engine.addEventListener('stats',update);update();
  return ()=>{engine.removeEventListener('stats',update);if(prior)element.style.setProperty(property,prior);else element.style.removeProperty(property);};
}
