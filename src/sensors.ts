import { bounded, vector } from './config.js';
import type { Vec2,Vec3 } from './config.js';

const rad=Math.PI/180;
export interface Orientation { alpha:number; beta:number; gamma:number }
export interface SensorSettings {
  orientation:boolean;motion:boolean;smoothing:number;sensitivity:number;
  inertia:number;shake:number;invertX:boolean;invertY:boolean;invertZ:boolean;
}
export interface SensorSample {
  angles:Orientation;gravity:Vec3;acceleration:Vec3;angular:Vec3;
  shake:number;horizontal:boolean;vertical:boolean;source:'none'|'device'|'emulator';
}
export const sensorDefaults:SensorSettings={
  orientation:true,motion:true,smoothing:.16,sensitivity:1,inertia:.75,shake:.85,invertX:false,invertY:false,invertZ:false,
};
export function screenVector(x:number,y:number,angle=0):Vec2 {
  const s=Math.sin(angle*rad),c=Math.cos(angle*rad);
  return [x*c+y*s,-x*s+y*c];
}
/** Device axes are converted to x right, y down, z into the container. */
export function orientationGravity(angles:Orientation,screenAngle=0):Vec3 {
  const b=angles.beta*rad,g=angles.gamma*rad;
  return [...screenVector(Math.cos(b)*Math.sin(g),Math.sin(b),screenAngle),Math.cos(b)*Math.cos(g)];
}
const blank=():SensorSample=>({angles:{alpha:0,beta:0,gamma:0},gravity:[0,0,1],acceleration:[0,0,0],angular:[0,0,0],shake:0,horizontal:true,vertical:false,source:'none'});
type SensorStatus='off'|'awaiting-data'|'active'|'denied'|'unavailable'|'emulated';
type PermissionAPI={requestPermission?:()=>Promise<string>};

