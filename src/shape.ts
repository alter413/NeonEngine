import type { Shape, ShapePart, Vec2 } from './config.js';

const margin = .026;
export interface ShapeField { size:number; data:Uint8Array; inside:Uint8Array; nearest:Int32Array; count:number }

function draw(ctx:CanvasRenderingContext2D, shape:Shape): void {
  ctx.save();
  ctx.translate(margin,margin);
  ctx.scale(1-2*margin,1-2*margin);
  paint(ctx,shape);
  ctx.restore();
}
function paint(ctx:CanvasRenderingContext2D, shape:Shape): void {
  const p = new Path2D();
  switch(shape.type){
    case 'circle':
    case 'ellipse': p.ellipse(.5,.5,.5,.5,0,0,Math.PI*2); break;
    case 'rectangle': p.roundRect(0,0,1,1,shape.radius ?? 0); break;
    case 'polygon':
      shape.points.forEach(([x,y],i) => i===0 ? p.moveTo(x,y) : p.lineTo(x,y)); p.closePath(); break;
    case 'curve': {
      const points=shape.points;
      if (!points.length) return;
      p.moveTo(...points[0]);
      for(let i=1;i<points.length;) {
        if(i+2<points.length) {p.bezierCurveTo(...points[i],...points[i+1],...points[i+2]);i+=3;}
        else p.lineTo(...points[i++]);
      }
      ctx.lineWidth=shape.stroke ?? .025; ctx.stroke(p); return;
    }
    case 'path': {
      const [x,y,w,h]=shape.viewBox ?? [0,0,1,1];
      ctx.scale(1/w,1/h); ctx.translate(-x,-y);
      const path=new Path2D(shape.d);
      if(shape.stroke) {ctx.lineWidth=shape.stroke;ctx.stroke(path);}
      else ctx.fill(path,shape.rule ?? 'evenodd');
      return;
    }
    case 'text': {
      ctx.font=`${shape.weight ?? 700} 100px ${shape.family ?? 'system-ui'}`;
      const metrics=ctx.measureText(shape.text);
      const asc=metrics.actualBoundingBoxAscent||74, desc=metrics.actualBoundingBoxDescent||12;
      const left=metrics.actualBoundingBoxLeft, right=metrics.actualBoundingBoxRight;
      ctx.scale(.96/Math.max(1,left+right),.88/(asc+desc));
      ctx.fillText(shape.text,left+(left+right)*.02,asc+(asc+desc)*.068);
      return;
    }
    case 'mask': {
      const cv=document.createElement('canvas');
      cv.width=shape.width;cv.height=shape.height;
      const c=cv.getContext('2d')!, data=c.createImageData(cv.width,cv.height);
      shape.alpha.forEach((v,i)=>{data.data[i*4+3]=v;});
      c.putImageData(data,0,0);
      ctx.drawImage(cv,0,0,1,1);return;
    }
    case 'compound':
      for(const part of shape.parts) {
        const [x,y,w,h]=part.box;
        ctx.save();
        ctx.globalCompositeOperation=part.hole?'destination-out':'source-over';
        ctx.translate(x+w/2,y+h/2);
        ctx.rotate((part.rotation??0)*Math.PI/180);
        ctx.scale(w,h);ctx.translate(-.5,-.5);
        paint(ctx,part.shape);ctx.restore();
      }
      return;
  }
  ctx.fill(p);
}

function curveCommands(points:Vec2[]) {
  if(!points.length)return '';
  let d='M'+points[0].join(' ');
  for(let i=1;i<points.length;){
    if(i+2<points.length){d+=' C'+points.slice(i,i+3).flat().join(' ');i+=3;}
    else d+=' L'+points[i++].join(' ');
  }
  return d;
}

/** Tube animation follows the centerline rather than winding around stroke edges. */
function centerline(shape:Shape,size:number,arcs:Float32Array) {
  if(shape.type!=='curve'&&(shape.type!=='path'||!shape.stroke))return undefined;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',shape.type==='curve'?curveCommands(shape.points):shape.d);
  const [x,y,w,h]=shape.type==='path'?shape.viewBox??[0,0,1,1]:[0,0,1,1];
  try{
    const length=path.getTotalLength();
    if(length<=0||!Number.isFinite(length))return undefined;
    const steps=Math.max(64,Math.min(4096,Math.ceil(length/Math.min(w,h)*size*2)));
    const nearest=new Int32Array(size*size).fill(-1);
    for(let i=0;i<=steps;i++){
      const point=path.getPointAtLength(length*i/steps);
      const px=Math.floor((margin+(point.x-x)/w*(1-2*margin))*size);
      const py=Math.floor((margin+(point.y-y)/h*(1-2*margin))*size);
      if(px<0||py<0||px>=size||py>=size)continue;
      const index=py*size+px;
      nearest[index]=index;arcs[index]=i/steps;
    }
    spreadNearest(nearest,size);
    return nearest;
  }catch{return undefined;}
}

function spreadNearest(seeds:Int32Array,n:number): void {
  for (let pass=0;pass<4;pass++) {
    const step=pass%2===0?1:-1, start=step===1?0:n*n-1;
    for(let i=start;i>=0&&i<n*n;i+=step) {
      const x=i%n, y=(i-x)/n;
      let best=seeds[i], distance=best<0?Infinity:(best%n-x)**2+(Math.floor(best/n)-y)**2;
      for(const offset of [step,-step-n,-n,step-n,-step,step+n,n,-step+n]) {
        const j=i+offset;
        if(j<0||j>=n*n||Math.abs(j%n-x)>1) continue;
        const id=seeds[j];
        if(id<0) continue;
        const d=(id%n-x)**2+(Math.floor(id/n)-y)**2;
        if(d<distance) {best=id;distance=d;}
      }
      seeds[i]=best;
    }
  }
}

