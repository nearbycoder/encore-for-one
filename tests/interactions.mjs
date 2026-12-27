// Input and feedback at the desk. These tests use only the visible controls.
// The test harness may supply an already rehearsed game via a real save file.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {scene,postcardScores} from './scenes.mjs';
import {K} from './driver.mjs';
import {KEYS} from '../docs/play/storage.js';
import {openHouse,axe} from './house.mjs';

const action=(name,value)=>'#panel [data-action="'+name+'"]'+(value===undefined?'':'[data-value="'+value+'"]');
const strip=(s,i=K.DRAFT)=>Array.from(s.slice(i,i+9),x=>x%4);
async function check(browser,url,options,run){
  const a=await openHouse(browser,url,options);
  try{await run(a);}
  catch(e){console.error(browser.browserType().name(),await a.diagnostics());throw e;}
  finally{await a.quit();}
}

export async function mend(browser,url,mode='touch'){
  await check(browser,url,{mode,width:mode==='touch'?320:1100,height:mode==='touch'?568:720},async a=>{
    const {cue,choose,advance,p,readScore}=a;
    await cue(1);
    await advance(1300);
    await cue(1);
    await advance(2300);
    await cue(2);
    await advance(7100);
    const partial=await readScore();
    assert.equal(partial[K.FULL],0);
    assert.equal(partial[K.SHOWS],1);
    assert.match(await p.locator('#prompt').textContent(),new RegExp((72-partial[K.CASH])+' to the Brass Key'));
    assert.match(await p.locator('#goal').innerText(),/Mend in Plan/i);
    await choose('#goal','KeyP');
    const draft=await readScore();
    assert.equal(draft[K.PENCIL],1);
    assert.deepEqual(strip(draft),[1,0,0,2,0,0,0,0,0]);
    assert.equal(await p.locator('.beat.focus').getAttribute('data-idx'),'6');
    await cue(3);
    await choose('#undo','KeyU');
    assert.deepEqual(strip(await readScore()),strip(draft));
    await choose('#undo','KeyU');
    const correct=[1,0,0,2,0,0,3,0,0];
    assert.deepEqual(strip(await readScore()),correct);
    await choose('#audition','KeyV');await advance(1650);
    assert.equal((await readScore())[K.RUN],K.AUDITION);
    await choose('#skip','KeyS');
    assert.equal((await readScore())[K.CASH],partial[K.CASH]);
    assert.deepEqual(strip(await readScore()),correct);
    await choose('#run','Enter');await advance(11000);
    assert.equal((await readScore())[K.MATCHES],3);
    assert.equal((await readScore())[K.CHEERS],21);
    if((await readScore())[K.CASH]<72){
      for(const n of [1,2,3])await cue(n);
      await choose('#run','Enter');await advance(11000);
    }
    assert.match(await p.locator('#goal').innerText(),/Wind up Bobbin/i);
    await choose('#goal','KeyW');
    assert.equal(await a.sheet(),'shop');
    await choose('#offer [data-action=buy]','KeyB');
    assert.equal(await a.sheet(),'windup');
    await a.close();
    await choose('#live','KeyP');
    assert.equal(await p.locator('.wind-pin').count(),3);
    const bank=(await readScore())[K.CASH];
    await advance(11100);
    const after=await readScore();
    assert.ok(after[K.CASH]>bank);
    assert.equal(after[K.WINDS],1);
  });
  console.log(browser.browserType().name(),mode,'recovered a repeated cue, undo/redo, free audition, Brass Key and first automatic curtain');
}

async function rescue(browser,url){
  await check(browser,url,{mode:'keyboard',game:scene(0,{starts:1})},async a=>{
    await a.key('KeyJ');
    await a.advance(5990);
    assert.ok(await a.p.locator('#rose').isVisible());
    await a.key('Space');
    const s=await a.readScore();
    assert.equal(s[K.ROSE],2);
    assert.equal(s[K.SAVES],1);
    assert.equal(s[K.DRAFT+4]%4,2);
    await a.advance(2410);
    await a.key('KeyL');
    await a.advance(2200);
    assert.equal((await a.readScore())[K.MATCHES],3);
  });
  await check(browser,url,{mode:'touch',game:scene(2),width:844,height:390},async a=>{
    await a.cue(1);await a.advance(3600);await a.cue(3);
    await a.click('#rewind');
    const state=await a.readScore();
    assert.equal(state[K.REWOUND],1);
    assert.deepEqual(strip(state),[1,0,0,0,0,0,0,0,0]);
    await a.advance(2800);await a.cue(2);await a.advance(3600);await a.cue(3);
    await a.advance(3400);
    assert.equal((await a.readScore())[K.MATCHES],3);
  });
}

