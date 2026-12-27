// Playback performance in an actual browser with software drawing and
// decoding. Keep the default caption track visible during the entire sample.
import {chromium} from 'playwright';
import {serve} from '../tools/serve.mjs';
import assert from 'node:assert/strict';

const full=process.argv.includes('--full');
const live=process.argv.includes('--live');
const {server,url}=live?{url:'https://nearbycoder.github.io/encore-for-one/'}:await serve();
const b=await chromium.launch({args:['--disable-gpu','--disable-accelerated-video-decode']});
try{
  console.log('Chromium',b.version(),'software playback with captions');
  for(const res of [720,1080]){
    for(let i=1;i<=(full?1:3);i++){
      const p=await b.newPage({viewport:{width:1440,height:900}});
      try{
        await p.goto(url);
        await p.locator('.ticket-link').click();
        if(res===1080)await p.locator('[data-res="1080"]').click();
        await p.waitForFunction(h=>{
          const v=document.querySelector('#trailer');
          return v.videoHeight===h&&!v.paused&&v.currentTime>0;
        },res);
        const effects=await p.evaluate(()=>{
          const dlg=document.querySelector('#cinema');
          return {backdrop:getComputedStyle(dlg,'::backdrop').backdropFilter,glint:getComputedStyle(document.querySelector('.sparkles i')).animationPlayState};
        });
        assert.deepEqual(effects,{backdrop:'none',glint:'paused'});
        await p.waitForFunction(end=>{
          const v=document.querySelector('#trailer');
          return end?v.ended:v.currentTime>=5.9;
        },full,{timeout:full?100000:25000});
        const sample=await p.locator('#trailer').evaluate(v=>{
          const q=v.getVideoPlaybackQuality();
          return {total:q.totalVideoFrames,dropped:q.droppedVideoFrames,track:v.textTracks[0]?.mode,played:v.currentTime,errors:v.error?.code};
        });
        assert.equal(sample.track,'showing');assert.ok(!sample.errors);
        assert.ok(sample.total>=(full?1558:174));
        console.log(res+'p trial '+i+' · '+sample.played.toFixed(2)+'s · '+sample.dropped+' dropped of '+sample.total+' frames');
      }finally{await p.close();}
    }
  }
}finally{await b.close();server?.close();}
