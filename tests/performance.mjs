import {serve} from '../tools/serve.mjs';
import {chromium} from 'playwright';
import {scene} from './scenes.mjs';
import {KEYS,encode} from '../docs/play/storage.js';
import assert from 'node:assert/strict';

const {server,url}=await serve();
const b=await chromium.launch();
async function measure({width=390,height=844,dpr=3,economy=false,first=false}={}){
  const mobile=dpr!==1;
  const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr});
  p.setDefaultTimeout(40000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(first){
    const session=await p.context().newCDPSession(p);
    await session.send('Network.enable');
    await session.send('Network.emulateNetworkConditions',{offline:false,latency:90,downloadThroughput:625000,uploadThroughput:125000});
  } else {
    const g=scene(5,{mood:4,coat:7,plan:true});
    for(const [j,a] of g.marks().entries())if(a)g.send('note',j,a);
    await p.addInitScript(([keys,file,economy])=>{
      localStorage.setItem(keys.save,file);
      localStorage.setItem(keys.prefs,JSON.stringify({economy,muted:true}));
    },[KEYS,encode(g.snapshot()),economy]);
  }
  await p.addInitScript(()=>{
    const data=window.frameProbe={frames:0,draws:[],deltas:[]};
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...rest){
      if(this.canvas.id==='stage'&&image instanceof HTMLCanvasElement)data.draws.push(performance.now());
      return draw.apply(this,[image,...rest]);
    };
    const log=t=>{
      const ready=document.querySelector('#app:not([hidden])');
      if(ready&&!data.first){
        data.first=performance.now();
        data.loaded=performance.getEntriesByType('resource').reduce((s,x)=>s+x.encodedBodySize,0);
      }
      if(data.last&&data.frames>1)data.deltas.push(t-data.last);
      data.last=t;data.frames++;
      requestAnimationFrame(log);
    };
    requestAnimationFrame(log);
  });
  await p.goto(url+'play/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.frameProbe.first);
  if(first){
    const [time,loaded]=await p.evaluate(()=>[window.frameProbe.first,window.frameProbe.loaded]);
    console.log('Cold 5 Mbit/s, 90 ms latency:',Math.round(time)+' ms to ready, '+Math.round(loaded/1024)+' KiB transferred at ready');
    await p.locator('[data-cue="1"]').tap();
    assert.equal(await p.locator('.hit').count(),1);
  }else{
    await p.locator('#run').click();
    await p.evaluate(()=>{window.frameProbe.draws=[];window.frameProbe.deltas=[];});
    await p.waitForFunction(()=>document.querySelector('#skip').hidden);
    const trace=await p.evaluate(()=>{
      const {draws,deltas}=window.frameProbe;
      const seconds=(draws.at(-1)-draws[0])*.001;
      const el=document.querySelector('canvas');
      deltas.sort((a,b)=>a-b);
      return [el.width,el.height,Math.round(draws.length/seconds),Math.round(deltas[Math.floor(deltas.length*.95)]),deltas.filter(d=>d>100).length];
    });
    console.log(width+'×'+height+' DPR '+dpr+(economy?' saver':'')+' · full finale · backing '+trace[0]+'×'+trace[1]+' · '+trace[2]+' draws/s · p95 frame '+trace[3]+' ms · '+trace[4]+' frames over 100 ms');
  }
  assert.deepEqual(errors,[]);await p.close();
}
try{
  await measure({first:true});
  if(!process.argv.includes('--startup')){
    await measure({width:1440,height:900,dpr:1});
    await measure();
    await measure({economy:true});
  }
}finally{await b.close();server.close();}