async function shop(browser,url){
  const g=scene(2);g.send('refund');
  await check(browser,url,{game:g,mode:'mouse'},async a=>{
    await a.click('#workshop');await a.click(action('trade',6));
    await a.click(action('inspect',60));
    assert.match(await a.p.locator('#offer').textContent(),/Perfect live/);
    const box=await a.p.locator('#offer button').boundingBox();
    await a.p.mouse.move(box.x+6,box.y+9);
    await a.p.mouse.down();
    await a.advance(2300);
    await a.p.mouse.up();
    assert.equal((await a.readScore())[K.OWN+60],1);
    await a.click('#offer [data-action=wear]');
    assert.equal((await a.readScore())[K.COAT],1);
    await a.click(action('pack'));await a.click(action('bundle',1));
    const qty=await a.p.locator('.bundle-list>div').count();
    assert.equal(qty,5);
    await a.click(action('purchase-pack'));
    const levels=s=>s.slice(K.OWN,K.OWN+88).reduce((a,b)=>a+b,0);
    assert.equal(levels(await a.readScore()),7);
    await a.click(action('refund'));await a.click(action('return-all'));
    const s=await a.readScore();
    assert.equal(s[K.COAT],0);
    assert.equal(levels(s),1);
    assert.ok(s[K.CASH]>=g.state[K.CASH]);
  });
}

async function cutReel(browser,url){
  const g=scene(5);
  await check(browser,url,{game:g,mode:'touch',width:390,height:844},async a=>{
    await a.click('#company');await a.click(action('reel',0));
    await a.click(action('arrange',0));await a.click(action('arrange',1));
    const moved=await a.readScore();
    assert.equal(moved[K.HAS_PIN],1);
    assert.equal(moved[K.REELS+1],g.state[K.REELS]);
    assert.equal(moved[K.REELS],0);
    await a.click(action('resetReel'));
    const restored=await a.readScore();
    assert.deepEqual(strip(restored,K.REELS),strip(restored,K.MASTERS));
    assert.equal(restored[K.HAS_PIN],0);
    await a.click(action('useReel',0));
    assert.equal(await a.sheet(),'');
    assert.deepEqual(strip(await a.readScore()),strip(restored,K.MASTERS));
    await a.click('#tools');await a.click(action('edit',6));
    assert.deepEqual(strip(await a.readScore()),strip(restored,K.MASTERS).reverse());
    await a.click('#company');await a.click(action('companyTab',1));
    for(const [slot,x] of [[K.COAT,10],[K.MOOD,4],[K.TEMPER,3]]){
      await a.click(action('style',x)+'[data-key="'+slot+'"]');
      assert.equal((await a.readScore())[slot],x);
    }
  });
}

async function supplies(browser,url){
  const g=scene(6);
  g.send('offline',g.read('cap'));
  const before=g.state[K.CASH];
  let total=0;
  for(let id=80;id<88;id++){
    while(g.read('reason',id)===0){
      total+=g.read('cost',id);
      assert.equal(g.send('buy',id),1);
    }
    assert.equal(g.read('level',id),20);
  }
  const game=scene(6);
  game.send('offline',game.read('cap'));
  await check(browser,url,{game,mode:'touch',width:320,height:568},async a=>{
    await a.click('#workshop');await a.click(action('pack'));
    assert.equal(await a.p.locator('.bundle-list>div').count(),8);
    const bill=await a.p.locator(action('purchase-pack')).textContent();
    assert.ok(bill.includes('160 ranks')&&bill.includes(total.toLocaleString('en-US')));
    const overflow=await a.p.locator('#panel').evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.equal(overflow,0);
    await a.click(action('purchase-pack'));
    assert.equal((await a.readScore())[K.CASH],before-total);
    assert.ok(await a.p.locator('#suggest').isDisabled());
    await a.click(action('refund'));await a.click(action('return-all'));
    const s=await a.readScore();
    assert.equal(s[K.EARNED]-s[K.CASH],72);
    assert.deepEqual(strip(s,K.MASTERS),strip(g.state,K.MASTERS));
  });
}

