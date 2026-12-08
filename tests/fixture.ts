import { NeonEngine,getPreset } from '../src/index.js';
const canvas=document.querySelector('canvas')!;
const query=new URLSearchParams(location.search);
const engine=new NeonEngine(canvas,{autoStart:false,preserveDrawingBuffer:true,prefer:query.has('fallback')?'canvas2d':'webgl2',
  scene:{background:null}});
const preset=getPreset(query.get('preset')??'chem-blue')!;
engine.add({id:'subject',...preset.object,width:.58,height:.82});
engine.configure({lighting:preset.lighting,quality:{adaptive:false}});
Object.assign(window,{engine});
engine.render();

