import { expect,test } from '@playwright/test';

test('seeded pixels respond to solver motion and settle reproducibly',async({page})=>{
  await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
  const metrics=await page.evaluate(()=>{
    const e=window.engine, o=e.get('subject')!,cv=document.createElement('canvas');
    cv.width=cv.height=64;
    const c=cv.getContext('2d',{willReadFrequently:true})!;
    const sample=()=>{
      c.clearRect(0,0,64,64);c.drawImage(e.canvas,0,0,64,64);
      return c.getImageData(0,0,64,64).data;
    };
    const difference=(a:Uint8ClampedArray,b:Uint8ClampedArray)=>{
      let sum=0;
      for(let i=0;i<a.length;i++) sum+=Math.abs(a[i]-b[i]);
      return sum/a.length;
    };
    const first=sample();
    o.impulse({x:.67,y:.38,radius:.12,force:[-.73,.48],primary:.28,secondary:.55,emission:.40,wave:1.04});
    e.step(50);
    const stirred=sample();
    e.configure({lighting:{bloom:0}});
    const sharp=sample();
    o.update({material:{emission:0}});
    const dim=sample();
    o.update({material:{emission:2.1}});
    e.configure({lighting:{bloom:.56}});
    e.reset();
    const seededAgain=sample();
    return {motion:difference(first,stirred),bloom:difference(stirred,sharp),dim:difference(sharp,dim),reproduction:difference(first,seededAgain)};
  });
  expect(metrics.motion).toBeGreaterThan(5);
  expect(metrics.bloom).toBeGreaterThan(.3);
  expect(metrics.dim).toBeGreaterThan(8);
  expect(metrics.reproduction).toBeLessThan(.5);
});
test('solid pulse, switch-off, multi-color contour, and registered receivers affect visible pixels',async({page})=>{
  await page.goto('/tests/fixture.html?preset=classic');await page.waitForFunction(()=>window.engine);
  const result=await page.evaluate(()=>{
    const e=window.engine, o=e.get('subject')!;
    const image=document.createElement('canvas');image.width=image.height=56;
    const ctx=image.getContext('2d',{willReadFrequently:true})!;
    const sample=()=>{ctx.clearRect(0,0,56,56);ctx.drawImage(e.canvas,0,0,56,56);return ctx.getImageData(0,0,56,56).data;};
    const diff=(a:Uint8ClampedArray,b:Uint8ClampedArray)=>a.reduce((v,k,i)=>v+Math.abs(k-b[i]),0)/a.length;
    const a=sample();
    o.pulse(.55,.45,3.8);e.step(16);
    const b=sample();
    o.update({sections:[{start:0,end:1,color:'#2efaf8',intensity:1.4}]});
    const c=sample();
    e.addSurface({x:.73,y:.61,width:.15,height:.42,color:'#364151',reflectivity:1});
    const d=sample();
    o.update({material:{on:false}});e.step(72);
    return {pulse:diff(a,b),hue:diff(b,c),light:diff(c,d),off:diff(d,sample())};
  });
  expect(result.pulse).toBeGreaterThan(.2);
  expect(result.hue).toBeGreaterThan(8);
  expect(result.light).toBeGreaterThan(.8);
  expect(result.off).toBeGreaterThan(8);
});
test('trusted Chrome multi-touch contacts trigger distinct liquid inputs',async({browser})=>{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:432,height:736},baseURL:'http://127.0.0.1:4180'});
  try {
    const page=await ctx.newPage();
    await page.goto('/tests/fixture.html');await page.waitForFunction(()=>window.engine);
    const client=await ctx.newCDPSession(page);
    const count=async()=>await page.evaluate(()=>window.engine.get('subject')!.diagnostics()!.reaction);
    const a=await count();
    const {w,h}=await page.evaluate(()=>({w:innerWidth,h:innerHeight}));
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:w*.43,y:h*.39,id:1},{x:w*.58,y:h*.53,id:2}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:w*.58,y:h*.37,id:1},{x:w*.43,y:h*.59,id:2}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.evaluate(()=>window.engine.step(12));
    expect(await count()).toBeGreaterThan(a*1.14);
  }finally{await ctx.close();}
});
