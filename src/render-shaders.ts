import { glHeader, noiseGL } from './gl.js';
const coordinates=`
uniform vec2 viewport,center,size;
uniform float angle, clock;
vec2 localUV(){
  vec2 p=vec2(uv.x,1.-uv.y)*viewport-center;
  float c=cos(angle),s=sin(angle);
  return vec2(c*p.x+s*p.y,-s*p.x+c*p.y)/size+.5;
}
float distanceToWall(vec4 m){return (dot(m.rg,vec2(65280.,255.))/65535.-.5)*.5;}
vec4 premul(vec3 color,float coverage){return vec4(color*coverage,coverage);}
`;
export const liquidPaint=glHeader+`
uniform sampler2D mask,flow,dye;
uniform vec3 primary,secondary,accent,incoming;
uniform vec4 matA,matB,matC,optics;
uniform float exposureScale,analyticEllipse;
uniform int mode,samples;
${coordinates}
${noiseGL}
void main() {
  vec2 p=localUV();
  if(any(lessThan(p,vec2(-.018)))||any(greaterThan(p,vec2(1.018)))) discard;
  vec4 wall=texture(mask,p);
  float ps=min(size.x,size.y), d=distanceToWall(wall), pixel=1./max(ps,4.);
  if(analyticEllipse>.5)d=.474-length(p-.5);
  float cover=smoothstep(-pixel,pixel,d);
  float rimDistance=abs(d);
  if(d<-.016) discard;
  float wallSide=clamp(.65-dot(normalize(vec2(dFdx(d),dFdy(d))+vec2(.0001)),vec2(-.64,.77))*.45,.09,1.);
  vec4 s=smoothTex(flow,p);
  vec2 speed=s.yz/max(s.x,.006);
  float wind=length(speed);
  float h=s.x;
  vec2 radial=p-.5;
  float pathDepth=clamp(h*7.7,.0,2.4)*matA.w;
  vec3 radiance=vec3(0);
  float transmittance=1.;
  vec3 cold=primary;
  vec3 hot=mix(secondary,vec3(.53,1.,1.2),.17);
  vec4 localDye=smoothTex(dye,p)/max(h,.025);
  float surface=h;
  if(cover>.001&&h>.0001){
    float jitter=.23+.54*noise(p*53.+localDye.xy*12.);
    for(int i=0;i<8;i++){
      if(i>=samples) break;
      float z=(float(i)+jitter)/float(samples);
      vec2 offset=(z-.50)*(radial*(.028+.044*matA.w)+vec2(-.035,.051)+speed*.115);
      vec2 q=p+offset;
      vec4 f=smoothTex(flow,q);
      vec4 c=smoothTex(dye,q)/max(f.x,.025);
      float body=analyticEllipse>.5?(1.-smoothstep(.462,.479,length(q-.5))):texture(mask,q).a;
      float a=c.x,b=c.y,react=c.z;
      float part=c.w;
      vec3 pigment=mix(cold,secondary,smoothstep(.19,.8,b/(.027+a+b)));
      float rolling=1.+matB.x*(noise(q*101.+vec2(a-b,react)*11.)-.5)*.51;
      rolling*=1.+matB.x*(noise(q*38.+vec2(react,b-a)*8.)-.5)*.83;
      float luma=dot(pigment,vec3(.2126,.7152,.0722));
      pigment=max(vec3(0),mix(vec3(luma),pigment,matB.y));
      float ribbon=pow(max(react-.044,0.),2.55)*(.67+wind*matB.w*5.2);
      vec3 light;
      if(mode==0) light=pigment*(a+b)*.54;
      else if(mode==1) light=cold*(.145+.28*(a+b))+hot*ribbon*.47;
      else if(mode==2) light=mix(accent,cold,.55)*part*.033;
      else if(mode==4) light=(pigment*(a+b)*.26+hot*ribbon*.9)*wind*14.*matB.w;
      else light=cold*(.018+react*.48+(a+b)*.052)+hot*ribbon*.60;
      float opacity=(.10+.26*(a+b)+.062*part)*matA.z;
      float segment=pathDepth*body/float(samples);
      float attenuation=exp(-opacity*segment);
      vec3 scattered=mix(cold,hot,min(react*.5,.6))*(.10*optics.y)*react;
      radiance+=transmittance*segment*(light*rolling*(.79+.31*smoothstep(.26,.64,noise(q*17.+vec2(a-b,react)*5.)))+scattered);
      transmittance*=attenuation;
    }
  }
  float crest=length(vec2(dFdx(surface),dFdy(surface)))*ps*smoothstep(.008,.04,d);
  float low=clamp(wind*2.+localDye.z,0.,1.);
  float glowScale=matA.y*matB.z*optics.x*exposureScale;
  vec3 liquid=radiance*glowScale*cover;
  liquid+=mix(cold,hot,.3)*min(crest*.056,1.5)*low*glowScale*matC.y*cover;
  float wetLip=exp(-abs(d-.006)*270.)*(.30+low*.7);
  float seam=exp(-abs(d+.004)*390.)*(.10+.32*wallSide);
  float fall=exp(-rimDistance*120.)*wallSide*.22;
  float glint=pow(max(0.,dot(normalize(radial+vec2(.0001)),normalize(vec2(-.57,-.8)))),17.);
  float rim=(wetLip*.39+seam+fall+glint*seam*.62)*matC.x;
  vec3 rimLight=mix(primary,vec3(.41,.70,.87),optics.z*.65)*rim*(.175+low*.46)*exposureScale;
  rimLight+=mix(primary,secondary,.7)*wetLip*matC.x*low*glowScale*.19+incoming*rim*optics.z*.72;
  liquid+=incoming*(1.-transmittance)*optics.y*.28*cover;
  float alpha=max((1.-transmittance)*cover*matA.x,max(cover*dot(liquid,vec3(.19,.62,.19))*.73,rim*.44));
  frag=vec4((liquid+rimLight)*matA.x,clamp(alpha*matA.x,0.,.95));
}`;
export const solidPaint=glHeader+`
uniform sampler2D mask;
uniform vec3 primary,secondary,accent,incoming;
uniform vec4 matA,matB,matC,matD;
uniform vec4 sections[8],sectionRanges[8], hit;
uniform int sectionsCount;
uniform float tubeStroke,reflectivity,ellipseContour;
${coordinates}
${noiseGL}
float ring(float x,float r){return exp(-abs(x)*r);}
void main(){
  vec2 p=localUV();
  if(any(lessThan(p,vec2(-.14)))||any(greaterThan(p,vec2(1.14)))) discard;
  vec4 m=texture(mask,p);
  float minSize=min(size.x,size.y);
  float d=distanceToWall(m)*minSize;
  float coord=ellipseContour>.5?fract(.5+atan(p.y-.5,p.x-.5)/6.283185):m.b;
  vec2 onCircle=vec2(cos(coord*6.283185),sin(coord*6.283185));
  vec2 contourNoise=tubeStroke>0.?vec2(coord,0.):onCircle*.16;
  vec2 fallback=max(max(-p,p-1.),0.)*size;
  if(length(fallback)>0.) d=-length(vec2(d,length(fallback)));
  float w=max(matA.x,.5);
  float width=w*(1.+matD.y*(noise(contourNoise*12.+vec2(0,5))-.5));
  float d0=tubeStroke>0.?d-tubeStroke*minSize*.42:d;
  // A thin raster stroke has two sides. Its inner region glows as a continuous tube.
  float body=smoothstep(-.8,1.1,d);
  float drift=fract(coord-clock*matB.z+.31);
  float pulseDist=min(drift,1.-drift);
  float energy=1.+matB.y*(exp(-pulseDist*pulseDist*220.)+.31*exp(-abs(pulseDist-.2)*31.));
  float flicker=noise(contourNoise*9.+vec2(floor(clock*29.),0.));
  energy*=mix(1.,.31+.81*pow(flicker,.65),matB.w);
  energy*=1.+matD.y*(noise(contourNoise*17.+vec2(0,3))-.5);
  float directional=.5+.5*cos((coord-matD.x)*6.283185);
  energy*=mix(1.,.34+directional,abs(matD.x));
  float dist=length((p-hit.xy)*vec2(size.x/size.y,1.));
  float response=exp(-abs(dist-hit.w*.39)*19.)*hit.z;
  energy+=response*1.52;
  float phaseTone=tubeStroke>0.?smoothstep(.27,.96,coord):.5-.5*onCircle.x;
  vec3 ink=mix(primary,secondary,phaseTone*(.28+matB.y*.16));
  for(int i=0;i<8;i++){
    if(i>=sectionsCount) break;
    vec2 endpoints=sectionRanges[i].xy;
    float full=step(.999,endpoints.y-endpoints.x);
    float length=fract(endpoints.y-endpoints.x+1.);
    float phase=fract(coord-endpoints.x+1.);
    float blend=max(full,smoothstep(0.,.019,phase)*(1.-smoothstep(max(.001,length-.019),max(.02,length),phase)));
    ink=mix(ink,sections[i].rgb,blend);
    energy*=mix(1.,sections[i].a,blend);
  }
  float warp=(noise(contourNoise*83.+vec2(clock*7.1,clock*10.2))-.5)*width*7.;
  float arcGate=smoothstep(.58,.86,noise(contourNoise*23.+vec2(0,clock*13.)))*matC.x;
  float arc=ring(d+width*2.9+warp,2.5)*arcGate;
  float core=ring(d0,1.63/width)*matA.w;
  float light=ring(d0,.45/width)*matB.x;
  float diffuse=ring(d0,.25/width)*matC.z;
  float internal=body*matC.w*(.44+.56*ring(d0,.036));
  vec3 rgb=(ink*(light*.52+diffuse*.11)+mix(ink,vec3(.81,.9,1.),.67)*core*.72+
             mix(accent,secondary,.52)*arc)*energy*matA.y+primary*internal*.70*matA.y+incoming*body*reflectivity*.12;
  float alpha=(core*.70+light*.37+diffuse*.11+internal*.5+arc*.42)*matA.z+.06*body*reflectivity*length(incoming);
  if(alpha<.00008) discard;
  float falloff=smoothstep(.018,.075,.14-max(max(-p.x,p.x-1.),max(-p.y,p.y-1.)));
  frag=vec4(rgb*matA.z*falloff,clamp(alpha*falloff,0.,.995));
}`;
export const surfacePaint=glHeader+`
uniform vec2 viewport;
uniform vec3 ambient;
uniform vec4 area,surface;
uniform vec4 sources[16],sourceColor[16];
uniform float quality,reflectivity,ellipse,transmissionFactor;
uniform int count;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);
  vec2 d=(p-area.xy)/area.zw;
  float wall=ellipse>.5 ? .5-length(d) : .5-max(abs(d.x),abs(d.y));
  if(wall<-.009||wall>2.) discard;
  float clip=smoothstep(-.003,.003,wall);
  float bevel=smoothstep(.005,.034,wall);
  vec3 light=ambient;
  vec3 base=surface.rgb;
  vec3 reflected=vec3(0);
  for(int i=0;i<16;i++){
    if(i>=count) break;
    vec4 s=sources[i];
    vec2 r=(s.xy-p)*vec2(viewport.x/viewport.y,1.);
    float ds=length(r);
    float fall=pow(max(0.,1.-ds/s.z),1.+s.w)*1./(1.+ds*ds*55.);
    vec3 incoming=sourceColor[i].rgb*sourceColor[i].a*fall;
    light+=incoming;
    vec2 mirror=vec2(r.x*.45,r.y+area.w*.22);
    float focus=max(6.,(26.-quality*2.)*(1.-surface.a*.7));
    reflected+=incoming*exp(-dot(mirror,mirror)*focus)*reflectivity;
  }
  float transmission=1.-clamp(transmissionFactor*.95,0.,.95);
  vec3 shaded=base*(.23+light)*mix(.62,1.,bevel)+reflected;
  frag=vec4(shaded*clip*transmission,clip*transmission);
}`;
export const blurPaint=glHeader+`
uniform sampler2D image;
uniform vec2 direction;
uniform float cut,softness;
vec3 weight(vec2 p){
  vec3 c=texture(image,p).rgb;
  float vmax=max(c.r,max(c.g,c.b));
  float threshold=smoothstep(cut*.45,cut+softness,max(0.,vmax));
  return c*mix(1.,threshold,step(.001,cut));
}
void main(){
  vec3 col=weight(uv)*.227027;
  col+=(weight(uv+direction*1.384615)+weight(uv-direction*1.384615))*.316216;
  col+=(weight(uv+direction*3.230769)+weight(uv-direction*3.230769))*.070270;
  frag=vec4(col,1.);
}`;
export const composePaint=glHeader+`
uniform sampler2D image,nearBloom,wideBloom;
uniform vec3 temperature;
uniform vec4 optics,background;
vec3 linearToSRGB(vec3 c){
  return mix(12.92*c,1.055*pow(max(c,vec3(.0000001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
void main(){
  vec4 source=texture(image,uv);
  vec3 bloom=(texture(nearBloom,uv).rgb*.66+texture(wideBloom,uv).rgb*.86)*optics.y;
  vec3 light=(max(source.rgb,0.)+bloom)*temperature*optics.x;
  // Luminance-independent shoulder, preserving small saturated emissions.
  float peak=max(light.r,max(light.g,light.b));
  vec3 mapped=light/(1.+peak*.89);
  float hi=smoothstep(.9,4.2,peak);
  mapped=mix(mapped,vec3(dot(mapped,vec3(.19,.68,.13))),hi*.17);
  float alpha=background.a>.5?1.:clamp(max(source.a,max(mapped.r,max(mapped.g,mapped.b))),0.,1.);
  vec3 bg=background.rgb*(1.-source.a);
  vec3 display=linearToSRGB(max(mapped+bg,0.));
  if(background.a<.5) alpha=max(alpha,max(display.r,max(display.g,display.b)));
  frag=vec4(min(display,vec3(alpha)),alpha);
}`;

