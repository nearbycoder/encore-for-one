import assert from 'node:assert/strict';
import {KEYS} from '../docs/play/storage.js';
import {K} from './driver.mjs';
import {axe,mockPad} from './house.mjs';
import {lines} from '../docs/audio/lines.js';
import {sizes} from './layout.mjs';

const select=(p,touch)=>async selector=>{
  const button=p.locator(selector).first();
  if(touch)await button.tap();else await button.click();
};

function measure(){
  const issues=[];
  const rect=q=>document.querySelector(q).getBoundingClientRect();
  const check=(pass,label)=>{if(!pass)issues.push(label);};
  check(document.documentElement.scrollWidth<=innerWidth+1,'body overflow');
  const win=document.querySelector('dialog[open]');
  if(win){
    const r=win.getBoundingClientRect();
    check(r.left>=0&&r.right<=innerWidth+1,'dialog width');
    check(win.scrollWidth<=win.clientWidth+1,'dialog content width');
    check(r.height<=innerHeight+1,'dialog height');
    check(win.scrollHeight<=win.clientHeight+1,'dialog content height');
    return issues;
  }
  const hero=rect('.ticket-link'),play=rect('.big-play'),brand=rect('.imprint'),button=rect('.admit');
  check(hero.right<=innerWidth+1&&play.x>=0,'hero width');
  check(hero.left>=play.right+4,'hero button overlap');
  check(brand.right<=button.left,'header overlap');
  check(button.bottom<=innerHeight,'header play');
  if(innerWidth<=415||(innerHeight<=440&&innerWidth>540)||innerHeight>=715)check(hero.bottom<=innerHeight+3,'trailer below fold '+hero.bottom);
  const title=rect('#title'),poster=rect('.cover');
  if(title.y<poster.bottom&&poster.top<title.bottom)check(title.right<poster.left,'title on poster');
  for(const q of ['nav a','.admit','.imprint','.line','h1','h2','h3','.big-play','.arrows button','summary','.cameos button','.plate','.paper p','.ticket-link']){
    for(const el of document.querySelectorAll(q)){
      if(!el.getClientRects().length)continue;
      const {left,right}=el.getBoundingClientRect();
      check(left>=-1&&right<=innerWidth+2,q+' left/right');
      check(el.scrollWidth<=el.clientWidth+4,q+' text overflow '+el.scrollWidth+'/'+el.clientWidth);
    }
  }
  return issues;
}

