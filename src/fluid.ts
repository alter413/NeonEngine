import { clamp } from './config.js';
import type { ObjectConfig, Vec2, Vec3 } from './config.js';
import { Program, Target } from './gl.js';
import { fluidStepGL } from './fluid-shader.js';
import type { ShapeField } from './shape.js';

export interface LiquidImpulse {
  x:number; y:number; radius:number;
  force?:Vec2; wave?:number; primary?:number; secondary?:number; emission?:number; suspension?:number;
}
export interface FluidState {
  size:number;
  flow:Float32Array;
  dye:Float32Array;
}
const totals=(data:Float32Array,channel:number)=>{
  let sum=0;
  for(let i=channel;i<data.length;i+=4) sum+=data[i];
  return sum;
};
export function fluidDiagnostics(state:FluidState) {
  let finite = true, min=Infinity, max=0, kinetic=0;
  for(let i=0;i<state.flow.length;i+=4){
    const h=state.flow[i],q=state.flow[i+1],r=state.flow[i+2];
    finite&&=Number.isFinite(h)&&Number.isFinite(q)&&Number.isFinite(r)&&Number.isFinite(state.flow[i+3]);
    min=Math.min(min,h);max=Math.max(max,h);kinetic+=(q*q+r*r)/Math.max(h,.006);
    for(let j=0;j<4;j++) finite&&=Number.isFinite(state.dye[i+j]);
  }
  const area=state.size**2;
  return {finite,min,max,kinetic:kinetic/(2*area),volume:totals(state.flow,0)/area,
    solute: [totals(state.dye,0)/area,totals(state.dye,1)/area],reaction:totals(state.dye,2)/area};
}
export function randomSeed(seed:number) {
  let n=seed>>>0;
  return () => {
    n=(n+0x9e3779b9)>>>0;
    let x=n;
    x=Math.imul(x^(x>>>16),0x21f0aaad);
    x=Math.imul(x^(x>>>15),0x735a2d97);
    return ((x^(x>>>15))>>>0)/4294967296;
  };
}
function inside(field:ShapeField,n:number,x:number,y:number) {
  if(x<0||y<0||x>=n||y>=n) return false;
  return field.inside[Math.floor((y+.5)*field.size/n)*field.size+Math.floor((x+.5)*field.size/n)]>0;
}
function smoothNoise(x:number,y:number,grid:Float32Array) {
  const n=32,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
  const u=a*a*(3-2*a),v=b*b*(3-2*b);
  const at=(p:number,q:number)=>grid[((p%n+n)%n)+((q%n+n)%n)*n];
  return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
}
export function seedFluid(n:number,field:ShapeField,object:ObjectConfig): FluidState {
  const flow=new Float32Array(n*n*4),dye=new Float32Array(flow.length),rng=randomSeed(object.seed);
  const noise=Float32Array.from({length:1024},rng),m=object.material;
  const fill=m.fill*.185;
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    if(!inside(field,n,x,y)) continue;
    const i=(y*n+x)*4,u=(x+.5)/n-.5,v=(y+.5)/n-.5;
    const r=Math.hypot(u,v), a=Math.atan2(v,u);
    const low=smoothNoise(u*6+9,v*6+9,noise),med=smoothNoise(u*13+3,v*13+3,noise);
    const fine=smoothNoise(u*31+13,v*31+13,noise), warp=(low-.5)*.8+(med-.5)*.17;
    const d1=Math.hypot(u+.095+warp*.13,v-.034-warp*.19);
    const d2=Math.hypot(u-.15-warp*.20,v+.15+warp*.08);
    const spiral=r-(.23+.065*Math.sin(a+warp*2.3)+.037*Math.sin(a*2.8-r*18+warp));
    const swept=Math.exp(-spiral*spiral/(.003+low*.005))*(.32+.68*(Math.cos(a+.65)+1)/2);
    const branch=Math.exp(-(((r-.32-.05*Math.cos(a*1.8-2))*14)**2))*(.42+.58*med);
    const hollow=1-Math.exp(-((u+.05)**2+(v-.013)**2)*83);
    const depth=fill*(1+(low-.5)*.26+(med-.5)*.07);
    flow[i]=depth;
    const turn=(.23+.26*low)*Math.exp(-r*r*3.7)*object.physics.inertia;
    flow[i+1]=-v*turn*depth;flow[i+2]=u*turn*depth;
    const imm=object.physics.miscibility;
    const phase=u+warp*.28+Math.sin(v*13)*.045;
    const phaseA=clamp(.5-phase*44,0,1),phaseB=1-phaseA;
    dye[i]=depth*(.08+.39*Math.exp(-d1*d1*22)+.38*swept*low)*(imm+(1-imm)*phaseA*1.6);
    dye[i+1]=depth*(.06+.47*Math.exp(-d2*d2*27)+.14*branch)*(imm+(1-imm)*phaseB*1.6);
    let reaction = (.009+.72*swept*(low*.53+med*.32+fine*.15)+.15*branch+Math.exp(-d2*d2*48)*.24)*hollow;
    let grain=(.14+.72*med*low)*hollow;
    switch(m.distribution){
      case 'interface': {
        const locus=u-.085+v*.31+(low-.53)*.21+(med-.46)*.06;
        const segment=Math.exp(-((v+.04)*(v+.04))*22);
        const interfaceLight=Math.exp(-locus*locus*630)*segment;
        const front=clamp(.5+locus*14,0,1);
        dye[i]=depth*(.025+front*.83*segment);
        dye[i+1]=depth*(.025+(1-front)*.56*segment);
        reaction=.004+interfaceLight*(.12+med*.47);
        grain=segment*interfaceLight*.55;
        break;
      }
      case 'plumes': {
        const strip=(u+.13+(low-.53)*.30+(fine-.5)*.045);
        const stem=Math.exp(-strip*strip*71)*Math.exp(-((v-.14)*(v-.14))*12);
        const arc=Math.exp(-d2*d2*51)*(.33+.9*med);
        dye[i]=depth*(.02+.18*stem+.8*arc);
        dye[i+1]=depth*(.028+.77*stem+.16*swept);
        reaction=.05+stem*.48+arc*.31;
        grain=(stem+arc)*.26;
        break;
      }
      case 'laminar': {
        const broad=clamp(.49+.71*v+(low-.52)*.36+(med-.5)*.07,0,1);
        dye[i]=depth*(.06+.55*broad);
        dye[i+1]=depth*(.035+.47*(1-broad));
        reaction=(.04+broad*.46)*(.57+.65*med);
        grain=.20*broad;
        break;
      }
      case 'grains': {
        const clusters=clamp((low*med-.15)*3.9,0,1)*clamp((fine-.19)*1.25,0,1);
        grain=.025+clusters*.91;
        dye[i]*=.64;dye[i+1]*=.56;
        reaction*=.35+clusters*.28;
        break;
      }
      case 'cells': {
        const network=1-clamp(Math.abs(med-.52)*4,0,1);
        dye[i]=depth*(.04+network*.42*low);
        dye[i+1]=depth*(.04+.57*(1-network)*med);
        reaction=.015+network*network*(.18+.45*low);
        grain=.07+.65*network*low;
        break;
      }
    }
    dye[i+2]=depth*reaction*(.67+.55*med)*(.19+.81*imm);
    dye[i+3]=depth*grain;
  }
  return {size:n,flow,dye};
}