export class SensorEngine extends EventTarget {
  settings:SensorSettings={...sensorDefaults};
  sample:SensorSample=blank();
  status:SensorStatus='off';
  private nominal:Vec3=[0,0,1];
  private angles:Orientation={alpha:0,beta:0,gamma:0};
  private rawAcceleration:Vec3=[0,0,0];
  private rawAngular:Vec3=[0,0,0];
  private orientationAvailable=false;
  private rawMotionGravity:Vec3=[0,0,1];
  private angle=0;
  private motionTime=-Infinity;
  private source:SensorSample['source']='none';
  private listening=false;
  configure(input:Partial<SensorSettings>){
    const s={...this.settings};
    for(const k of ['orientation','motion','invertX','invertY','invertZ'] as const) if(typeof input[k]==='boolean') s[k]=input[k];
    for(const k of ['smoothing','sensitivity','inertia','shake'] as const) s[k]=bounded(input[k],s[k],0,k==='smoothing'?1:4);
    this.settings=s;
  }
  calibrate(){
    this.nominal=this.currentGravity();
    this.sample={...this.sample,gravity:[0,0,1]};
  }
  clearCalibration(){this.nominal=[0,0,1];}
  private currentGravity() {
    return this.orientationAvailable?orientationGravity(this.angles):this.rawMotionGravity;
  }
  private readAngle = () => {
    this.angle=window.screen.orientation?.angle ?? (window as Window&{orientation?:number}).orientation ?? 0;
  };
  private orientationListener=(e:DeviceOrientationEvent)=>{
    if(e.beta===null||e.gamma===null)return;
    const a=bounded(e.alpha,0,0,360),b=bounded(e.beta,0,-180,180),g=bounded(e.gamma,0,-90,90);
    this.angles={alpha:a,beta:b,gamma:g};this.orientationAvailable=true;this.source='device';
  };
  private motionListener=(e:DeviceMotionEvent)=>{
    const g=e.accelerationIncludingGravity;
    if(g && g.x!==null&&g.y!==null&&g.z!==null) this.rawMotionGravity=vector([-g.x/9.81,g.y/9.81,g.z/9.81],[0,0,1],4);
    const a=e.acceleration,r=e.rotationRate;
    const current=this.currentGravity();
    this.rawAcceleration=a&&a.x!==null&&a.y!==null&&a.z!==null ? vector([-a.x/9.81,a.y/9.81,-a.z/9.81],[0,0,0]) :
      [this.rawMotionGravity[0]-current[0],this.rawMotionGravity[1]-current[1],current[2]-this.rawMotionGravity[2]];
    this.rawAngular = vector([r?.beta,r?.gamma,r?.alpha],[0,0,0],720);
    this.motionTime=performance.now()/1000;
    this.source='device';
  };
  private setStatus(status:SensorStatus){
    if(status===this.status)return;
    this.status=status;
    this.dispatchEvent(new CustomEvent('status',{detail:status}));
  }
  async enable():Promise<SensorStatus>{
    if(this.listening)return this.status;
    if(typeof window==='undefined'||!window.isSecureContext){this.setStatus('unavailable');return this.status;}
    const direction=this.settings.orientation ? window.DeviceOrientationEvent as PermissionAPI|undefined : undefined;
    const motion=this.settings.motion ? window.DeviceMotionEvent as PermissionAPI|undefined : undefined;
    const allowed=(provider:PermissionAPI|undefined)=>provider?.requestPermission
      ? provider.requestPermission().then(r=>r==='granted',()=>false) : Promise.resolve(!!provider);
    const [o,m]=await Promise.all([allowed(direction),allowed(motion)]);
    if(!o&&!m){this.setStatus(direction||motion?'denied':'unavailable');return this.status;}
    this.source='none';this.readAngle();this.listening=true;
    if(o)window.addEventListener('deviceorientation',this.orientationListener);
    if(m)window.addEventListener('devicemotion',this.motionListener);
    window.screen.orientation?.addEventListener('change',this.readAngle);
    window.addEventListener('orientationchange',this.readAngle);
    this.setStatus('awaiting-data');
    return this.status;
  }
  disable(){
    this.source='none';this.sample=blank();this.orientationAvailable=false;
    this.rawAcceleration=[0,0,0];this.rawAngular=[0,0,0];this.rawMotionGravity=[0,0,1];this.motionTime=-Infinity;
    if(this.listening){
      window.removeEventListener('deviceorientation',this.orientationListener);
      window.removeEventListener('devicemotion',this.motionListener);
      window.screen.orientation?.removeEventListener('change',this.readAngle);
      window.removeEventListener('orientationchange',this.readAngle);
    }
    this.listening=false;
    this.setStatus('off');
  }
  emulate(angles:Partial<Orientation>,acceleration?:Vec3,screenAngle=0){
    if(this.listening)this.disable();
    const previous=this.angles;
    this.angles={alpha:bounded(angles.alpha,previous.alpha,-360,360),beta:bounded(angles.beta,previous.beta,-180,180),gamma:bounded(angles.gamma,previous.gamma,-90,90)};
    const rotation=(x:number,y:number)=>((x-y+540)%360-180)*12;
    this.rawAngular=[rotation(this.angles.beta,previous.beta),rotation(this.angles.gamma,previous.gamma),rotation(this.angles.alpha,previous.alpha)];
    this.rawAcceleration=vector(acceleration,[0,0,0]);this.motionTime=performance.now()/1000;
    this.angle=bounded(screenAngle,0,-360,360);this.orientationAvailable=true;this.source='emulator';this.setStatus('emulated');
  }
  update(dt:number,now=performance.now()/1000):SensorSample{
    if(this.source==='none')return this.sample;
    if(this.source==='device')this.setStatus('active');
    const s=this.settings,sg=[s.invertX?-1:1,s.invertY?-1:1,s.invertZ?-1:1];
    const current=this.currentGravity(), g=this.nominal;
    const [tx,ty]=screenVector(current[0]-g[0],current[1]-g[1],this.angle);
    const expired=now-this.motionTime>.22;
    const [ax,ay]=screenVector(this.rawAcceleration[0],this.rawAcceleration[1],this.angle);
    const [wx,wy]=screenVector(this.rawAngular[0],this.rawAngular[1],this.angle);
    const target:Vec3=s.orientation?[tx*s.sensitivity*sg[0],ty*s.sensitivity*sg[1],(1+(current[2]-g[2])*s.sensitivity)*sg[2]]:[0,0,1];
    const accel:Vec3=s.motion&&!expired?[ax,ay,this.rawAcceleration[2]].map((v,i)=>v*s.inertia*sg[i]) as unknown as Vec3:[0,0,0];
    const angular:Vec3=s.motion&&!expired?[wx,wy,this.rawAngular[2]].map((v,i)=>v*sg[i]) as unknown as Vec3:[0,0,0];
    const damping=1-Math.exp(-Math.max(0,dt)/(s.smoothing*.65+.003));
    const lerp=(a:Vec3,b:Vec3)=>a.map((v,i)=>v+(b[i]-v)*damping) as unknown as Vec3;
    const shake=Math.max(0,Math.hypot(...accel)-.28)*s.shake;
    this.sample={angles:{...this.angles},gravity:lerp(this.sample.gravity,target),acceleration:lerp(this.sample.acceleration,accel),
      angular:lerp(this.sample.angular,angular),shake:Math.max(shake,this.sample.shake*Math.exp(-dt*11)),
      horizontal:Math.abs(current[2])>.84,vertical:Math.abs(current[2])<.32,source:this.source};
    return this.sample;
  }
  dispose(){this.disable();}
}
