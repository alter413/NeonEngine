import { interactionRanges,lightingRanges,materialRanges,physicalPresets,physicsRanges,qualityRanges } from '../src/index.js';
import type { ObjectConfig,SceneConfig,SensorEngine } from '../src/index.js';
import { escape,icon } from './markup.js';

export const tabs=['Material','Physics','Lighting','Sensors','Input','Quality','Object','Scene'] as const;
export type Tab=typeof tabs[number];
type Span=[number,number,number?];
const title=(key:string)=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,k=>k.toUpperCase());
const labels:Record<string,string>={mode:'Emission behavior',fill:'Liquid amount',emission:'Emission',depth:'Optical depth',reaction:'Reaction rate',
  spread:'Solute spread',variation:'Glow variation',feed:'Reagent feed',particles:'Particle count',opacity:'Opacity',
  rim:'Vessel reflection',particleGlow:'Particle emission',pulse:'Traveling pulse',flicker:'Flicker',arcs:'Electric discharges',switchSpeed:'Transition speed',
  interior:'Interior glow',taper:'Intensity variation',inner:'Inner glow',outer:'Outer glow',range:'Light range',
  temperature:'Color temperature',radius:'Glow radius',ambient:'Ambient light',speed:'Simulation speed',force:'External force',
  cursor:'Mouse input',touch:'Touch input',velocity:'Respond to drag speed',inject:'Inject on contact',quench:'Shift dims emission',
  drag:'Respond to dragging',hover:'Respond to hover',maxFPS:'FPS cap',simulation:'Simulation resolution',renderScale:'Render scale',
  iterations:'Minimum substeps',maxPixels:'Render pixel budget',economy:'Energy saver',bloomQuality:'Bloom quality',lightQuality:'Lighting quality',
  adaptive:'Adaptive quality',miscibility:'Miscibility',tension:'Surface tension',segregation:'Phase buoyancy'};
const switchable=new Set(['particleGlow','emission','variation','decay','spread','particles','reaction','feed','motionGlow','rim','core','edge','interior','pulse',
  'flicker','arcs','sparks','taper','viscosity','tension','turbulence','diffusion','vorticity','gravity','drag','segregation','scattering','bloom',
  'inner','outer','influence','reflections','ambient']);
