import { rgb } from './config.js';
import type { Lighting,ObjectConfig,Vec3 } from './config.js';

export interface LightSample {id?:string;x:number;y:number;range:number;softness:number;rgb:Vec3;intensity:number}
export function temperatureColor(k:number):Vec3 {
  const color=(x:number):Vec3=>{
    const t=x/100;
    return [
      t<66?1:Math.min(1,1.292936*(t-60)**-.1332048),
      Math.min(1,t<66?.39008*Math.log(t)-.631841:1.129891*(t-60)**-.075515),
      t>=66?1:t<=19?0:Math.min(1,.5432068*Math.log(t-10)-1.196254),
    ];
  };
  const neutral=color(6500);
  return color(k).map((v,i)=>Math.pow(Math.max(.02,v/neutral[i]),1.45)) as unknown as Vec3;
}
export function objectLights(objects:readonly {config:ObjectConfig;power:number}[],settings:Lighting):LightSample[] {
  const temp=temperatureColor(settings.temperature);
  return objects.filter(o=>o.config.visible&&o.power>0).map(({config:o,power})=>{
    const a=rgb(o.material.color),b=rgb(o.material.secondary);
    const color=a.map((v,i)=>(v*.72+b[i]*.28)*temp[i]) as unknown as Vec3;
    return {id:o.id,x:o.x,y:o.y,range:settings.range*(.82+Math.sqrt(o.width*o.height)*.48),softness:settings.softness,
      rgb:color,intensity:power*settings.brightness*settings.influence*settings.outer*(o.kind==='solid'?1.5:2.05)};
  }).sort((a,b)=>b.intensity-a.intensity).slice(0,16);
}
export function sampleIllumination(lights:readonly LightSample[],x:number,y:number,aspect=1):Vec3 {
  const light=[0,0,0];
  for(const s of lights){
    const d=Math.hypot((s.x-x)*aspect,s.y-y);
    const intensity=Math.max(0,1-d/s.range)**(1+s.softness)*s.intensity/(1+d*d*55);
    for(let i=0;i<3;i++)light[i]+=s.rgb[i]*intensity;
  }
  return light as unknown as Vec3;
}