async function disconnect(browser,url){
  await check(browser,url,{mode:'pad'},async a=>{
    const {device,p,advance,button,readScore}=a;
    assert.match(await p.locator('#gamepad').textContent(),/D-pad/);
    await button(0);await advance(900);
    await device(-1,false);await advance(3500);
    const saved=await readScore();
    assert.equal(saved[K.HOLD],1);
    assert.match(await p.locator('#toast').textContent(),/disconnected/);
    assert.equal(await p.locator('#gamepad').isVisible(),false);
    await device(-1,true);await advance(25);await button(1);
    assert.equal((await readScore())[K.HOLD],0);
    await advance(2640);await button(2);await advance(3554);await button(3);await advance(3400);
    assert.equal((await readScore())[K.MATCHES],3);
    await device(21,1);await advance(30);await device(21,0);await advance(30);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'workshop');
    await button(0);assert.equal(await a.sheet(),'shop');
    await button(5);
    assert.equal(await p.locator('.trade-tabs .tab[aria-pressed=true]').getAttribute('data-value'),'1');
    await button(4);await button(1);assert.equal(await a.sheet(),'');
  });
}
export async function interactions(browser,url){
  await mend(browser,url,'touch');await mend(browser,url,'keyboard');
  await rescue(browser,url);
  await shop(browser,url);
  await supplies(browser,url);
  await cutReel(browser,url);
  await disconnect(browser,url);
  console.log('Passed live rescue, rewind, previews, tap while earning, styling, bundles, returns, reel editing, pad disconnect and axes');
}

// This is a tap on the actual Web Audio graph. No synth or audio mocks.
export async function sound(browser,url,{all=true,touch=false}={}){
  const files=readdirSync(new URL('../docs/audio/',import.meta.url)).filter(f=>f.endsWith('.mp3'));
  await check(browser,url,{mode:touch?'touch':'mouse',sound:true,slow:true,reduce:false,width:touch?390:1280,height:touch?844:800},async a=>{
    const {p}=a;
    const loads=[];
    p.on('request',r=>{if(r.url().endsWith('.mp3'))loads.push(r.url());});
    await p.evaluate(()=>{
      const C=window.AudioContext||window.webkitAudioContext;
      const gain=C.prototype.createGain;
      const start=AudioBufferSourceNode.prototype.start;
      const probe=window.probe={nodes:[],sources:[]};
      C.prototype.createGain=function(...args){
        probe.ctx=this;
        const g=gain.apply(this,args);
        if(!probe.nodes.length){
          probe.monitor=this.createAnalyser();
          g.connect(probe.monitor);
          probe.samples=new Float32Array(probe.monitor.fftSize);
        }
        probe.nodes.push(g);
        return g;
      };
      AudioBufferSourceNode.prototype.start=function(...args){
        probe.sources.push({duration:this.buffer?.duration,loop:this.loop});
        return start.apply(this,args);
      };
    });
    assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').filter(x=>x.name.endsWith('.mp3')).length),0);
    await a.cue(1);
    await p.waitForFunction(()=>window.probe.sources.some(s=>s.loop)&&window.probe.sources.length>=3&&window.probe.ctx.state==='running');
    await p.waitForFunction(()=>{
      const {monitor,samples}=window.probe;
      monitor.getFloatTimeDomainData(samples);
      return samples.some(x=>Math.abs(x)>.002);
    });
    assert.match(await p.locator('#stageCaption').innerText(),/pull a string/i);
    assert.ok(loads.some(u=>u.endsWith('waltz.mp3'))&&loads.some(u=>u.endsWith('vesper1.mp3')));
    await p.waitForFunction(()=>window.probe.nodes[1].gain.value<.17);
    await a.click('#skip');await a.click('#menu');await a.click(action('options'));
    for(const [key,amt] of [['music',35],['effects',22],['speech',73]]){
      const slider=p.locator('input[data-key="'+key+'"]');
      await slider.evaluate((el,value)=>{
        el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));
      },amt);
      assert.equal(await p.locator('#'+key+'Out').textContent(),String(amt));
    }
    await a.click(action('voice'));
    await p.waitForFunction(()=>document.querySelector('#dialogCaption').textContent.includes('Mind her nose.'));
    await p.waitForFunction(()=>window.probe.nodes[3].gain.value<.74&&window.probe.nodes[2].gain.value<.13);
    await a.close();await a.click('#sound');
    await p.waitForFunction(()=>window.probe.nodes[0].gain.value<.01);
    const pref=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEYS.prefs);
    assert.deepEqual([pref.music,pref.effects,pref.speech,pref.muted],[35,22,73,true]);
    await a.click('#sound');
    await p.waitForFunction(()=>window.probe.nodes[0].gain.value>.9);
    await a.click('#pause');await p.waitForFunction(()=>window.probe.ctx.state==='suspended');
    await a.click('#resume');await p.waitForFunction(()=>window.probe.ctx.state==='running');
    if(all){
      const bad=await p.evaluate(async files=>{
        const report=[];
        for(const file of files){
          try{
            const data=await (await fetch('../audio/'+file)).arrayBuffer();
            const b=await window.probe.ctx.decodeAudioData(data);
            if(!(b.duration>.02&&b.numberOfChannels>=1&&b.getChannelData(0).some(v=>Math.abs(v)>.005)))report.push(file);
          }catch{report.push(file);}
        }
        return report;
      },files);
      assert.deepEqual(bad,[]);
    }
  });
  console.log(browser.browserType().name(),'played through the mix on first gesture, verified captions, ducking, volumes, mute and pause'+(all?' and decoded '+files.length+' audio assets':''));
}

