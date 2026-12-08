import { Program,Target,glHeader,noiseGL } from './gl.js';
import type { ObjectConfig } from './config.js';
import { objectPixelSize,rgb } from './config.js';
const update=glHeader+`
uniform sampler2D positions, flow, mask;
uniform float dt, seed, clock;
${noiseGL}
void main(){
  vec4 old=texture(positions,uv);
  vec2 p=old.xy;
  float age=old.z-dt*mix(.14,.55,old.w);
  if(age<=0.||texture(mask,p).a<.52){
    vec2 code=uv*1009.+seed+clock*vec2(23.,31.);
    p=vec2(hash(code),hash(code.yx+7.5))*.93+.035;
    age=texture(mask,p).a>.52?1.:0.;
    frag=vec4(p,age,hash(code-9.));
    return;
  }
  vec4 f=smoothTex(flow,p);
  vec2 v=f.yz/max(.014,f.x);
  vec2 q=p+dt*.43*(v+vec2(.005,-.014)*old.w);
  if(texture(mask,q).a>.54)p=q;
  frag=vec4(p,age,old.w);
}`;
const vertex=`#version 300 es
precision highp float;
uniform sampler2D positions,chemicals,mask;
uniform bool liquid;
uniform float clock,radius,angle,seed;
uniform vec2 center,size,viewport,bufferSize;
out vec3 signal;
${noiseGL}
void main(){
  int id=gl_VertexID;
  vec2 code=vec2(float(id)+seed,1.24);
  float k=hash(code),j=hash(code+11.7);
  vec4 state=texelFetch(positions,ivec2(id%64,id/64),0);
  vec2 p=state.xy;
  float life=smoothstep(0.,.20,state.z)*(1.-smoothstep(.76,1.01,state.z));
  float power=k;
  if(!liquid){
    float phase=fract(clock*(.3+j*.9)+k);
    float a=6.283185*k;
    vec2 unit=vec2(cos(a),sin(a));
    float low=0.,high=.50;
    for(int i=0;i<7;i++){
      float mid=(low+high)*.5;
      if(texture(mask,.5+unit*mid).a>.50) low=mid; else high=mid;
    }
    p=.5+unit*(low+phase*(.025+j*.16))+vec2(.018,-.042)*phase*phase;
    life=smoothstep(0.,.15,phase)*pow(1.-phase,2.);
  }else{
    vec4 dye=smoothTex(chemicals,p);
    power=smoothstep(.009,.17,dye.w+dye.z*.55)*mix(.65,1.45,state.w);
    power*=1.+1.2*exp(-dye.z*27.);
    life*=texture(mask,p).a;
  }
  float c=cos(angle),s=sin(angle);
  vec2 q=(p-.5)*size;
  vec2 onScreen=center+vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  gl_Position=vec4(onScreen/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=clamp(radius*(1.+j*3.5)*bufferSize.y/viewport.y,1.,26.);
  signal=vec3(life,power,j);
}`;
const point=`#version 300 es
precision highp float;
in vec3 signal;
uniform vec3 primary,secondary;
uniform float intensity;
out vec4 frag;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float w=exp(-d*d*5.)*(1.-smoothstep(.7,1.,d))*signal.x*signal.y;
  frag=vec4(mix(primary,secondary,signal.z*.75)*w*intensity,w*.38);
}`;
export class ParticlePrograms {
  readonly update:Program;
  readonly paint:Program;
  constructor(gl:WebGL2RenderingContext){this.update=new Program(gl,update);this.paint=new Program(gl,point,vertex);}
  dispose(){this.update.dispose();this.paint.dispose();}
}
export class Particles {
  private pair:[Target,Target];
  private index=0;
  constructor(gl:WebGL2RenderingContext,private programs:ParticlePrograms,readonly capacity:number) {
    const rows=Math.max(1,Math.ceil(capacity/64));
    this.pair=[new Target(gl,64,rows,gl.RGBA32F),new Target(gl,64,rows,gl.RGBA32F)];
    const state=this.pair[0];state.bind();gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));
  }
  step(flow:WebGLTexture,mask:WebGLTexture,dt:number,clock:number,seed:number){
    const from=this.pair[this.index];this.index=1-this.index;
    this.pair[this.index].bind();
    const p=this.programs.update.use();
    p.texture('positions',from.textures[0],0);p.texture('flow',flow,1);p.texture('mask',mask,2);
    p.f('dt',dt);p.f('clock',clock);p.f('seed',seed%100000);
    p.draw();
  }
  dispose(){this.pair.forEach(t=>t.dispose());}
  get position(){return this.pair[this.index].textures[0];}
}
export function paintParticles(p:Program,object:ObjectConfig,o:{
  target:Target;mask:WebGLTexture;dye:WebGLTexture;positions:WebGLTexture;
  count:number;clock:number;width:number;height:number;intensity:number;
}){
  if(!o.count)return;
  p.use();p.texture('positions',o.positions,0);p.texture('chemicals',o.dye,1);p.texture('mask',o.mask,2);
  p.i('liquid',Number(object.kind==='liquid'));p.f('clock',o.clock);p.f('angle',object.rotation*Math.PI/180);
  p.f('seed',object.seed%100000);p.f('radius',object.material.particleSize);
  p.v2('viewport',o.width,o.height);p.v2('bufferSize',o.target.width,o.target.height);
  p.v2('center',object.x*o.width,object.y*o.height);p.v2('size',...objectPixelSize(object,o.width,o.height));
  p.v3('primary',...rgb(object.material.color));p.v3('secondary',...rgb(object.material.secondary));
  p.f('intensity',o.intensity);
  p.gl.drawArrays(p.gl.POINTS,0,o.count);
}