export async function layoutBill(browser,url){
  const p=await browser.newPage({hasTouch:true,isMobile:browser.browserType().name()!=='firefox',viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const issues=[];
  p.setDefaultTimeout(7000);
  await p.goto(url);
  await p.evaluate(()=>document.fonts.ready);
  for(const view of ['page','photo','cinema']){
    if(view==='photo')await p.locator('#enlarge').tap();
    if(view==='cinema'){
      await p.keyboard.press('Escape');await p.locator('.ticket-link').tap();
      await p.waitForFunction(()=>document.querySelector('#trailer').currentTime>.1);
      await p.locator('#trailer').evaluate(el=>el.pause());
    }
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const report=await p.evaluate(measure);
      if(report.length)issues.push({view,width,height,report});
    }
    try{await axe(p,'playbill '+view);}catch(e){issues.push({view,axe:e.actual??e.message});}
  }
  await p.close();
  assert.deepEqual(issues,[]);
  console.log('Playbill passed '+sizes.length*3+' viewport checks and 3 accessibility scans');
}

async function trailer(p,tap,long){
  const id='#trailer';
  const state=()=>p.locator(id).evaluate(v=>({
    time:v.currentTime,width:v.videoWidth,duration:v.duration,cues:v.textTracks[0]?.cues?.length,track:v.textTracks[0]?.mode,
    error:v.error?.message,paused:v.paused,
  }));
  await tap('.ticket-link');
  assert.equal(await p.locator('#cinema').isVisible(),true);
  const start=async width=>p.waitForFunction(x=>{
    const v=document.querySelector('#trailer');return v.error||v.videoWidth===x&&v.currentTime>.2&&v.readyState>=2;
  },width,{timeout:22000});
  try{
    await start(1280);
    const a=await state();
    assert.equal(a.width,1280);
    assert.equal(a.duration,52);
    assert.equal(a.track,'showing');
    await p.waitForFunction(()=>document.querySelector('#trailer').textTracks[0].cues?.length>=20);
    if(long){
      await p.waitForFunction(()=>document.querySelector('#trailer').ended,null,{timeout:90000});
      assert.equal((await state()).time,52);
    }
    await p.locator(id).evaluate(v=>v.pause());
    await p.locator(id).evaluate(v=>{v.currentTime=16.5;});
    await p.waitForFunction(()=>{
      const v=document.querySelector('#trailer');
      return !v.seeking&&v.textTracks[0].activeCues?.[0]?.text.includes('understudy');
    });
    const t=(await state()).time;
    await tap('[data-res="1080"]');
    await start(1920);
    // A media engine may briefly expose the requested time before resetting
    // to frame zero. Wait for the new frame and its matching caption.
    await p.waitForFunction(()=>{
      const v=document.querySelector('#trailer');
      return !v.seeking&&v.textTracks[0].activeCues?.[0]?.text.includes('understudy');
    });
    const b=await state();
    assert.ok(b.time>=t-.35&&b.time<t+6,JSON.stringify({t,b}));
    assert.ok(b.paused,'switching a paused video keeps it paused');
    assert.ok(!b.error);assert.equal(b.track,'showing');
    await p.locator(id).evaluate(v=>{v.currentTime=48.65;});
    await p.waitForFunction(()=>{
      const v=document.querySelector('#trailer');
      return !v.seeking&&v.textTracks[0].activeCues?.[0]?.text.includes('Encore for One');
    });
    await p.locator(id).evaluate(v=>v.play());
    await tap('[data-res="720"]');
    await start(1280);
    const c=await state();
    assert.ok(!c.paused&&c.time>=48.3&&c.track==='showing',JSON.stringify(c));
    await p.waitForFunction(()=>document.querySelector('#trailer').ended,null,{timeout:18000});
    await tap('#cinema [data-close]');
    await p.waitForFunction(()=>document.querySelector('#trailer').paused);
  }catch(e){console.error('Playback failure',await state());throw e;}
}
export async function playbill(browser,url,{touch=false,long=false}={}){
  const name=browser.browserType().name();
  const ctx=await browser.newContext({hasTouch:touch,isMobile:touch&&name!=='firefox',viewport:touch?{width:390,height:844}:{width:1366,height:768},reducedMotion:'reduce'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(11000);
  const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errs.push(r.url()+' '+r.status());});
  p.on('request',r=>{
    const u=new URL(r.url());
    // WebKit creates same-origin blob URLs for decoded media.
    if(u.protocol==='data:'||u.protocol==='blob:'&&u.origin===new URL(url).origin)return;
    // The front page counts visits at bloodhog.com.
    if(u.origin==='https://app.bloodhog.com')return;
    if(!r.url().startsWith(url))errs.push('external request '+r.url());
  });
  await p.addInitScript(()=>{
    const Real=window.Audio;
    window.testAudio=[];
    window.Audio=function(...args){
      const el=new Real(...args);
      window.testAudio.push(el);return el;
    };
  });
  const tap=select(p,touch);
  try{
    await p.goto(url);
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('h1').innerText().then(t=>t.replace(/\s+/g,' ')),'Encore for One');
    assert.match(await p.locator('.big-play').innerText(),/Play now/);
    assert.equal(await p.locator('#returning').isVisible(),false);
    assert.equal(await p.locator('video[src]').count(),0);
    const links=await p.locator('a[href^="https:"]').evaluateAll(links=>links.map(a=>a.href));
    assert.deepEqual(links.sort(),['https://buymeacoffee.com/nearbycoder','https://github.com/nearbycoder/encore-for-one']);
    if(touch){
      await tap('#contents-key');assert.equal(await p.locator('nav').isVisible(),true);
      await tap('nav a[href="#show"]');
      assert.equal(await p.locator('nav').isVisible(),false);
    }
    await trailer(p,tap,long);
    await tap('#enlarge');
    const names=new Set();
    for(let i=0;i<9;i++){
      await p.locator('#full').evaluate(el=>el.decode());
      const [file,w,h]=await p.locator('#full').evaluate(el=>[el.src,el.naturalWidth,el.naturalHeight]);
      assert.equal(w,1920);assert.equal(h,1080);names.add(file);
      if(!touch&&i%2)await p.keyboard.press('ArrowRight');else await tap('#photo [data-photo="1"]');
    }
    assert.equal(names.size,9);await tap('#photo [data-close]');
    const trades=new Set();
    for(let i=0;i<8;i++){
      await tap('[data-trade="1"]');trades.add(await p.locator('#invention').textContent());
    }
    assert.equal(trades.size,8);
    for(const id of ['pip1','odo2','tock1','lark1','vesper2']){
      await tap('[data-voice="'+id+'"]');
      await p.waitForFunction(()=>window.testAudio[0].currentTime>0.08&&!window.testAudio[0].paused);
      assert.ok((await p.locator('#quotation').innerText()).includes(lines[id][1]));
    }
    await tap('#read-line');
    assert.ok(await p.evaluate(()=>window.testAudio[0].paused));
    for(const id of [1,0,2])await tap('[data-lamp="'+id+'"]');
    assert.equal(await p.locator('#lamps').innerText(),'3 / 3');
    await p.reload();assert.equal(await p.locator('#lamps').innerText(),'3 / 3');
    await tap('.big-play');await p.waitForSelector('#app');
    const score=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).score,KEYS.save);
    assert.equal((await score())[K.SECRET],7);
    await tap('#plan');await tap('[data-cue="1"]');await tap('.brand');
    await p.waitForSelector('#returning');
    assert.match(await p.locator('.big-play').innerText(),/Resume/);
    await tap('#returning a');
    await p.waitForSelector('#panel[data-page=confirm]');
    assert.ok((await score())[K.DRAFT]>0);
    assert.ok(!p.url().includes('restart'));
    await tap('[data-action=back]');assert.ok((await score())[K.DRAFT]>0);
    await tap('.brand');await p.waitForSelector('#returning');await tap('#returning a');
    await tap('[data-action=commit]');assert.equal((await score())[K.DRAFT],0);
    assert.equal((await score())[K.SECRET],7);
    assert.ok(await p.evaluate(([key,index])=>JSON.parse(localStorage.getItem(key)).score[index]>0,[KEYS.backup,K.DRAFT]));
    assert.deepEqual(errs,[]);
    console.log(name+' '+(touch?'touch':'pointer')+' passed trailer, captions, switching, 9 stills, 5 voices, footlights and restart');
  }finally{await ctx.close();}
}

export async function lobbyPad(browser,url){
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  p.setDefaultTimeout(7000);
  await p.addInitScript(mockPad);
  await p.goto(url);
  await p.evaluate(()=>window.controlTestPad(-1,true));
  await p.waitForSelector('#pad-hint');
  assert.ok(await p.locator('.big-play').evaluate(el=>el===document.activeElement));
  const press=n=>p.evaluate(async i=>{
    const pause=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    window.controlTestPad(i,true);await pause();window.controlTestPad(i,false);await pause();
  },n);
  await press(15);assert.ok(await p.locator('.ticket-link').evaluate(el=>el===document.activeElement));
  await press(14);
  await p.evaluate(()=>window.controlTestPad(0,true));
  await p.waitForSelector('#app');
  await p.close();
  console.log('Playbill passed standard gamepad handoff');
}
