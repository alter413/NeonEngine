export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
export type Kind = 'liquid' | 'solid';
export type Distribution = 'vortex'|'interface'|'plumes'|'laminar'|'grains'|'cells';

export type Shape =
  | { type: 'ellipse' | 'circle' }
  | { type: 'rectangle'; radius?: number }
  | { type: 'polygon'; points: Vec2[] }
  | { type: 'path'; d: string; viewBox?: [number, number, number, number]; stroke?: number; rule?: CanvasFillRule }
  | { type: 'curve'; points: Vec2[]; stroke?: number }
  | { type: 'text'; text: string; family?: string; weight?: number }
  | { type: 'mask'; width: number; height: number; alpha: number[] }
  | { type: 'compound'; parts: ShapePart[] };
export interface ShapePart { shape: Shape; box: [number, number, number, number]; rotation?: number; hole?: boolean }
export interface Section { start: number; end: number; color: string; intensity: number }

export const materialDefaults = {
  color: '#138bff', secondary: '#39ffd9', accent: '#165bea', opacity: .78,
  density: .85, concentration: 1.15, emission: 1.6, variation: .72, depth: .82,
  saturation: 1.12, decay: .12, spread: .62, fill: .82, particles: 80, particleSize: 1.15,
  distribution: 'vortex' as Distribution, particleGlow: .36,
  mode: 'reaction' as 'solute' | 'whole' | 'particles' | 'reaction' | 'motion',
  reaction: 1.1, feed: .10, motionGlow: 1.05, rim: .55,
  width: 4, core: .85, edge: .8, interior: .05, pulse: .76, pulseSpeed: .25,
  flicker: .0, arcs: 0, sparks: 0, direction: .12, taper: .28, switchSpeed: 7,
  on: true,
};
export const physicsDefaults = {
  gravity: 1, viscosity: .12, density: 1, pressure: .88, tension: .12,
  turbulence: .56, diffusion: .16, inertia: .9, drag: .55, speed: 1,
  vorticity: .72, miscibility: 1, force: 1, segregation: .25,
};
export const lightingDefaults = {
  brightness: 1, exposure: 1, bloom: .64, radius: 1.15, softness: .72,
  inner: 1, outer: 1, scattering: .60, range: .32, temperature: 6500,
  influence: .75, reflections: .58, ambient: .11, lightScene: false,
};
export const interactionDefaults = {
  touch: true, cursor: true, drag: true, hover: false, velocity: true, inject: true,
  pulse: true, quench: true, strength: 1, radius: .10,
};
export const qualityDefaults = {
  simulation: 112, renderScale: .82, iterations: 3, maxFPS: 60, particles: 512,
  lightQuality: 2, bloomQuality: 2, adaptive: true, economy: false, maxPixels: 1500000,
};
export type Material = typeof materialDefaults;
export type Physics = typeof physicsDefaults;
export type Lighting = typeof lightingDefaults;
export type Interaction = typeof interactionDefaults;
export type Quality = typeof qualityDefaults;
export interface ObjectConfig {
  id: string; name: string; kind: Kind; shape: Shape; x: number; y: number;
  width: number; height: number; rotation: number; visible: boolean; seed: number;
  material: Material; physics: Physics; sections: Section[];
}
export type ObjectPatch = Omit<Partial<ObjectConfig>, 'material' | 'physics'> & { material?: Partial<Material>; physics?: Partial<Physics> };
export function objectPixelSize(object:ObjectConfig,width:number,height:number):Vec2 {
  const x=object.width*width,y=object.height*height;
  if(object.shape.type==='circle'){
    const diameter=Math.min(x,y);
    return [diameter,diameter];
  }
  return [x,y];
}
export interface Surface {
  id: string; x: number; y: number; width: number; height: number;
  color: string; roughness: number; transmission: number; reflectivity: number; ellipse?: boolean;
}
export interface SceneConfig {
  version: 1; objects: ObjectConfig[]; surfaces: Surface[]; gravity: Vec3;
  lighting: Lighting; interaction: Interaction; quality: Quality; background: string | null;
}

