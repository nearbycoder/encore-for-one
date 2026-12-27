import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {KEYS,decode,MAX_BYTES,encode} from '../docs/play/storage.js';
import {make,K,step} from './driver.mjs';
import {scene} from './scenes.mjs';
import {openHouse,when} from './house.mjs';

const safety=async p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).score,KEYS.backup);
const saves=async a=>{await a.click('#menu');await a.click('#panel [data-action=saves]');};
const pathTo=act=>'#panel [data-action="'+act+'"]';
const select=async(a,name)=>a.click(pathTo(name));

async function transfer(browser,url){
  const g=scene(2,{plan:true});g.send('note',2,2);
  const a=await openHouse(browser,url,{game:g});
  const {p}=a;
  await saves(a);
  const dl=p.waitForEvent('download');
  await select(a,'export');
  const download=await dl;
  assert.match(download.suggestedFilename(),/^encore-for-one-.*\.json$/);
  const raw=await readFile(await download.path(),'utf8');
  const exported=decode(make(),raw,when+60000);
  assert.ok(exported);
  assert.equal(exported.score[K.ACT],2);
  assert.equal(exported.score[K.DRAFT+2]%4,2);
  const file=async data=>{
    await p.locator('#importFile').setInputFiles({name:'play.json',mimeType:'application/json',buffer:Buffer.from(data)});
  };
  await file('this is bad data');
  await p.waitForFunction(()=>!!document.querySelector('#fileError')?.textContent);
  assert.equal(await a.sheet(),'saves');
  await file('0'.repeat(MAX_BYTES+5));
  assert.match(await p.locator('#fileError').innerText(),/large/);
  await file(encode(g.snapshot().map((n,i)=>i===K.ROLE?92:n),when));
  assert.equal(await a.sheet(),'saves');
  await select(a,'restart');await select(a,'back');
  assert.equal((await a.readScore())[K.ACT],2);
  await select(a,'restart');await select(a,'commit');
  assert.equal((await a.readScore())[K.ACT],0);
  assert.equal((await safety(p))[K.ACT],2);
  await saves(a);await select(a,'restore');await select(a,'commit');
  assert.equal((await a.readScore())[K.ACT],2);
  assert.equal((await safety(p))[K.ACT],0);
  await saves(a);await select(a,'restart');await select(a,'commit');
  await saves(a);await file(raw);
  await p.waitForSelector('#panel[data-page=confirm]');
  await select(a,'commit');assert.equal(await a.sheet(),'');
  assert.deepEqual(await a.readScore(),exported.score);
  await p.reload();await p.waitForSelector('#app');assert.equal(await a.sheet(),'');
  assert.equal(await p.locator('.hit').count(),1);
  await a.quit();
}

async function away(browser,url){
  const g=scene(2),cap=g.read('cap'),rate=g.read('tour'),cash=g.state[K.CASH];
  const a=await openHouse(browser,url,{game:g,secs:90000,hidden:true});
  assert.equal(await a.sheet(),'away');
  const paid=Math.floor(cap*rate/10);
  assert.equal((await a.readScore())[K.CASH],cash+paid);
  assert.match(await a.p.locator('#panel').innerText(),/Touring time/);
  await a.close();
  await a.cue(1);await a.advance(700);
  await a.p.evaluate(()=>window.hideForTest(true));
  const before=await a.readScore();
  await a.p.clock.fastForward(43000);
  await a.p.evaluate(()=>window.hideForTest(false));
  const after=await a.readScore();
  assert.equal(after[K.CLOCK],before[K.CLOCK]);
  assert.equal(after[K.CASH]-before[K.CASH],Math.floor(43*rate/10));
  assert.equal(after[K.HOLD],1);assert.equal(await a.sheet(),'away');
  await a.close();await a.click('#resume');
  await a.advance(1800);await a.p.reload();await a.p.waitForSelector('#app');
  assert.equal((await a.readScore())[K.HOLD],1);
  assert.ok(await a.p.locator('#resume').isVisible());
  await a.click('#resume');await a.advance(11000);
  assert.equal((await a.readScore())[K.SHOWS],before[K.SHOWS]+1);
  await a.quit();
}

