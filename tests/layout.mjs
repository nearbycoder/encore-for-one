import assert from 'node:assert/strict';
import {openHouse,axe} from './house.mjs';
import {scene} from './scenes.mjs';

export const sizes=[[320,568],[360,640],[375,667],[383,680],[390,844],[412,915],[456,840],[540,720],
  [568,320],[667,375],[720,360],[740,360],[844,390],[896,414],[932,430],[1024,500],
  [1024,600],[1280,600],[768,1024],[820,720],[930,768],[931,715],[820,1180],[1024,768],[1280,720],[1366,768],
  [1536,864],[1920,1080],[2560,1440]];

function measure(){
  const el=id=>document.querySelector(id);
  const visible=x=>x.getClientRects().length&&x.offsetWidth>0;
  const issues=[];
  const check=(name,yes,detail)=>{if(!yes)issues.push(name+' '+detail);};
  const rect=x=>x.getBoundingClientRect();
  const viewport=innerWidth+'×'+innerHeight;
  const panel=el('dialog[open]');
  if(panel){
    check('dialog overflow',panel.clientWidth>=panel.scrollWidth-2,panel.scrollWidth);
    const q=el('.offer');
    if(q)check('offer width',q.scrollWidth<=q.clientWidth+1,q.scrollWidth);
  }else{
    check('body width',document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth);
    for(const q of ['#frame','#stage','.ticket','#beats','#pads','#workshop','#company','#goal','#title','#wallet','#menu']){
      const target=el(q),r=rect(target);
      check(q,visible(target)&&r.right<=innerWidth+1&&r.left>=-1&&r.bottom<=innerHeight+2&&r.top>=-1,[r.x,r.y,r.right,r.bottom].map(Math.round).join(','));
    }
    const keys=Array.from(document.querySelectorAll('.pad-key'));
    for(const k of [...keys,el('#workshop'),el('#company')]){
      check('tap area '+k.id,rect(k).height>=39,rect(k).height);
    }
    const collides=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
    for(const [a,b] of [['#title','.house'],['#title','.brand'],['.controls','#prompt'],['.controls','.modes'],['.controls','#beats'],['#beats','.pads'],['#frame','.ticket'],['.ticket','.right'],['#goal','.desks']]){
      check('collision '+a+' / '+b,!collides(rect(el(a)),rect(el(b))),viewport);
    }
  }
  for(const b of (panel||document).querySelectorAll('button,.prompt')){
    if(!visible(b)||b.classList.contains('beat'))continue;
    const name=b.id||b.className+' '+b.innerText.slice(0,16);
    check('text width '+name,b.scrollWidth<=b.clientWidth+3,b.scrollWidth+'/'+b.clientWidth);
    check('text height '+name,b.scrollHeight<=b.clientHeight+5,b.scrollHeight+'/'+b.clientHeight);
  }
  return issues;
}
export async function layout(browser,url,{matrix=sizes,earlyOnly=false,throwOnIssue=true,large=false}={}){
  const failures=[];
  for(const late of earlyOnly?[false]:[false,true]){
    const a=await openHouse(browser,url,{mode:'touch',game:late?scene(5,{mood:4}):scene(0,{starts:2})});
    const {p}=a;
    if(large){
      await a.click('#menu');await a.click('#panel [data-action=options]');
      for(const pref of ['big','high','economy'])await a.click('#panel [data-key="'+pref+'"]');
      assert.equal(await p.locator('body.large.high.reduce').count(),1);
      await a.close();
    }
    for(const view of ['live','recording','plan','workshop','company']){
      if(view==='recording')await a.cue(1);
      if(view==='plan'){await p.keyboard.press('KeyS');await p.keyboard.press('KeyP');}
      if(view==='workshop')await p.keyboard.press('KeyW');
      if(view==='company'){await p.keyboard.press('Escape');await p.keyboard.press('KeyC');}
      for(const [width,height] of matrix){
        await p.setViewportSize({width,height});await a.advance(33);
        const issues=await p.evaluate(measure);
        if(issues.length)failures.push({late,view,width,height,issues});
      }
    }
    await a.quit();
  }
  if(failures.length){
    console.log('Found layout issues on '+failures.length+' views');
    for(const f of failures.slice(0,18))console.log((f.late?'late ':'early ')+f.view+' '+f.width+'×'+f.height+' '+f.issues.join(' / '));
    if(throwOnIssue)assert.equal(failures.length,0);
  }else console.log('Passed '+matrix.length*5*(earlyOnly?1:2)+' game layout checks'+(large?' in large type, high contrast and battery saver':''));
  return failures;
}

export async function accessibility(browser,url){
  const a=await openHouse(browser,url,{mode:'mouse',slow:true});
  await axe(a.p,'Opening stage');await a.click('#plan');await axe(a.p,'Plan');
  for(const id of ['company','workshop','history','goal','menu','title']){
    await a.click('#'+id);await axe(a.p,id);await a.close();
  }
  for(const id of ['help','options','saves','credits','book']){
    await a.click('#menu');await a.click('#panel [data-action='+id+']');
    await axe(a.p,id);await a.close();
  }
  await a.quit();
  const b=await openHouse(browser,url,{game:scene(6),slow:true});
  await axe(b.p,'Encore');
  await b.click('#company');await axe(b.p,'Encore options');
  for(const i of [0,1,2]){
    await b.click('[data-action=companyTab][data-value="'+i+'"]');await axe(b.p,'Company '+i);
  }
  await b.close();await b.click('#workshop');await axe(b.p,'Postgame workshop');
  await b.quit();
  console.log('Passed axe on the game and 18 panels, including label-content-name-mismatch');
}
