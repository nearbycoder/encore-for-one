// A complete input-only playthrough from the first curtain. No score seeding,
// no shortcuts into game functions. Browser time alone advances between cues.
import assert from 'node:assert/strict';
import {openHouse} from './house.mjs';
import {K} from './driver.mjs';

const opts={
  mouse:{width:1280,height:800},
  keyboard:{width:1024,height:768},
  phone:{mode:'touch',width:390,height:844},
  tablet:{mode:'touch',width:1024,height:768},
  landscape:{mode:'touch',width:667,height:375},
  pad:{width:1366,height:768},
};
export async function journey(browser,url,route){
  assert.ok(Object.hasOwn(opts,route));
  const a=await openHouse(browser,url,{mode:route,...opts[route]});
  const {p,mode,button,choose,cue,advance,readScore,sheet,close}=a;
  const status=async()=>p.evaluate(()=>{
    const d=id=>document.getElementById(id);
    return {marks:[...document.querySelectorAll('.beat.mark')].map(b=>[+b.dataset.idx,+b.dataset.ink]),
      ready:d('goal').classList.contains('is-ready')&&d('goal').dataset.action==='book',
      offer:!d('offers').hidden,plan:d('plan').getAttribute('aria-pressed')==='true',
      play:!d('skip').hidden,prompt:d('prompt').textContent};
  });
  const speed=()=>choose('#speed','KeyF',6);
  let shows=0,items=0,act=0,gestures=0;
  async function buy(){
    if(!(await status()).offer)return;
    await choose('#workshop','KeyW',8);
    assert.equal(await sheet(),'shop');
    const canBuy=await p.locator('#offer [data-action=buy]:enabled').count();
    if(canBuy){
      await choose('#offer [data-action=buy]','KeyB',2);items++;
      if(items===1){
        assert.equal(await sheet(),'windup');
        assert.match(await p.locator('#dialogContent').innerText(),/Bobbin/);
      }
    }
    await close();gestures+=canBuy?3:2;
    assert.equal(await sheet(),'');
  }
  const log=()=>console.log('  '+route+' · '+(act+1)+' curtains · '+shows+' takes · '+items+' purchases');
  try{
    assert.equal(await sheet(),'');
    // Make a complete live recording in every control scheme.
    for(const [j,n] of (await status()).marks){
      if(j)await advance(3600-(mode==='pad'?46:0));
      await cue(n);
    }
    await advance(3400);
    let state=await readScore();
    assert.equal(state[K.MATCHES],3);assert.equal(state[K.COUNT_LIVE],1);shows++;gestures+=3;
    await choose('#plan','KeyP',4);
    do{
      const info=await status();
      assert.ok(info.plan);assert.ok(!info.play);
      if(info.ready){
        log();await choose('#goal','KeyB',11);
        assert.equal(await sheet(),'book');
        if(act===5){
          await choose('#bookAction','Enter',0);
          assert.equal(await sheet(),'choice');
          await choose('[data-action=end][data-value="1"]',null,0);
          assert.equal(await sheet(),'');
          const replay=await readScore();
          assert.equal(replay[K.CODA],1);assert.equal(replay[K.RUN],K.REPLAY);
          await advance(12000);
          assert.equal(await sheet(),'ending');
          assert.match(await p.locator('#panel').innerText(),/An open sky/);
          // Read the closing credits, return to the curtain call, then encore.
          if(mode==='pad')await button(14);
          await choose('#panel [data-action=credits]',null,0);
          assert.equal(await sheet(),'credits');
          assert.match(await p.locator('#dialogContent').innerText(),/The Brass Waltz/);
          await choose('#panel [data-action=back]','Escape',1);
          assert.equal(await sheet(),'ending');
          if(mode==='pad'&&await p.evaluate(()=>document.activeElement.dataset.action!=='company'))await button(15);
          await choose('#panel [data-action=company]',null,0);
          assert.equal(await sheet(),'company');
          await close();
          if(await sheet()==='ending')await close();
          assert.equal(await sheet(),'');
          break;
        }
        await choose('#bookAction','Enter',0);
        assert.equal(await sheet(),'book');
        await choose('#bookAction','Enter',0);
        assert.equal(await sheet(),'');
        act++;gestures+=3;
        assert.equal((await readScore())[K.ACT],act);
        await speed();
        continue;
      }
      assert.equal(info.marks.length,3);
      for(const [,n] of info.marks)await cue(n);
      assert.equal(await p.locator('.hit').count(),3);
      await choose('#run','Enter',7);
      assert.ok((await status()).play);
      await advance(act?5650:11000);
      shows++;gestures+=4;
      state=await readScore();
      assert.equal(state[K.SHOWS],shows);assert.ok(state[K.FULL]);assert.equal(state[K.MATCHES],3);
      if(!((await status()).ready)&&act<5)await buy();
    }while(shows<190);
    assert.equal(act,5);state=await readScore();
    assert.ok(items>25);assert.equal(state[K.ACT],6);assert.equal(state[K.ENDING],1);
    for(const [,n] of (await status()).marks)await cue(n);
    await choose('#run','Enter',7);await advance(11400);
    assert.equal((await readScore())[K.CHALLENGE],1);
    if(mode==='pad'){
      await button(9);assert.equal(await sheet(),'menu');await button(1);
      await button(10);assert.equal(await sheet(),'company');await button(1);
      await button(13);assert.equal(await p.evaluate(()=>document.activeElement.id),'workshop');await button(0);
      assert.equal(await sheet(),'shop');await button(5);await button(13);await button(1);
      await a.device(-1,false);await advance(30);
      assert.equal(await p.locator('#gamepad').isVisible(),false);
    }
    await a.quit();
    console.log(route+': ending and encore passed, '+shows+' takes, '+items+' workshop purchases, ≥'+gestures+' inputs');
  }catch(e){
    console.error(route,await a.diagnostics(),a.errors);throw e;
  }
}
