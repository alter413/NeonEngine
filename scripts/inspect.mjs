import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const output='.private/captures';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const page=await browser.newPage({viewport:{width:720,height:610}});
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(['warning','error'].includes(e.type())) console.log(e.type(),e.text());});
try{
  await page.goto('http://127.0.0.1:4180/tests/fixture.html');
  await page.waitForFunction(()=>window.engine);
  console.log(await page.evaluate(()=>({stats:engine.stats,physical:engine.get('subject').diagnostics()})));
  await page.screenshot({path:output+'/fixture-start.png'});
  const data=await page.evaluate(()=>{
    const o=engine.get('subject');
    engine.setGravity([.74,-.45,.62]);
    o.impulse({x:.64,y:.36,radius:.15,force:[-.65,.4],primary:.14,secondary:.36,emission:.22,wave:.7});
    engine.step(78);
    return o.diagnostics();
  });
  await page.screenshot({path:output+'/fixture-moving.png'});
  console.log(data);
  await page.evaluate(()=>{engine.setGravity([0,0,1]);engine.step(120);engine.step(120);});
  await page.screenshot({path:output+'/fixture-settle.png'});
  await page.goto('http://127.0.0.1:4180/tests/fixture.html?preset=classic');
  await page.waitForFunction(()=>window.engine);
  await page.screenshot({path:output+'/fixture-solid.png'});
} finally {console.log({errors});await browser.close();}

