import './style.css';
import { NeonEngine,getPreset,lightingDefaults,interactionDefaults,qualityDefaults,configureObject,parseConfig,physicalPresets,shapeFromSVG } from '../src/index.js';
import type { Kind,NeonObject,ObjectPatch,SceneConfig,Shape,Vec3 } from '../src/index.js';
import { defaultScene,scenes } from './scenes.js';
import { escape,icon,shell } from './markup.js';
import { paintGallery,paintObjects,savePreset,userPresets } from './gallery.js';
import { formatRange,inspector,tabs } from './settings.js';
import type { Tab } from './settings.js';

const root=document.querySelector<HTMLElement>('#lab')!;
const local=root.dataset.local==='true';
root.innerHTML=shell(local);
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const view=byId('viewport'),canvas=byId<HTMLCanvasElement>('canvas'),dialog=byId<HTMLDialogElement>('dialog');
const settings=byId('settings');
const params=new URLSearchParams(location.search);
const engine=new NeonEngine(canvas,{scene:defaultScene(),prefer:params.has('fallback')?'canvas2d':'webgl2',
  preserveDrawingBuffer:false});
Object.assign(window,{neonLab:engine});
let selected='sample',mode:Kind='liquid',presetId='chem-blue',tab:Tab='Material',selectedSurface='',sceneTitle='',tool='stir';
let sceneCleanup:(()=>void)|undefined;
let sceneGeneration=0;
let image='',customColor='#151b25';
let emulator={alpha:0,beta:0,gamma:0,screen:0};
let drag:{id:string;dx:number;dy:number;pointer:number}|undefined;
let messageTimer=0;
const previousEffect=new Map<string,number>();
type EditorConfig=SceneConfig&{backgroundImage?:string;editorBackdrop?:string};
let history:EditorConfig[]=[],pos=-1;
const selectedObject=()=>engine.get(selected);
const selectedConfig=()=>selectedObject()?.config;
const sceneConfig=():EditorConfig=>({...engine.serialize(),backgroundImage:image||undefined,editorBackdrop:customColor});
function message(text:string){
  clearTimeout(messageTimer);
  byId('message').textContent=text;
  messageTimer=window.setTimeout(()=>{byId('message').textContent='';},3400);
}
function setBackdrop(value:string){
  image=/^data:image\/(?:png|jpeg|webp|gif|bmp|avif);base64,[a-z0-9+/=]+$/i.test(value)&&value.length<12000000?value:'';
  const bg=byId('backdrop');
  bg.style.backgroundImage=image?`url(${image})`:'';
  bg.style.backgroundColor=image?'':customColor;
}
function button(action:string){return root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!;}
function historyUI(){button('undo').disabled=pos<=0;button('redo').disabled=pos===history.length-1;}
function commit(){
  const next=sceneConfig();
  if(pos>=0&&JSON.stringify(next)===JSON.stringify(history[pos]))return;
  history.splice(pos+1);history.push(next);
  if(history.length>35)history.shift();
  pos=history.length-1;historyUI();
}
function useHistory(offset:number){
  const at=pos+offset;
  if(at<0||at>=history.length)return;
  const config=history[at];
  const next=parseConfig(config),prior=engine.serialize();
  const ids=new Set(next.objects.map(o=>o.id));
  prior.objects.forEach(o=>{if(!ids.has(o.id))engine.remove(o.id);});
  for(const c of next.objects){
    const object=engine.get(c.id);
    if(!object){engine.add(c);continue;}
    const current=object.config;
    const differences:Record<string,unknown>={};
    for(const key of Object.keys(c) as (keyof typeof c)[])
      if(key!=='id'&&JSON.stringify(c[key])!==JSON.stringify(current[key]))differences[key]=c[key];
    if(Object.keys(differences).length)object.update(differences as ObjectPatch);
  }
  prior.surfaces.forEach(s=>engine.removeSurface(s.id));next.surfaces.forEach(s=>engine.addSurface(s));
  engine.setGravity(next.gravity);engine.configure(next);
  customColor=config.editorBackdrop??'#151b25';setBackdrop(config.backgroundImage??'');
  if(!engine.get(selected))selected=engine.all.at(-1)?.id??'';
  pos=at;paint();
}
function mark(action:string,pressed:boolean){button(action).setAttribute('aria-pressed',String(pressed));}
function audit(){
  const sample=engine.sensors.sample,stats=engine.stats;
  const live=document.getElementById('sensor-readout');
  const v=(values:readonly number[])=>values.map(v=>v.toFixed(2)).join('  /  ');
  if(live)live.textContent=`Gravity  ${v(sample.gravity)}\nAcceleration  ${v(sample.acceleration)}\nRotation  ${v(sample.angular)}\nα β γ  ${v([sample.angles.alpha,sample.angles.beta,sample.angles.gamma])}\n${sample.horizontal?'Horizontal':sample.vertical?'Vertical':'Inclined'}  ·  Shake ${sample.shake.toFixed(2)}`;
  const status=document.getElementById('sensor-status');if(status)status.textContent=`Status · ${engine.sensors.status}`;
  const runtime=document.getElementById('runtime-diagnostics');
  if(runtime)runtime.textContent=`${stats.backend} · ${stats.objects} objects\n${(stats.gpuBytes/1048576).toFixed(2)} MiB tracked GPU buffers\n${stats.passes} draw passes · ${stats.renderScale.toFixed(2)} scale`;
}
function paint(){
  const scene=engine.serialize(),obj=selectedConfig();
  if(obj)mode=obj.kind;
  byId('presets').innerHTML=paintGallery(mode,presetId);
  byId('objects').innerHTML=paintObjects(scene.objects,selected);
  byId('inspector-name').textContent=obj?.name??'No selection';
  byId('stage-title').textContent=sceneTitle||obj?.name||'Empty scene';
  byId('empty-view').hidden=scene.objects.length>0;
  byId('viewport-key').textContent=mode==='liquid'?'Liquid simulation':'Solid contour';
  byId('viewport-caption').innerHTML=tool==='move'?`<span>${icon('move')} Drag to position</span>`:
    mode==='liquid'?`<span>${icon('hand')} Drag to stir</span><span><kbd>Shift</kbd> Quench</span>`:
    `<span>${icon('bolt')} Press to send a pulse</span>`;
  for(const k of ['liquid','solid','move','stir'])mark(k,k===mode||k===tool);
  view.dataset.tool=tool;view.dataset.light=String(scene.lighting.lightScene);
  button('connect').disabled=obj?.kind!=='liquid'||scene.objects.filter(o=>o.kind==='liquid').length<2;
  for(const action of ['delete','duplicate','save-preset'])button(action).disabled=!obj;
  byId('tabs').innerHTML=tabs.map(t=>`<button type="button" data-tab="${t}" aria-pressed="${t===tab}">${t}</button>`).join('');
  settings.innerHTML=inspector({tab,scene,object:obj,sensor:engine.sensors,emulator,selectedSurface,backgroundColor:customColor});
  paintPlayback();historyUI();audit();
}
function paintPlayback(){
  const player=button('play');
  player.innerHTML=icon(engine.paused?'play':'pause')+`<span>${engine.paused?'Play':'Pause'}</span>`;
  player.title=engine.paused?'Resume simulation':'Pause simulation';
  player.setAttribute('aria-label',player.title);
  button('step').disabled=!engine.paused;
}
function selectObject(id:string){
  selected=id;presetId='';paint();
}
function sizing(kind:Kind):ObjectPatch {
  return kind==='liquid'?{width:.73,height:.73,shape:{type:'circle'}}:
    {width:.67,height:.50};
}
function applyPreset(id:string){
  const match=getPreset(id)??userPresets().find(p=>p.id===id);
  if(!match)return;
  const o=selectedObject(),definition=configureObject({...match.object});
  const size=(definition.shape.type==='ellipse'||definition.shape.type==='circle') ? sizing(match.kind):
    {width:match.object.width??.64,height:match.object.height??.55};
  const patch:ObjectPatch={...definition,...size,x:o?.config.x??.5,y:o?.config.y??.48};
  delete patch.id;
  if(o){o.update(patch);engine.reset(o.id);}
  else selected=engine.add(patch).id;
  engine.configure({lighting:{...lightingDefaults,lightScene:engine.serialize().lighting.lightScene,...match.lighting}});
  presetId=id;mode=match.kind;sceneTitle='';paint();commit();
}
function show(title:string,markup:string){
  byId('dialog-title').textContent=title;byId('dialog-body').innerHTML=markup;
  if(!dialog.open)dialog.showModal();
}
async function goScene(id:string){
  const match=scenes.find(s=>s.id===id);
  if(!match)return;
  const generation=++sceneGeneration;
  sceneCleanup?.();sceneCleanup=undefined;
  engine.sensors.disable();
  engine.load(defaultScene());
  setBackdrop('');canvas.style.opacity='';
  selected='sample';mode='liquid';presetId='chem-blue';sceneTitle=match.title;
  if(id==='tilt'||id==='inputs')tab='Sensors';
  const cleanup=await match.setup(engine,view);
  if(generation!==sceneGeneration){cleanup?.();return;}
  sceneCleanup=typeof cleanup==='function'?cleanup:undefined;
  selected=engine.get('sample')?.id??engine.all.at(-1)?.id??'';
  if(engine.all.length>1)presetId='';
  if(dialog.open)dialog.close();
  paint();commit();
  const url=new URL(location.href);url.searchParams.set('scene',id);window.history.replaceState(null,'',url);
}
function download(){
  const uri=URL.createObjectURL(new Blob([JSON.stringify(sceneConfig(),null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=uri;link.download='neonengine-scene.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(uri),1000);
}
function code(){
  const config=engine.serialize();
  const data=JSON.stringify(config,null,2);
  return `import { NeonEngine } from 'neonengine';\n\nconst canvas = document.querySelector('#neon');\nconst engine = new NeonEngine(canvas);\nengine.load(${data});`;
}
async function copyCode(){
  try{await navigator.clipboard.writeText(code());message('Integration code copied');}
  catch{show('Integration code',`<textarea readonly aria-label="Integration code">${escape(code())}</textarea>`);}
}
const dialogButton=(action:string,label:string)=>`<button class="action strong" data-action="${action}" type="button">${label}</button>`;
const actions:Record<string,()=>void|Promise<void>>={
  liquid:()=>applyPreset('chem-blue'),solid:()=>applyPreset('classic'),
  add:()=>{
    const match=getPreset(mode==='liquid'?'chem-blue':'classic')!;
    const object=engine.add({...match.object,...sizing(mode),x:engine.all.length?.59:.5,y:engine.all.length?.55:.48});
    selected=object.id;sceneTitle='';paint();commit();
  },
  duplicate:()=>{
    const obj=selectedConfig();if(!obj)return;
    const {id:_id,...properties}=obj;
    selected=engine.add({...properties,name:`${obj.name} copy`,x:obj.x+.07,y:obj.y+.05}).id;
    paint();commit();
  },
  delete:()=>{
    engine.remove(selected);selected=engine.all.at(-1)?.id??'';paint();commit();
  },
  connect:()=>{
    const partners=engine.all.filter(o=>o.id!==selected&&o.kind==='liquid');
    show('Connect vessels',partners.map(o=>`<button class="dialog-row" data-join="${escape(o.id)}" type="button">${icon('link')}<strong>${escape(o.config.name)}</strong></button>`).join('')+
      '<p class="field-note">Connected vessels share a flow grid and use the selected vessel’s material.</p>');
  },
  undo:()=>useHistory(-1),redo:()=>useHistory(1),
  play:()=>{engine.pause(!engine.paused);paintPlayback();},
  step:()=>{engine.step();audit();},
  reset:()=>{engine.reset();message('Simulation reset');},
  'reset-settings':()=>{
    const match=getPreset(presetId);
    if(tab==='Material'||tab==='Physics'||tab==='Object') {
      const o=selectedObject();
      if(o){
        const {id:_id,x:_x,y:_y,...config}=configureObject(match?.object??{kind:o.kind});
        o.update({...config,x:o.config.x,y:o.config.y});
        engine.reset(o.id);
      }
    } else if(tab==='Lighting')engine.configure({lighting:{...lightingDefaults,...match?.lighting}});
    else if(tab==='Quality')engine.configure({quality:qualityDefaults});
    else if(tab==='Input')engine.configure({interaction:interactionDefaults});
    else if(tab==='Sensors'){engine.sensors.disable();emulator={alpha:0,beta:0,gamma:0,screen:0};}
    else if(tab==='Scene'){setBackdrop('');engine.configure({background:null,lighting:{lightScene:false}});}
    paint();commit();message('Settings reset');
  },
  stir:()=>{tool='stir';paint();},move:()=>{tool='move';paint();},
  theme:()=>{engine.configure({lighting:{lightScene:!engine.serialize().lighting.lightScene}});paint();commit();},
  presentation:()=>{const open=document.body.classList.toggle('present');byId('show-editor').hidden=!open;engine.resize();},
  fullscreen:async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();},
  scenes:()=>show('Demonstration scenes',scenes.map(s=>`<button type="button" class="dialog-row" data-scene="${s.id}">${icon('scene')}<span><strong>${escape(s.title)}</strong><small>${escape(s.summary)}</small></span>${icon('chevron')}</button>`).join('')),
  export:download,import:()=>byId<HTMLInputElement>('import-file').click(),code:copyCode,
  background:()=>byId<HTMLInputElement>('background-file').click(),
  'clear-background':()=>{setBackdrop('');engine.configure({background:null});paint();commit();},
  svg:()=>byId<HTMLInputElement>('svg-file').click(),
  'shape-json':()=>show('Shape JSON',`<textarea id="shape-json-value" aria-label="Shape JSON">${escape(JSON.stringify(selectedConfig()?.shape,null,2))}</textarea>`+dialogButton('apply-shape','Apply shape')),
  'apply-shape':()=>{const value=JSON.parse(byId<HTMLTextAreaElement>('shape-json-value').value);selectedObject()?.update({shape:value});dialog.close();paint();commit();},
  'save-preset':()=>show('Save material preset',`<div class="field"><label for="preset-name">Name</label><input id="preset-name" type="text" maxlength="60" value="${escape(selectedConfig()?.name)}"></div>`+dialogButton('store-preset','Save preset')),
  'store-preset':()=>{
    const o=selectedConfig(),name=byId<HTMLInputElement>('preset-name').value.trim();
    if(!o||!name)throw new Error('Enter a preset name.');
    presetId=savePreset(o,name);dialog.close();paint();message('Preset saved locally');
  },
  'sensors-on':async()=>{await engine.sensors.enable();audit();},
  'sensors-off':()=>{engine.sensors.disable();paint();},
  calibrate:()=>{engine.sensors.calibrate();audit();message('Current position calibrated');},
  shake:()=>{engine.sensors.emulate(emulator,[.98,-.84,.93],emulator.screen);if(engine.paused)engine.step();audit();},
  neutral:()=>{emulator={alpha:0,beta:0,gamma:0,screen:0};engine.sensors.clearCalibration();engine.sensors.emulate(emulator,undefined,0);paint();},
  'surface-add':()=>{selectedSurface=engine.addSurface({x:.67,y:.68,width:.29,height:.16}).id;paint();commit();},
  'surface-remove':()=>{engine.removeSurface(selectedSurface);selectedSurface='';paint();commit();},
  measure:()=>{
    const metrics=selectedObject()?.diagnostics();message(metrics?`Volume ${metrics.volume.toFixed(6)} · kinetic ${metrics.kinetic.toFixed(5)} · ${metrics.finite?'finite state':'invalid state'}`:'Select a liquid to measure.');
  },
};
function shapeFor(type:string):Shape {
  switch(type){
    case 'rectangle':return {type,radius:.16};
    case 'ellipse':case 'circle':return {type};
    case 'text':return {type,text:'NEON',weight:700};
    case 'polygon':return {type,points:[[.5,0],[.98,.37],[.82,.93],[.18,.93],[.02,.37]]};
    case 'curve':return {type,points:[[.04,.7],[.27,.02],[.64,1],[.96,.29]],stroke:.04};
    case 'path':return {type,d:'M5 42 Q 6 13 47 6 Q 95 3 97 48 Q 96 94 52 96 Q 9 97 5 42 Z',viewBox:[0,0,100,100]};
    case 'compound':return {type,parts:[{shape:{type:'ellipse'},box:[0,0,1,1]},{shape:{type:'ellipse'},box:[.33,.33,.34,.34],hole:true}]};
    default:return {type:'mask',width:4,height:4,alpha:[0,255,255,0,255,255,255,255,255,255,255,255,0,255,255,0]};
  }
}
function edit(path:string,value:string|boolean|number){
  const [group,key]=path.split('.'), patch={[key]:value},o=selectedObject();
  switch(group){
    case 'material':o?.update({material:patch});break;
    case 'physics':
      if(key==='preset'){const p=physicalPresets[String(value)];if(p)o?.update({physics:p});}
      else o?.update({physics:patch});
      break;
    case 'object':o?.update(key==='sections'?{sections:JSON.parse(String(value))}:patch);break;
    case 'shape':
      if(!o)break;
      if(key==='type')o.update({shape:shapeFor(String(value))});
      else {
        const val=key==='viewBox'?String(value).trim().split(/[ ,]+/).map(Number):key==='points'?JSON.parse(String(value)):value;
        o.update({shape:{...o.config.shape,[key]:val}});
      }
      break;
    case 'lighting':case 'interaction':case 'quality':engine.configure({[group]:patch});break;
    case 'gravity':{
      const g=[...engine.serialize().gravity];g[Number(key)]=Number(value);engine.setGravity(g as unknown as Vec3);break;
    }
    case 'sensor':engine.sensors.configure(patch);break;
    case 'emulator':
      emulator={...emulator,[key]:Number(value)};engine.sensors.emulate(emulator,undefined,emulator.screen);if(engine.paused)engine.step();
      break;
    case 'scene':
      if(key==='surface')selectedSurface=String(value);
      if(key==='background'){customColor=String(value);engine.configure({background:image?null:customColor});}
      break;
    case 'surface':if(selectedSurface)engine.updateSurface(selectedSurface,patch);break;
  }
}
root.addEventListener('click',event=>{
  const hit=(event.target as Element).closest<HTMLElement>('button');
  if(!hit)return;
  const d=hit.dataset;
  const run=async()=>{
    if(d.action)await actions[d.action]?.();
    if(d.preset)applyPreset(d.preset);
    if(d.object)selectObject(d.object);
    if(d.tab){tab=d.tab as Tab;paint();}
    if(d.scene)await goScene(d.scene);
    if(d.join){engine.connect(selected,d.join);dialog.close();paint();commit();}
    if(d.zero){
      const el=byId<HTMLInputElement>(d.zero),value=Number(el.value);
      if(value>0)previousEffect.set(d.zero,value);
      el.value=String(value>0?0:previousEffect.get(d.zero)??Number(el.max)*.42);
      formatRange(el);edit(d.zero,Number(el.value));commit();
    }
  };
  void run().catch(error=>message(error instanceof Error?error.message:String(error)));
});
function value(el:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement){
  return el instanceof HTMLInputElement&&(el.type==='range'||el.type==='number')?Number(el.value):
    el instanceof HTMLInputElement&&el.type==='checkbox'?el.checked:el.value;
}
settings.addEventListener('input',event=>{
  const el=event.target;
  if(!(el instanceof HTMLInputElement)||!el.dataset.setting||!['range','color'].includes(el.type))return;
  if(el.type==='range')formatRange(el);
  try{edit(el.dataset.setting,value(el));}catch(error){message(String(error));}
});
settings.addEventListener('change',event=>{
  const el=event.target as HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement,path=el.dataset.setting;
  if(!path)return;
  try{
    if(!(el instanceof HTMLInputElement)||!['range','color'].includes(el.type)){edit(path,value(el));paint();}
    commit();
  }catch(error){message(error instanceof Error?error.message:String(error));}
});
for(const id of ['import-file','background-file','svg-file']){
  const input=byId<HTMLInputElement>(id);
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];input.value='';if(!file)return;
    try{
      if(file.size>8_000_000)throw new RangeError('Choose a file smaller than 8 MB.');
      if(id==='import-file'){
        const data=JSON.parse(await file.text());
        if(!data||typeof data!=='object'||!Array.isArray(data.objects))throw new TypeError('Configuration must contain a scene object list.');
        engine.load(data);sceneCleanup?.();sceneCleanup=undefined;sceneTitle='';
        selected=engine.all[0]?.id??'';presetId='';
        customColor=typeof data.editorBackdrop==='string'&&/^#[a-f0-9]{6}$/i.test(data.editorBackdrop)?data.editorBackdrop:'#151b25';
        setBackdrop(data.backgroundImage??'');message('Configuration loaded');
      }else if(id==='svg-file'){
        const shape=shapeFromSVG(await file.text());
        const o=selectedObject();if(o)o.update({shape});else selected=engine.add({kind:mode,shape}).id;
        tab='Object';message('SVG paths imported');
      }else{
        const data=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();reader.onerror=()=>reject(reader.error);reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(file);
        });
        setBackdrop(data);if(!image)throw new TypeError('Use a PNG, JPEG, WebP, GIF, BMP or AVIF image.');
        engine.configure({background:null});message('Backdrop updated');
      }
      paint();commit();
    }catch(error){message(error instanceof Error?error.message:String(error));}
  });
}
function coordinate(e:PointerEvent){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height] as const;
}
canvas.addEventListener('pointerdown',e=>{
  if(tool!=='move'||e.button!==0)return;
  e.stopImmediatePropagation();
  const [x,y]=coordinate(e),hit=engine.hitTest(x,y);
  const object=hit?.object??selectedObject();
  if(!object)return;
  const c=object.config;
  selectObject(c.id);
  drag={id:c.id,dx:c.x-x,dy:c.y-y,pointer:e.pointerId};
  canvas.setPointerCapture(e.pointerId);
},true);
canvas.addEventListener('pointermove',e=>{
  if(drag?.pointer===e.pointerId){
    e.stopImmediatePropagation();const [x,y]=coordinate(e);
    engine.get(drag.id)?.update({x:x+drag.dx,y:y+drag.dy});
  }
},true);
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(event,()=>{if(drag){drag=undefined;paint();commit();}});
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('keydown',e=>{
  const direction=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as const)[e.key as 'ArrowUp'];
  if(e.code==='Space'){e.preventDefault();actions.play();return;}
  const o=selectedObject();
  if(!direction||!o)return;
  e.preventDefault();
  if(o.kind==='liquid')o.impulse({x:.5,y:.5,radius:.2,force:direction,wave:.46,emission:.15});
  else o.pulse(.5+direction[0]*.15,.5+direction[1]*.15,1.22);
  if(engine.paused)engine.step();
});
engine.addEventListener('stats',()=>{
  const stats=engine.stats;
  byId('metrics').textContent=stats.fps?`${Math.round(stats.fps)} FPS`:'— FPS';
  byId('frame').textContent=stats.frameMs?`${stats.frameMs.toFixed(1)} ms`:'— ms';
  audit();
});
engine.addEventListener('error',e=>message(String((e as CustomEvent).detail)));
engine.addEventListener('contextlost',()=>message('WebGL context lost. Reconnecting…'));
engine.addEventListener('contextrestored',()=>message('WebGL context restored'));
engine.sensors.addEventListener('status',audit);
const fallback=engine.stats.backend==='canvas2d';
byId('backend').querySelector('span')!.textContent=fallback?'Canvas 2D':'WebGL 2 HDR';
byId('fallback-message').hidden=!fallback;
paint();commit();
const initial=params.get('scene');
if(initial)await goScene(initial).catch(error=>message(String(error)));
if(params.get('pause')==='1'){engine.pause();paintPlayback();}


