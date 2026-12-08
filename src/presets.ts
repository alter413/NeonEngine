import type { Kind,Lighting,ObjectPatch,Physics } from './config.js';

export interface Preset {
  id:string; name:string; description:string; kind:Kind;
  object:ObjectPatch; lighting?:Partial<Lighting>;
}
const tube={type:'curve',points:[[.10,.71],[.18,.19],[.26,.19],[.36,.55],[.45,.84],[.58,.84],[.67,.43],[.75,.13],[.87,.18],[.92,.52]],stroke:.017} as const;
const curve=()=>structuredClone(tube) as unknown as ObjectPatch['shape'];
function liquid(id:string,name:string,description:string,color:string,secondary:string,material:ObjectPatch['material'],
  physics:Partial<Physics>,lighting?:Partial<Lighting>,extra?:ObjectPatch):Preset {
  return {id,name,description,kind:'liquid',object:{kind:'liquid',name,width:.65,height:.66,seed:313,
    ...extra,material:{color,secondary,...material},physics},lighting};
}
function solid(id:string,name:string,description:string,color:string,secondary:string,material:ObjectPatch['material'],
  shape:ObjectPatch['shape']={type:'rectangle',radius:.22},lighting?:Partial<Lighting>,extra?:ObjectPatch):Preset {
  return {id,name,description,kind:'solid',object:{kind:'solid',name,width:.65,height:.48,shape,...extra,material:{color,secondary,...material}},
    lighting};
}
export const presets:readonly Preset[]=[
  liquid('chem-blue','Chemical Blue','Cyan reaction in a shallow dish. Motion brightens the active front.',
    '#0876e9','#2effde',{emission:2.1,particles:64,depth:.88,decay:.135,feed:.14,fill:.78,motionGlow:1.55,
      reaction:1.28,density:.84,rim:.78,variation:1.12},{vorticity:1.15,turbulence:.49,drag:.36,viscosity:.085},
    {bloom:.56,radius:1.5,scattering:.52}),
  liquid('violet-reaction','Violet Reaction','Magenta fronts cool into violet with high-density suspended grains.',
    '#3724ff','#ff19b7',{accent:'#8753ff',emission:2.33,particles:560,particleGlow:1.14,particleSize:.58,distribution:'grains',motionGlow:2.1,decay:.26,feed:.07,reaction:.88,variation:.9},
    {vorticity:1.5,turbulence:.76,drag:.5},{bloom:.78,radius:1.4},{seed:714}),
  liquid('bioluminescence','Bioluminescent Water','A quiet blue bath that lights only when disturbed.',
    '#1760c7','#60ffdb',{mode:'motion',distribution:'plumes',fill:.64,emission:2.9,motionGlow:2.6,particles:170,decay:.48},
    {drag:.72,viscosity:.035,pressure:1.36,turbulence:.02},{bloom:.7}),
  liquid('plasma','Liquid Plasma','Dense, hot filaments and turbulent high-energy flow.',
    '#6d29f5','#ff8be4',{mode:'whole',distribution:'cells',emission:3.3,fill:.92,depth:1.35,variation:1.85},
    {viscosity:.06,turbulence:1.66,vorticity:1.9,pressure:.57,drag:.21},{bloom:1.25,temperature:7900}),
  liquid('ink','Luminous Ink','Solute dominates; darker filaments travel slowly through the carrier.',
    '#1d46b8','#b43cfd',{mode:'solute',distribution:'plumes',emission:1.4,opacity:.73,depth:1.12,particles:0,feed:.08,variation:1.42},
    {viscosity:.5,diffusion:.065,drag:.81,turbulence:.31},{bloom:.31}),
  liquid('oil','Neon Oil','A heavy amber solution with a slow, cohesive surface.',
    '#ff7426','#ffc657',{mode:'solute',distribution:'laminar',emission:1.86,density:1.3,depth:1.15,fill:.57,rim:.79,particles:18},
    {viscosity:.72,density:1.75,tension:.84,diffusion:.08,drag:.66,turbulence:.22},{bloom:.42,temperature:5500}),
  liquid('gel','Luminous Gel','A near-stationary turquoise gel with a thick optical path.',
    '#18b6a4','#b0ff7d',{mode:'whole',distribution:'laminar',emission:1.05,depth:1.92,density:2,particles:0,fill:.87},
    {viscosity:1.6,speed:.48,tension:1.52,drag:1.78,density:2.1,turbulence:.16},{bloom:.34}),
  liquid('cosmic','Cosmic Suspension','Sparse luminous grains carried by a faint transparent medium.',
    '#6651ef','#bbd8ff',{mode:'particles',distribution:'grains',particles:640,particleGlow:.87,particleSize:.83,emission:3.25,opacity:.89,rim:.32,fill:.9,depth:1.07},
    {gravity:.12,pressure:.18,viscosity:.06,turbulence:.49,vorticity:1.2,drag:.22},{bloom:.77}),
  liquid('dichroic','Two-color Solution','Red and teal solutes form intermediate colors at the front.',
    '#fc1390','#04e4cb',{mode:'solute',distribution:'plumes',emission:2.3,variation:1.35,feed:.25,reaction:.08,fill:.68},
    {gravity:.58,viscosity:.15,diffusion:.8,vorticity:1.32,turbulence:.6},{bloom:.64},{seed:22}),
  liquid('separation','Phase Separation','Low miscibility, differential buoyancy and a sharp interface.',
    '#ff6f1f','#047bff',{mode:'solute',emission:2.1,reaction:0,feed:0,particles:45,fill:.64,variation:1},
    {miscibility:0,segregation:1.9,tension:.88,diffusion:0,viscosity:.35,gravity:1.45,turbulence:.16},{bloom:.53}),
  liquid('afterglow','Fading Reaction','Finite reagent, rapid decay, and a cool blue afterglow.',
    '#1765dd','#a9fbf4',{mode:'reaction',distribution:'interface',emission:2.15,decay:.82,feed:0,reaction:1.45,particles:18,rim:.39},
    {turbulence:.18,vorticity:.7,drag:.97},{bloom:.84}),
  liquid('microgravity','Microgravity','A soft suspended body with no uniform gravitational force.',
    '#39adff','#d0f0ff',{mode:'whole',emission:1.25,depth:1.11,fill:.78,particles:90,rim:.43},
    {gravity:0,pressure:.42,tension:.68,vorticity:.88,turbulence:.36,drag:.21},{bloom:.44}),
  liquid('viscous-mass','Viscous Mass','A hot pink dense solution with heavy drag and little diffusion.',
    '#db1977','#fd7a76',{mode:'whole',distribution:'laminar',emission:2.03,depth:2.25,density:2.2,fill:.59,decay:.044},
    {viscosity:2.52,pressure:.7,drag:2.4,tension:1.82,density:3.1,diffusion:.024,speed:.41,turbulence:.13},{bloom:.52}),
  liquid('low-gravity','Low Gravity','Slow-forming green waves in a light shallow solution.',
    '#0eb55d','#d5fdac',{mode:'motion',distribution:'cells',emission:2.96,fill:.52,particles:115,motionGlow:2,decay:.4},
    {gravity:.23,pressure:.57,turbulence:.58,viscosity:.13,drag:.26},{bloom:.65}),
  solid('classic','Classic Tube','A soft pink tube with a bright, consistent internal core.','#fb286b','#ff6953',
    {emission:2.85,width:3.7,core:1.5,pulse:.075,taper:.08},curve(),{bloom:.72,radius:1.55}),
  solid('soft-ui','Soft Interface','A quiet cyan edge designed to sit next to real interface controls.','#14a5eb','#88f1ff',
    {width:1.75,emission:1.1,core:.83,pulse:0,interior:.05,taper:.03},{type:'rectangle',radius:.19},{bloom:.25,radius:.85}),
  solid('electric','Electric Arc','Asymmetric electrical discharges with white-hot sparks.','#533fff','#4afaff',
    {width:2.3,emission:2.45,flicker:.48,arcs:1.67,sparks:1.25,pulse:1.4,pulseSpeed:.52,taper:.6},curve(),{bloom:1.09}),
  solid('pulse','Traveling Pulse','A sharp white-cyan packet travels around a circular outline.','#2380f8','#fbfff8',
    {width:2.6,emission:1.85,pulse:2.78,pulseSpeed:.31,core:1.2,taper:.21},{type:'ellipse'},{bloom:.66}),
  solid('text','Luminous Type','A glowing typographic edge animated along the glyph contours.','#40e8b3','#e5ff86',
    {width:1.95,emission:2.34,core:1.35,interior:.3,pulse:1.42,pulseSpeed:.21},{type:'text',text:'NEON',weight:700},
    {bloom:.81},{width:.74,height:.29}),
  solid('sign','Night Sign','Large warm gas-discharge lettering with subtle flicker.','#ff443e','#ffbe5e',
    {emission:3.1,width:3.2,core:.95,flicker:.17,pulse:.1,interior:.34},{type:'text',text:'OPEN',weight:740},
    {temperature:5900,bloom:.9},{width:.71,height:.26}),
  solid('edge','Material Edge','A directional blue-white light with a darker interior.','#3183ed','#c1efff',
    {width:1.7,emission:1.47,pulse:0,direction:.57,edge:1.3,interior:.11,core:1.13},
    {type:'polygon',points:[[.24,0],[.76,0],[1,.5],[.76,1],[.24,1],[0,.5]]},{bloom:.36}),
  solid('minimal','Minimal Glow','A restrained warm outline with a soft transition on switch.','#fddaac','#fff4d8',
    {width:1.15,emission:.92,pulse:0,core:.84,edge:.37,interior:0,switchSpeed:2.1},
    {type:'rectangle',radius:.16},{bloom:.13,temperature:5900}),
  solid('spectrum','Spectrum','Independent color and energy along different contour sections.','#d953fa','#ff80be',
    {width:3.8,emission:2.03,core:1.08,pulse:1.34,direction:-.32},{type:'ellipse'},{bloom:.82},
    {sections:[{start:.02,end:.3,color:'#25d8ff',intensity:1.2},{start:.37,end:.58,color:'#ae4fff',intensity:.74},
      {start:.68,end:.92,color:'#ff5d63',intensity:1.38}]}),
  solid('redline','Redline','A narrow, fast moving signal designed for a line or instrument marker.','#ff174f','#ffca72',
    {width:1.9,emission:2.55,core:1.12,sparks:.27,pulse:2.43,pulseSpeed:-.88,direction:.18},curve(),{bloom:.42}),
];
export const physicalPresets:Readonly<Record<string,Partial<Physics>>>={
  Water:{viscosity:.035,density:1,pressure:1.3,tension:.12,diffusion:.55,drag:.34,vorticity:1.08,turbulence:.38},
  Oil:{viscosity:.68,density:.87,pressure:.72,tension:.8,diffusion:.07,drag:.66,vorticity:.55,turbulence:.22},
  Gel:{viscosity:1.62,density:1.52,pressure:1.05,tension:1.37,diffusion:.02,drag:1.95,vorticity:.34,turbulence:.14},
  'Dense solution':{viscosity:.4,density:2.05,pressure:1.42,tension:.45,diffusion:.15,drag:.85,vorticity:.72},
  'Viscous mass':{viscosity:2.5,density:3.1,pressure:.65,tension:1.82,diffusion:.024,drag:2.4,speed:.41,turbulence:.1},
  Suspension:{viscosity:.065,density:.52,pressure:.8,diffusion:.32,drag:.45,vorticity:1.3,turbulence:.7},
  'Low gravity':{gravity:.23,pressure:.57,drag:.22,vorticity:.92},
  Weightless:{gravity:0,pressure:.36,drag:.15,viscosity:.032,tension:.55},
};
export function getPreset(id:string):Preset|undefined {
  const match=presets.find(p=>p.id===id);
  return match?structuredClone(match):undefined;
}
