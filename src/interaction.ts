import type { Interaction,Vec2 } from './config.js';
import type { LiquidImpulse } from './fluid.js';

interface Interactable {
  readonly id:string;
  readonly kind:'liquid'|'solid';
  impulse(value:LiquidImpulse):void;
  pulse(x:number,y:number,strength?:number):void;
}
interface InteractionHost {
  hitTest(x:number,y:number):{object:Interactable;local:Vec2}|undefined;
  pointerSettings():Interaction;
}
export class PointerInteraction {
  private contacts=new Map<number,{x:number;y:number;at:number}>();
  constructor(private canvas:HTMLElement,private host:InteractionHost) {
    canvas.addEventListener('pointerdown',this.down);
    canvas.addEventListener('pointermove',this.move);
    canvas.addEventListener('pointerup',this.up);
    canvas.addEventListener('pointercancel',this.up);
    canvas.addEventListener('lostpointercapture',this.up);
  }
  private locate=(e:PointerEvent)=> {
    const rect=this.canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height] as Vec2;
  };
  private allowed(e:PointerEvent,q:Interaction){return e.pointerType==='mouse'?q.cursor:q.touch;}
  private down=(e:PointerEvent)=>{
    const q=this.host.pointerSettings();
    if(e.button!==0&&e.button!==2||!this.allowed(e,q))return;
    const [x,y]=this.locate(e),hit=this.host.hitTest(x,y);
    if(!hit)return;
    const [u,v]=hit.local;
    this.contacts.set(e.pointerId,{x,y,at:e.timeStamp});
    this.canvas.setPointerCapture?.(e.pointerId);
    if(q.pulse)hit.object.pulse(u,v,q.strength);
    const quench=q.quench&&(e.shiftKey||e.button===2);
    if(hit.object.kind==='liquid')hit.object.impulse({x:u,y:v,radius:q.radius,wave:q.pulse?.74*q.strength:0,
      primary:q.inject&&!quench?.44*q.strength:0,secondary:q.inject&&!quench?.12*q.strength:0,
      emission:quench?-.8*q.strength:q.inject?.42*q.strength:0,suspension:q.inject&&!quench?.3:0});
  };
  private move=(e:PointerEvent)=>{
    const q=this.host.pointerSettings(),old=this.contacts.get(e.pointerId);
    if(!this.allowed(e,q)||!(old?q.drag:q.hover))return;
    const [x,y]=this.locate(e);
    const hit=this.host.hitTest(x,y), previous=old?this.host.hitTest(old.x,old.y):undefined;
    this.contacts.set(e.pointerId,{x,y,at:e.timeStamp});
    if(!old&&!e.buttons)this.contacts.delete(e.pointerId);
    if(!hit)return;
    const [u,v]=hit.local;
    if(hit.object.kind==='solid'){if(q.pulse)hit.object.pulse(u,v,q.strength*(old?.72:.16));return;}
    const duration=Math.max(.012,(e.timeStamp-(old?.at??e.timeStamp))/1000);
    const a=previous?.object.id===hit.object.id?previous.local:[u-(old?x-old.x:0),v-(old?y-old.y:0)];
    let dx=u-a[0],dy=v-a[1];
    if(q.velocity){dx/=duration*5;dy/=duration*5;}
    else {const distance=Math.max(.018,Math.hypot(dx,dy));dx=dx/distance*.35;dy=dy/distance*.35;}
    const multiplier=q.strength*(old ? Math.min(1,.95/Math.max(.001,Math.hypot(dx,dy))) : .22);
    hit.object.impulse({x:u,y:v,radius:q.radius,force:[dx*multiplier,dy*multiplier],
      wave:old?.10*multiplier:.024*multiplier,emission:q.quench&&e.shiftKey?-.12*multiplier:0});
  };
  private up=(e:PointerEvent)=>{this.contacts.delete(e.pointerId);};
  dispose(){
    this.canvas.removeEventListener('pointerdown',this.down);
    this.canvas.removeEventListener('pointermove',this.move);
    this.canvas.removeEventListener('pointerup',this.up);
    this.canvas.removeEventListener('pointercancel',this.up);
    this.canvas.removeEventListener('lostpointercapture',this.up);
    this.contacts.clear();
  }
}

