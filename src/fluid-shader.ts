import { noiseGL } from './gl.js';

export const fluidStepGL=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
layout(location=0) out vec4 nextFlow;
layout(location=1) out vec4 nextDye;
uniform sampler2D flow,dye,mask;
uniform vec3 gravity;
uniform vec4 physicsA,physicsB,physicsC,chemistry;
uniform float time,dt,scale,seed;
uniform int hitCount;
uniform vec4 hitPosition[12],hitForce[12],hitDye[12];
${noiseGL}
bool openCell(ivec2 p,ivec2 n) {
  return all(greaterThanEqual(p,ivec2(0))) && all(lessThan(p,n))
    && texelFetch(mask,ivec2((vec2(p)+.5)/vec2(n)*vec2(textureSize(mask,0))),0).a>=.50196;
}
vec2 vel(vec4 s){return s.yz/max(s.x,.006);}
vec3 flux(vec4 s,vec2 d,float g){
  float u=dot(vel(s),d);
  return s.xyz*u+vec3(0.,d*(.5*g*s.x*s.x));
}
vec3 face(vec4 a,vec4 b,vec2 d,float g){
  float signal=max(abs(dot(vel(a),d))+sqrt(g*a.x),abs(dot(vel(b),d))+sqrt(g*b.x));
  return .5*(flux(a,d,g)+flux(b,d,g)-signal*(b.xyz-a.xyz));
}
vec4 chemicalFlux(vec4 a,vec4 b,float ah,float bh,float fluxH,float liquidDiff,float immiscible){
  vec4 ca=a/max(ah,.006),cb=b/max(bh,.006);
  vec4 jump=(cb-ca)*min(ah,bh);
  vec2 fa=ca.xy/(.015+ca.x+ca.y),fb=cb.xy/(.015+cb.x+cb.y);
  float separation=clamp(((fa.x-fa.y)+(fb.x-fb.y))*.5,-1.,1.);
  vec2 sharpen=vec2(-1,1)*separation*min(min(a.x+b.x,a.y+b.y),.1)*immiscible;
  return fluxH*(fluxH>=0.?ca:cb)-jump*liquidDiff+vec4(sharpen,0,0)*.05;
}
float potential(vec2 p){
  vec2 k=p*4.6+vec2(seed*.015,seed*.031);
  return noise(k+vec2(time*.31,-time*.26))+.28*noise(k*2.7+vec2(-time*.39,time*.21))+.102*noise(k*5.2+vec2(time*.51,time*.41));
}
void main() {
  ivec2 p=ivec2(gl_FragCoord.xy),n=textureSize(flow,0);
  if(!openCell(p,n)){nextFlow=vec4(0);nextDye=vec4(0);return;}
  vec4 a=texelFetch(flow,p,0), pigment=texelFetch(dye,p,0);
  vec3 transport=vec3(0);
  vec4 mixFlux=vec4(0);
  vec4 h=vec4(a.x),curlField=vec4(a.w);
  vec2 smoothing=vec2(0);
  float g=(.10+.56*abs(gravity.z))*physicsA.z;
  for(int side=0;side<4;side++){
    ivec2 delta= side==0?ivec2(-1,0):side==1?ivec2(1,0):side==2?ivec2(0,-1):ivec2(0,1);
    vec2 d=vec2(delta);
    ivec2 q=p+delta;
    bool wet=openCell(q,n);
    vec4 b=wet?texelFetch(flow,q,0):vec4(a.x,a.yz-2.*d*dot(a.yz,d),a.w);
    vec3 f=face(a,b,d,g);
    transport+=f;
    if(wet) {
      vec4 c=texelFetch(dye,q,0);
      mixFlux+=chemicalFlux(pigment,c,a.x,b.x,f.x,.012*physicsB.y*chemistry.z,1.-chemistry.z);
      h[side]=b.x;
      smoothing+=vel(b)-vel(a);
      curlField[side]=b.w;
    } else {
      smoothing-=.42*vel(a);
    }
  }
  vec3 s=a.xyz-transport*scale;
  vec4 c=max(vec4(0),pigment-mixFlux*scale);
  vec2 accel=gravity.xy*(.42/physicsA.y);
  float layering=(c.x-c.y)/(c.x+c.y+.05);
  accel+=gravity.xy*layering*physicsC.z*.36;
  vec2 gradient=vec2(h.y-h.x,h.w-h.z);
  float capillary=clamp((abs(gradient.x)+abs(gradient.y))*12.,0.,1.);
  accel-=gradient*physicsA.w*(3.+capillary*12.);
  vec2 turbulence=vec2(potential(uv+vec2(0,.012))-potential(uv-vec2(0,.012)),
                      potential(uv-vec2(.012,0))-potential(uv+vec2(.012,0)));
  vec2 eta=vec2(abs(curlField.y)-abs(curlField.x),abs(curlField.w)-abs(curlField.z));
  accel+=physicsB.x*turbulence*2.4+vec2(eta.y,-eta.x)*a.w*physicsC.x*.44/(length(eta)+.018);
  float curl=(curlField.y+curlField.x+curlField.w+curlField.z)*.11;
  vec2 center=vel(a);
  for(int j=0;j<4;j++){
    ivec2 delta=j==0?ivec2(-1,0):j==1?ivec2(1,0):j==2?ivec2(0,-1):ivec2(0,1);
    ivec2 q=p+delta;
    vec2 b=openCell(q,n)?vel(texelFetch(flow,q,0)):vec2(0);
    curl+=dot(b-center,vec2(-delta.y,delta.x))*.36;
  }
  for(int i=0;i<12;i++){
    if(i>=hitCount) break;
    vec2 d=uv-hitPosition[i].xy;
    float r=max(hitPosition[i].z,.015);
    float bell=exp(-dot(d,d)/(r*r));
    float wave=exp(-dot(d,d)/(r*r*1.7))-bell*.8;
    accel+=(hitForce[i].xy*bell+d/r*hitForce[i].z*wave)*16.;
    c=max(vec4(0),c+hitDye[i]*bell*s.x);
  }
  vec2 velocity=s.yz/max(s.x,.006);
  velocity+=dt*(accel+smoothing*physicsA.x*19.);
  velocity*=exp(-dt*(physicsB.z+(1.-physicsB.w)*6.));
  velocity*=min(1.,.51/max(length(velocity),.001));
  float fresh = chemistry.y*dt*.019;
  vec2 sourceA=uv-vec2(.69,.47),sourceB=uv-vec2(.49,.56);
  c.xy+=fresh*s.x*vec2(exp(-dot(sourceA,sourceA)*23.),exp(-dot(sourceB,sourceB)*22.));
  float react=min(c.x,c.y) * (1.-exp(-chemistry.x*dt))*chemistry.z;
  c.xy-=react;
  c.z=(c.z+react*3.1)*exp(-dt*chemistry.w);
  c.w*=exp(-dt*chemistry.w*.22);
  nextFlow=vec4(max(0.,s.x),s.x>.002?velocity*s.x:vec2(0),clamp(curl,-1.,1.));
  nextDye=max(vec4(0),c);
}`;

