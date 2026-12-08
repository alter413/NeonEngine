var qe=[0,0,1,1],we=4096,G=(i,e,t)=>Math.max(e,Math.min(t,i)),_=(i,e)=>Number.isFinite(i)?Number(i):e;function Ne(i,e){if(typeof i=="number"||i===void 0){let t=G(_(i,0),0,e);return[t,t,t,t]}return[G(_(i[0],0),0,e),G(_(i[1],0),0,e),G(_(i[2],0),0,e),G(_(i[3],0),0,e)]}function Y(i,e,t){let r=Math.min(e,t)*.5;switch(i.type){case"rectangle":return{mode:1,params:Ne(i.radius,r)};case"capsule":return{mode:1,params:[r,r,r,r]};case"circle":return{mode:2,params:[r,r,0,0]};case"ellipse":return{mode:2,params:[e*.5,t*.5,0,0]};case"squircle":return{mode:4,params:[G(_(i.exponent,4),2,12),0,0,0]};default:return null}}function Xe(i,e,t){let r=e*.5,n=t*.5,{mode:s,params:a}=i;if(s===1)return(u,m)=>{let l=u-r,c=m-n,d=c<0?a[l<0?0:1]:a[l<0?3:2],h=Math.abs(l)-r+d,p=Math.abs(c)-n+d;return Math.hypot(Math.max(h,0),Math.max(p,0))+Math.min(Math.max(h,p),0)-d};if(s===2){let[u,m]=a;return u===m?(l,c)=>Math.hypot(l-r,c-n)-u:(l,c)=>{let d=(l-r)/u,h=(c-n)/m,p=Math.hypot(d,h),b=Math.hypot(d/u,h/m);return b>1e-8?Math.max(-Math.min(u,m),p*(p-1)/b):-Math.min(u,m)}}let[o]=a;return(u,m)=>{let l=Math.abs(u-r)/r,c=Math.abs(m-n)/n,d=Math.pow(l,o-1),h=Math.pow(c,o-1),p=l*d+c*h,b=o*Math.hypot(d/r,h/n);return b>1e-8?Math.max(-Math.min(r,n),(p-1)/b):-Math.min(r,n)}}function ee(i,e){let t=[];for(let n of i)if(!(n.length<3))for(let s=0;s<n.length;s++){let[a,o]=n[s],[u,m]=n[(s+1)%n.length],l=u-a,c=m-o,d=l*l+c*c;d>1e-14&&t.push(a,o,l,c,1/d,m)}if(!t.length)return()=>1e6;let r=Float64Array.from(t);return(n,s)=>{let a=1/0,o=0;for(let m=0;m<r.length;m+=6){let l=n-r[m],c=s-r[m+1],d=r[m+2],h=r[m+3],p=G((l*d+c*h)*r[m+4],0,1),b=l-d*p,g=c-h*p;a=Math.min(a,b*b+g*g),r[m+1]>s!=r[m+5]>s&&l<d*c/h&&(o+=h>0?1:-1)}let u=e==="evenodd"?o%2!==0:o!==0;return Math.sqrt(a)*(u?-1:1)}}function Ve(i,e){let t=[],r=1,n=-1,s=1,a=-1;for(let o=0;o<i;o++){let u=e+Math.PI*2*o/i,m=Math.cos(u),l=Math.sin(u);t.push([m,l]),r=Math.min(r,m),n=Math.max(n,m),s=Math.min(s,l),a=Math.max(a,l)}return t.map(([o,u])=>[(o-r)/(n-r),(u-s)/(a-s)])}function he(i,e,t,r,n){let[s,a,o,u]=e;if(!(o>0&&u>0))throw new RangeError("SVG shape viewBox must have positive dimensions.");let m=t/o,l=r/u,c=([T,F])=>[(T-s)*m,(F-a)*l],d=[],h=/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y,p=0,b="",g="",x,f=[0,0],w=f,S=f,M=0;function v(){for(;p<i.length&&/[\s,]/.test(i[p]);)p++}function R(){v(),h.lastIndex=p;let T=h.exec(i);if(!T||!Number.isFinite(Number(T[0]))||Math.abs(Number(T[0]))>1e8)throw new SyntaxError(`Invalid SVG path number at character ${p}.`);return p=h.lastIndex,Number(T[0])}function A(){v();let T=i[p++];if(T!=="1"&&T!=="0")throw new SyntaxError(`Invalid SVG arc flag at character ${p-1}.`);return T==="1"}function y(T){return[R()+(T?f[0]:0),R()+(T?f[1]:0)]}function z(T){x||(x=[c(f)],d.push(x),w=f),x.push(c(T)),f=T}function I(T,F,O){ue(x,c(f),c(T),c(F),c(O),n),S=F,f=O}function L(T,F){let O=f;I([(O[0]+T[0]*2)/3,(O[1]+T[1]*2)/3],[(F[0]+T[0]*2)/3,(F[1]+T[1]*2)/3],F),S=T}for(;p<i.length&&(v(),!(p>=i.length));){/[A-Za-z]/.test(i[p])&&(b=i[p++]);let T=b.toUpperCase();if(!T||!g&&T!=="M")throw new SyntaxError("SVG path data must start with a move command.");let F=T!==b,O=x?.length??0;if(T==="M")f=y(F),w=f,x=[c(f)],d.push(x),b=F?"l":"L";else if(T==="Z")f=w,x=void 0,b="";else switch(x||(x=[c(f)],d.push(x),w=f),T){case"L":z(y(F));break;case"H":z([R()+(F?f[0]:0),f[1]]);break;case"V":z([f[0],R()+(F?f[1]:0)]);break;case"C":I(y(F),y(F),y(F));break;case"S":I(g==="C"||g==="S"?Se(S,f):f,y(F),y(F));break;case"Q":L(y(F),y(F));break;case"T":L(g==="Q"||g==="T"?Se(S,f):f,y(F));break;case"A":{let q=Math.abs(R()),N=Math.abs(R()),Z=R()*Math.PI/180,Be=A(),je=A(),ye=y(F);$e(f,ye,q,N,Z,Be,je,Math.max(m,l),n,We=>x.push(c(We))),f=ye;break}default:throw new SyntaxError(`Unsupported SVG path command '${b}'.`)}if(M+=T==="M"?1:Math.max(0,(x?.length??0)-O),M>we)throw new RangeError(`SVG shape exceeds ${we} flattened points.`);g=T}return d}var H=(i,e)=>[(i[0]+e[0])*.5,(i[1]+e[1])*.5],Se=(i,e)=>[2*e[0]-i[0],2*e[1]-i[1]];function Me(i,e,t){let r=t[0]-e[0],n=t[1]-e[1],s=i[0]-e[0],a=i[1]-e[1],o=r*r+n*n,u=o>0?G((s*r+a*n)/o,0,1):0;return Math.hypot(s-r*u,a-n*u)}function ue(i,e,t,r,n,s,a=0){if(a>=12||Math.max(Me(t,e,n),Me(r,e,n))<=s){i.push(n);return}let o=H(e,t),u=H(t,r),m=H(r,n),l=H(o,u),c=H(u,m),d=H(l,c);ue(i,e,o,l,d,s,a+1),ue(i,d,c,m,n,s,a+1)}function $e(i,e,t,r,n,s,a,o,u,m){if(i[0]===e[0]&&i[1]===e[1])return;if(!t||!r){m(e);return}let l=Math.cos(n),c=Math.sin(n),d=(i[0]-e[0])*.5,h=(i[1]-e[1])*.5,p=l*d+c*h,b=-c*d+l*h,g=Math.hypot(p/t,b/r);g>1&&(t*=g,r*=g);let x=(p/t)**2+(b/r)**2,w=(s===a?-1:1)*Math.sqrt(Math.max(0,(1-x)/x)),S=w*t*b/r,M=-w*r*p/t,v=l*S-c*M+(i[0]+e[0])*.5,R=c*S+l*M+(i[1]+e[1])*.5,A=Math.atan2((b-M)/r,(p-S)/t),y=Math.atan2((-b-M)/r,(-p-S)/t),z=2*Math.PI,I=a?(y-A+z)%z:-((A-y+z)%z),L=Math.max(t,r)*o,T=L>u?2*Math.acos(G(1-u/L,-1,1)):Math.PI/2,F=G(Math.ceil(Math.abs(I)/T),1,512);for(let O=1;O<F;O++){let q=A+I*O/F,N=t*Math.cos(q),Z=r*Math.sin(q);m([v+l*N-c*Z,R+c*N+l*Z])}m(e)}function He(i,e,t,r){let n=G(_(i.tailHeight,.16),.04,.35)*t,s=t-n,a=G(_(i.radius,Math.min(e,t)*.17),0,Math.min(e*.24,s*.5)),o=e-a,u=Math.min(o-e*.06,e*.62),m=e*.88,l=.5522847498,c=`M ${a} 0 H ${o}
    C ${o+a*l} 0 ${e} ${a-a*l} ${e} ${a}
    V ${s-a} C ${e} ${s-a+a*l} ${o+a*.55} ${s-3} ${o} ${s}
    C ${o-e*.08} ${s+n*.15} ${m+e*.03} ${t-n*.24} ${m} ${t-n*.03}
    C ${m-e*.03} ${t+n*.08} ${u+e*.15} ${t-n*.08} ${u+e*.09} ${s+n*.41}
    C ${u+e*.05} ${s+n*.1} ${u+e*.02} ${s} ${u} ${s}
    H ${a} C ${a-a*l} ${s} 0 ${s-a+a*l} 0 ${s-a}
    V ${a} C 0 ${a-a*l} ${a-a*l} 0 ${a} 0 Z`,d=he(c,[0,0,e,t],e,t,r);return i.tail==="left"?d.map(h=>h.map(([p,b])=>[e-p,b])):d}function Te(i,e,t){let r=Math.min(i,e);if(t<=0)return r;let n=Math.max(t-Math.abs(i-e),0)/t;return r-n*n*t*.25}function te(i,e,t,r=.22){function n(s,a,o,u){if(!(a>0&&o>0))return()=>1e6;if(u>24)throw new RangeError("Shape nesting exceeds 24 levels.");let m=Y(s,a,o);if(m)return Xe(m,a,o);let l=([c,d])=>[c*a,d*o];switch(s.type){case"polygon":{let c="points"in s?s.points:Ve(Math.round(G(_(s.sides,6),3,128)),_(s.rotation,-90)*Math.PI/180);return ee([c.map(l)],"nonzero")}case"custom":return ee(s.contours.map(c=>c.map(l)),s.fillRule??"nonzero");case"bubble":return ee(He(s,a,o,r),"nonzero");case"svg":return ee(he(s.d,s.viewBox,a,o,r),s.fillRule??"nonzero");case"union":case"subtract":{let c=s.children.map(({shape:b,rect:g=qe})=>{let[x,f,w,S]=g,M=n(b,a*w,o*S,u+1);return(v,R)=>M(v-a*x,R-o*f)}),[d,...h]=c;if(!d)return()=>1e6;let p=Math.max(0,_(s.smooth,0));return s.type==="union"?(b,g)=>{let x=d(b,g);for(let f of h)x=Te(x,f(b,g),p);return x}:(b,g)=>{let x=d(b,g);for(let f of h)x=-Te(-x,f(b,g),p);return x}}case"morph":{let c=G(_(s.progress,0),0,1);if(c===0)return n(s.from,a,o,u+1);if(c===1)return n(s.to,a,o,u+1);let d=n(s.from,a,o,u+1),h=n(s.to,a,o,u+1);return(p,b)=>d(p,b)*(1-c)+h(p,b)*c}default:throw new TypeError(`Unsupported shape: ${s.type}.`)}}return n(i,e,t,0)}function mt(i,e,t,r,n){return te(i,e,t)(r,n)}function Ee(i){let e=8192;function t(c){if(e-=c,e<0)throw new RangeError("Shape exceeds its geometry complexity budget.")}function r(c,d){if(!c||typeof c!="object"||Array.isArray(c))throw new TypeError(`${d} must be an object.`);let h=Object.getPrototypeOf(c);if(h!==Object.prototype&&h!==null)throw new TypeError(`${d} must be a plain object.`);return c}function n(c,d){for(let h of Object.keys(c))if(!d.includes(h))throw new TypeError(`Unknown shape field '${h}'.`)}function s(c,d,h,p){if(typeof c!="number"||!Number.isFinite(c)||c<h||c>p)throw new RangeError(`${d} must be a finite number between ${h} and ${p}.`);return c}function a(c,d,h,p){c!==void 0&&s(c,d,h,p)}function o(c,d,h,p,b){if(!Array.isArray(c)||c.length!==h)throw new TypeError(`${d} must contain ${h} numbers.`);return Array.from(c,g=>s(g,d,p,b))}function u(c){if(!Array.isArray(c)||c.length<3||c.length>4096)throw new RangeError("Shape contours must contain 3 to 4096 points.");t(c.length);for(let d of c)o(d,"Shape point",2,-64,64)}function m(c){if(c!==void 0&&c!=="nonzero"&&c!=="evenodd")throw new TypeError("Invalid shape fill rule.")}function l(c,d){if(d>24)throw new RangeError("Shape nesting exceeds 24 levels.");t(8);let h=r(c,"Shape");switch(h.type){case"rectangle":n(h,["type","radius"]),Array.isArray(h.radius)?o(h.radius,"Corner radii",4,0,16384):a(h.radius,"Radius",0,16384);break;case"ellipse":case"circle":case"capsule":n(h,["type"]);break;case"squircle":n(h,["type","exponent"]),a(h.exponent,"Squircle exponent",2,12);break;case"polygon":if("points"in h)n(h,["type","points"]),u(h.points);else{n(h,["type","sides","rotation"]);let p=s(h.sides,"Polygon sides",3,128);if(!Number.isInteger(p))throw new TypeError("Polygon sides must be an integer.");a(h.rotation,"Polygon rotation",-36e3,36e3),t(p)}break;case"bubble":if(n(h,["type","radius","tail","tailHeight"]),a(h.radius,"Bubble radius",0,16384),a(h.tailHeight,"Bubble tail height",.04,.35),h.tail!==void 0&&h.tail!=="left"&&h.tail!=="right")throw new TypeError("Invalid bubble tail direction.");break;case"svg":{if(n(h,["type","d","viewBox","fillRule"]),typeof h.d!="string"||h.d.length>24e3)throw new RangeError("SVG path data must be a string of up to 24000 characters.");let[p,b,g,x]=o(h.viewBox,"SVG viewBox",4,-1e8,1e8);if(g<1e-8||x<1e-8)throw new RangeError("SVG shape viewBox must have positive dimensions.");m(h.fillRule);let f=he(h.d,[p,b,g,x],256,256,.22);for(let w of f)t(w.length);break}case"custom":if(n(h,["type","contours","fillRule"]),m(h.fillRule),!Array.isArray(h.contours)||!h.contours.length||h.contours.length>128)throw new RangeError("A custom shape must contain 1 to 128 contours.");for(let p of h.contours)u(p);break;case"union":case"subtract":if(n(h,["type","children","smooth"]),!Array.isArray(h.children)||!h.children.length||h.children.length>64)throw new RangeError("A shape operation must contain 1 to 64 children.");a(h.smooth,"Shape join radius",0,16384);for(let p of h.children){let b=r(p,"Shape child");if(n(b,["shape","rect"]),b.rect!==void 0){let[,,g,x]=o(b.rect,"Shape child rectangle",4,-64,64);if(g<=0||x<=0)throw new RangeError("Shape child rectangle must have positive dimensions.")}l(b.shape,d+1)}break;case"morph":n(h,["type","from","to","progress"]),s(h.progress,"Morph progress",0,1),l(h.from,d+1),l(h.to,d+1);break;default:throw new TypeError("Unknown shape type.")}}l(i,0)}function Re(i,e,t,r=256,n=40,s=n){let a=Math.round(G(_(r,256),16,1024)),o=G(_(n,40),1,256),u=Math.max(0,_(e,0))+2*o,m=Math.max(0,_(t,0))+2*o,l=a/Math.max(u,m),c=Math.max(2,Math.ceil(u*l)),d=Math.max(2,Math.ceil(m*l)),h=u/c,p=m/d,b=Math.max(o,24,G(_(s,o),1,512)),g=te(i,e,t,G(Math.max(h,p)*.22,.08,.45)),x=new Uint8Array(c*d*2),f=0;for(let w=0;w<d;w++){let S=(w+.5)*p-o;for(let M=0;M<c;M++){let v=g((M+.5)*h-o,S),R=Math.round(G(v/(2*b)+.5,0,1)*65535);x[f++]=R>>8,x[f++]=R&255}}return{data:x,width:c,height:d,range:b,padding:o}}var B=12,j={distance:{label:"Start distance",min:0,max:180,step:1,default:54,unit:"px"},attraction:{label:"Attraction",min:0,max:2,step:.01,default:1},smoothness:{label:"Smoothness",min:.2,max:2,step:.01,default:1},bridgeThickness:{label:"Bridge thickness",min:2,max:90,step:1,default:29,unit:"px"},tension:{label:"Surface tension",min:0,max:2,step:.01,default:.8},elasticity:{label:"Elasticity",min:0,max:1,step:.01,default:.32},viscosity:{label:"Viscosity",min:0,max:2,step:.01,default:.42},joinSpeed:{label:"Join speed",min:.1,max:4,step:.01,default:1.4},splitSpeed:{label:"Split speed",min:.1,max:4,step:.01,default:1.15},inertia:{label:"Inertia",min:0,max:2,step:.01,default:.36},oscillations:{label:"Split oscillation",min:0,max:1,step:.01,default:.3},materialMix:{label:"Material mixing",min:0,max:1,step:.01,default:1}},ke=Object.keys(j),Fe=Object.freeze({mode:"disabled",...Object.fromEntries(ke.map(i=>[i,j[i].default]))}),ie=(i,e,t)=>Math.min(t,Math.max(e,i));function Q(i={},e=Fe){let t={...e};(i.mode==="disabled"||i.mode==="proximity"||i.mode==="manual")&&(t.mode=i.mode);for(let r of ke){let n=i[r];if(typeof n!="number"||!Number.isFinite(n))continue;let{min:s,max:a}=j[r];t[r]=ie(n,s,a)}return t}var re=(i,e)=>i<e?`${i}:${e}`:`${e}:${i}`;function Ye(i,e){let t=i.x+i.width/2,r=i.y+i.height/2,n=e.x+e.width/2-t,s=e.y+e.height/2-r,a=Math.hypot(n,s),o=Math.min(i.width,i.height,e.width,e.height)*.32,u=a?-s/a:0,m=a?n/a:1,l=1/0;for(let c of[0,-o,o]){let d=0,h=1;for(let p=0;p<9;p++){let b=(d+h)/2,g=t+n*b+u*c,x=r+s*b+m*c,f=i.distanceAt(g,x),w=e.distanceAt(g,x);l=Math.min(l,2*Math.max(f,w)),f<w?d=b:h=b}}return l}var ne=class{#t=new Map;#e=new Map;#i=new Map;moving=!1;reset(){this.#t.clear(),this.#e.clear(),this.#i.clear(),this.moving=!1}offset(e){return this.#i.get(e)??0}step(e,t,r,n,s){if(t.mode==="disabled")return(this.#t.size||this.#e.size)&&this.reset(),[];this.moving=!1;let a=Math.min(Math.max(n,0),.1),o=new Set(e),u=this.#t;for(let[x,f]of u)!o.has(f.a)||!o.has(f.b)||!f.a.fusionGroup||f.a.fusionGroup!==f.b.fusionGroup?u.delete(x):f.target=0;let m=new Map;for(let x of e){if(!x.fusionGroup)continue;let f=m.get(x.fusionGroup);f?f.push(x):m.set(x.fusionGroup,[x])}let l=t.distance;for(let x of m.values())for(let f=0;f<x.length;f++)for(let w=f+1;w<x.length;w++){let S=x[f],M=x[w],v=re(S.id,M.id),R=0;if(t.mode==="manual")R=r.has(v)?1:0;else{if(t.attraction<=0)continue;let A=S.x+S.width/2-M.x-M.width/2,y=S.y+S.height/2-M.y-M.height/2,z=(Math.hypot(S.width,S.height)+Math.hypot(M.width,M.height))/2+l;if(A*A+y*y>z*z)continue;let I=Ye(S,M),L=l?ie(1-I/l,0,1):+(I<=0);R=Math.pow(L,1/Math.max(.15,t.attraction))}if(R>0){let A=u.get(v)??{a:S,b:M,strength:0,speed:0,target:R};A.target=R,u.set(v,A)}}let c=new Map,d=new Map,h=new Map,p=x=>{let f=c.get(x);if(!f||f===x)return x;let w=p(f);return c.set(x,w),w},b=Math.min(196,(l*.76+t.bridgeThickness*2.45)*t.smoothness/(1+t.tension*.19));for(let[x,f]of this.#t){let{a:w,b:S,target:M}=f,v=f.strength;if(!s)f.strength=M,f.speed=0;else if(Math.abs(M-v)>8e-4||Math.abs(f.speed)>.008){let I=M>=v?t.joinSpeed:t.splitSpeed,L=(14+t.tension*5)*I/(1+t.inertia*.47),T=.94+t.viscosity*.57-t.elasticity*.5,F=Math.max(1,Math.ceil(a*Math.max(120,L*5))),O=a/F;for(let q=0;q<F;q++){f.speed+=((M-f.strength)*L*L-2*T*L*f.speed)*O;let N=f.strength+f.speed*O;f.strength=ie(N,0,1.22),N!==f.strength&&(f.speed=0)}this.moving=!0}else f.strength=M,f.speed=0;if(!M&&f.strength<=8e-4){if(s&&v>0&&t.oscillations>0){let I=t.oscillations*(1.3+t.elasticity*4);for(let L of[w,S])this.#e.set(L,{time:0,amplitude:I})}this.#t.delete(x);continue}if(f.strength<=8e-4)continue;let R=p(w),A=p(S),y=(h.get(R)??1)+(h.get(A)??1);if(R!==A&&y>12)continue;R!==A&&(c.set(A,R),h.set(R,y)),c.has(R)||c.set(R,R);let z=b*f.strength;d.set(w,Math.max(d.get(w)??0,z)),d.set(S,Math.max(d.get(S)??0,z))}this.#i.clear();for(let[x,f]of this.#e){if(f.time+=a,!s||!o.has(x)||f.time>.66){this.#e.delete(x);continue}let w=Math.exp(-(5+t.viscosity*6)*f.time),S=ie((.66-f.time)/.12,0,1);this.#i.set(x,-f.amplitude*Math.sin((24+t.tension*8)*f.time)*w*S),this.moving=!0}let g=new Map;for(let[x,f]of d){let w=p(x),S={object:x,radius:f},M=g.get(w);M?M.push(S):g.set(w,[S])}return[...g.values()].map(x=>x.sort((f,w)=>f.object.id-w.object.id))}};var Le=`#version 300 es
precision highp float;
out vec2 vUV;

void main() {
  vec2 position = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUV = position;
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}
`,Pe=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uMedia;
uniform vec2 uFit;
uniform bool uFlip;

void main() {
  vec2 uv = (vUV - 0.5) * uFit + 0.5;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) {
    outColor = vec4(0.0);
  } else {
    outColor = texture(uMedia, vec2(uv.x, uFlip ? 1.0 - uv.y : uv.y));
  }
}
`,de=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uScene;
uniform sampler2D uField;
uniform sampler2D uMorphField;
uniform vec2 uViewport;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform vec2 uRotation;
uniform int uShape;
uniform vec4 uShapeParams;
uniform vec2 uFieldSpec;
uniform int uMorphShape;
uniform vec4 uMorphParams;
uniform vec2 uMorphSpec;
uniform float uMorphProgress;
uniform int uQuality;
uniform float uMipScale;
uniform float uTime;
uniform vec3 uPointer;
uniform int uLightCount;
uniform vec4 uLights[4];
uniform vec4 uLightColors[4];

// Main optical parameters, in CSS pixels and unitless coefficients.
uniform vec4 uTransmission; // opacity, thickness, IOR, displacement
uniform vec4 uProfile;      // edge width, curvature, edge radius, edge profile
uniform vec4 uFinish;       // frost, blur, roughness, absorption
uniform vec4 uColor;        // RGB tint and tint strength
uniform vec4 uColorGrade;   // saturation, contrast, brightness, center refraction
uniform vec4 uLighting;     // highlights, highlight width, reflections, Fresnel
uniform vec4 uEffects;      // chromatic aberration, dispersion, inner shadow, outer shadow
uniform vec4 uMotion;       // animation speed, cursor response, ripple, elastic deformation
uniform vec3 uExtra;        // caustics, internal reflections, edge refraction
uniform vec4 uSpectrumA;    // enable, width, falloff, maximum offset
uniform vec4 uSpectrumB;    // RGB offsets, center contribution
uniform vec2 uSpectrumC;    // thickness and curvature influence
uniform float uRecoil;

#ifdef LIQUID_FUSION
const int memberLimit = ${12};
uniform int uFusionCount;
uniform vec4 uFusionBox[memberLimit];      // world center, full size
uniform vec4 uFusionTransform[memberLimit]; // cos, sin, analytic mode or negative layer, blend radius
uniform vec4 uFusionShape[memberLimit];
uniform vec4 uFusionField[memberLimit];    // padding, range, active texture width and height
uniform vec2 uFusionRecoil[memberLimit];   // signed contact offset, spare
uniform highp sampler2DArray uFusionAtlas;
uniform highp sampler2D uFusionMaterials;
uniform float uFusionMix;
#endif

const vec3 luminance = vec3(0.2126, 0.7152, 0.0722);

vec2 toLocal(vec2 p) {
  return vec2(p.x * uRotation.x + p.y * uRotation.y,
              p.y * uRotation.x - p.x * uRotation.y);
}

vec2 toScene(vec2 p) {
  return vec2(p.x * uRotation.x - p.y * uRotation.y,
              p.x * uRotation.y + p.y * uRotation.x);
}

float roundedRectangle(vec2 p, vec2 halfSize, vec4 radii) {
  vec2 adjacent = p.y < 0.0 ? radii.xy : radii.wz;
  float radius = p.x < 0.0 ? adjacent.x : adjacent.y;
  vec2 q = abs(p) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

float analyticDistance(vec2 local, vec2 halfSize, int mode, vec4 params) {
  if (mode == 1) return roundedRectangle(local, halfSize, params);
  if (mode == 2) {
    vec2 p = abs(local);
    vec2 radii = max(params.xy, vec2(0.001));
    float inner = -min(radii.x, radii.y);
    float k0 = length(p / radii);
    float k1 = length(p / (radii * radii));
    return k0 < 0.001 ? inner : max(inner, k0 * (k0 - 1.0) / max(k1, 0.00001));
  }
  if (mode == 4) {
    vec2 p = max(abs(local / halfSize), vec2(0.00001));
    float exponent = params.x;
    float implicitValue = pow(p.x, exponent) + pow(p.y, exponent) - 1.0;
    vec2 implicitGradient = exponent * pow(p, vec2(exponent - 1.0)) / halfSize;
    return max(implicitValue / max(length(implicitGradient), 0.00001), -min(halfSize.x, halfSize.y));
  }
  return 0.0;
}

float metricDistance(vec2 local, int mode, vec4 params, vec2 spec, sampler2D field) {
  vec2 halfSize = uSize * 0.5;
  if (mode > 0) return analyticDistance(local, halfSize, mode, params);
  float padding = spec.x;
  vec2 domain = halfSize + padding;
  vec2 clamped = clamp(local, -domain, domain);
  vec2 uv = (clamped / domain) * 0.5 + 0.5;
  vec2 encoded = texture(field, uv).rg;
  float decoded = (dot(encoded, vec2(256.0, 1.0)) / 257.0 * 2.0 - 1.0) * spec.y;
  return decoded + length(local - clamped);
}

#ifdef LIQUID_FUSION
float memberDistance(int index, vec2 world) {
  vec4 box = uFusionBox[index];
  vec4 transform = uFusionTransform[index];
  vec2 q = world - box.xy;
  vec2 local = vec2(q.x * transform.x + q.y * transform.y, q.y * transform.x - q.x * transform.y);
  float d;
  if (transform.z > 0.0) {
    d = analyticDistance(local, box.zw * 0.5, int(transform.z), uFusionShape[index]);
  } else {
    vec4 spec = uFusionField[index];
    vec2 domain = box.zw * 0.5 + spec.x;
    vec2 clamped = clamp(local, -domain, domain);
    vec2 atlasSize = vec2(textureSize(uFusionAtlas, 0).xy);
    vec2 halfTexel = 0.5 / spec.zw;
    vec2 uv = clamp((clamped / domain) * 0.5 + 0.5, halfTexel, 1.0 - halfTexel);
    uv *= spec.zw / atlasSize;
    vec2 encoded = texture(uFusionAtlas, vec3(uv, -transform.z - 1.0)).rg;
    d = (dot(encoded, vec2(256.0, 1.0)) / 257.0 * 2.0 - 1.0) * spec.y + length(local - clamped);
  }
  return d - uFusionRecoil[index].x;
}

float fusedDistance(vec2 world, bool detail, out float weights[memberLimit]) {
  float d = memberDistance(0, world);
  float reach = uFusionTransform[0].w;
  if (detail) {
    for (int i = 0; i < memberLimit; ++i) weights[i] = i == 0 ? 1.0 : 0.0;
  }
  for (int i = 1; i < memberLimit; ++i) {
    if (i >= uFusionCount) break;
    float other = memberDistance(i, world);
    float nextReach = uFusionTransform[i].w;
    float k = max(0.001, min(reach, nextReach));
    float h = clamp(0.5 + 0.5 * (other - d) / k, 0.0, 1.0);
    d = mix(other, d, h) - k * h * (1.0 - h);
    reach = mix(nextReach, reach, h);
    if (detail) {
      for (int j = 0; j < i; ++j) weights[j] *= h;
      weights[i] = 1.0 - h;
    }
  }
  return d;
}
#endif

float shapeDistance(vec2 local) {
#ifdef LIQUID_FUSION
  float unusedWeights[memberLimit];
  return fusedDistance(local + uCenter, false, unusedWeights);
#else
  float start = metricDistance(local, uShape, uShapeParams, uFieldSpec, uField);
  if (uMorphProgress < 0.0) return start - uRecoil;
  float end = metricDistance(local, uMorphShape, uMorphParams, uMorphSpec, uMorphField);
  return mix(start, end, uMorphProgress) - uRecoil;
#endif
}

vec2 sceneUV(vec2 pixel) {
  return vec2(pixel.x / uViewport.x, 1.0 - pixel.y / uViewport.y);
}

vec4 backdrop(vec2 pixel) {
  return textureLod(uScene, sceneUV(pixel), 0.0);
}

vec4 blurredBackdrop(vec2 pixel, float radius) {
  vec4 c = backdrop(pixel);
  if (radius < 0.23) return c;
  if (uMipScale > 0.0 && radius > 2.6) {
    // Mip prefilter smooths high-contrast detail between the individual taps.
    float level = max(0.0, log2(radius * uMipScale * 0.36));
    vec2 spread = vec2(0.49, 0.20) * radius;
    vec2 turn = vec2(-spread.y, spread.x);
    vec4 filtered = textureLod(uScene, sceneUV(pixel), level + 0.28);
    filtered = filtered * 2.0
       + textureLod(uScene, sceneUV(pixel + spread), level)
       + textureLod(uScene, sceneUV(pixel - spread), level)
       + textureLod(uScene, sceneUV(pixel + turn), level)
       + textureLod(uScene, sceneUV(pixel - turn), level);
    return filtered / 6.0;
  }
  const vec2 a = vec2(0.92388, 0.38268);
  const vec2 b = vec2(-0.38268, 0.92388);
  vec4 four = backdrop(pixel + a * radius) + backdrop(pixel - a * radius)
            + backdrop(pixel + b * radius) + backdrop(pixel - b * radius);
  if (uQuality == 0) return (c * 2.0 + four) / 6.0;
  vec4 inner = backdrop(pixel + vec2(0.54, 0.01) * radius)
             + backdrop(pixel + vec2(-0.04, 0.50) * radius)
             + backdrop(pixel + vec2(-0.50, -0.02) * radius)
             + backdrop(pixel + vec2(0.01, -0.54) * radius);
  if (uQuality < 2) return (c * 3.0 + four * 0.75 + inner * 1.25) / 11.0;
  vec4 outer = backdrop(pixel + vec2(0.27, 1.55) * radius)
             + backdrop(pixel + vec2(-1.55, 0.27) * radius)
             + backdrop(pixel + vec2(-0.27, -1.55) * radius)
             + backdrop(pixel + vec2(1.55, -0.27) * radius);
  vec4 sum = c * 3.0 + four * 0.9 + inner * 1.3 + outer * 0.5;
  if (uQuality == 2) return sum / 13.8;
  vec4 middle = backdrop(pixel + vec2(0.65, 0.65) * radius)
              + backdrop(pixel + vec2(-0.65, 0.65) * radius)
              + backdrop(pixel + vec2(-0.65, -0.65) * radius)
              + backdrop(pixel + vec2(0.65, -0.65) * radius);
  return (sum + middle * 0.7) / 16.6;
}

float noise(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 toLinear(vec3 rgb) {
  return pow(max(rgb, 0.0), vec3(2.2));
}

vec3 toDisplay(vec3 rgb) {
  return pow(max(rgb, 0.0), vec3(1.0 / 2.2));
}

vec4 over(vec4 layer, vec4 base) {
  float alpha = layer.a + base.a * (1.0 - layer.a);
  vec3 rgb = layer.rgb * layer.a + base.rgb * base.a * (1.0 - layer.a);
  return vec4(rgb / max(alpha, 0.00001), alpha);
}

vec2 spectralOffset(vec3 normal, float ior, float channel, float dispersion, float baseAberration,
                    float travel, float distortion, vec2 baseline, float band, float limit) {
  float wavelengthIOR = clamp(ior + channel * dispersion * 0.23, 1.0, 2.7);
  vec3 ray = refract(vec3(0.0, 0.0, -1.0), normal, 1.0 / wavelengthIOR);
  vec2 direction = normalize(baseline + vec2(1e-8));
  vec2 difference = (ray.xy / max(-ray.z, 0.18) - baseline) * travel * distortion * 2.8;
  vec2 offset = (difference + direction * baseAberration * channel) * band;
  return offset * min(1.0, limit / max(length(offset), 0.00001));
}

void main() {
  vec2 pixel = vec2(vUV.x, 1.0 - vUV.y) * uViewport;
  vec2 local = toLocal(pixel - uCenter);
  vec2 lens = local / max(uSize * 0.5, vec2(1.0));
  vec2 pointerDelta = local - toLocal(uPointer.xy - uCenter);
  float pointerRadius = max(18.0, min(uSize.x, uSize.y) * 0.37);
  float pointerNear = exp(-dot(pointerDelta, pointerDelta) / (pointerRadius * pointerRadius)) * uPointer.z;
  if (uMotion.w > 0.0 && uMotion.y > 0.0) {
    local += pointerDelta * (uMotion.w * uMotion.y * pointerNear * -0.21);
  }
  float distance = shapeDistance(local);
  float halfPixel = max(0.42, fwidth(distance) * 0.60);
  float coverage = 1.0 - smoothstep(-halfPixel, halfPixel, distance);
  vec4 surface[12] = vec4[12](uTransmission, uProfile, uFinish, uColor, uColorGrade, uLighting,
                              uEffects, uMotion, vec4(uExtra, 0.0), uSpectrumA, uSpectrumB, vec4(uSpectrumC, 0.0, 0.0));
  vec2 lensLocal = local;
  vec2 lensSize = uSize;
#ifdef LIQUID_FUSION
  float weights[memberLimit];
  vec2 world = local + uCenter;
  fusedDistance(world, true, weights);
  vec4 surfaceMix[12];
  for (int slot = 0; slot < 12; ++slot) surfaceMix[slot] = vec4(0.0);
  lensLocal = vec2(0.0);
  lensSize = vec2(0.0);
  for (int i = 0; i < memberLimit; ++i) {
    if (i >= uFusionCount) break;
    float weight = weights[i];
    if (weight <= 0.0) continue;
    vec4 box = uFusionBox[i];
    lensLocal += (world - box.xy) * weight;
    lensSize += box.zw * weight;
    if (uFusionMix > 0.0) {
      for (int slot = 0; slot < 12; ++slot) {
        surfaceMix[slot] += texelFetch(uFusionMaterials, ivec2(slot, i), 0) * weight;
      }
    }
  }
  for (int slot = 0; slot < 12; ++slot) surface[slot] = mix(surface[slot], surfaceMix[slot], uFusionMix);
  lens = lensLocal / max(lensSize * 0.5, vec2(1.0));
#endif
  vec4 base = textureLod(uScene, vUV, 0.0);
  float thickness = surface[0].y;
  float opacity = surface[0].x;
  float shadowStrength = surface[6].w;
  float shadowSize = 3.0 + sqrt(thickness) * 1.67;
  if (shadowStrength > 0.0 && distance < shadowSize * 3.8) {
    vec2 offset = toLocal(vec2(shadowSize * 0.19, shadowSize * 0.50));
    float shadowDistance = max(shapeDistance(local - offset) + shadowSize * 0.18, 0.0);
    float shadow = exp(-shadowDistance * shadowDistance / (shadowSize * shadowSize * 0.92));
    base = over(vec4(0.018, 0.027, 0.046, shadow * shadowStrength * opacity * 0.43 * (1.0 - coverage)), base);
  }
  if (surface[8].x > 0.0 && distance > 0.0 && distance < 15.0 && surface[0].w > 0.0) {
    float offset = 2.4 + thickness * 0.041;
    float band = exp(-pow((distance - offset) / (1.7 + thickness * 0.042), 2.0));
    vec3 caustic = max(backdrop(pixel + vec2(0.5, -offset)).rgb - 0.32, vec3(0.0));
    base = over(vec4(mix(caustic, vec3(0.86, 0.95, 1.0), 0.42), band * surface[8].x * opacity * 0.16), base);
  }
  if (coverage <= 0.0 || opacity <= 0.0) {
    outColor = base;
    return;
  }

  float depth = max(-distance, 0.0);
  float width = min(surface[1].x + surface[1].z * 0.40, min(lensSize.x, lensSize.y) * 0.46);
  width = max(width, 0.45);
  vec2 outward = vec2(0.0);
  float normalWeight = 1.0;
  if (depth < width || surface[8].x > 0.0) {
    const float gradientStep = 0.8;
    vec2 gradient = vec2(shapeDistance(local + vec2(gradientStep, 0.0)) - shapeDistance(local - vec2(gradientStep, 0.0)),
                         shapeDistance(local + vec2(0.0, gradientStep)) - shapeDistance(local - vec2(0.0, gradientStep)));
    float slope = length(gradient);
    outward = gradient / max(slope, 0.001);
#ifdef LIQUID_FUSION
    // At a smooth union's medial saddle the field gradient cancels. Avoid
    // magnifying the tiny residual into an internal optical edge.
    float fieldSlope = slope / (2.0 * gradientStep);
    depth /= clamp(fieldSlope, 0.42, 1.0);
    normalWeight = smoothstep(0.12, 0.78, fieldSlope);
#endif
  }
  float x = clamp(depth / width, 0.0, 1.0);
  float bevelMask = (1.0 - smoothstep(0.47, 1.0, x)) * normalWeight;
  float edgeProfile = max(0.3, surface[1].w);
  float arch = pow(1.0 - x, edgeProfile);
  float roundSlope = arch / sqrt(max(1.0 - arch * arch, 0.035));
  float rimSlope = roundSlope * min(1.05, 0.32 + thickness * 0.028) * bevelMask;

  float phase = uTime * surface[7].x;
  vec2 liquid = vec2(0.0);
  if (surface[7].z > 0.0) {
    liquid = vec2(sin(local.y * 0.072 + phase * 1.9),
                  cos(local.x * 0.051 - phase * 1.6)) * surface[7].z * 0.095;
  }
  vec2 micro = vec2(0.0);
  float roughness = surface[2].z;
  if (roughness > 0.0) {
    vec2 grain = floor(local * 1.43);
    micro = (vec2(noise(grain), noise(grain + 13.0)) - 0.5) * roughness * 0.17;
  }
  float curvature = surface[1].y;
  vec2 centerTilt = lens * curvature * (0.32 + surface[4].w * 0.27) * (1.0 - bevelMask * 0.62);
  vec2 edgeTilt = outward * rimSlope;
  vec2 normalTilt = edgeTilt + centerTilt + liquid + micro;
  vec3 normal = normalize(vec3(toScene(normalTilt), 1.0));
  vec3 opticalNormal = normalize(vec3(edgeTilt * surface[8].z + centerTilt * surface[4].w + liquid + micro, 1.0));
  float ior = max(surface[0].z, 1.0);
  vec3 ray = refract(vec3(0.0, 0.0, -1.0), opticalNormal, 1.0 / ior);
  float travel = thickness * (0.54 + 0.46 * smoothstep(0.0, 0.87, x));
  vec2 displacement = ray.xy / max(-ray.z, 0.18) * travel * surface[0].w * 2.8;
  vec2 lensDisplacement = lensLocal * (-0.19 * curvature * (ior - 1.0) * surface[4].w * surface[0].w);
  lensDisplacement *= 1.0 - bevelMask * 0.63;
  vec2 sceneDisplacement = toScene(displacement + lensDisplacement);
  vec2 refractedPixel = pixel + sceneDisplacement;

  float frost = surface[2].x;
  float blur = surface[2].y;
  float blurRadius = (blur + frost * (2.5 + thickness * 0.12) + roughness * 1.1) * (1.0 - 0.19 * bevelMask);
  vec4 transmission = blurredBackdrop(refractedPixel, blurRadius);
  if (uQuality >= 2 && blurRadius < 1.25 && bevelMask > 0.0) {
    // Limit minification aliasing where the curved ray field compresses the scene.
    vec2 rayDX = dFdx(refractedPixel);
    vec2 rayDY = dFdy(refractedPixel);
    float footprint = max(length(rayDX), length(rayDY));
    if (footprint > 2.1) {
      vec2 spread = (length(rayDX) > length(rayDY) ? rayDX : rayDY) * 0.29;
      spread *= min(1.0, 5.0 / footprint);
      vec4 pair = (backdrop(refractedPixel + spread) + backdrop(refractedPixel - spread)) * 0.5;
      transmission = mix(transmission, pair, smoothstep(2.1, 5.0, footprint) * 0.66);
    }
  }
  float edgeBand = pow(1.0 - smoothstep(0.0, surface[9].y, depth), surface[9].z);
  float spectralBand = (edgeBand * normalWeight * (1.0 - surface[10].w) + surface[10].w) * surface[9].x;
  if (spectralBand > 0.0001 && surface[9].w > 0.0 && thickness > 0.0 && ior > 1.0
      && surface[0].w > 0.0 && (surface[6].x + surface[6].y) > 0.0) {
    vec2 baseline = ray.xy / max(-ray.z, 0.18);
    float travelFactor = mix(25.0, travel, surface[11].x);
    float curvatureFactor = mix(1.0, 0.72 + 0.66 * abs(curvature), surface[11].y);
    float incidence = smoothstep(0.001, 0.22, length(opticalNormal.xy));
    float band = spectralBand * curvatureFactor * incidence;
    float aberration = surface[6].x * mix(1.0, travel / 25.0, surface[11].x);
    vec3 split = transmission.rgb;
    for (int channel = 0; channel < 3; channel++) {
      if (abs(surface[10][channel]) < 0.0001) continue;
      vec2 offset = spectralOffset(opticalNormal, ior, surface[10][channel], surface[6].y,
                                  aberration, travelFactor, surface[0].w, baseline, band, surface[9].w);
      if (length(offset) < 0.0001) continue;
      vec2 sampleUV = sceneUV(refractedPixel + toScene(offset));
      float lod = uMipScale > 0.0 ? max(0.0, log2(max(1.0, blurRadius * uMipScale * 0.38))) : 0.0;
      float component = textureLod(uScene, sampleUV, lod)[channel];
      split[channel] = mix(transmission.rgb[channel], component, 1.0 / (1.0 + blurRadius * 0.32));
    }
    transmission.rgb = split;
  }

  vec3 tint = surface[3].rgb;
  vec3 lightThroughGlass = toLinear(transmission.rgb);
  vec3 absorption = mix(vec3(0.72), vec3(1.0) - toLinear(tint) * 0.84, surface[3].a);
  lightThroughGlass *= exp(-absorption * travel * surface[2].w * 0.048 / max(-ray.z, 0.23));
  vec3 color = toDisplay(lightThroughGlass);
  float gray = dot(color, luminance);
  color = mix(vec3(gray), color, surface[4].x * (1.0 - frost * 0.16));
  color = (color - 0.5) * surface[4].y + 0.5;
  color *= surface[4].z;
  color = mix(color, color * mix(vec3(0.44), tint, 0.68) + tint * 0.09, surface[3].a);
  color = mix(color, vec3(dot(color, luminance) * 0.55 + 0.37), frost * 0.17);

  float f0 = pow((ior - 1.0) / (ior + 1.0), 2.0);
  float fresnel = f0 + (1.0 - f0) * pow(1.0 - normal.z, 5.0);
  float lineWidth = mix(0.46, 2.20, surface[5].y);
  float silk = exp(-depth / (lineWidth * 0.55 + 0.16));
  float innerLip = exp(-pow((depth - (1.0 + surface[1].z * 0.16)) / (lineWidth * 1.06 + 0.36), 2.0));
  float reflectedBand = exp(-pow((depth - (2.7 + min(width, 36.0) * 0.17)) / (1.2 + surface[5].y * 3.7), 2.0));
  vec2 worldOutward = toScene(outward);
  vec3 reflectedLights = vec3(0.0);
  float shade = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uLightCount) break;
    vec4 source = uLights[i];
    vec4 lamp = uLightColors[i];
    vec2 delta = source.xy * uViewport - pixel;
    vec2 beam = source.w < 0.0 ? source.xy : delta / max(min(uViewport.x, uViewport.y), 1.0);
    vec3 l = normalize(vec3(beam, source.z));
    if (i == 0 && uPointer.z > 0.001 && surface[7].y > 0.0) {
      vec3 cursorLight = normalize(vec3((uPointer.xy - pixel) / 160.0, source.z));
      l = normalize(mix(l, cursorLight, min(0.9, surface[7].y * uPointer.z)));
    }
    vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
    float facing = dot(worldOutward, normalize(l.xy + vec2(0.0001)));
    float sharpness = mix(132.0, 11.0, clamp(lamp.w + roughness * 0.29, 0.0, 1.0));
    float specular = pow(max(dot(normal, h), 0.0), sharpness);
    float direction = pow(max(facing, 0.0), 1.48);
    float softDirection = max(facing * 0.5 + 0.5, 0.0);
    float coreGlint = specular * (0.025 + bevelMask * 0.49) * (0.23 + softDirection * 0.77);
    vec2 tangent = vec2(-outward.y, outward.x);
    float lateral = dot(lens, tangent);
    float window = exp(-pow(lateral / (0.32 + lamp.w * 0.72), 2.0));
    float shoulder = direction * (silk * (0.63 + window * 0.32)
                     + innerLip * (0.13 + window * 0.20)
                     + reflectedBand * window * (0.13 + lamp.w * 0.18));
    reflectedLights += lamp.rgb * abs(source.w) * (coreGlint + shoulder);
    shade += max(-facing, 0.0) * abs(source.w) * bevelMask;
  }

  float perimeter = silk * (0.24 + fresnel * 1.20) + innerLip * (0.065 + fresnel * 0.20);
  vec3 environment = mix(vec3(0.45, 0.58, 0.73), vec3(1.0, 0.99, 0.94), normal.z);
  vec3 reflection = environment * (perimeter * (surface[5].z * 0.69 + surface[5].w * 0.60)
                  + fresnel * surface[5].w * bevelMask * 0.08)
                  + reflectedLights * (surface[5].x * 0.61);
  float internal = surface[8].y * bevelMask * (0.15 + fresnel * 0.17);
  if (internal > 0.002) {
    vec3 reflected = backdrop(refractedPixel - sceneDisplacement * 0.59 + worldOutward * thickness * 0.38).rgb;
    float internalBand = exp(-pow((x - 0.43) / 0.22, 2.0));
    color = mix(color, reflected, internal * (0.25 + internalBand * 0.75));
  }
  float occlusion = surface[6].z * (0.06 + min(shade, 2.0) * 0.17)
                    * (1.0 - smoothstep(0.12, 0.91, x));
  color *= 1.0 - occlusion;

  if (surface[8].x > 0.0 && surface[0].w > 0.0) {
    float causticBand = exp(-pow((depth - min(width * 0.64, 15.0)) / (1.3 + width * 0.11), 2.0));
    vec3 causticColor = max(transmission.rgb - 0.27, vec3(0.0));
    reflection += causticColor * causticBand * surface[8].x * (0.23 + 0.50 * abs(worldOutward.y));
  }
  color += reflection * (1.0 - clamp(color, vec3(0.0), vec3(0.94)) * 0.54);

  float materialAlpha = max(transmission.a, clamp(surface[3].a * 0.47 + frost * 0.21
                            + length(reflection) * 0.52, 0.0, 0.91));
  outColor = over(vec4(clamp(color, 0.0, 1.0), materialAlpha * coverage * opacity), base);
}
`;function V(i,e){if(!i)throw new Error("Liquid Glass: unable to allocate "+e);return i}function Ae(i,e,t){let r=V(i.createShader(e),"shader");if(i.shaderSource(r,t),i.compileShader(r),!i.getShaderParameter(r,i.COMPILE_STATUS)){let n=i.getShaderInfoLog(r);throw i.deleteShader(r),new Error("Liquid Glass shader: "+n)}return r}function fe(i,e){let t=Ae(i,i.VERTEX_SHADER,Le),r=V(i.createProgram(),"program"),n;try{if(n=Ae(i,i.FRAGMENT_SHADER,e),i.attachShader(r,t),i.attachShader(r,n),i.linkProgram(r),!i.getProgramParameter(r,i.LINK_STATUS))throw new Error("Liquid Glass program: "+i.getProgramInfoLog(r));let s={},a=i.getProgramParameter(r,i.ACTIVE_UNIFORMS);for(let o=0;o<a;o++){let u=i.getActiveUniform(r,o);if(u){let m=u.name.replace(/\[0\]$/,""),l=i.getUniformLocation(r,u.name);l&&(s[m]=l)}}return{handle:r,loc:s}}catch(s){throw i.deleteProgram(r),s}finally{i.deleteShader(t),n&&i.deleteShader(n)}}function X(i){let e=V(i.createTexture(),"texture");return i.bindTexture(i.TEXTURE_2D,e),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),e}function me(i,e,t){let r=V(i.createFramebuffer(),"framebuffer"),n;try{if(n=X(i),i.texImage2D(i.TEXTURE_2D,0,i.RGBA8,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null),i.bindFramebuffer(i.FRAMEBUFFER,r),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,n,0),i.checkFramebufferStatus(i.FRAMEBUFFER)!==i.FRAMEBUFFER_COMPLETE)throw new Error("Liquid Glass framebuffer incomplete at "+e+" \xD7 "+t);return{frame:r,image:n}}catch(s){throw i.deleteFramebuffer(r),n&&i.deleteTexture(n),s}}function Ge(i){let e=fe(i,Pe),t,r,n,s;try{return t=fe(i,de),r=V(i.createVertexArray(),"vertex array"),n=X(i),s=X(i),i.texImage2D(i.TEXTURE_2D,0,i.RG8,1,1,0,i.RG,i.UNSIGNED_BYTE,new Uint8Array([255,255])),i.useProgram(e.handle),i.uniform1i(e.loc.uMedia,0),i.useProgram(t.handle),i.uniform1i(t.loc.uScene,0),i.uniform1i(t.loc.uField,1),i.uniform1i(t.loc.uMorphField,2),i.useProgram(null),{background:e,glass:t,vao:r,media:n,empty:s}}catch(a){throw i.deleteProgram(e.handle),t&&i.deleteProgram(t.handle),r&&i.deleteVertexArray(r),n&&i.deleteTexture(n),s&&i.deleteTexture(s),a}}function De(i){let e=fe(i,de.replace("#version 300 es",`#version 300 es
#define LIQUID_FUSION`));return i.useProgram(e.handle),i.uniform1i(e.loc.uScene,0),i.uniform1i(e.loc.uFusionAtlas,3),i.uniform1i(e.loc.uFusionMaterials,4),e}function E(i,e,t,r,n,s,a,o){return{kind:"number",group:i,label:e,description:t,min:r,max:n,step:s,default:a,unit:o}}var K=Object.freeze({opacity:E("Transmission","Opacity","Blends the entire optical layer into the underlying scene.",0,1,.01,1),thickness:E("Geometry","Thickness","Virtual glass depth used for ray travel and absorption.",0,96,1,26,"px"),ior:E("Transmission","Index of refraction","Refractive index relative to air. 1 leaves the transmitted ray straight.",1,2.4,.01,1.48),distortion:E("Transmission","Distortion","Scales the transmitted ray displacement.",0,3,.01,1.1),refractionWidth:E("Geometry","Refraction width","Width of the transition from the bevel to the optical center.",0,96,1,31,"px"),curvature:E("Geometry","Curvature","Positive values magnify. Negative values minify.",-2,2,.01,.4),centerRefraction:E("Transmission","Center refraction","Controls refraction across the central surface.",0,3,.01,1),edgeRefraction:E("Transmission","Edge refraction","Controls the nonlinear bend near the glass edge.",0,3,.01,1.1),edgeRadius:E("Geometry","Bevel radius","Radius of the optical shoulder. UI corner radii belong to the shape.",0,64,1,13,"px"),edgeProfile:E("Geometry","Bevel profile","Changes the slope distribution through the optical shoulder.",.25,4,.01,1.15),frost:E("Surface","Frost","Scatters the transmitted scene through a matte surface.",0,1,.01,.02),blur:E("Surface","Blur","Adds defocus to the refracted scene in CSS pixels.",0,32,.25,0,"px"),saturation:E("Surface","Saturation","Adjusts saturation of light transmitted through the material.",0,2,.01,1.02),contrast:E("Surface","Contrast","Adjusts the contrast of the transmitted image.",0,2,.01,1),brightness:E("Surface","Brightness","Scales transmitted light intensity.",0,2,.01,1),tint:{kind:"color",group:"Surface",label:"Tint color",description:"Color used for tint and wavelength-dependent absorption.",default:"#a7c7ec"},tintStrength:E("Surface","Tint strength","Mixes the tint into the transmitted image.",0,1,.01,0),absorption:E("Surface","Absorption","Attenuates transmitted light over the optical path.",0,3,.01,.04),highlight:E("Lighting","Highlight intensity","Energy of the direct edge highlight lobes.",0,3,.01,.85),highlightWidth:E("Lighting","Highlight width","Controls how broad direct highlights appear.",.04,1,.01,.28),reflection:E("Lighting","Environment reflection","Strength of the light reflected from the environment at curved edges.",0,2,.01,.42),internalReflection:E("Lighting","Internal reflection","Strength of the displaced secondary reflection through the bevel.",0,1,.01,.35),fresnel:E("Lighting","Fresnel","Scales the increase in reflectance at grazing angles.",0,2,.01,.8),aberration:E("Edge dispersion","Chromatic aberration","Adds lateral chromatic displacement along the transmitted normal.",0,7,.05,.32,"px"),dispersion:E("Edge dispersion","Dispersion intensity","Changes the refractive index independently for each wavelength.",0,1,.01,.04),dispersionEnabled:E("Edge dispersion","Enable edge dispersion","0 restores monochromatic transmission. 1 enables the RGB rays.",0,1,1,1),dispersionWidth:E("Edge dispersion","Dispersion width","Width of the chromatic zone measured inward from the silhouette.",1,96,1,23,"px"),dispersionRed:E("Edge dispersion","Red offset","Signed offset for the red wavelength along the transmitted normal.",-2,2,.01,-.72),dispersionGreen:E("Edge dispersion","Green offset","Signed offset for the green wavelength along the transmitted normal.",-2,2,.01,0),dispersionBlue:E("Edge dispersion","Blue offset","Signed offset for the blue wavelength along the transmitted normal.",-2,2,.01,1),dispersionFalloff:E("Edge dispersion","Falloff toward center","Higher values confine color separation to a narrower part of the edge zone.",.4,4,.05,1.35),dispersionThickness:E("Edge dispersion","Thickness influence","Mixes reference ray travel with the actual thickness of this material.",0,1,.01,.9),dispersionCurvature:E("Edge dispersion","Curvature influence","Scales the spectral strength with the lens curvature.",0,1,.01,.72),dispersionMaxShift:E("Edge dispersion","Maximum color shift","Limits the displacement of any color channel from the central ray.",0,24,.25,8,"px"),dispersionCenter:E("Edge dispersion","Center dispersion","Allows restrained dispersion outside the edge zone when nonzero.",0,1,.01,0),roughness:E("Surface","Micro-roughness","Adds micro-normal variation and softens reflections.",0,1,.01,.04),innerShadow:E("Lighting","Inner shadow","Intensity of the dark bevel facing away from light.",0,1,.01,.17),outerShadow:E("Lighting","Outer shadow","Intensity of the short contact shadow outside the shape.",0,1,.01,.18),caustics:E("Lighting","Caustics","Strength of an approximate light concentration just outside the edge.",0,1,.01,.05),ripple:E("Motion","Surface ripple","Amplitude of the optional procedural ripple field.",0,1,.01,0),elastic:E("Motion","Elastic response","Amount of surface deformation near the active pointer.",0,1,.01,0),animationSpeed:E("Motion","Animation speed","Scales the time of procedural surface motion.",0,4,.01,1),pointerResponse:E("Motion","Pointer response","How strongly the light responds to the active pointer.",0,1,.01,.22)}),Ie=Object.keys(K),Qe=Ie.filter(i=>i!=="tint");for(let i of Object.values(K))Object.freeze(i);var Ke=Object.freeze(Object.fromEntries(Ie.map(i=>[i,K[i].default])));function U(i={},e=Ke){let t={...e};for(let r of Qe){let n=i[r];if(typeof n!="number"||!Number.isFinite(n))continue;let{min:s,max:a}=K[r];t[r]=Math.max(s,Math.min(a,n))}return typeof i.tint=="string"&&/^#[\da-f]{6}$/i.test(i.tint)&&(t.tint=i.tint.toLowerCase()),t}function W(i){let e=/^#[\da-f]{6}$/i.test(i)?Number.parseInt(i.slice(1),16):16777215;return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]}var se=12,oe=class{program;#t;#e;#i;#s=0;#o=[];#c=new Float32Array(48);#a=new Float32Array(48);#m=new Float32Array(48);#d=new Float32Array(48);#x=new Float32Array(24);#p=new Float32Array(12*se*4);constructor(e){this.#t=e,this.program=De(e),this.#e=V(e.createTexture(),"fusion field array"),this.#i=X(e),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,se,12)}bind(e,t,r,n,s,a){let o=this.#t,u=this.program.loc,m=e.map(({object:c})=>{let d=Y(c.shape,c.width,c.height);return d?{analytic:d}:{data:s(c)}}),l=m.some(c=>c.data)?t:1;o.activeTexture(o.TEXTURE3),o.bindTexture(o.TEXTURE_2D_ARRAY,this.#e),this.#s<l&&(o.texImage3D(o.TEXTURE_2D_ARRAY,0,o.RG8,l,l,12,0,o.RG,o.UNSIGNED_BYTE,null),o.texParameteri(o.TEXTURE_2D_ARRAY,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D_ARRAY,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D_ARRAY,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D_ARRAY,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),this.#o.length=0,this.#s=l),e.forEach(({object:c,radius:d},h)=>{let{analytic:p,data:b}=m[h];this.#c.set([c.x+c.width/2,c.y+c.height/2,c.width,c.height],h*4),this.#a.set([Math.cos(c.rotation),Math.sin(c.rotation),p?.mode??-h-1,d],h*4),p&&this.#m.set(p.params,h*4),b&&(this.#d.set([b.padding,b.range,b.width,b.height],h*4),this.#o[h]!==b&&(o.texSubImage3D(o.TEXTURE_2D_ARRAY,0,0,0,h,b.width,b.height,1,o.RG,o.UNSIGNED_BYTE,b.data),this.#o[h]=b)),this.#x[h*2]=a(c);let g=c.material;this.#p.set([g.opacity,g.thickness,g.ior,g.distortion,g.refractionWidth,g.curvature,g.edgeRadius,g.edgeProfile,g.frost,g.blur,g.roughness,g.absorption,...W(g.tint),g.tintStrength,g.saturation,g.contrast,g.brightness,g.centerRefraction,g.highlight,g.highlightWidth,g.reflection,g.fresnel,g.aberration,g.dispersion,g.innerShadow,g.outerShadow,g.animationSpeed,g.pointerResponse,g.ripple*r,g.elastic*r,g.caustics,g.internalReflection,g.edgeRefraction,0,g.dispersionEnabled,g.dispersionWidth,g.dispersionFalloff,g.dispersionMaxShift,g.dispersionRed,g.dispersionGreen,g.dispersionBlue,g.dispersionCenter,g.dispersionThickness,g.dispersionCurvature,0,0],h*se*4)}),o.activeTexture(o.TEXTURE4),o.bindTexture(o.TEXTURE_2D,this.#i),o.texSubImage2D(o.TEXTURE_2D,0,0,0,se,e.length,o.RGBA,o.FLOAT,this.#p),o.uniform1i(u.uFusionCount,e.length),o.uniform1f(u.uFusionMix,n),o.uniform4fv(u.uFusionBox,this.#c),o.uniform4fv(u.uFusionTransform,this.#a),o.uniform4fv(u.uFusionShape,this.#m),o.uniform4fv(u.uFusionField,this.#d),o.uniform2fv(u.uFusionRecoil,this.#x)}dispose(){this.#t.deleteTexture(this.#e),this.#t.deleteTexture(this.#i),this.#t.deleteProgram(this.program.handle)}};var Je=Object.freeze({quality:"high",resolutionScale:1,textureScale:1,maxFPS:60,adaptive:!1,animation:!0}),J={low:{id:0,scale:.67,field:128},medium:{id:1,scale:.85,field:192},high:{id:2,scale:1,field:320},ultra:{id:3,scale:1,field:512}},Ze=Object.freeze({type:"rectangle",radius:24}),et=[{x:.2,y:-.22,z:.42,color:"#fcfdff",intensity:1,softness:.25},{x:.78,y:1.26,z:.35,color:"#dce9ff",intensity:.69,softness:.4}],pe=4,tt=28,it=12e6,P=(i,e,t)=>Math.min(t,Math.max(e,i)),D=(i,e)=>typeof i=="number"&&Number.isFinite(i)?i:e;function _e(i={},e=Je){let t=i.quality;return{quality:t!==void 0&&Object.hasOwn(J,t)?t:e.quality,resolutionScale:P(D(i.resolutionScale,e.resolutionScale),.25,2),textureScale:P(D(i.textureScale,e.textureScale),.25,2),maxFPS:P(D(i.maxFPS,e.maxFPS),1,120),adaptive:typeof i.adaptive=="boolean"?i.adaptive:e.adaptive,animation:typeof i.animation=="boolean"?i.animation:e.animation}}function nt(i){let e=i;return[e.displayWidth??e.videoWidth??e.naturalWidth??e.width??0,e.displayHeight??e.videoHeight??e.naturalHeight??e.height??0]}function Ce(i){return typeof HTMLVideoElement<"u"&&i instanceof HTMLVideoElement}function rt(i){return{type:i.type==="directional"?"directional":"point",x:P(D(i.x,.25),-5,6),y:P(D(i.y,.25),-5,6),z:P(D(i.z,.5),.04,5),color:i.color??"#ffffff",intensity:P(D(i.intensity,1),0,4),softness:P(D(i.softness,.35),0,1)}}var ge=class{id;#t;#e;#i;constructor(e,t,r){this.#t=e,this.id=t,this.#e={x:0,y:0,width:0,height:0,rotation:0,visible:!0,shape:Ze,fusionGroup:"",material:Object.freeze(U())},this.update(r)}get x(){return this.#e.x}get y(){return this.#e.y}get width(){return this.#e.width}get height(){return this.#e.height}get shape(){return this.#e.shape}get material(){return this.#e.material}get rotation(){return this.#e.rotation}get visible(){return this.#e.visible}get fusionGroup(){return this.#e.fusionGroup}update(e){let t=this.#e;return this.#e={x:P(D(e.x,t.x),-1e5,1e5),y:P(D(e.y,t.y),-1e5,1e5),width:P(D(e.width,t.width),0,32768),height:P(D(e.height,t.height),0,32768),rotation:D(e.rotation,t.rotation)%(2*Math.PI),visible:typeof e.visible=="boolean"?e.visible:t.visible,fusionGroup:typeof e.fusionGroup=="string"?e.fusionGroup.trim().slice(0,64):t.fusionGroup,shape:e.shape??t.shape,material:e.material?Object.freeze(U(e.material,t.material)):t.material},this.#t.invalidate(),this}contains(e,t){return this.distanceAt(e,t)<=0}distanceAt(e,t){let r=this.#e;if(!r.visible||r.width<=0||r.height<=0)return 1/0;let n=e-r.x-r.width*.5,s=t-r.y-r.height*.5,a=Math.sin(r.rotation),o=Math.cos(r.rotation),u=this.#i;return(!u||u.shape!==r.shape||u.width!==r.width||u.height!==r.height)&&(u={shape:r.shape,width:r.width,height:r.height,distance:te(r.shape,r.width,r.height)},this.#i=u),u.distance(n*o+s*a+r.width*.5,s*o-n*a+r.height*.5)}remove(){this.#t.remove(this)}},ae=class{canvas;gl;#t;#e;#i;#s=new ne;#o;#c=new Map;#a=[];#m=0;#d=null;#x=!0;#p=!1;#F=0;#L=0;#P=-1;#A;#C=[];#q=new Float32Array(pe*4);#N=new Float32Array(pe*4);#r=[];#ce=1;#S;#X=new WeakMap;#le=0;#l=new Map;#V=0;#u={x:0,y:0,active:!1,strength:0};#z;#O;#G=!0;#$=!0;#D=!1;#M=!1;#T=!1;#I=!0;#E=0;#g=1;#f=1;#U=1;#b=0;#v=0;#R=1;#H=-1/0;#Y=-1/0;#Q=0;#k=1;#K=-1/0;#y=null;#h=[];#n={fps:0,frameMs:0,gpuMs:null,frames:0,width:0,height:0,renderScale:1,objectsDrawn:0,textures:0};constructor(e,t={}){this.canvas=e;let r=e.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,powerPreference:t.powerPreference??"high-performance",preserveDrawingBuffer:t.preserveDrawingBuffer??!1});if(!r)throw new Error("Liquid Glass Engine requires WebGL 2.");this.gl=r,this.#e=_e(t.settings),this.#i=Q(t.fusion),this.#t=this.#J(),e.addEventListener("webglcontextlost",this.#Z),e.addEventListener("webglcontextrestored",this.#ee),this.setBackground(t.background??null),this.setLights(t.lights??et),this.resize(),t.observe!==!1&&typeof ResizeObserver<"u"&&(this.#z=new ResizeObserver(()=>{this.#$&&!this.#T&&this.resize()}),this.#z.observe(e)),t.observe!==!1&&typeof IntersectionObserver<"u"&&(this.#O=new IntersectionObserver(([n])=>{this.#G=!!n?.isIntersecting,this.#G?this.invalidate():this.#_()}),this.#O.observe(e)),document.addEventListener("visibilitychange",this.#te),t.autoStart!==!1&&this.start()}get stats(){return{...this.#n}}get settings(){return{...this.#e}}get objects(){return this.#r.slice()}get fusion(){return{...this.#i}}get fusionLinks(){return[...this.#c.values()].filter(([e,t])=>e.fusionGroup&&e.fusionGroup===t.fusionGroup)}get contextLost(){return this.#M||this.gl.isContextLost()}setFusion(e){this.#w(),this.#i=Q(e,this.#i),this.#i.mode==="disabled"&&(this.#s.reset(),this.#a=[],this.#o?.dispose(),this.#o=void 0),this.invalidate()}setFusionLink(e,t,r=!0){if(this.#w(),e===t||!this.#r.includes(e)||!this.#r.includes(t))throw new TypeError("Fusion links require two different objects from this engine.");let n=re(e.id,t.id);if(r){if(!e.fusionGroup||e.fusionGroup!==t.fusionGroup)throw new RangeError("Fusion links require the same nonempty group.");this.#c.set(n,[e,t])}else this.#c.delete(n);this.invalidate()}add(e){this.#w();let t=new ge(this,this.#ce++,e);return this.#r.push(t),this.invalidate(),t}update(e,t){if(!this.#r.includes(e))throw new Error("Liquid Glass: object does not belong to this scene.");return e.update(t)}remove(e){let t=this.#r.indexOf(e);if(t<0)return!1;this.#r.splice(t,1);for(let[r,n]of this.#c)n.includes(e)&&this.#c.delete(r);return this.invalidate(),!0}bringToFront(e){let t=this.#r.indexOf(e);t<0||t===this.#r.length-1||(this.#r.push(...this.#r.splice(t,1)),this.invalidate())}clear(){this.#r.length=0,this.#c.clear(),this.#a=[],this.#s.reset(),this.#j(),this.invalidate()}hitTest(e,t){for(let r=this.#r.length-1;r>=0;r--){let n=this.#r[r];if(n.contains(e,t))return n}for(let r of this.#a){let n=r[0].object,s=r[0].radius,a=n.distanceAt(e,t)-this.#s.offset(n),o=a;for(let{object:u,radius:m}of r.slice(1)){let l=u.distanceAt(e,t)-this.#s.offset(u),c=Math.max(.001,Math.min(s,m)),d=P(.5+.5*(l-a)/c,0,1);a=l*(1-d)+a*d-c*d*(1-d),s=m*(1-d)+s*d,l<o&&(n=u,o=l)}if(a<=0)return n}}resize(e,t,r){if(this.#T)return;let n=this.canvas.getBoundingClientRect();this.#$=e===void 0&&t===void 0,this.#g=Math.max(1,D(e,n.width||this.canvas.clientWidth||1)),this.#f=Math.max(1,D(t,n.height||this.canvas.clientHeight||1)),this.#U=P(D(r,window.devicePixelRatio||1),.25,4),this.invalidate()}setBackground(e){if(this.#w(),this.#A?.(),this.#A=void 0,this.#d=e,this.#p=!1,this.#x=!0,this.#F=0,this.#L=0,this.#P=-1,e?.kind==="media"&&e.element instanceof EventTarget){let t=e.element,r=["load","loadeddata","seeked","play","pause","resize"],n=()=>{this.#x=!0,this.#p=!1,this.invalidate()};r.forEach(s=>t.addEventListener(s,n)),this.#A=()=>r.forEach(s=>t.removeEventListener(s,n))}this.invalidate()}refreshBackground(){this.#x=!0,this.#p=!1,this.invalidate()}setSettings(e){this.#w();let t=_e(e,this.#e);(t.quality!==this.#e.quality||t.textureScale!==this.#e.textureScale)&&this.#j(),(t.adaptive!==this.#e.adaptive||t.quality!==this.#e.quality)&&(this.#k=1),this.#e=t,this.invalidate()}setLights(e){this.#w(),this.#C=e.slice(0,pe).map(rt),this.#C.forEach((t,r)=>{let n=t.type==="directional"?-t.intensity:t.intensity;this.#q.set([t.x,t.y,t.z,n],r*4),this.#N.set([...W(t.color),t.softness],r*4)}),this.invalidate()}setPointer(e,t,r=!0){this.#u.x=D(e,this.#u.x),this.#u.y=D(t,this.#u.y),this.#u.active=r,this.invalidate()}invalidate(){this.#I=!0,this.#ie()}start(){this.#w(),this.#D=!0,this.invalidate()}stop(){this.#D=!1,this.#_()}render(e=performance.now()){if(this.#T||this.#M||this.gl.isContextLost())return;let t=performance.now(),r=this.#Y,n=Number.isFinite(r)?Math.max(0,e-r):0;this.#m=Number.isFinite(r)?n*.001:1/60,this.#Y=e,this.#I=!1,this.#e.animation&&(this.#Q+=Math.min(n,100)*.001);let s=this.#u,a=s.active&&this.#e.animation?1:0,o=n>0?1-Math.exp(-n/85):.35;s.strength+=(a-s.strength)*o,Math.abs(s.strength-a)<.003&&(s.strength=a),this.#he(),this.#de(e,n),this.#fe();let u=this.gl,m=null;this.#y&&this.#h.length<3&&this.#n.frames%4===0&&(m=u.createQuery(),m&&u.beginQuery(this.#y.TIME_ELAPSED_EXT,m));try{this.#be()}finally{m&&this.#y&&(u.endQuery(this.#y.TIME_ELAPSED_EXT),this.#h.push(m))}if(n>0&&n<300){let l=1e3/n;this.#n.fps=this.#n.fps?this.#n.fps*.88+l*.12:l}else n>=300&&(this.#n.fps=0);this.#n.frames++,this.#n.frameMs=performance.now()-t,this.#n.textures=4+this.#l.size+(this.#o?2:0)}dispose(){if(this.#T)return;this.#T=!0,this.stop(),this.#z?.disconnect(),this.#O?.disconnect(),this.#A?.(),this.canvas.removeEventListener("webglcontextlost",this.#Z),this.canvas.removeEventListener("webglcontextrestored",this.#ee),document.removeEventListener("visibilitychange",this.#te),this.#j(),this.#o?.dispose(),this.#o=void 0,this.#s.reset(),this.#a=[],this.#c.clear(),this.#se();let{gl:e}=this,{background:t,glass:r,vao:n,media:s,empty:a}=this.#t;e.deleteProgram(t.handle),e.deleteProgram(r.handle),e.deleteVertexArray(n),e.deleteTexture(s),e.deleteTexture(a),this.#h.forEach(o=>e.deleteQuery(o)),this.#h.length=0,this.#r.length=0,this.#d=null,this.#n.textures=0}#w(){if(this.#T)throw new Error("Liquid Glass: the engine has been disposed.")}#J(){let e=this.gl;e.disable(e.BLEND),e.disable(e.DEPTH_TEST),e.disable(e.DITHER),e.pixelStorei(e.UNPACK_ALIGNMENT,1),this.#y=e.getExtension("EXT_disjoint_timer_query_webgl2");let t=e.getParameter(e.MAX_VIEWPORT_DIMS);return this.#R=Math.min(t[0],t[1],e.getParameter(e.MAX_TEXTURE_SIZE)),Ge(e)}#Z=e=>{e.preventDefault(),this.#M=!0,this.#_(),this.#l.clear(),this.#o=void 0,this.#S=void 0,this.#h.length=0,this.#n.gpuMs=null,this.#n.textures=0,this.#b=this.#v=0,this.canvas.dispatchEvent(new CustomEvent("liquidglasscontextlost"))};#ee=()=>{try{this.#t=this.#J(),this.#F=this.#L=0,this.#P=-1,this.#M=!1,this.refreshBackground(),this.canvas.dispatchEvent(new CustomEvent("liquidglasscontextrestored"))}catch(e){this.#B(e)}};#te=()=>{document.hidden?this.#_():this.invalidate()};#B(e){this.canvas.dispatchEvent(new CustomEvent("liquidglasserror",{detail:e}))}#ie(){this.#D&&!this.#M&&!this.#E&&this.#G&&!document.hidden&&(this.#E=requestAnimationFrame(this.#ue))}#_(){this.#E&&cancelAnimationFrame(this.#E),this.#E=0}#ne(){let e=this.#d;return!e||this.#p?!1:e.kind==="texture"?e.dynamic!==!1:Ce(e.element)?e.dynamic!==!1&&!e.element.paused&&!e.element.ended:e.dynamic===!0}#re(){if(!this.#e.animation)return!1;if(this.#s.moving)return!0;let e=this.#u.active?1:0;return this.#u.strength!==e||this.#r.some(t=>t.visible&&t.material.opacity>0&&t.material.ripple>0&&t.material.animationSpeed>0)}#ue=e=>{if(this.#E=0,!this.#D||this.#M||!this.#G||document.hidden||!this.#I&&!this.#ne()&&!this.#re())return;let t=1e3/this.#e.maxFPS,r=performance.now(),n=r-this.#H;if(n>=t-1.3){let s=Number.isFinite(n)?P(n-t,0,Math.min(t*.66,12)):0;this.#H=r-s;try{this.render(e)}catch(a){this.#B(a);return}}(this.#I||this.#ne()||this.#re())&&this.#ie()};#he(){let{gl:e}=this;if(!(!this.#y||!this.#h.length)){if(e.getParameter(this.#y.GPU_DISJOINT_EXT)){this.#h.forEach(t=>e.deleteQuery(t)),this.#h.length=0,this.#n.gpuMs=null;return}for(;this.#h[0]&&e.getQueryParameter(this.#h[0],e.QUERY_RESULT_AVAILABLE);){let t=this.#h.shift(),r=e.getQueryParameter(t,e.QUERY_RESULT)/1e6;this.#n.gpuMs=this.#n.gpuMs===null?r:this.#n.gpuMs*.78+r*.22,e.deleteQuery(t)}}}#de(e,t){if(!this.#e.adaptive||e-this.#K<650||t<=0||t>200)return;let r=1e3/this.#e.maxFPS,n=this.#n.gpuMs??Math.max(this.#n.frameMs,t>r*1.45?t*.93:0),s=n>r*.92?this.#k*.87:this.#k+(n<r*.61?.045:0);this.#k=P(s,.55,1),this.#K=e}#fe(){let{gl:e}=this,t=J[this.#e.quality],r=this.#e.resolutionScale*this.#k*t.scale,n=this.#U*r,s=Math.min(n,this.#R/this.#g,this.#R/this.#f,Math.sqrt(it/(this.#g*this.#f))),a=Math.max(1,Math.round(this.#g*s)),o=Math.max(1,Math.round(this.#f*s));if(this.#S&&a===this.#b&&o===this.#v)return;this.#se(),this.canvas.width!==a&&(this.canvas.width=a),this.canvas.height!==o&&(this.canvas.height=o),e.viewport(0,0,a,o);let u=me(e,a,o);try{this.#S=[u,me(e,a,o)]}catch(m){throw e.deleteFramebuffer(u.frame),e.deleteTexture(u.image),m}this.#b=a,this.#v=o,this.#n.width=a,this.#n.height=o,this.#n.renderScale=s/this.#U}#se(){for(let e of this.#S??[])this.gl.deleteFramebuffer(e.frame),this.gl.deleteTexture(e.image);this.#S=void 0}#j(){this.#l.forEach(e=>this.gl.deleteTexture(e.texture)),this.#l.clear()}#W(e,t){let r=this.#X.get(e);r===void 0&&(r=this.#le++,this.#X.set(e,r));let n=J[this.#e.quality],s=Math.min(this.#R,Math.round(n.field*this.#e.textureScale)),a=[r,t.width,t.height,s].join(":"),o=this.#l.get(a);if(o)return o.stamp=++this.#V,o;let u=Re(e,t.width,t.height,s,48,128),m=this.gl;m.pixelStorei(m.UNPACK_FLIP_Y_WEBGL,!1);let l=X(m);m.texImage2D(m.TEXTURE_2D,0,m.RG8,u.width,u.height,0,m.RG,m.UNSIGNED_BYTE,u.data);let c={...u,texture:l,stamp:++this.#V};if(this.#l.set(a,c),this.#l.size>tt){let d=a;for(let[h,p]of this.#l)p.stamp<this.#l.get(d).stamp&&(d=h);this.gl.deleteTexture(this.#l.get(d).texture),this.#l.delete(d)}return c}#me(e){let t=this.gl,r=this.#d,n=null,s=this.#g,a=this.#f,o=!1;t.activeTexture(t.TEXTURE0);try{if(r?.kind==="texture"){if(n=r.getTexture(t),n&&!t.isTexture(n))throw new TypeError("Liquid Glass: background texture must be initialized in the engine WebGL context.");s=r.width??s,a=r.height??a,o=r.flipY===!0}else if(r?.kind==="media"&&!this.#p){let d=r.element;if([s,a]=nt(d),s>this.#R||a>this.#R)throw new RangeError("Liquid Glass: background exceeds this GPU's maximum texture dimensions.");let h=Ce(d),p=h&&d.currentTime!==this.#P,b=s!==this.#F||a!==this.#L;s>0&&a>0&&(!h||d.readyState>=2)&&((this.#x||b||(h?p:r.dynamic===!0))&&(t.bindTexture(t.TEXTURE_2D,this.#t.media),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),b?t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,d):t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,d),this.#F=s,this.#L=a,this.#P=h?d.currentTime:-1,this.#x=!1),o=!0,n=this.#t.media)}}catch(d){this.#p=!0,this.#B(d)}if(t.bindFramebuffer(t.FRAMEBUFFER,e.frame),t.viewport(0,0,this.#b,this.#v),t.bindVertexArray(this.#t.vao),t.disable(t.SCISSOR_TEST),t.disable(t.BLEND),!n){t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT);return}let u=r?.fit??"cover",m=1,l=1;if(u!=="stretch"){let d=this.#g/this.#f/(s/a);m=u==="cover"?Math.min(1,d):Math.max(1,d),l=u==="cover"?Math.min(1,1/d):Math.max(1,1/d)}let{background:c}=this.#t;t.useProgram(c.handle),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n),t.uniform2f(c.loc.uFit,m,l),t.uniform1i(c.loc.uFlip,Number(o)),t.drawArrays(t.TRIANGLES,0,3)}#pe(e,t,r){if(!e.visible||e.material.opacity<=0||e.width<1||e.height<1)return null;let n=e.width*.5,s=e.height*.5,a=e.x+n,o=e.y+s,u=e.material.outerShadow>0?(3+Math.sqrt(e.material.thickness)*1.67)*3.8:e.material.caustics>0?15:3,m=this.#e.animation&&e.material.elastic>0?Math.min(e.width,e.height)*.09:0,l=u+m+4+Math.abs(this.#s.offset(e)),c=Math.abs(t)*n+Math.abs(r)*s+l,d=Math.abs(r)*n+Math.abs(t)*s+l;return this.#oe(a-c,o-d,a+c,o+d)}#oe(e,t,r,n){let s=this.#b/this.#g,a=this.#v/this.#f,o=P(Math.floor(e*s),0,this.#b),u=P(Math.ceil(r*s),0,this.#b),m=P(Math.floor((this.#f-n)*a),0,this.#v),l=P(Math.ceil((this.#f-t)*a),0,this.#v);return o<u&&m<l?{x:o,y:m,right:u,top:l}:null}#ge(){if(this.#i.mode!=="disabled"){let r=this.#r.filter(n=>n.fusionGroup&&n.visible&&n.material.opacity>0&&n.width>=1&&n.height>=1);this.#a=this.#s.step(r,this.#i,new Set(this.fusionLinks.map(([n,s])=>re(n.id,s.id))),this.#m,this.#e.animation)}let e=new Map;if(this.#a.length){let r=new Map(this.#r.map((n,s)=>[n,s]));for(let n of this.#a){let s=n.reduce((a,o)=>r.get(a.object)>r.get(o.object)?a:o);for(let{object:a}of n)e.set(a,a===s.object?n:[])}}let t=[];for(let r of this.#r){let n=e.get(r);if(n&&!n.length)continue;if(!n){let l=Math.cos(r.rotation),c=Math.sin(r.rotation),d=this.#pe(r,l,c);d&&t.push({object:r,cos:l,sin:c,bounds:d});continue}let s=1/0,a=1/0,o=-1/0,u=-1/0;for(let{object:l,radius:c}of n){let d=Math.abs(Math.cos(l.rotation)),h=Math.abs(Math.sin(l.rotation)),p=c*.4+56+Math.min(l.width,l.height)*.075,b=(d*l.width+h*l.height)/2+p,g=(h*l.width+d*l.height)/2+p,x=l.x+l.width/2,f=l.y+l.height/2;s=Math.min(s,x-b),o=Math.max(o,x+b),a=Math.min(a,f-g),u=Math.max(u,f+g)}let m=this.#oe(s,a,o,u);m&&t.push({object:r,cos:1,sin:0,bounds:m,members:n})}return t}#ae(e,t,r){let n=this.gl,{x:s,y:a,right:o,top:u}=r;n.disable(n.SCISSOR_TEST),n.bindFramebuffer(n.READ_FRAMEBUFFER,e.frame),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,t?.frame??null),n.blitFramebuffer(s,a,o,u,s,a,o,u,n.COLOR_BUFFER_BIT,n.NEAREST)}#be(){let{gl:e}=this,[t,r]=this.#S,n={x:0,y:0,right:this.#b,top:this.#v};this.#me(t);let s=n,{glass:a,empty:o}=this.#t,u=this.#ge();u.length||this.#ae(t,null,n);for(let m=0;m<u.length;m++){let{object:l,bounds:c,cos:d,sin:h,members:p}=u[m],b=!p&&l.shape.type==="morph"?l.shape:void 0,g=b?.from??l.shape,x=p?null:Y(g,l.width,l.height);e.activeTexture(e.TEXTURE1);let f=x||p?null:this.#W(g,l);e.bindTexture(e.TEXTURE_2D,f?.texture??o);let w=null,S=null;b&&(w=Y(b.to,l.width,l.height),e.activeTexture(e.TEXTURE2),S=w?null:this.#W(b.to,l),e.bindTexture(e.TEXTURE_2D,S?.texture??o));let M=m===u.length-1;this.#ae(t,M?null:r,M?n:s),e.bindFramebuffer(e.FRAMEBUFFER,M?null:r.frame),e.enable(e.SCISSOR_TEST),e.scissor(c.x,c.y,c.right-c.x,c.top-c.y);let v=l.material,R=this.#e.animation?1:0;p&&(this.#o??=new oe(e));let A=p?this.#o.program:a;e.useProgram(A.handle);let y=A.loc;if(p){let L=Math.min(1024,Math.max(16,Math.round(J[this.#e.quality].field*this.#e.textureScale)))+1;this.#o.bind(p,L,R,this.#i.materialMix,T=>this.#W(T.shape,T),T=>this.#s.offset(T))}e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.image);let I=v.blur+v.frost*(2.5+v.thickness*.12)+v.roughness*1.1>3.8||!!p?.some(({object:{material:L}})=>L.blur+L.frost*(2.5+L.thickness*.12)+L.roughness*1.1>3.8);I&&(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D)),e.uniform1f(y.uMipScale,I?this.#b/this.#g:0),e.uniform2f(y.uViewport,this.#g,this.#f),e.uniform2f(y.uCenter,l.x+l.width*.5,l.y+l.height*.5),e.uniform2f(y.uSize,l.width,l.height),e.uniform2f(y.uRotation,d,h),p||(e.uniform1f(y.uRecoil,this.#s.offset(l)),e.uniform1i(y.uShape,x?.mode??0)),x&&e.uniform4f(y.uShapeParams,...x.params),f&&e.uniform2f(y.uFieldSpec,f.padding,f.range),p||e.uniform1f(y.uMorphProgress,b?P(D(b.progress,0),0,1):-1),b&&(e.uniform1i(y.uMorphShape,w?.mode??0),w&&e.uniform4f(y.uMorphParams,...w.params),S&&e.uniform2f(y.uMorphSpec,S.padding,S.range)),e.uniform1i(y.uQuality,J[this.#e.quality].id),e.uniform1f(y.uTime,this.#Q),e.uniform3f(y.uPointer,this.#u.x,this.#u.y,this.#u.strength*R),e.uniform1i(y.uLightCount,this.#C.length),e.uniform4fv(y.uLights,this.#q),e.uniform4fv(y.uLightColors,this.#N),e.uniform4f(y.uTransmission,v.opacity,v.thickness,v.ior,v.distortion),e.uniform4f(y.uProfile,v.refractionWidth,v.curvature,v.edgeRadius,v.edgeProfile),e.uniform4f(y.uFinish,v.frost,v.blur,v.roughness,v.absorption),e.uniform4f(y.uColor,...W(v.tint),v.tintStrength),e.uniform4f(y.uColorGrade,v.saturation,v.contrast,v.brightness,v.centerRefraction),e.uniform4f(y.uLighting,v.highlight,v.highlightWidth,v.reflection,v.fresnel),e.uniform4f(y.uEffects,v.aberration,v.dispersion,v.innerShadow,v.outerShadow),e.uniform4f(y.uMotion,v.animationSpeed,v.pointerResponse,v.ripple*R,v.elastic*R),e.uniform3f(y.uExtra,v.caustics,v.internalReflection,v.edgeRefraction),e.uniform4f(y.uSpectrumA,v.dispersionEnabled,v.dispersionWidth,v.dispersionFalloff,v.dispersionMaxShift),e.uniform4f(y.uSpectrumB,v.dispersionRed,v.dispersionGreen,v.dispersionBlue,v.dispersionCenter),e.uniform2f(y.uSpectrumC,v.dispersionThickness,v.dispersionCurvature),e.drawArrays(e.TRIANGLES,0,3),I&&e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),s=c,[t,r]=[r,t]}e.disable(e.SCISSOR_TEST),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindVertexArray(null),this.#n.objectsDrawn=u.length}};function k(i,e,t,r,n,s){return Object.freeze({id:i,name:e,description:t,material:Object.freeze(U(r)),reference:n,...s?{fusion:Object.freeze(s)}:{}})}var st=Object.freeze([k("classic","Classic Liquid Glass","Clear center, rounded shoulder, and restrained grazing reflections.",{}),k("crystal","Crystal Clear","Sharp transmission and a narrow, high-contrast polished edge.",{thickness:20,curvature:.3,refractionWidth:18,edgeRadius:8,edgeProfile:.88,frost:0,roughness:.004,absorption:0,reflection:.62,highlight:1.15,highlightWidth:.16,aberration:.24}),k("frosted","Frosted Glass","Broad scattering with a softly illuminated bevel.",{thickness:15,distortion:.73,frost:.7,blur:14,roughness:.36,tintStrength:.045,saturation:.88,curvature:.14,highlightWidth:.5,reflection:.23,innerShadow:.12}),k("thick","Thick Optical Glass","Deep ray travel, a wide bevel, and a visible internal reflection.",{thickness:55,ior:1.62,distortion:1.25,refractionWidth:45,edgeRadius:26,curvature:.35,reflection:.95,innerShadow:.28,aberration:.65,dispersion:.075,caustics:.18}),k("thin","Thin Glass","A shallow slab with limited displacement and a fine rim.",{thickness:6,ior:1.43,curvature:.06,edgeRadius:3,refractionWidth:10,edgeRefraction:.62,reflection:.22,highlight:.54,highlightWidth:.12,outerShadow:.09,caustics:0}),k("water","Water Glass","Low-index transmission through a moving, soft liquid surface.",{thickness:29,ior:1.333,distortion:1.45,curvature:.57,refractionWidth:42,frost:0,ripple:.3,elastic:.32,roughness:.024,reflection:.52,aberration:.12,dispersion:.02}),k("soft","Soft Glass","A long optical transition with diffuse highlights and mild defocus.",{thickness:18,curvature:.25,refractionWidth:47,edgeRadius:27,edgeProfile:1.85,frost:.26,blur:3.5,roughness:.27,highlight:.57,highlightWidth:.66,outerShadow:.09,aberration:.05}),k("dark","Dark Glass","Absorbing, cool smoke glass with a crisp specular rim.",{thickness:36,ior:1.54,tint:"#243760",tintStrength:.15,absorption:.78,brightness:.91,saturation:.78,frost:.12,reflection:.67,highlight:.92,highlightWidth:.19,innerShadow:.29}),k("bright","Bright Glass","A strongly lit bevel and neutral transmission in a low-key scene.",{thickness:20,edgeRadius:15,curvature:.28,brightness:1.12,fresnel:1.38,highlight:1.42,highlightWidth:.36,reflection:.38,frost:.04,absorption:0,outerShadow:.12}),k("convex","Convex Lens","Strong magnification across the center with a polished shoulder.",{thickness:41,ior:1.53,curvature:1.46,centerRefraction:1.33,refractionWidth:35,edgeRadius:18,edgeRefraction:.82,reflection:.53,frost:0,roughness:.01,aberration:.48}),k("concave","Concave Lens","Negative surface curvature shrinks the central image.",{thickness:38,ior:1.57,curvature:-1.32,centerRefraction:1.27,edgeRefraction:.85,refractionWidth:28,edgeRadius:12,frost:0,reflection:.58,aberration:.44}),k("iridescent","Iridescent Glass","Controlled spectral separation concentrated at the optical shoulder.",{thickness:33,ior:1.61,distortion:1.18,aberration:2.45,dispersion:.34,edgeRadius:16,refractionWidth:32,roughness:.06,saturation:1.12,reflection:.68,highlight:.84}),k("minimal","Minimal Glass","Subtle edge bending and modest reflectance for compact controls.",{thickness:10,curvature:.1,distortion:.6,ior:1.41,refractionWidth:12,edgeRadius:5,frost:0,reflection:.16,fresnel:.42,highlight:.4,aberration:0,dispersion:0,caustics:0}),k("heavy","Heavy Crystal","Dense, steep crystal with concentrated reflections and pronounced ray bending.",{thickness:72,ior:1.78,distortion:1.38,edgeRadius:22,edgeProfile:.72,refractionWidth:49,curvature:.56,reflection:1.3,fresnel:1.25,highlight:1.33,innerShadow:.36,outerShadow:.31,aberration:.9,caustics:.29}),k("adaptive","Adaptive Glass","Moderate optical depth with grazing reflections that follow the pointer.",{thickness:23,refractionWidth:26,edgeRadius:11,frost:.11,blur:1.5,highlight:.97,reflection:.46,fresnel:.94,pointerResponse:.72,elastic:.18}),k("reference-1","01 \xB7 Frosted Bubble","Icy blue matte transmission, a slim gleaming edge, and diffuse shadows.",{thickness:18,ior:1.46,curvature:.15,refractionWidth:23,edgeRadius:8,edgeProfile:.85,frost:.7,blur:17.5,tint:"#cde3ff",tintStrength:.026,brightness:1.025,roughness:.2,reflection:.37,fresnel:1.05,highlight:1.07,highlightWidth:.18,innerShadow:.11,outerShadow:.16,aberration:.12},1),k("reference-2","02 \xB7 Steel Blue Controls","Gray-blue transmission and compact polished rim highlights.",{thickness:12,ior:1.45,curvature:.13,distortion:.9,refractionWidth:15,edgeRadius:6,frost:.24,blur:2.8,tint:"#728ca6",tintStrength:.065,reflection:.35,fresnel:.96,highlight:.92,highlightWidth:.28,roughness:.11,outerShadow:.25,aberration:.08},2),k("reference-3","03 \xB7 Spectral Crystal","A clear face with a thin, bright spectral bead over bright colors.",{thickness:30,ior:1.65,distortion:1.16,curvature:.26,edgeRadius:12,refractionWidth:20,edgeProfile:.78,fresnel:1.15,reflection:.81,highlight:1.3,highlightWidth:.21,aberration:1.47,dispersion:.23,roughness:.016,frost:0,outerShadow:.12},3),k("reference-4","04 \xB7 Landscape Lens","Deep circular lens that shifts the skyline and keeps the central image clear.",{thickness:28,ior:1.52,distortion:.96,curvature:.82,centerRefraction:1.07,edgeRadius:9,refractionWidth:18,edgeRefraction:.65,frost:0,reflection:.79,fresnel:1.2,highlight:1.13,highlightWidth:.23,innerShadow:.2,outerShadow:.21},4),k("reference-5","05 \xB7 Satin Control Set","Mild scattering with a broader bottom light and smooth edges.",{thickness:17,ior:1.46,distortion:.76,curvature:.18,refractionWidth:22,edgeRadius:12,edgeProfile:1.32,frost:.27,blur:4.25,roughness:.16,tint:"#acbed3",tintStrength:.035,reflection:.34,fresnel:1,highlight:1.07,highlightWidth:.44,outerShadow:.29,aberration:0},5),k("reference-6","06 \xB7 Macro Crystal","Thick polished glass with separated layers of edge light.",{thickness:61,ior:1.66,distortion:1.26,curvature:.23,edgeRefraction:1.24,refractionWidth:38,edgeRadius:21,edgeProfile:.7,frost:0,roughness:.017,reflection:1.19,highlight:1.46,highlightWidth:.25,fresnel:1.28,innerShadow:.29,aberration:.58,dispersion:.08,caustics:.16},6),k("reference-7","07 \xB7 Saturated Timer","Narrow dark rim over warm transmission and a cool, polychromatic background.",{thickness:27,ior:1.55,distortion:1.18,curvature:.46,edgeRadius:9,refractionWidth:21,edgeProfile:.88,frost:.28,blur:4.5,roughness:.14,tint:"#50578b",tintStrength:.025,absorption:.17,saturation:1.13,contrast:1.08,reflection:.66,highlight:.63,highlightWidth:.12,fresnel:.85,innerShadow:.33,aberration:.54,dispersion:.072},7),k("subtle-edge-dispersion","Subtle Edge Dispersion","Narrow wavelength separation around sharp lettering.",{thickness:24,aberration:.58,dispersion:.13,dispersionWidth:17,dispersionMaxShift:2.4,frost:0,blur:0}),k("crystal-dispersion","Crystal Dispersion","Thick, clear glass with a focused cyan and warm spectral split.",{thickness:39,ior:1.59,edgeRefraction:1.2,curvature:.3,blur:0,frost:0,aberration:1.05,dispersion:.26,dispersionWidth:24,dispersionMaxShift:4.3,dispersionFalloff:1.55}),k("water-droplets","Water Droplets","Low-index droplets that meet quickly and recoil softly.",{ior:1.333,thickness:27,curvature:.76,frost:0,distortion:1.25,reflection:.54,dispersion:.08},void 0,{mode:"proximity",distance:45,bridgeThickness:26,tension:1.35,joinSpeed:2,splitSpeed:1.65}),k("liquid-mercury","Liquid Mercury","A dark, reflective liquid with a weighty neck.",{ior:1.82,thickness:49,curvature:.36,reflection:1.52,highlight:1.7,tint:"#bec7d6",tintStrength:.19,absorption:.39},void 0,{mode:"proximity",distance:39,bridgeThickness:36,inertia:1.3,tension:1.5,viscosity:.85}),k("elastic-glass","Elastic Glass","A resilient clear neck with visible damped rebound.",{thickness:34,ior:1.45,curvature:.88,reflection:.75,elastic:.17,dispersion:.11},void 0,{mode:"proximity",elasticity:.93,tension:.66,viscosity:.16,inertia:.7,oscillations:.9,splitSpeed:1.3}),k("soft-fusion","Soft Fusion","A broad, gently frosted junction.",{thickness:22,curvature:.13,absorption:.09,frost:.21,blur:2.2,edgeProfile:1.53,reflection:.47},void 0,{mode:"proximity",smoothness:1.27,bridgeThickness:32,viscosity:.63,joinSpeed:1.06,tension:.36}),k("viscous-glass","Viscous Glass","Slow flow and a lingering, narrow stretch on release.",{thickness:36,ior:1.53,curvature:.26,tint:"#e9c69e",tintStrength:.15,reflection:.61,edgeProfile:1.6},void 0,{mode:"proximity",viscosity:1.65,joinSpeed:.86,splitSpeed:.46,inertia:.96,bridgeThickness:23,oscillations:0}),k("magnetic-glass","Magnetic Glass","Long-range contact with a faster approach and strong pull.",{thickness:39,ior:1.57,curvature:.62,edgeProfile:.9,fresnel:1.1,dispersion:.16},void 0,{mode:"proximity",distance:96,attraction:1.76,bridgeThickness:34,tension:.8,joinSpeed:2.55,splitSpeed:1.55})]),ot=new Map(st.map(i=>[i.id,i]));function ze(i){return ot.get(i)}function ce(i,e={}){return{kind:"media",element:i,...e}}function Dt(i,e={}){return{kind:"texture",getTexture:i,...e}}async function be(i,{fit:e="cover",crossOrigin:t="anonymous",signal:r}={}){r?.throwIfAborted();let n=new Image;t!==null&&(n.crossOrigin=t),n.src=i;let s=()=>n.removeAttribute("src");r?.addEventListener("abort",s,{once:!0});try{return await n.decode(),ce(n,{fit:e,dynamic:!1})}catch(a){throw r?.throwIfAborted(),a}finally{r?.removeEventListener("abort",s)}}function Oe(i,e="cover"){return ce(i,{fit:e,dynamic:!0})}async function It(i,{rasterize:e,fit:t="cover",dynamic:r=!1}={}){let n=i.ownerDocument.defaultView;if(n&&i instanceof n.HTMLVideoElement)return Oe(i,t);if(n&&(i instanceof n.HTMLCanvasElement||i instanceof n.HTMLImageElement))return ce(i,{fit:t,dynamic:r});if(e)return ce(await e(i),{fit:t,dynamic:r});if(n&&i instanceof n.SVGSVGElement){let s=i.cloneNode(!0);s.hasAttribute("xmlns")||s.setAttribute("xmlns","http://www.w3.org/2000/svg");let a=new XMLSerializer().serializeToString(s),o=URL.createObjectURL(new Blob([a],{type:"image/svg+xml;charset=utf-8"}));try{return await be(o,{fit:t,crossOrigin:null})}finally{URL.revokeObjectURL(o)}}throw new TypeError("This DOM layer needs an application-supplied rasterize callback.")}async function _t(i={video:!0,audio:!1}){if(!navigator.mediaDevices?.getDisplayMedia)throw new Error("Display capture is unavailable in this browser or origin.");let e=await navigator.mediaDevices.getDisplayMedia(i),t=document.createElement("video");t.muted=!0,t.playsInline=!0,t.srcObject=e;let r=()=>{for(let n of e.getTracks())n.stop();t.pause(),t.srcObject=null};try{return await t.play(),{source:Oe(t),stream:e,stop:r}}catch(n){throw r(),n}}function $(i,e){if(!i||typeof i!="object"||Array.isArray(i))throw new TypeError(`${e} must be an object.`);return i}function C(i,e,t,r){if(typeof i!="number"||!Number.isFinite(i))throw new TypeError(`${e} must be a finite number.`);return Math.max(t,Math.min(r,i))}function xe(i,e){if(typeof i!="boolean")throw new TypeError(`${e} must be a boolean.`);return i}function at(i){let e=$(i,"Object"),t={x:C(e.x,"x",-1e5,1e5),y:C(e.y,"y",-1e5,1e5),width:C(e.width,"width",0,32768),height:C(e.height,"height",0,32768)};if(e.shape!==void 0&&(Ee(e.shape),t.shape=structuredClone(e.shape)),e.material!==void 0&&(t.material=U($(e.material,"Material"))),e.rotation!==void 0&&(t.rotation=C(e.rotation,"rotation",-1e6,1e6)%(2*Math.PI)),e.visible!==void 0&&(t.visible=xe(e.visible,"visible")),e.fusionGroup!==void 0){if(typeof e.fusionGroup!="string"||e.fusionGroup.length>64)throw new TypeError("Fusion group must be a short string.");t.fusionGroup=e.fusionGroup.trim()}return t}function ct(i){let e=$(i,"Settings"),t={};if(e.quality!==void 0){let r=e.quality;if(r!=="low"&&r!=="medium"&&r!=="high"&&r!=="ultra")throw new TypeError("Unknown render quality.");t.quality=r}return e.resolutionScale!==void 0&&(t.resolutionScale=C(e.resolutionScale,"resolutionScale",.25,2)),e.textureScale!==void 0&&(t.textureScale=C(e.textureScale,"textureScale",.25,2)),e.maxFPS!==void 0&&(t.maxFPS=C(e.maxFPS,"maxFPS",1,120)),e.adaptive!==void 0&&(t.adaptive=xe(e.adaptive,"adaptive")),e.animation!==void 0&&(t.animation=xe(e.animation,"animation")),t}function lt(i){let e=$(i,"Light"),t={x:C(e.x,"light.x",-5,6),y:C(e.y,"light.y",-5,6)};if(e.type!==void 0){if(e.type!=="point"&&e.type!=="directional")throw new TypeError("Unknown light type.");t.type=e.type}if(e.z!==void 0&&(t.z=C(e.z,"light.z",.04,5)),e.intensity!==void 0&&(t.intensity=C(e.intensity,"light.intensity",0,4)),e.softness!==void 0&&(t.softness=C(e.softness,"light.softness",0,1)),e.color!==void 0){if(typeof e.color!="string"||!/^#[\da-f]{6}$/i.test(e.color))throw new TypeError("Light color must be a six-digit hex.");t.color=e.color.toLowerCase()}return t}function Ue(i){let e=$(i,"Scene");if(e.version!==1)throw new RangeError("Unsupported scene config version.");if(!Array.isArray(e.objects)||e.objects.length>128)throw new RangeError("Provide an array of up to 128 objects.");let t={version:1,objects:e.objects.map(at)};if(e.scene!==void 0){if(e.scene!=="studio"&&e.scene!=="fusion"&&e.scene!=="chromatic")throw new TypeError("Unknown demo scene.");t.scene=e.scene}if(e.settings!==void 0&&(t.settings=ct(e.settings)),e.fusion!==void 0){let r=$(e.fusion,"Fusion"),n={};if(r.mode!==void 0){if(r.mode!=="disabled"&&r.mode!=="proximity"&&r.mode!=="manual")throw new TypeError("Invalid fusion mode.");n.mode=r.mode}for(let s of Object.keys(j))r[s]!==void 0&&(n[s]=C(r[s],s,j[s].min,j[s].max));t.fusion=Q(n)}if(e.fusionLinks!==void 0){if(!Array.isArray(e.fusionLinks)||e.fusionLinks.length>512)throw new RangeError("Provide up to 512 fusion links.");let r=new Set;t.fusionLinks=[];for(let n of e.fusionLinks){if(!Array.isArray(n)||n.length!==2||!n.every(m=>Number.isInteger(m)&&m>=0&&m<t.objects.length)||n[0]===n[1])throw new RangeError("Invalid fusion link.");let s=Math.min(...n),a=Math.max(...n),o=t.objects[s].fusionGroup;if(!o||o!==t.objects[a].fusionGroup)throw new RangeError("Fusion link must connect members of the same group.");let u=`${s}:${a}`;r.has(u)||t.fusionLinks.push([s,a]),r.add(u)}}if(e.lights!==void 0){if(!Array.isArray(e.lights)||e.lights.length>4)throw new RangeError("Provide an array of up to four lights.");t.lights=e.lights.map(lt)}if(e.background!==void 0){if(typeof e.background!="string"||e.background.length>128)throw new TypeError("Background must be a short source id.");t.background=e.background}if(e.stage!==void 0){let r=$(e.stage,"Stage");t.stage={width:C(r.width,"stage.width",1,8192),height:C(r.height,"stage.height",1,8192)}}return t}function Bt(i){return JSON.stringify(Ue(i),null,2)}function jt(i){if(i.length>1e6)throw new RangeError("Scene config exceeds 1 MB.");return Ue(JSON.parse(i))}var le=new WeakMap,ut=["x","y","width","height","rotation"],ht=Object.keys(K).filter(i=>i!=="tint"),ve=(i,e,t)=>i+(e-i)*t,dt=i=>1-(1-i)**3;function ft(i,e,t){let r={};for(let n of ht)i[n]!==e[n]&&(r[n]=ve(i[n],e[n],t));if(i.tint!==e.tint){let n=W(i.tint),s=W(e.tint);r.tint="#"+n.map((a,o)=>Math.round(ve(a,s[o],t)*255).toString(16).padStart(2,"0")).join("")}return r}function Nt(i,e,{duration:t=320,easing:r=dt,signal:n,respectReducedMotion:s=!0}={}){le.get(i)?.cancel();let a={x:i.x,y:i.y,width:i.width,height:i.height,rotation:i.rotation??0},o=i.shape,u={...i.material},m=U(e.material,u),l,c,d=0,h=new Promise(f=>{l=f}),p={cancel:()=>b("canceled"),finish:()=>b("finished"),finished:h};function b(f){c||(c=f,cancelAnimationFrame(d),n?.removeEventListener("abort",p.cancel),le.get(i)===p&&le.delete(i),f==="finished"&&i.update(e),l(f))}if(n?.aborted)return p.cancel(),p;if(!Number.isFinite(t)||t<=0||s&&globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return p.finish(),p;let g=performance.now();function x(f){let w=Math.min(1,(f-g)/t);if(w===1){p.finish();return}let S=Math.max(0,Math.min(1,r(w))),M={};for(let v of ut)e[v]!==void 0&&(M[v]=ve(a[v],e[v],S));e.material&&(M.material=ft(u,m,S)),e.shape&&o&&(M.shape={type:"morph",from:o,to:e.shape,progress:S}),e.visible&&(M.visible=!0),i.update(M),d=requestAnimationFrame(x)}return le.set(i,p),n?.addEventListener("abort",p.cancel,{once:!0}),d=requestAnimationFrame(x),p}function Qt(i="liquid-glass"){let e=customElements.get(i);if(e)return e;class t extends HTMLElement{static observedAttributes=["src","preset","radius"];engine=null;glass=null;#t=null;#e=null;#i=null;#s={};#o=null;#c;constructor(){super();let n=this.attachShadow({mode:"open"});n.innerHTML='<style>:host{position:relative;display:grid;place-items:center;isolation:isolate;min-width:1px;min-height:1px}canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1}</style><canvas part="canvas" aria-hidden="true"></canvas><slot></slot>',this.#c=n.querySelector("canvas"),this.addEventListener("pointermove",s=>{let a=this.getBoundingClientRect();this.engine?.setPointer(s.clientX-a.left,s.clientY-a.top)}),this.addEventListener("pointerleave",()=>this.engine?.setPointer(0,0,!1))}get material(){return this.#s}set material(n){this.#s=n,this.#a()}get shape(){let n=Number(this.getAttribute("radius")??24);return this.#o??{type:"rectangle",radius:Number.isFinite(n)?n:24}}set shape(n){this.#o=n,this.#a()}get backgroundSource(){return this.#i}set backgroundSource(n){this.#i=n,this.#m()}connectedCallback(){if(!this.engine)try{this.engine=new ae(this.#c),this.glass=this.engine.add({x:0,y:0,width:Math.max(1,this.clientWidth),height:Math.max(1,this.clientHeight),shape:this.shape}),this.#a(),this.#t=new ResizeObserver(()=>{let n=Math.max(1,this.clientWidth),s=Math.max(1,this.clientHeight);this.engine?.resize(n,s),this.glass?.update({width:n,height:s})}),this.#t.observe(this),this.#m(),this.engine.start()}catch(n){this.#d(n)}}disconnectedCallback(){this.#e?.abort(),this.#t?.disconnect(),this.#t=null,this.engine?.dispose(),this.engine=null,this.glass=null}attributeChangedCallback(n){n==="src"?this.#m():this.#a()}#a(){let n=ze(this.getAttribute("preset")??"classic");this.glass?.update({shape:this.shape,material:U(this.#s,n?.material)})}async#m(){if(this.#e?.abort(),!this.engine)return;let n=this.getAttribute("src");if(this.#i||!n){this.engine.setBackground(this.#i);return}let s=new AbortController;this.#e=s;try{let a=await be(n,{signal:s.signal});s.signal.aborted||this.engine?.setBackground(a)}catch(a){s.signal.aborted||this.#d(a)}finally{this.#e===s&&(this.#e=null)}}#d(n){this.dispatchEvent(new CustomEvent("liquid-glass-error",{detail:n,bubbles:!0,composed:!0}))}}return customElements.define(i,t),t}export{ge as GlassObject,ae as LiquidGlassEngine,B as MAX_FUSION_MEMBERS,Nt as animateGlass,Ee as assertShape,_t as captureDisplay,Re as compileShape,Ke as defaultMaterial,Qt as defineLiquidGlassElement,mt as distanceToShape,It as domBackground,Fe as fusionDefaults,j as fusionParameters,Y as getAnalyticShape,ze as getPreset,W as hexToRgb,be as imageBackground,te as makeShapeDistance,K as materialParameters,ce as mediaBackground,Ue as normalizeConfig,_e as normalizeSettings,jt as parseConfig,st as presets,Q as resolveFusion,U as resolveMaterial,Bt as serializeConfig,Je as settingsDefaults,Dt as textureBackground,Oe as videoBackground};
