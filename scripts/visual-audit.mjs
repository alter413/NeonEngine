import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const directory='.private/visual-audit';
await mkdir(directory,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:520,height:440}});
const issues=[];
page.on('pageerror',e=>issues.push(e.message));
const idList=['chem-blue','violet-reaction','bioluminescence','plasma','ink','oil','gel','cosmic','dichroic','separation',
  'afterglow','microgravity','viscous-mass','low-gravity','classic','soft-ui','electric','pulse','text','sign','edge','minimal','spectrum','redline'];
try{
  for(const id of idList) {
    await page.goto('http://127.0.0.1:4180/tests/fixture.html?preset='+id);
    await page.waitForFunction(()=>window.engine);
    const data=await page.evaluate((id)=>{
      const e=window.engine,o=e.get('subject');
      if(o.kind==='liquid'){
        if(id==='afterglow')e.step(120);
        else {
          e.setGravity(id==='microgravity'?[0,0,0]:[.25,-.16,.93]);
          o.impulse({x:.68,y:.38,radius:.11,wave:.53,force:[-.45,.21],secondary:.26,emission:.19,suspension:.2});
          e.step(40);
        }
      } else {
        if(id==='text'||id==='sign')o.update({width:.75,height:.31});
        else o.update({width:.69,height:.56});
        e.step(35);
      }
      return {id,settings:o.config,stats:e.stats,physics:o.diagnostics()};
    },id);
    await page.screenshot({path:directory+'/'+id+'.png'});
    await writeFile(directory+'/'+id+'.json',JSON.stringify(data,null,2));
  }
  for(const id of ['chem-blue','violet-reaction']){
    await page.goto('http://127.0.0.1:4180/tests/fixture.html?preset='+id);
    await page.waitForFunction(()=>window.engine);
    await page.evaluate(()=>{window.engine.get('subject').update({width:.71,height:.75,material:{distribution:'interface',feed:0,decay:.33}});window.engine.resize();window.engine.render();});
    await page.screenshot({path:directory+'/'+id+'-0-rest.png'});
    await page.evaluate(()=>{const e=window.engine,o=e.get('subject');e.setGravity([.48,.21,.94]);
      o.impulse({x:.69,y:.40,radius:.11,force:[-.66,.49],wave:.73,primary:.16,secondary:.48,emission:.53,suspension:.78});e.step(50);});
    await page.screenshot({path:directory+'/'+id+'-1-stir.png'});
    await page.evaluate(()=>{const e=window.engine,o=e.get('subject');e.setGravity([0,0,1]);o.update({material:{feed:0,decay:.64}});for(let i=0;i<4;i++)e.step(120);});
    await page.screenshot({path:directory+'/'+id+'-2-fade.png'});
  }
  console.log({presets:idList.length,referenceFrames:6,issues});
} finally{await browser.close();}