export async function tourMail(browser,url){
  await check(browser,url,{game:scene(6),mode:'touch',width:320,height:568},async a=>{
    const {p}=a;
    for(const [role,notes] of postcardScores.entries()){
      if(role===3)await p.setViewportSize({width:667,height:375});
      if(role===5)await p.setViewportSize({width:1180,height:740});
      await a.click('#company');
      await a.click(action('postcards'));
      await a.click(action('destination',role));
      assert.equal(await a.sheet(),'postcards');
      assert.equal(await p.locator('#panel').evaluate(el=>el.scrollWidth-el.clientWidth),0);
      assert.equal(await p.locator('.post-task').count(),2);
      await a.click(action('rehearse'));
      assert.equal(await a.sheet(),'');
      assert.equal((await a.readScore())[K.ROLE],role);
      assert.equal(await p.locator('#goal').getAttribute('data-action'),'postcards');
      for(const [i,n] of notes.entries())if(n){
        await a.click('.beat[data-idx="'+i+'"]');await a.cue(n);
      }
      assert.match(await p.locator('#goal').textContent(),/2 \/ 2/);
      if(role===2){
        await a.click('#goal');
        assert.equal(await p.locator('.post-task.stamped').count(),2);
        await a.close();
      }
      await a.click('#run');await a.advance(11100);
      assert.equal((await a.readScore())[K.POSTCARDS],(1<<(role+1))-1);
      assert.match(await p.locator('#gross').textContent(),/Postcard received!/);
    }
    await a.click('#company');await a.click(action('postcards'));
    assert.match(await p.locator('.signature-note').textContent(),/The company/);
    assert.match(await p.locator('#panel').textContent(),/gold crest/);
    for(const [width,height] of [[320,568],[390,844],[667,375],[844,390]]){
      await p.setViewportSize({width,height});
      for(let i=0;i<6;i++){
        await a.click(action('destination',i));
        assert.equal(await p.locator('#panel').evaluate(el=>el.scrollWidth-el.clientWidth),0);
        assert.ok(await p.locator('article.postcard blockquote').isVisible());
      }
    }
  });
  await check(browser,url,{game:scene(6),mode:'mouse',slow:true},async a=>{
    await a.click('#company');await a.click(action('postcards'));
    await axe(a.p,'Postcard challenge');
  });
  console.log('Earned all six tour postcards with touch, checked the letters on four viewports and passed postcard axe');
}
