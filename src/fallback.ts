import { clamp,objectPixelSize,rgb } from './config.js';
import type { Quality,SceneConfig,Vec3 } from './config.js';
import type { FluidState,LiquidImpulse } from './fluid.js';
import type { ShapeField } from './shape.js';
import type { Backend,DrawItem,RenderResource } from './renderer.js';
import { sampleIllumination } from './lighting.js';
import type { LightSample } from './lighting.js';

class CPUResource implements RenderResource {
  canvas=document.createElement('canvas');
  ctx=this.canvas.getContext('2d')!;
  changes:Float32Array;
  pending:LiquidImpulse[]=[];
  get stateSize(){return this.state?.size??0;}
  constructor(readonly field:ShapeField,public state?:FluidState) {
    this.changes=new Float32Array(state?.flow.length??0);
    this.canvas.width=this.canvas.height=state?.size??field.size;
  }
  snapshot(){
    const s=this.state;if(s)return {size:s.size,flow:s.flow.slice(),dye:s.dye.slice()};
  }
  replace(state:FluidState){this.state=state;}
  impulse(impulse:LiquidImpulse){if(this.pending.length<48)this.pending.push(impulse);}
  dispose(){this.canvas.width=this.canvas.height=1;this.state=undefined;this.pending=[];}
}

