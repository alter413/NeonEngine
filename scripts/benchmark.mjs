import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const software=process.argv.includes('--software');
const quick=process.argv.includes('--quick');
const args=['--enable-webgl','--ignore-gpu-blocklist',
  ...(software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11'])];
const browser=await chromium.launch({channel:'chrome',args});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const runs=[];
try {
  for(const run of [
    {name:'reference desktop',url:'/?scene=chemical',size:[1440,900],seconds:quick?3:12},
    {name:'stress desktop',url:'/?scene=stress',size:[1440,900],seconds:quick?3:12},
    {name:'compact viewport',url:'/?scene=tilt',size:[390,844],seconds:quick?3:12},
    {name:'steady reference with disturbances',url:'/?scene=chemical',size:[1440,900],seconds:quick?5:75,long:true},
  ]){
    await page.setViewportSize({width:run.size[0],height:run.size[1]});
    await page.goto('http://127.0.0.1:4180'+run.url);
    await page.waitForFunction(()=>window.neonLab?.time>.05);
    await page.waitForTimeout(quick?400:1600);
    const result=await page.evaluate(async({seconds,long})=>{
      const e=window.neonLab;
      const gl=e.canvas.getContext('webgl2');
      const ext=gl?.getExtension('WEBGL_debug_renderer_info');
      const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)??'Canvas2D';
      const intervals=[],bytes=[],sizes=[];
      let previous=performance.now(),frames=0;
      const start=previous,simStart=e.time,initial=long?e.all[0]?.diagnostics():undefined;
      const onFrame=()=>{
        const t=performance.now();
        intervals.push(t-previous);previous=t;frames++;
        if(frames%30===0){bytes.push(e.stats.gpuBytes);sizes.push(e.canvas.width);}
      };
      e.addEventListener('render',onFrame);
      const pulse=long?setInterval(()=>{
        const o=e.all[0]; const point=frames%7;
        e.setGravity([point%2?.54:-.53,point%3?.18:-.17,.92]);
        o.impulse({x:.40+.037*point,y:.47,radius:.085,force:[-.32,.29],wave:.44,primary:.06,secondary:.09,emission:.11});
      },3000):undefined;
      await new Promise(resolve=>setTimeout(resolve,seconds*1000));
      if(pulse)clearInterval(pulse);
      e.removeEventListener('render',onFrame);
      const time=performance.now()-start;
      intervals.sort((a,b)=>a-b);
      const percentile=p=>intervals[Math.max(0,Math.floor((intervals.length-1)*p))]??0;
      return {renderer,actualMs:time,simulatedSeconds:e.time-simStart,frames,
        averageFPS:frames*1000/time,medianMs:percentile(.5),p95Ms:percentile(.95),stats:e.stats,canvas:[e.canvas.width,e.canvas.height],
        gpuBytesSpan:bytes.length?[Math.min(...bytes),Math.max(...bytes)]:[],
        drawingWidthSpan:sizes.length?[Math.min(...sizes),Math.max(...sizes)]:[],volumeStart:initial?.volume,
        diagnostic:long?e.all[0]?.diagnostics():undefined};
    },run);
    runs.push({run,...result});console.log(JSON.stringify({name:run.name,...result}));
  }
  await mkdir('.private',{recursive:true});
  await writeFile('.private/benchmark'+(software?'-software':'-hardware')+(quick?'-quick':'')+'.json',JSON.stringify({browser:browser.version(),errors,runs},null,2));
}finally{await browser.close();}

