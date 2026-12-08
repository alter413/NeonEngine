import {expect,test} from '@playwright/test';
import type { NeonEngine } from '../src/index.js';

declare global{interface Window {engine:NeonEngine;neonLab:NeonEngine}}
test('HDR fluid remains finite and conservative under tilt, pulses, and shape changes',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const data=await page.evaluate(()=>{
    const e=window.engine,o=e.get('subject')!,initial=o.diagnostics()!;
    const original=e.capture();
    e.setGravity([.74,-.45,.62]);
    o.impulse({x:.64,y:.36,radius:.15,force:[-.65,.4],primary:.14,secondary:.36,emission:.22,wave:.7});
    e.step(78);const moving=o.diagnostics()!;
    o.update({shape:{type:'compound',parts:[{shape:{type:'ellipse'},box:[0,0,1,1]},
      {shape:{type:'ellipse'},box:[.32,.37,.31,.29],hole:true}]}});
    let collision=0;
    const shaped=e.capture().fluids.subject;
    const n=shaped.size;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(Math.hypot((x+.5)/n-.48,(y+.5)/n-.51)<.12)collision+=shaped.flow[(y*n+x)*4];
    e.step(120);const changed=o.diagnostics()!;
    e.restore(original);
    return {backend:e.stats.backend,initial,moving,changed,collision,restored:e.get('subject')!.diagnostics()};
  });
  expect(data.backend).toBe('webgl2-hdr');
  expect(data.initial.finite&&data.moving.finite&&data.changed.finite).toBe(true);
  expect(Math.abs(data.initial.volume-data.moving.volume)).toBeLessThan(1e-6);
  expect(Math.abs(data.initial.volume-data.changed.volume)).toBeLessThan(1e-6);
  expect(data.moving.reaction).toBeGreaterThan(data.initial.reaction*1.3);
  expect(data.moving.kinetic).toBeGreaterThan(data.initial.kinetic);
  expect(data.collision).toBe(0);
  expect(data.restored!.volume).toBeCloseTo(data.initial.volume,7);
  expect(errors).toEqual([]);
});
test('joined vessels carry mass through an open channel and keep total volume',async({page})=>{
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const metrics=await page.evaluate(()=>{
    const e=window.engine,a=e.get('subject')!;
    a.update({x:.25,width:.39,y:.5,height:.55,material:{fill:.83}});
    const b=e.add({kind:'liquid',id:'dry',x:.75,width:.38,y:.5,height:.55,material:{fill:0}});
    const mass=()=>{const {size,flow}=e.capture().fluids.subject;
      let v=0;
      for(let y=0;y<size;y++)for(let x=Math.round(size*.65);x<size;x++)v+=flow[(y*size+x)*4];
      return v/(size*size);};
    e.connect(a.id,b.id,.16);
    const start=mass(),volume=a.diagnostics()!.volume;
    e.setGravity([1.3,0,.8]);e.step(120);
    const end=mass(),last=a.diagnostics()!;
    return {start,end,volume,last,objects:e.all.length};
  });
  expect(metrics.objects).toBe(1);
  expect(metrics.end).toBeGreaterThan(metrics.start+.002);
  expect(metrics.last.finite).toBe(true);
  expect(metrics.last.volume).toBeCloseTo(metrics.volume,6);
});
test('a lost context restores resources and last saved liquid checkpoint',async({page})=>{
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const data=await page.evaluate(async()=>{
    const e=window.engine,c=e.canvas,g=c.getContext('webgl2')!;
    e.get('subject')?.inject(.43,.58,.7);e.step(12);
    const snapshot=e.capture(),before=e.get('subject')!.diagnostics()!;
    const ext=g.getExtension('WEBGL_lose_context')!;
    const lost=new Promise<void>(r=>e.addEventListener('contextlost',()=>r(),{once:true}));
    ext.loseContext();await lost;
    const flagged=!e.valid;
    const restored=new Promise<void>(r=>e.addEventListener('contextrestored',()=>r(),{once:true}));
    await new Promise(r=>setTimeout(r,140));ext.restoreContext();await restored;
    const after=e.get('subject')!.diagnostics()!,bytes=e.stats.gpuBytes;
    e.remove('subject');e.render();
    const freed=e.stats.gpuBytes; e.dispose();
    return {flagged,after,before,bytes,freed,dead:!e.valid,gone:e.all.length,snapshot:!!snapshot.fluids.subject};
  });
  expect(data.flagged&&data.dead&&data.snapshot).toBe(true);
  expect(data.after.volume).toBeCloseTo(data.before.volume,7);
  expect(data.after.reaction).toBeCloseTo(data.before.reaction,7);
  expect(data.freed).toBeLessThan(data.bytes);expect(data.gone).toBe(0);
});
test('without WebGL the Canvas 2D renderer remains interactive and conservative',async({page})=>{
  await page.goto('/tests/fixture.html?fallback');await page.waitForFunction(()=>window.engine);
  const data=await page.evaluate(()=>{
    const e=window.engine,o=e.get('subject')!,a=o.diagnostics()!;
    const off=e.addForceSource(()=>({gravity:[.6,.2,.4],acceleration:[-.2,.1,.2],shake:.3}));
    o.inject(.36,.43,1);e.step(72);off();
    return {mode:e.stats.backend,a,b:o.diagnostics()!,size:e.canvas.width,passes:e.stats.passes};
  });
  expect(data.mode).toBe('canvas2d');expect(data.size).toBeGreaterThan(300);
  expect(data.passes).toBeGreaterThan(0);expect(data.b.finite).toBe(true);
  expect(data.b.volume).toBeCloseTo(data.a.volume,6);
  expect(data.b.reaction).toBeGreaterThan(data.a.reaction);
});
test('ESM and IIFE builds export working constructors in Chrome',async({page})=>{
  await page.goto('/tests/builds.html');
  await expect(page.locator('#result')).toHaveText('ESM and browser bundle rendered');
});
test('synthetic device events, sensitivity, shake and permission refusal',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>Promise.resolve('granted')});
    Object.defineProperty(DeviceMotionEvent,'requestPermission',{configurable:true,value:()=>Promise.resolve('granted')});
  });
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const result=await page.evaluate(async()=>{
    const engine=window.engine,s=engine.sensors;
    const enabled=await s.enable();
    s.configure({smoothing:0,sensitivity:.8});
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:22,beta:35,gamma:-18}));
    window.dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x:12,y:-14,z:3},rotationRate:{alpha:34,beta:5,gamma:9}}));
    const reading=s.update(.1);
    s.disable();
    Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>Promise.resolve('denied')});
    Object.defineProperty(DeviceMotionEvent,'requestPermission',{configurable:true,value:()=>Promise.resolve('denied')});
    return {enabled,reading,denied:await s.enable(),backend:engine.stats.backend};
  });
  expect(result.enabled).toBe('awaiting-data');expect(result.reading.source).toBe('device');
  expect(result.reading.gravity[1]).toBeGreaterThan(.3);expect(result.reading.shake).toBeGreaterThan(.2);
  expect(result.denied).toBe('denied');expect(result.backend).toBe('webgl2-hdr');
});

test('offscreen and hidden simulations suspend and repeated allocation returns to the same texture budget',async({page})=>{
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const metrics=await page.evaluate(async()=>{
    const e=window.engine,subject=e.get('subject')!; e.step(3); const before=e.stats.gpuBytes;
    subject.update({x:-2}); const a=subject.diagnostics()!.reaction;e.step(30);const b=subject.diagnostics()!.reaction;
    subject.update({x:.5});
    for(let i=0;i<16;i++){
      const o=e.add({kind:i%2===0?'liquid':'solid',shape:{type:'rectangle',radius:.18}});
      e.step(3); o.remove();
    }
    e.render();const after=e.stats.gpuBytes;
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));e.start();
    const clock=e.time;await new Promise(r=>setTimeout(r,220));
    const hidden=e.time;
    Reflect.deleteProperty(document,'hidden');document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(r=>setTimeout(r,320));const shown=e.time;e.stop();
    return {before,after,a,b,clock,hidden,shown};
  });
  expect(metrics.a).toEqual(metrics.b);
  expect(metrics.after).toBe(metrics.before);
  expect(metrics.hidden).toEqual(metrics.clock);
  expect(metrics.shown).toBeGreaterThan(metrics.hidden);
});