export class FallbackRenderer implements Backend {
  readonly kind='canvas2d';
  readonly bytes=0;
  passes=0;
  private ctx:CanvasRenderingContext2D;
  constructor(private canvas:HTMLCanvasElement){
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D context unavailable');this.ctx=ctx;
  }
  alloc(field:ShapeField,state?:FluidState){return new CPUResource(field,state);}
  simulate(item:DrawItem,dt:number,_clock:number,gravity:Vec3,q:Quality){
    const r=item.resource as CPUResource,s=r.state;if(!s)return;
    const n=s.size,f=s.flow,c=s.dye,p=item.config.physics,m=item.config.material;
    dt*=p.speed;
    if(dt<=0)return;
    const impulses=r.pending.splice(0,12),change=r.changes;
    const massDiff=new Float32Array(c.length);
    const inside=(x:number,y:number)=>r.field.inside[Math.floor((y+.5)*r.field.size/n)*r.field.size+Math.floor((x+.5)*r.field.size/n)]>0;
    const damping=Math.exp(-dt*(p.drag+1+(1-p.inertia)*5+p.viscosity));
    const pressure=(.18+.48*Math.abs(gravity[2]))*p.pressure;
    const iterations=Math.min(3,q.iterations);
    for(let step=0;step<iterations;step++){
      change.fill(0);massDiff.fill(0);
      const time=dt/iterations;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        if(!inside(x,y))continue;
        const i=(y*n+x)*4,h=f[i];
        let ax=gravity[0]*p.gravity/p.density,ay=gravity[1]*p.gravity/p.density;
        for(const impulse of impulses){
          const dx=(x+.5)/n-impulse.x,dy=(y+.5)/n-impulse.y,r2=impulse.radius**2;
          const weight=Math.exp(-(dx*dx+dy*dy)/r2);
          ax+=weight*((impulse.force?.[0]??0)+dx*(impulse.wave??0)*12)*p.force*12;
          ay+=weight*((impulse.force?.[1]??0)+dy*(impulse.wave??0)*12)*p.force*12;
          const amount=[impulse.primary??0,impulse.secondary??0,impulse.emission??0,impulse.suspension??0];
          for(let k=0;k<4;k++)c[i+k]=Math.max(0,c[i+k]+amount[k]*h*weight/iterations);
        }
        f[i+1]=clamp((f[i+1]+ax*h*time*.45)*damping,-h*.5,h*.5);
        f[i+2]=clamp((f[i+2]+ay*h*time*.45)*damping,-h*.5,h*.5);
        for(let axis=0;axis<2;axis++){
          const tx=x+(axis===0?1:0),ty=y+(axis===1?1:0),k=axis+1;
          if(tx>=n||ty>=n||!inside(tx,ty)){f[i+k]=Math.min(0,f[i+k]);continue;}
          const j=(ty*n+tx)*4,h2=f[j];
          const drive=(h-h2)*(pressure+p.tension*.08);
          const volume=clamp((.5*(f[i+k]+f[j+k])+drive)*time*n*.32,-h2*.18,h*.18);
          change[i]-=volume;change[j]+=volume;
          change[i+k]+=drive*h*time;change[j+k]+=drive*h2*time;
          for(let channel=0;channel<4;channel++){
            const di=c[i+channel]/Math.max(h,.006),dj=c[j+channel]/Math.max(h2,.006);
            const cargo=volume*(volume>=0?di:dj)+(di-dj)*Math.min(h,h2)*p.diffusion*p.miscibility*time*.35;
            massDiff[i+channel]-=cargo;massDiff[j+channel]+=cargo;
          }
        }
        if(x===0||!inside(x-1,y))f[i+1]=Math.max(0,f[i+1]);
        if(y===0||!inside(x,y-1))f[i+2]=Math.max(0,f[i+2]);
      }
      for(let i=0;i<f.length;i+=4){
        f[i]=Math.max(0,f[i]+change[i]);
        f[i+1]+=change[i+1];f[i+2]+=change[i+2];
        for(let j=0;j<4;j++)c[i+j]=Math.max(0,c[i+j]+massDiff[i+j]);
        const reaction=Math.min(c[i],c[i+1])*(1-Math.exp(-m.reaction*time))*p.miscibility;
        c[i]-=reaction;c[i+1]-=reaction;c[i+2]=(c[i+2]+reaction*3)*Math.exp(-time*m.decay);
      }
    }
  }
  render(items:DrawItem[],scene:SceneConfig,lights:LightSample[],width:number,height:number,scale:number,clock:number){
    const canvas=this.canvas,ctx=this.ctx;
    this.passes=0;
    const unit=Math.min(scale,1,Math.sqrt(scene.quality.maxPixels/(width*height)));
    const w=Math.max(1,Math.round(width*unit)),h=Math.max(1,Math.round(height*unit));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.setTransform(w,0,0,h,0,0);ctx.clearRect(0,0,1,1);
    if(scene.background){ctx.fillStyle=scene.background;ctx.fillRect(0,0,1,1);}
    const l=scene.lighting;
    for(const s of scene.surfaces) {
      const illumination=sampleIllumination(lights,s.x,s.y,width/height);
      const color=rgb(s.color,false).map((v,i)=>Math.round(v*255*(.65+l.ambient)+Math.min(100,illumination[i]*58)));
      ctx.fillStyle=`rgba(${color.join(',')},${1-s.transmission*.8})`;
      if(s.ellipse){ctx.beginPath();ctx.ellipse(s.x,s.y,s.width/2,s.height/2,0,0,Math.PI*2);ctx.fill();}
      else ctx.fillRect(s.x-s.width/2,s.y-s.height/2,s.width,s.height);
    }
    for(const item of items){
      const o=item.config,m=o.material,r=item.resource as CPUResource,f=r.field,s=r.state,n=r.canvas.width;
      const [specimenWidth,specimenHeight]=objectPixelSize(o,width,height);
      const plate=r.ctx.createImageData(n,n),base=rgb(m.color,false),hot=rgb(m.secondary,false),light=l.brightness*l.exposure;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=(y*n+x)*4,b=(Math.floor((y+.5)*f.size/n)*f.size+Math.floor((x+.5)*f.size/n))*4;
        const d=((f.data[b]*256+f.data[b+1])/65535-.5)*.5;
        let intensity=0,mix=0;
        if(s){
          const h=s.flow[i],fd=Math.max(h,.02),v=Math.hypot(s.flow[i+1],s.flow[i+2])/fd;
          const a=s.dye[i]/fd,c=s.dye[i+1]/fd,reaction=s.dye[i+2]/fd;
          mix=m.mode==='solute'?c/(a+c+.01):Math.min(1,reaction*1.55);
          const modes={whole:.15+a+c,solute:(a+c)*.55,reaction:reaction*1.63+.04,motion:v*(a+c+reaction)*12*m.motionGlow,particles:s.dye[i+3]/fd*.16};
          intensity=h*m.depth*m.concentration*modes[m.mode]*6*item.power;
          intensity+=Math.exp(-Math.abs(d)*260)*m.rim*.25;
        }else{
          const position=f.data[b+2]/255,phase=((position-clock*m.pulseSpeed)%1+1)%1;
          const pulse=Math.exp(-(Math.min(phase,1-phase)**2)*92)*m.pulse;
          intensity=(Math.exp(-Math.abs(d)*Math.min(specimenWidth,specimenHeight)/m.width)+Math.max(0,Math.sign(d))*m.interior*.35)*(1+pulse)*item.power;
          mix=position*.7;
        }
        intensity=clamp(intensity*m.emission*light,0,2.4);
        for(let j=0;j<3;j++)plate.data[i+j]=255*(base[j]+(hot[j]-base[j])*mix)*(.65+.25*intensity);
        plate.data[i+3]=255*clamp(intensity*m.opacity,0,1);
      }
      r.ctx.putImageData(plate,0,0);
      ctx.setTransform(w/width,0,0,h/height,o.x*w,o.y*h);
      ctx.rotate(o.rotation*Math.PI/180);
      if(l.bloom>0){ctx.shadowColor=m.color;ctx.shadowBlur=10*l.radius;ctx.globalAlpha=Math.min(1,.7+l.bloom*.4);}
      ctx.drawImage(r.canvas,-specimenWidth/2,-specimenHeight/2,specimenWidth,specimenHeight);
      ctx.globalAlpha=1;ctx.shadowBlur=0;this.passes++;
    }
  }
  dispose(){this.ctx.setTransform(1,0,0,1,0,0);this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);}
}