const asNumber=(v:number,step:number)=>step>=1?String(Math.round(v)):v.toFixed(step<.01?3:2);
export function formatRange(el:HTMLInputElement){
  const shown=el.parentElement?.querySelector('output');
  if(shown)shown.value=asNumber(Number(el.value),Number(el.step));
  const min=Number(el.min),max=Number(el.max);
  el.style.setProperty('--progress',`${(Number(el.value)-min)/Math.max(.00001,max-min)*100}%`);
  const button=el.parentElement?.querySelector('button[data-zero]');
  if(button)button.setAttribute('aria-pressed',String(Number(el.value)>0));
}
function range(path:string,value:number,span:Span,label?:string){
  const [min,max,step=.01]=span,key=path.split('.').at(-1)!;
  const name=label??labels[key]??title(key);
  return `<div class="field range"><label for="${path}">${name}</label><span class="range-value">${min===0&&switchable.has(key)?`<button type="button" class="effect-toggle" data-zero="${path}" aria-label="Toggle ${name}" title="Toggle ${name}" aria-pressed="${value>0}"></button>`:''}<output for="${path}">${asNumber(value,step)}</output></span>
    <input id="${path}" data-setting="${path}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" style="--progress:${(value-min)/(max-min)*100}%"></div>`;
}
function toggle(path:string,value:boolean,label?:string){
  const key=path.split('.').at(-1)!;
  return `<div class="field"><label for="${path}">${label??labels[key]??title(key)}</label><input id="${path}" data-setting="${path}" type="checkbox" ${value?'checked':''}></div>`;
}
function select(path:string,value:string,values:Record<string,string>,label?:string){
  const key=path.split('.').at(-1)!;
  return `<div class="field"><label for="${path}">${label??labels[key]??title(key)}</label><select data-setting="${path}" id="${path}">${Object.entries(values).map(([v,name])=>`<option value="${escape(v)}" ${value===v?'selected':''}>${escape(name)}</option>`).join('')}</select></div>`;
}
function input(path:string,value:string,label:string){
  return `<div class="field"><label for="${path}">${label}</label><input type="text" data-setting="${path}" maxlength="100" id="${path}" value="${escape(value)}"></div>`;
}
function area(path:string,value:string,label:string){
  return `<div class="field end"><label for="${path}">${label}</label><textarea rows="2" data-setting="${path}" id="${path}">${escape(value)}</textarea></div>`;
}
function color(path:string,value:string,label:string){
  return `<div class="color-field"><label for="${path}">${label}</label><input type="color" data-setting="${path}" id="${path}" value="${escape(value)}"></div>`;
}
const button=(action:string,text:string,svg='')=>`<button type="button" class="action" data-action="${action}">${svg?icon(svg):''}${text}</button>`;
const note=(text:string)=>`<p class="field-note">${text}</p>`;
function ranges(group:string, values:object,r:Record<string,Span>,keys=Object.keys(r)){
  const data=values as Record<string,number>;
  return keys.map(k=>range(`${group}.${k}`,data[k],r[k])).join('');
}
export interface InspectorData {
  tab:Tab;scene:SceneConfig;object?:ObjectConfig;sensor:SensorEngine;
  emulator:{alpha:number;beta:number;gamma:number;screen:number};selectedSurface:string;backgroundColor:string;
}
export function inspector(d:InspectorData){
  const {tab,scene,object:o,sensor:s,emulator:e,selectedSurface,backgroundColor}=d;
  const needsObject=tab==='Material'||tab==='Physics'||tab==='Object';
  if(needsObject&&!o)return `<h3>No material selected</h3>`+note('Choose a scene object or add a new material.')+button('add','Add material','plus');
  if(tab==='Material'&&o){
    const m=o.material,group='material';
    const palette=`<h3>Color</h3><div class="color-group">${color('material.color',m.color,'Primary')}${color('material.secondary',m.secondary,'Secondary')}${color('material.accent',m.accent,'Accent')}</div>`;
    if(o.kind==='liquid')return palette+`<h3>Emission</h3>`+select('material.mode',m.mode,{reaction:'Chemical reaction',whole:'Whole liquid',solute:'Dissolved solute',particles:'Suspended grains',motion:'Motion activated'})+
      select('material.distribution',m.distribution,{vortex:'Vortex',interface:'Localized interface',plumes:'Plumes',laminar:'Laminar',grains:'Grain clusters',cells:'Turbulent cells'},'Seed distribution')+
      ranges(group,m,materialRanges,['emission','concentration','opacity','variation','saturation','depth','density','decay','reaction','feed'])+
      '<h3>Vessel and suspension</h3>'+ranges(group,m,materialRanges,['fill','motionGlow','rim','spread','particles','particleSize','particleGlow'])+toggle('material.on',m.on,'Illuminated');
    return palette+'<h3>Tube emission</h3>'+toggle('material.on',m.on,'Illuminated')+
      ranges(group,m,materialRanges,['emission','opacity','width','core','edge','interior','direction','taper','switchSpeed'])+
      '<h3>Signal and discharges</h3>'+ranges(group,m,materialRanges,['pulse','pulseSpeed','flicker','arcs','sparks','particleSize','particleGlow'])+
      '<h3>Independent sections</h3>'+note('JSON array with start and end (0–1), color and intensity.')+area('object.sections',JSON.stringify(o.sections),'Sections');
  }
  if(tab==='Physics'&&o){
    if(o.kind==='solid')return '<h3>Solid material</h3>'+note('Drag in the viewport to trigger a pulse. Electrical effects are in Material.');
    return '<h3>Fluid solver</h3>'+select('physics.preset','',{'':'Choose…',...Object.fromEntries(Object.keys(physicalPresets).map(k=>[k,k]))},'Physical preset')+
      ranges('physics',o.physics,physicsRanges)+
      '<h3>Scene gravity vector</h3>'+scene.gravity.map((v,i)=>range(`gravity.${i}`,v,[-3,3],['Gravity X','Gravity Y','Normal gravity Z'][i])).join('');
  }
  if(tab==='Lighting'){
    return '<h3>Exposure and bloom</h3>'+ranges('lighting',scene.lighting,lightingRanges,['brightness','exposure','temperature','bloom','radius','softness','inner','outer'])+
      '<h3>Scene illumination</h3>'+toggle('lighting.lightScene',scene.lighting.lightScene,'Adapt to light surroundings')+
      ranges('lighting',scene.lighting,lightingRanges,['scattering','range','influence','reflections','ambient']);
  }
  if(tab==='Sensors'){
    return '<h3>Device input</h3>'+button('sensors-on','Enable sensors','target')+button('sensors-off','Disable')+button('calibrate','Calibrate')+
      `<div class="field-note" id="sensor-status">Status · ${s.status}</div>`+
      toggle('sensor.orientation',s.settings.orientation,'Orientation')+toggle('sensor.motion',s.settings.motion,'Accelerometer and rotation')+
      ranges('sensor',s.settings,{smoothing:[0,1],sensitivity:[0,4],inertia:[0,4],shake:[0,4]})+
      (['X','Y','Z'] as const).map(axis=>toggle(`sensor.invert${axis}`,s.settings[`invert${axis}`],`Invert ${axis}`)).join('')+
      '<h3>Desktop emulator</h3>'+range('emulator.alpha',e.alpha,[-180,180,1],'Yaw α')+
      range('emulator.beta',e.beta,[-180,180,1],'Pitch β')+range('emulator.gamma',e.gamma,[-90,90,1],'Roll γ')+
      select('emulator.screen',String(e.screen),{'0':'Portrait','90':'Landscape 90°','180':'Inverted','270':'Landscape 270°'},'Screen angle')+
      button('shake','Shake device','bolt')+button('neutral','Reset angles','reset')+
      '<h3>Live readings</h3><p class="field-note sensor-readings" id="sensor-readout"></p>';
  }
  if(tab==='Input'){
    return '<h3>Pointer and touch</h3>'+(['touch','cursor','drag','hover','velocity','inject','pulse','quench'] as const).map(key=>toggle(`interaction.${key}`,scene.interaction[key])).join('')+
      ranges('interaction',scene.interaction,interactionRanges,['strength'])+range('interaction.radius',scene.interaction.radius,interactionRanges.radius,'Impulse radius')+
      note('Arrow keys stir the selected liquid while the viewport is focused. Space toggles playback.');
  }
  if(tab==='Quality'){
    return '<h3>Simulation and rendering</h3>'+toggle('quality.adaptive',scene.quality.adaptive)+toggle('quality.economy',scene.quality.economy)+
      ranges('quality',scene.quality,qualityRanges)+
      '<h3>Runtime</h3><p id="runtime-diagnostics" class="field-note sensor-readings"></p>'+button('measure','Measure selected liquid','target');
  }
  if(tab==='Object'&&o){
    const shape=o.shape;
    return '<h3>Geometry</h3>'+input('object.name',o.name,'Name')+toggle('object.visible',o.visible)+
      select('shape.type',shape.type,{circle:'Circle',ellipse:'Oval',rectangle:'Rectangle',polygon:'Polygon',curve:'Bezier / line',path:'SVG path',text:'Text',mask:'Raster mask',compound:'Compound container'},'Shape')+
      (shape.type==='rectangle'?range('shape.radius',shape.radius??0,[0,.5],'Corner radius'):'')+
      (shape.type==='text'?input('shape.text',shape.text,'Text')+input('shape.family',shape.family??'system-ui','Font')+
        range('shape.weight',shape.weight??700,[100,900,1],'Font weight'):'')+
      (shape.type==='path'?area('shape.d',shape.d,'Path data')+input('shape.viewBox',(shape.viewBox??[0,0,1,1]).join(' '),'View box'):'')+
      (shape.type==='polygon'||shape.type==='curve'?area('shape.points',JSON.stringify(shape.points),'Coordinates'):'')+
      (shape.type==='curve'||shape.type==='path'?range('shape.stroke',shape.stroke??0,[0,shape.type==='curve'?.35:Math.max(.35,(shape.viewBox?.[2]??1)*.14)],'Stroke width'):'')+
      button('svg','Import SVG','upload')+button('shape-json','Edit shape JSON','terminal')+
      '<h3>Transform</h3>'+range('object.x',o.x,[-.5,1.5],'Center X')+range('object.y',o.y,[-.5,1.5],'Center Y')+
      range('object.width',o.width,[.022,1.5],'Width')+range('object.height',o.height,[.022,1.5],'Height')+
      range('object.rotation',o.rotation,[-180,180,1],'Rotation');
  }
  const surface=scene.surfaces.find(s=>s.id===selectedSurface);
  return '<h3>Backdrop</h3>'+button('theme',scene.lighting.lightScene?'Use dark environment':'Use light environment','sun')+
    button('background','Upload image','upload')+button('clear-background','Clear image')+
    `<div class="color-group">${color('scene.background',backgroundColor,'Backdrop color')}</div>`+
    '<h3>Receiving surfaces</h3>'+button('surface-add','Add surface','plus')+
    select('scene.surface',selectedSurface,{'':'Choose…',...Object.fromEntries(scene.surfaces.map(s=>[s.id,s.id]))},'Surface')+
    (surface?toggle('surface.ellipse',!!surface.ellipse,'Ellipse')+`<div class="color-group">${color('surface.color',surface.color,'Surface color')}</div>`+
      ranges('surface',surface,{x:[0,1],y:[0,1],width:[.02,1.4],height:[.02,1.4],roughness:[0,1],transmission:[0,1],reflectivity:[0,1]})+
      button('surface-remove','Remove surface','trash'):'');
}
