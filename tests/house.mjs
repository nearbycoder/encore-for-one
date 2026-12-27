import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encode,KEYS} from '../docs/play/storage.js';

export const when=Date.parse('2026-01-31T22:00:00Z');
export const assertionErrors=[];

// The synthetic pad exposes the W3C standard layout to the browser polling
// loop. It calls no game code and never dispatches a click on its behalf.
export function mockPad(){
  const pad={index:0,id:'standard controller',mapping:'standard',connected:false,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected?pad:null]});
  window.controlTestPad=(n,flag)=>{
    if(n===-1){
      pad.connected=flag;
      const event=new Event(flag?'gamepadconnected':'gamepaddisconnected');
      Object.defineProperty(event,'gamepad',{value:pad});
      window.dispatchEvent(event);
    }else if(n>=20)pad.axes[n-20]=flag;
    else pad.buttons[n]={pressed:flag,value:Number(flag)};
  };
}

export async function openHouse(browser,url,{width=1280,height=800,mode='mouse',game,secs=0,slow=false,reduce=true,sound=false,pad=false,save,hidden=false}={}){
  const hasTouch=mode==='touch';
  const ctx=await browser.newContext({viewport:{width,height},hasTouch,isMobile:hasTouch&&browser.browserType().name()!=='firefox',reducedMotion:reduce?'reduce':'no-preference',acceptDownloads:true});
  const p=await ctx.newPage();
  p.setDefaultTimeout(8500);
  const errors=[];
  p.on('pageerror',err=>{errors.push(err.message);assertionErrors.push(err.stack);});
  p.on('response',res=>{if(res.status()>=400)errors.push('HTTP '+res.status()+' '+res.url());});
  if(pad||mode==='pad')await p.addInitScript(mockPad);
  if(!slow){
    await p.clock.install({time:new Date(when)});
    await p.clock.pauseAt(new Date(when+2000));
  }
  if(hidden)await p.addInitScript(()=>{
    let off=false;
    Object.defineProperty(document,'hidden',{get:()=>off});
    window.hideForTest=b=>{off=b;document.dispatchEvent(new Event('visibilitychange'));};
  });
  const saved=save??(game?encode(game.snapshot(),(slow?Date.now():when+2000)-secs*1000):null);
  await p.addInitScript(([keys,data,sound])=>{
    if(!sessionStorage.getItem('seeded')){
      sessionStorage.setItem('seeded','true');
      if(data)localStorage.setItem(keys.save,data);
      if(!sound)localStorage.setItem(keys.prefs,JSON.stringify({muted:true,autoVoice:false}));
    }
  },[KEYS,saved,sound]);
  await p.goto(url+'play/');await p.waitForSelector('#app');
  await p.evaluate(()=>document.fonts.ready);
  const key=k=>p.keyboard.press(k);
  const advance=async n=>{
    if(slow)return;
    while(n>0){
      const size=Math.min(n,180);
      await p.clock.fastForward(size);
      n-=size;
    }
  };
  await advance(50);
  const device=(i,on)=>p.evaluate(([i,b])=>window.controlTestPad(i,b),[i,on]);
  async function button(n){
    assert.equal(mode,'pad');
    await device(n,true);await advance(23);await device(n,false);await advance(23);
  }
  if(mode==='pad'){await device(-1,true);await advance(25);}
  const click=async selector=>{
    assert.ok(mode==='mouse'||mode==='touch','pointer used in '+mode);
    const loc=p.locator(selector).first();
    await loc.scrollIntoViewIfNeeded();
    const box=await loc.boundingBox();
    assert.ok(box,'missing '+selector);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    if(mode==='touch')await p.touchscreen.tap(x,y);
    else await p.mouse.click(x,y);
  };
  async function tabTo(selector){
    assert.equal(mode,'keyboard');
    for(let i=0;i<90;i++){
      if(await p.evaluate(name=>document.activeElement?.matches(name),selector))return;
      await key('Tab');
    }
    assert.fail('Tab did not reach '+selector);
  }
  const choose=async(selector,shortcut,padShortcut)=>{
    if(mode==='pad')return button(padShortcut);
    if(mode==='keyboard'){
      if(shortcut)return key(shortcut);
      await tabTo(selector);return key('Enter');
    }
    return click(selector);
  };
  const close=()=>choose('#panel [data-action=close]','Escape',1);
  const cue=n=>choose('[data-cue="'+n+'"]','Digit'+n,[0,0,2,3][n]);
  const readScore=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).score,KEYS.save);
  const sheet=()=>p.locator('#panel').evaluate(el=>el.open?el.dataset.page:'');
  const diagnostics=()=>p.evaluate(()=>({
    focus:document.activeElement?.outerHTML.slice(0,200),prompt:document.querySelector('#prompt').textContent,
    panel:document.querySelector('dialog[open]')?.dataset?.page,ui:document.body.innerText.slice(0,620)
  }));
  async function quit(){
    await ctx.close();assert.deepEqual(errors,[]);
  }
  return {p,mode,key,tabTo,button,device,cue,choose,click,advance,sheet,close,quit,readScore,diagnostics,errors};
}

export async function axe(p,title){
  if(!await p.evaluate(()=>!!window.axe))await p.addScriptTag({content:readFileSync(new URL('../node_modules/axe-core/axe.min.js',import.meta.url),'utf8')});
  const issues=await p.evaluate(async()=>{
    const r=await window.axe.run({rules:{'label-content-name-mismatch':{enabled:true}},resultTypes:['violations']});
    return r.violations.map(v=>[v.id,v.nodes.map(n=>[n.target[0],n.failureSummary])]);
  });
  assert.deepEqual(issues,[],title);
}
