// A fixed-rate camera for the actual production build. The clock belongs
// to the browser harness. No game callbacks, score edits or HTML injection.
import {chromium} from 'playwright';
import {serve} from '../../tools/serve.mjs';
import {KEYS,encode} from '../../docs/play/storage.js';
import assert from 'node:assert/strict';

export async function studio(){
  const {server,url}=await serve();
  const browser=await chromium.launch();
  const shots=[];
  return {
    async camera(game,{width=1280,height=720,scale=1,voices=false}={}){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale});
      const errs=[];
      page.on('pageerror',ex=>errs.push(ex.message));
      page.on('response',res=>{if(!res.ok())errs.push(res.status()+' '+res.url());});
      shots.push(errs);
      const epoch=new Date('2026-01-31T22:00:00Z');
      await page.clock.install({time:epoch});
      await page.clock.pauseAt(new Date(+epoch+1500));
      const score=encode(game.snapshot(),+epoch+1500);
      await page.addInitScript(([keys,file,autoVoice])=>{
        localStorage.setItem(keys.save,file);
        localStorage.setItem(keys.prefs,JSON.stringify({autoVoice,captions:autoVoice}));
      },[KEYS,score,voices]);
      await page.goto(url+'play/');
      await page.waitForSelector('#app');
      await page.evaluate(()=>document.fonts.ready);
      const input=async selector=>{
        const r=await page.locator(selector).first().boundingBox();
        assert.ok(r,selector+' is missing');
        await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
        await page.mouse.move(12,2);
      };
      let cursor=0;
      await page.clock.runFor(64);
      // Bring CSS animations onto the same clock as requestAnimationFrame.
      // This only controls the capture time. The styles are the shipped ones.
      const sync=()=>page.evaluate(()=>{
        for(const a of document.getAnimations()){
          if(a.captureOrigin===undefined){
            a.pause();a.captureOrigin=performance.now();
          }
          a.currentTime=performance.now()-a.captureOrigin;
        }
      });
      await sync();
      async function until(t){
        const ms=Math.round(t)-cursor;
        if(ms<0)throw Error('camera ran backwards');
        if(ms)await page.clock.runFor(ms);
        await sync();
        cursor+=ms;
        assert.deepEqual(errs,[]);
      }
      return {page,errs,input,until,hit:i=>input('.pad-key[data-cue="'+i+'"]'),
        async still(path){await sync();await page.screenshot({path,quality:91,type:'jpeg'});},
        async close(){await page.close();assert.deepEqual(errs,[]);}};
    },
    async close(){await browser.close();server.close();assert.deepEqual(shots.flat(),[]);}
  };
}
