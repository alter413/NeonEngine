import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const output='.private/captures';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
try{
  await page.goto('http://127.0.0.1:4180/local-lab/?pause=1');
  await page.waitForFunction(()=>window.neonLab?.paused);
  await page.screenshot({path:output+'/lab-desktop.png'});
  await page.getByRole('button',{name:'Solid',exact:true}).click();
  await page.screenshot({path:output+'/lab-solid.png'});
  await page.getByRole('button',{name:'Open demonstration scenes',exact:true}).click();
  console.log('scene count',await page.locator('[data-scene]').count());
  await page.locator('[data-scene=glass]').click();
  await page.locator('.glass-demo').waitFor();
  await page.waitForFunction(()=>neonLab.all.length===2);
  await page.screenshot({path:output+'/lab-glass.png'});
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:4180/local-lab/?pause=1&scene=tilt');
  await page.waitForFunction(()=>window.neonLab?.paused);
  await page.screenshot({path:output+'/lab-mobile.png',fullPage:true});
} finally {console.log({errors});await browser.close();}

