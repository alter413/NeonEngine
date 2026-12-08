import type { Kind,ObjectConfig } from '../src/index.js';
import { presets } from '../src/index.js';
import type { Preset } from '../src/index.js';
import { escape,icon } from './markup.js';
const key='neonengine.custom-presets.v1';
export function userPresets():Preset[]{
  try {
    const value=JSON.parse(localStorage.getItem(key)??'[]');
    return Array.isArray(value)?value.filter(x=>x&&typeof x.name==='string'&&(x.kind==='solid'||x.kind==='liquid')).slice(0,40):[];
  }catch{return [];}
}
export function savePreset(object:ObjectConfig,name:string){
  const next=userPresets();
  const id='local-'+Date.now();
  const {id:_id,...properties}=object;
  next.unshift({id,name,kind:object.kind,description:'Saved material',object:{...properties,name}});
  localStorage.setItem(key,JSON.stringify(next.slice(0,40)));
  return id;
}
export function paintGallery(mode:Kind,active:string){
  return [...presets,...userPresets()].filter(p=>p.kind===mode).map(p=>{
    const color=p.object?.material?.color??'#6a8fff';
    const valid=/^#[0-9a-f]{6}$/i.test(color)?color:'#6a8fff';
    return `<button type="button" class="preset" data-preset="${escape(p.id)}" data-kind="${mode}" aria-pressed="${active===p.id}" title="${escape(p.description)}"><span class="swatch" style="--swatch:${valid}"></span><strong>${escape(p.name)}</strong>${icon('chevron')}</button>`;
  }).join('');
}
export function paintObjects(objects:ObjectConfig[],selected:string){
  if(!objects.length)return '<p class="empty-list">No objects</p>';
  return objects.map(o=>`<button type="button" class="object-row" data-object="${escape(o.id)}" aria-current="${o.id===selected}">${icon(o.kind==='liquid'?'drop':'bolt')}<span>${escape(o.name)}</span></button>`).join('');
}
