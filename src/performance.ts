import type { Quality } from './config.js';
export interface EngineStats {
  fps:number; frameMs:number; cpuMs:number; renderScale:number; backend:'webgl2-hdr'|'canvas2d';
  objects:number; liquidObjects:number; gpuBytes:number; passes:number;
}
export class PerformanceManager {
  private factor=1;
  private window=0;
  private duration=0;
  private slow=0;
  fps=0; frameMs=0; cpuMs=0;
  measure(elapsed:number,cpu:number,q:Quality) {
    this.frameMs=this.frameMs ? this.frameMs*.92+elapsed*.08 : elapsed;
    this.cpuMs=this.cpuMs ? this.cpuMs*.92+cpu*.08 : cpu;
    this.fps=1000/Math.max(1,this.frameMs);
    if(!q.adaptive){this.factor=1;return;}
    this.duration+=elapsed;this.window++;
    if(elapsed>1000/q.maxFPS*1.35)this.slow++;
    if(this.duration<1800)return;
    const slowRatio=this.slow/this.window;
    if(slowRatio>.55)this.factor=Math.max(.56,this.factor-.14);
    else if(slowRatio<.12&&this.cpuMs<1000/q.maxFPS*.46)this.factor=Math.min(1,this.factor+.08);
    this.duration=this.window=this.slow=0;
  }
  render(q:Quality){return q.renderScale*this.factor*(q.economy?.76:1);}
  simulation(q:Quality,count:number){
    const factor=Math.min(1,Math.sqrt(105000/(Math.max(1,count)*q.simulation**2)));
    return Math.max(32,Math.round(q.simulation*factor*(q.economy?.67:1)*(this.factor>.7?1:.75)/8)*8);
  }
  fpsLimit(q:Quality){return q.economy?Math.min(q.maxFPS,30):q.maxFPS;}
}