export function rasterShape(shape:Shape,size=192): ShapeField {
  const cv=document.createElement('canvas');cv.width=cv.height=size;
  const ctx=cv.getContext('2d',{willReadFrequently:true})!;
  ctx.scale(size,size);ctx.lineJoin='round';ctx.lineCap='round';
  draw(ctx,shape);
  const rgba=ctx.getImageData(0,0,size,size).data;
  const inside=new Uint8Array(size*size), nearest=new Int32Array(inside.length).fill(-1);
  let count=0;
  for(let i=0;i<inside.length;i++) if(rgba[i*4+3]>=128){inside[i]=1;nearest[i]=i;count++;}
  const arcs=new Float32Array(inside.length), boundary=new Int32Array(inside.length).fill(-1);
  const stride=size+1, edges:{a:number;b:number;pixel:number;used?:boolean}[]=[];
  const from = new Map<number,number[]>();
  const edge=(a:number,b:number,pixel:number)=>{
    const exits=from.get(a)??[];
    exits.push(edges.length); from.set(a,exits); edges.push({a,b,pixel});
  };
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=y*size+x,v=y*stride+x;
    if(!inside[i]) continue;
    if(y===0||!inside[i-size]) edge(v,v+1,i);
    if(x===size-1||!inside[i+1]) edge(v+1,v+1+stride,i);
    if(y===size-1||!inside[i+size]) edge(v+1+stride,v+stride,i);
    if(x===0||!inside[i-1]) edge(v+stride,v,i);
  }
  for(const start of edges) {
    if(start.used) continue;
    const chain = [];
    let item:typeof start|undefined=start;
    while(item&&!item.used) {
      item.used=true;chain.push(item.pixel);
      const next:number|undefined=from.get(item.b)?.find(index=>!edges[index].used);
      item=next===undefined?undefined:edges[next];
    }
    for(let i=0;i<chain.length;i++){boundary[chain[i]]=chain[i];arcs[chain[i]]=i/chain.length;}
  }
  spreadNearest(nearest,size);spreadNearest(boundary,size);
  const line=centerline(shape,size,arcs);
  const data = new Uint8Array(size*size*4);
  for(let i=0;i<inside.length;i++){
    const b=boundary[i], d=b<0?-1:(rgba[i*4+3]>0&&rgba[i*4+3]<255 ? (rgba[i*4+3]/255-.5)/size : (Math.hypot(i%size-b%size,Math.floor(i/size)-Math.floor(b/size))+.35)/size*(inside[i]?1:-1));
    const encoded=Math.round(Math.max(0,Math.min(1,.5+d*2))*65535);
    data[i*4]=encoded>>8;data[i*4+1]=encoded&255;
    data[i*4+2]=Math.round(255*(arcs[line?.[i]??b]||0));data[i*4+3]=rgba[i*4+3];
  }
  return {size,data,inside,nearest,count};
}
export function shapeContains(field:ShapeField,x:number,y:number): boolean {
  return x>=0&&x<1&&y>=0&&y<1&&field.inside[Math.floor(y*field.size)*field.size+Math.floor(x*field.size)]===1;
}
export function connectedShape(a:ShapePart,b:ShapePart,radius=.07): Shape {
  const center=([x,y,w,h]:ShapePart['box']):Vec2=>[x+w/2,y+h/2];
  return {type:'compound',parts:[
    {shape:{type:'curve',points:[center(a.box),center(b.box)],stroke:radius},box:[0,0,1,1]},
    a,b,
  ]};
}

/** Parses inert SVG geometry only. SVG paths must share its root viewBox. */
export function shapeFromSVG(source:string): Shape {
  const doc=new DOMParser().parseFromString(source,'image/svg+xml'), root=doc.documentElement;
  const dimensions=root.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number);
  if(root.localName!=='svg'||!dimensions||dimensions.length!==4||!dimensions.every(Number.isFinite)||dimensions[2]<=0||dimensions[3]<=0)
    throw new TypeError('Supply an SVG with a valid viewBox.');
  const viewBox=dimensions as [number,number,number,number];
  const parts:ShapePart[]=[];
  for(const path of root.querySelectorAll('path')) {
    if(path.closest('defs,clipPath,mask,symbol')) continue;
    for(let parent:Element|null=path;parent&&parent!==root;parent=parent.parentElement) {
      if(parent.hasAttribute('transform')) throw new TypeError('Flatten SVG transforms before importing paths.');
    }
    const d=path.getAttribute('d');
    if(!d) continue;
    const line=path.getAttribute('fill')==='none';
    const stroke=line ? Number.parseFloat(path.getAttribute('stroke-width')??'1') : undefined;
    parts.push({shape:{type:'path',d,viewBox,stroke,rule:path.getAttribute('fill-rule')==='nonzero'?'nonzero':'evenodd'},box:[0,0,1,1]});
  }
  if(!parts.length) throw new TypeError('Supply at least one visible SVG path.');
  if(parts.length>32) throw new RangeError('SVG import supports up to 32 paths.');
  return parts.length===1 ? parts[0].shape : {type:'compound',parts};
}