type Span = [number, number, number?];
export const materialRanges: Record<Exclude<keyof Material, 'on'|'mode'|'distribution'|'color'|'secondary'|'accent'>, Span> = {
  opacity:[0,1], density:[0,3], concentration:[0,3], emission:[0,8], variation:[0,2],
  depth:[0,2.5], saturation:[0,2], decay:[0,3], spread:[0,2], fill:[0,1], particles:[0,1024,1], particleSize:[.25,5], particleGlow:[0,3],
  reaction:[0,5], feed:[0,1], motionGlow:[0,4], rim:[0,2],
  width:[.5,26], core:[0,2], edge:[0,2], interior:[0,2], pulse:[0,4],
  pulseSpeed:[-2,2], flicker:[0,1], arcs:[0,2], sparks:[0,2], direction:[-1,1], taper:[0,1], switchSpeed:[.1,24],
};
export const physicsRanges: Record<keyof Physics, Span> = {
  gravity:[0,3], viscosity:[0,3], density:[.1,4], pressure:[0,2], tension:[0,2],
  turbulence:[0,2], diffusion:[0,2], inertia:[0,1], drag:[0,4], speed:[0,2], vorticity:[0,2],
  miscibility:[0,1], force:[0,3], segregation:[0,2],
};
export const lightingRanges: Record<Exclude<keyof Lighting,'lightScene'>, Span> = {
  brightness:[0,4], exposure:[.15,4], bloom:[0,2], radius:[.25,4], softness:[.1,2], inner:[0,2], outer:[0,2],
  scattering:[0,2], range:[.02,1.2], temperature:[1800,12000,100], influence:[0,2], reflections:[0,2], ambient:[0,1],
};
export const interactionRanges: Record<'strength'|'radius', Span> = {strength:[0,3],radius:[.015,.5]};
export const qualityRanges: Record<Exclude<keyof Quality,'adaptive'|'economy'>, Span> = {
  simulation:[32,192,1],renderScale:[.35,1.6],iterations:[1,6,1],maxFPS:[12,120,1],
  particles:[0,2048,1],lightQuality:[0,3,1],bloomQuality:[0,3,1],maxPixels:[65536,4194304,1024],
};

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const bounded = (value: unknown, fallback: number, low: number, high: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, low, high) : fallback;
export const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const hex = (value: unknown, fallback: string) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
const useText = (value: unknown, fallback: string, size: number) => typeof value === 'string' ? value.slice(0,size) : fallback;
export function vector(value: unknown, fallback: Vec3, high = 8): Vec3 {
  const values = Array.isArray(value) ? value : [];
  return [0,1,2].map(i => bounded(values[i], fallback[i], -high, high)) as unknown as Vec3;
}
export function normalize<T extends object>(defaults: T, ranges: Partial<Record<keyof T, Span>>, patch: unknown): T {
  const input = asRecord(patch);
  const out = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    const base = defaults[key], value = input[key], range = ranges[key];
    if (typeof base === 'number' && range) {
      const n = bounded(value, base, range[0], range[1]);
      out[key] = (range[2] === 1 ? Math.round(n) : n) as T[typeof key];
    } else if (typeof base === 'boolean' && typeof value === 'boolean') out[key] = value as T[typeof key];
    else if (typeof base === 'string' && base.startsWith('#')) out[key] = hex(value, base) as T[typeof key];
  }
  return out;
}
export function normalizeShape(value: unknown, depth = 0): Shape {
  if (depth > 4) return {type:'ellipse'};
  const s = asRecord(value);
  const points = (v: unknown) => Array.isArray(v) ? v.slice(0,512).map((p): Vec2 =>
    Array.isArray(p) ? [bounded(p[0],0,-2,3),bounded(p[1],0,-2,3)] : [0,0]) : [];
  switch(s.type) {
    case 'circle': return {type:'circle'};
    case 'rectangle': return {type:s.type,radius:bounded(s.radius,0,0,.5)};
    case 'polygon': return {type:s.type,points:points(s.points)};
    case 'curve': return {type:s.type,points:points(s.points),stroke:bounded(s.stroke,.025,.002,1)};
    case 'text': return {type:s.type,text:useText(s.text,'NEON',90),family:useText(s.family,'system-ui',100),weight:bounded(s.weight,700,100,900)};
    case 'path': {
      const b = Array.isArray(s.viewBox) ? s.viewBox : [0,0,1,1];
      return {type:s.type,d:useText(s.d,'',50000),viewBox:[bounded(b[0],0,-100000,100000),bounded(b[1],0,-100000,100000),
        bounded(b[2],1,.0001,100000),bounded(b[3],1,.0001,100000)],
        stroke:bounded(s.stroke,0,0,100000),rule:s.rule==='nonzero'?'nonzero':'evenodd'};
    }
    case 'mask': {
      const width = Math.round(bounded(s.width,1,1,512)), height = Math.round(bounded(s.height,1,1,512));
      const alpha = Array.isArray(s.alpha) ? s.alpha : [];
      return {type:s.type,width,height,alpha:Array.from({length:width*height},(_,i)=>Math.round(bounded(alpha[i],0,0,255)))};
    }
    case 'compound': return {type:s.type,parts:(Array.isArray(s.parts) ? s.parts : []).slice(0,32).map((value) => {
      const part=asRecord(value), b=Array.isArray(part.box) ? part.box : [];
      return {shape:normalizeShape(part.shape,depth+1), box:[bounded(b[0],0,-3,3),bounded(b[1],0,-3,3),
        bounded(b[2],1,.001,4),bounded(b[3],1,.001,4)],rotation:bounded(part.rotation,0,-3600,3600),hole:part.hole===true};
    })};
    default: return {type:'ellipse'};
  }
}
function normalizeMaterial(input: unknown, base: Material) {
  const result = normalize(base, materialRanges, input);
  const data = asRecord(input);
  const mode = data.mode;
  const distribution=data.distribution;
  if(distribution==='vortex'||distribution==='interface'||distribution==='plumes'||distribution==='laminar'||distribution==='grains'||distribution==='cells')result.distribution=distribution;
  if (mode === 'solute' || mode === 'whole' || mode === 'particles' || mode === 'reaction' || mode === 'motion') result.mode = mode;
  return result;
}
export function configureObject(input: unknown, base?: ObjectConfig): ObjectConfig {
  const o = asRecord(input);
  const kind = o.kind === 'liquid' || o.kind === 'solid' ? o.kind : base?.kind ?? 'liquid';
  const fallback = base?.kind === kind ? base.material : kind === 'solid'
    ? {...materialDefaults, color:'#ff3c75', secondary:'#ffc4a0', accent:'#e04cff', opacity:1, emission:2.6, particles:0}
    : materialDefaults;
  const n = (k: keyof ObjectConfig, v: number, low: number, high: number) => bounded(o[k],typeof base?.[k]==='number'?base[k]:v,low,high);
  return {
    id:base?.id ?? useText(o.id,'',100), name:useText(o.name,base?.name ?? (kind === 'solid' ? 'Neon tube' : 'Liquid sample'),100), kind,
    shape:o.shape===undefined ? base?.shape ?? {type:'ellipse'} : normalizeShape(o.shape),
    x:n('x',.5,-4,5),y:n('y',.5,-4,5),width:n('width',.66,.015,4),height:n('height',.66,.015,4),
    rotation:n('rotation',0,-3600,3600), visible:typeof o.visible==='boolean'?o.visible:base?.visible ?? true,seed:Math.round(n('seed',313,0,2147483647)),
    material:normalizeMaterial(o.material,fallback), physics:normalize(base?.physics ?? physicsDefaults,physicsRanges,o.physics),
    sections:(Array.isArray(o.sections) ? o.sections.slice(0,8).map(value => {
      const s=asRecord(value);
      return {start:bounded(s.start,0,0,1),end:bounded(s.end,1,0,1),color:hex(s.color,'#ffffff'),intensity:bounded(s.intensity,1,0,4)};
    }) : base?.sections) ?? [],
  };
}
export function configureSurface(value: unknown, index = 0): Surface {
  const s = asRecord(value);
  return {id:useText(s.id,`surface-${index}`,100),x:bounded(s.x,.5,-4,5),y:bounded(s.y,.74,-4,5),
    width:bounded(s.width,.34,.005,4),height:bounded(s.height,.18,.005,4),color:hex(s.color,'#48566a'),
    roughness:bounded(s.roughness,.6,0,1),transmission:bounded(s.transmission,0,0,1),
    reflectivity:bounded(s.reflectivity,.4,0,1),ellipse:s.ellipse===true};
}
export function parseConfig(value: unknown): SceneConfig {
  const input = asRecord(typeof value === 'string' ? JSON.parse(value) : value);
  if (input.version !== undefined && input.version !== 1) throw new RangeError('Unsupported NeonEngine scene version');
  const ids = new Set<string>();
  const objects = Array.isArray(input.objects) ? input.objects.slice(0,64).map((value,index) => {
    const o = configureObject(value);
    if (!o.id || ids.has(o.id)) {
      let id = index;
      while (ids.has(`neon-${id}`)) id++;
      o.id = `neon-${id}`;
    }
    ids.add(o.id);
    return o;
  }) : [];
  return {
    version:1, objects, surfaces:Array.isArray(input.surfaces) ? input.surfaces.slice(0,16).map(configureSurface) : [],
    gravity:vector(input.gravity,[0,0,1]), lighting:normalize(lightingDefaults,lightingRanges,input.lighting),
    quality:normalize(qualityDefaults,qualityRanges,input.quality),
    interaction:normalize(interactionDefaults,interactionRanges,input.interaction),
    background:input.background === null ? null : hex(input.background,'#111419'),
  };
}
export function rgb(color: string, linear = true): [number,number,number] {
  const n = Number.parseInt(color.slice(1),16);
  return [n >> 16 & 255,n >> 8 & 255,n & 255].map(i => {
    const t=i/255;
    return !linear ? t : t <= .04045 ? t/12.92 : ((t+.055)/1.055)**2.4;
  }) as [number,number,number];
}