/** Resamples conserved quantities and deposits clipped cells at the new wall. */
export function remapFluid(previous:FluidState,n:number,field:ShapeField,project=(x:number,y:number):Vec2=>[x,y]): FluidState {
  const flow=new Float32Array(n*n*4),dye=new Float32Array(flow.length);
  if(!field.count) return {size:n,flow,dye};
  const valid=new Int32Array(n*n).fill(-1);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(inside(field,n,x,y)) valid[y*n+x]=y*n+x;
  if(!valid.some(x=>x>=0)) return {size:n,flow,dye};
  for(let pass=0;pass<4;pass++) {
    for(let j=0;j<n*n;j++){
      const i=pass%2 ? n*n-j-1 : j,x=i%n,y=Math.floor(i/n);
      let best=valid[i],distance=best<0?Infinity:(best%n-x)**2+(Math.floor(best/n)-y)**2;
      for(const q of [i-1,i+1,i-n,i+n]) {
        if(q<0||q>=n*n||Math.abs(q%n-x)>1||valid[q]<0) continue;
        const t=valid[q],d=(t%n-x)**2+(Math.floor(t/n)-y)**2;
        if(d<distance) {distance=d;best=t;}
      }
      valid[i]=best;
    }
  }
  // Integrate overlaps of old and new cells in normalized coordinates.
  const old=previous.size, ratio=n/old;
  for(let y=0;y<old;y++) for(let x=0;x<old;x++){
    const i=(y*old+x)*4;
    if(previous.flow[i]<=0) continue;
    const a=project(x/old,y/old),b=project((x+1)/old,(y+1)/old);
    const left=clamp(a[0]*n,0,n-.001),top=clamp(a[1]*n,0,n-.001);
    const right=clamp(b[0]*n,left+.00001,n),bottom=clamp(b[1]*n,top+.00001,n);
    const normalization=ratio*ratio/((right-left)*(bottom-top));
    for(let ty=Math.floor(top);ty<bottom;ty++) for(let tx=Math.floor(left);tx<right;tx++){
      const share=(Math.min(right,tx+1)-Math.max(left,tx))*(Math.min(bottom,ty+1)-Math.max(top,ty))*normalization;
      const k=valid[ty*n+tx]*4;
      for(let j=0;j<4;j++){flow[k+j]+=previous.flow[i+j]*share;dye[k+j]+=previous.dye[i+j]*share;}
    }
  }
  return {size:n,flow,dye};
}

