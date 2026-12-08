import assert from 'node:assert/strict';
import test from 'node:test';
import { configureObject,parseConfig } from '../src/config.js';
import { getPreset,physicalPresets,presets } from '../src/presets.js';
import { seedFluid,remapFluid,fluidDiagnostics } from '../src/fluid.js';
import { SensorEngine,orientationGravity,screenVector } from '../src/sensors.js';
import type { ShapeField } from '../src/shape.js';

function field(n:number,gate=(x:number,y:number)=>x>1&&x<n-2&&y>1&&y<n-2):ShapeField{
  const inside=Uint8Array.from({length:n*n},(_,i)=>Number(gate(i%n,Math.floor(i/n))));
  return {size:n,inside,data:new Uint8Array(n*n*4),nearest:new Int32Array(n*n),count:inside.reduce((a,b)=>a+b,0)};
}
const near=(a:number,b:number,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,`${a} vs ${b}`);
test('schema clamps invalid settings, preserves partial updates and normalizes nested shapes',()=>{
  const base=configureObject({id:'subject',material:{emission:Infinity,density:-99,color:'#eeaacc',mode:'whole'},width:50,physics:{density:NaN}});
  assert.equal(base.width,4);assert.equal(base.material.density,0);assert.equal(base.material.emission,1.6);
  assert.equal(base.physics.density,1);
  const updated=configureObject({id:'wrong',material:{mode:'invalid',opacity:.31},shape:{type:'compound',parts:[
    {shape:{type:'path',d:'M0 0L1 1L0 1Z',viewBox:[0,0,-1,2]},box:[0,0,1,-1],hole:true},
  ]}},base);
  assert.equal(updated.id,'subject');assert.equal(updated.material.mode,'whole');
  assert.equal(updated.material.color,'#eeaacc'); assert.equal(updated.material.opacity,.31);
  assert.ok(updated.shape.type==='compound'&&updated.shape.parts[0].hole);
});
test('configs round trip, generate distinct IDs and reject unknown versions',()=>{
  const scene=parseConfig({objects:[{id:'neon-1'},{id:'neon-1'},{id:''}],lighting:{temperature:50000},quality:{iterations:99}});
  assert.equal(new Set(scene.objects.map(x=>x.id)).size,3);
  assert.equal(scene.lighting.temperature,12000);assert.equal(scene.quality.iterations,6);
  assert.deepEqual(parseConfig(JSON.stringify(scene)),scene);
  assert.throws(()=>parseConfig({version:2}),/Unsupported/);
  assert.throws(()=>parseConfig('{'),SyntaxError);
});
test('preset inventory covers both modes, diverse physics and detached copies',()=>{
  assert.equal(presets.length,24);
  assert.ok(presets.filter(p=>p.kind==='liquid').length>=12);
  assert.ok(presets.filter(p=>p.kind==='solid').length>=10);
  assert.equal(new Set(presets.map(p=>p.id)).size,24);
  assert.equal(Object.keys(physicalPresets).length,8);
  const preset=getPreset('chem-blue')!;preset.object.material!.emission=99;
  assert.notEqual(getPreset('chem-blue')!.object.material!.emission,99);
  assert.equal(new Set(presets.filter(p=>p.kind==='liquid').map(p=>p.object.material?.mode??'reaction')).size,5);
});
test('grid resampling conserves volume and dye through obstacle changes and resize',()=>{
  const config=configureObject({});
  const initial=seedFluid(40,field(52),config);
  assert.deepEqual(initial,seedFluid(40,field(52),config));
  const mask=field(48,(x,y)=>x>3&&x<43&&y>4&&y<45&&Math.hypot(x-22,y-24)>8);
  const after=remapFluid(initial,48,mask);
  const a=fluidDiagnostics(initial),b=fluidDiagnostics(after);
  near(a.volume,b.volume);near(a.solute[0],b.solute[0]);near(a.solute[1],b.solute[1]);
  assert.ok(b.finite);
  for(let i=0;i<mask.inside.length;i++) if(!mask.inside[i])assert.equal(after.flow[i*4],0);
});
test('sensor gravity uses pitch, roll and screen transform; yaw preserves gravity',()=>{
  assert.deepEqual(orientationGravity({alpha:0,beta:0,gamma:0}),[0,0,1]);
  near(orientationGravity({alpha:76,beta:90,gamma:0})[1],1);
  near(orientationGravity({alpha:76,beta:0,gamma:90})[0],1);
  near(orientationGravity({alpha:10,beta:90,gamma:0},90)[0],1);
  near(screenVector(1,0,90)[1],-1);
  assert.deepEqual(orientationGravity({alpha:320,beta:34,gamma:14}),orientationGravity({alpha:0,beta:34,gamma:14}));
});
test('sensor engine works without device access; can emulate, filter, invert and calibrate',async()=>{
  const s=new SensorEngine();
  assert.equal(await s.enable(),'unavailable');
  assert.deepEqual(s.update(.016).gravity,[0,0,1]);
  s.configure({smoothing:0,sensitivity:1});
  s.emulate({alpha:70,beta:0,gamma:45},[.9,-.6,0],90);
  const enabled=s.update(.1);
  near(enabled.gravity[1],-Math.SQRT1_2);
  assert.ok(enabled.shake>0);
  s.configure({invertY:true});
  assert.ok(s.update(.1).gravity[1]>0);
  s.calibrate();const calibrated=s.update(.1);
  near(calibrated.gravity[0],0);near(calibrated.gravity[1],0);near(calibrated.gravity[2],1);
  s.disable();assert.equal(s.update(.1).source,'none');
});