async function stale(browser,url){
  const a=await openHouse(browser,url,{game:scene(1),slow:true});
  const b=await a.p.context().newPage();
  b.setDefaultTimeout(6000);
  await b.goto(url+'play/');await b.waitForSelector('#app');
  await a.p.waitForSelector('#panel[data-page=other]');
  assert.equal(await a.sheet(),'other');
  await a.key('Escape');assert.equal(await a.sheet(),'other');
  await b.locator('#plan').click();await b.locator('[data-cue="1"]').click();
  await select(a,'takeover');
  assert.equal(await a.sheet(),'');
  assert.equal(await a.p.locator('.hit').count(),1);
  await b.waitForSelector('#panel[data-page=other]');
  await b.close();await a.quit();
}

async function damaged(browser,url){
  const a=await openHouse(browser,url,{save:'{broken'});
  assert.equal(await a.sheet(),'corrupt');
  await a.key('Escape');assert.equal(await a.sheet(),'corrupt');
  assert.equal(await a.p.evaluate(k=>localStorage.getItem(k),KEYS.save),'{broken');
  await select(a,'discard');assert.equal(await a.sheet(),'');
  assert.equal((await a.readScore())[K.ACT],0);
  await a.p.evaluate(([keys,prior])=>{
    localStorage.setItem(keys.save,'{broken');
    localStorage.setItem(keys.previous,prior);
    // This read-only test mimics a file being damaged between sessions.
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k!==keys.save&&k!==keys.previous)set.call(this,k,v);};
  },[KEYS,encode(scene(3).snapshot(),when+2000)]);
  await a.p.reload();await a.p.waitForSelector('#app');
  assert.equal(await a.sheet(),'away');
  assert.match(await a.p.locator('#panel').innerText(),/validated earlier copy/);
  assert.equal((await a.readScore())[K.ACT],3);
  await a.quit();
}

async function coda(browser,url){
  const g=scene(5,{finish:true});
  const a=await openHouse(browser,url,{game:g});
  for(const i of [2,3]){
    await a.click('#goal');await a.click('#bookAction');
    assert.equal(await a.sheet(),'choice');
    await a.click('[data-action=end][data-value="'+i+'"]');
    assert.equal((await a.readScore())[K.CODA],1);
    if(i===2){
      await a.advance(3200);await a.p.reload();await a.p.waitForSelector('#app');
      assert.equal((await a.readScore())[K.HOLD],1);await a.click('#resume');
    }
    await a.click('#skip');assert.equal(await a.sheet(),'ending');
    assert.equal((await a.readScore())[K.ENDING],i);
    await select(a,'credits');assert.equal(await a.sheet(),'credits');
    await a.key('Escape');await a.close();
    await a.click('#company');await select(a,'sandbox');
    assert.match(await a.p.locator('#banner').innerText(),/Sandbox/i);
    const original=await a.readScore();
    await a.click('#company');await a.click('[data-action=role][data-value="1"]');
    await a.click('#live');await a.cue(1);await a.click('#skip');assert.deepEqual(await a.readScore(),original);
    await a.click('#company');await select(a,'sandbox');assert.deepEqual(await a.readScore(),original);
    await a.click('#company');await select(a,'replay');
    assert.equal((await a.readScore())[K.RUN],K.REPLAY);
    await a.click('#skip');
    if(i===2){
      await a.click('#company');await select(a,'reprise');await a.close();
      await a.click('#plan');
      for(let j=0;j<3;j++){
        for(const n of await a.p.locator('.beat.mark').evaluateAll(els=>els.map(e=>+e.dataset.ink)))await a.cue(n);
        await a.click('#run');await a.click('#skip');
      }
    }
  }
  await a.quit();
}
export async function persistence(browser,url){
  for(const check of [transfer,away,stale,damaged,coda]){
    await check(browser,url);
    console.log('  '+check.name+' passed');
  }
}