export class FluidGPU {
  private pair:[Target,Target];
  private index=0;
  private impulsePosition=new Float32Array(48);
  private impulseForce=new Float32Array(48);
  private impulseDye=new Float32Array(48);
  pending:LiquidImpulse[]=[];
  get current(){return this.pair[this.index];}
  constructor(readonly gl:WebGL2RenderingContext,private program:Program,readonly size:number,state:FluidState) {
    const front=new Target(gl,size,size,gl.RGBA32F,2);
    try {this.pair=[front,new Target(gl,size,size,gl.RGBA32F,2)];}
    catch (error){front.dispose();throw error;}
    this.write(state);
  }
  write(state:FluidState){
    const gl=this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    [state.flow,state.dye].forEach((data,i)=>{
      gl.bindTexture(gl.TEXTURE_2D,this.current.textures[i]);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,this.size,this.size,gl.RGBA,gl.FLOAT,data);
    });
  }
  read():FluidState {return {size:this.size,flow:this.current.read(0),dye:this.current.read(1)};}
  step(dt:number,time:number,object:ObjectConfig,gravity:Vec3,mask:WebGLTexture,iterations:number) {
    const {gl}=this, p=object.physics,m=object.material;
    const hits=this.pending.splice(0,12);
    const base=dt*p.speed;
    if(base<=0){this.pending.unshift(...hits);return 0;}
    const g=(.10+.56*Math.abs(gravity[2]*p.gravity))*p.pressure;
    const steps=Math.max(iterations,Math.ceil(base*this.size*.43*(.53+Math.sqrt(4*g))/.23));
    const impulses=(data:Float32Array,start:number,values:number[])=>data.set(values,start*4);
    hits.forEach((s,i)=>{
      impulses(this.impulsePosition,i,[s.x,s.y,s.radius,0]);
      impulses(this.impulseForce,i,[(s.force?.[0]??0)*p.force,(s.force?.[1]??0)*p.force,(s.wave??0)*p.force,0]);
      impulses(this.impulseDye,i,[(s.primary??0)/steps,(s.secondary??0)/steps,(s.emission??0)/steps,(s.suspension??0)/steps]);
    });
    gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
    const shader=this.program.use();
    shader.texture('mask',mask,2);
    shader.v3('gravity',gravity[0]*p.gravity,gravity[1]*p.gravity,gravity[2]*p.gravity);
    shader.v4('physicsA',p.viscosity,p.density,p.pressure,p.tension);
    shader.v4('physicsB',p.turbulence,p.diffusion*(.23+m.spread*.86),p.drag,p.inertia);
    shader.v4('physicsC',p.vorticity,p.force,p.segregation,0);
    shader.v4('chemistry',m.reaction,m.feed,p.miscibility,m.decay);
    shader.f('time',time);shader.f('seed',object.seed%65536);
    shader.f('dt',base/steps);shader.f('scale',base/steps*this.size*.43);
    shader.i('hitCount',hits.length);
    if(hits.length){
      shader.array('hitPosition[0]',this.impulsePosition);shader.array('hitForce[0]',this.impulseForce);shader.array('hitDye[0]',this.impulseDye);
    }
    for(let i=0;i<steps;i++){
      const read=this.current;
      this.index=1-this.index;
      this.current.bind();
      shader.texture('flow',read.textures[0],0);shader.texture('dye',read.textures[1],1);shader.draw();
    }
    return steps;
  }
  dispose(){this.pair.forEach(t=>t.dispose());}
  static program(gl:WebGL2RenderingContext){return new Program(gl,fluidStepGL);}
}

