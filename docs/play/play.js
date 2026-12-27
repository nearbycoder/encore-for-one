import {loadEngine,K} from './engine.js';
import {stops,received} from './postcards.js';
import {Theatre} from './stage.js';
import {Orchestra} from './sound.js';
import {Controls} from './controls.js';
import {Sheets} from './sheets.js';
import {KEYS,storeFor,encode,decode} from './storage.js';
import {roles,encoreOrders,speaker,fmt,small,gags} from './book.js';
import {icon} from './icons.js';

const $=id=>document.getElementById(id);
const html=(el,content)=>{if(el._content!==content){el.innerHTML=content;el._content=content;}};
const hide=(el,v)=>{if(el.hidden!==v)el.hidden=v;};
const cls=(el,name,on)=>el.classList.toggle(name,!!on);
const attr=(el,key,value)=>{if(el.getAttribute(key)!==String(value))el.setAttribute(key,String(value));};
const press=(el,on)=>attr(el,'aria-pressed',!!on);
const labels=['#ffb449','#5888de','#a82449','#359e9c','#be5ca1','#d8865b'];
const text=(el,str)=>{if(el.textContent!==str)el.textContent=str;};
const dot=(value)=>'<span class="optional"> · '+value+'</span>';
const money=n=>'<b>'+small(n)+'</b>';
const caption=(key,line)=>'<b>'+speaker(key)+'</b> '+line;
const receiptName=['A loose cue','A fine start','Two on cue','Perfect score'];
const KB=['1','2','3'],PAD=['A','X','Y'];
const ticket=document.querySelector('.ticket');
const pauseAt=(app,kind)=>app.panel.open&&(kind!==0||app.sheets.freeze);
const qa=(name,root=document)=>[...root.querySelectorAll(name)];

class Production {
  constructor(game){
    this.game=game;
    this.panel=$('panel');
    let storage;
    try { storage=window.localStorage; }catch{}
    this.store=storeFor(game,storage);
    this.prefs=this.store.prefs(matchMedia('(prefers-reduced-motion:reduce)').matches);
    this.stale=false;
    this.applyPrefs();
    this.audio=new Orchestra(this.prefs,c=>{
      this.caption=c;this.renderCaption();
    });
    this.stage=new Theatre($('stage'),game,this.prefs);
    this.sheets=new Sheets(this);
    this.controls=new Controls(this);
    this.last=0;
    this.lastPaint=0;this.lastRender=0;
    this.timeDebt=0;
    this.selected=0;
    this.receipt=-1;
    this.key=-1;
    this.lastRole=-1;
    this.currentStep=-1;
    this.paintTime=0;
    this.begun=false;
    this.popup=null;
    this.showing='';
    this.saving=true;
    this.unlocked=false;
    this.chord=0;
    this.savedAt=0;
    this.visibleTime=0;
    this.lastSound=0;
    this.marks=[];
    this.offstage=false;
    this.resumeNote=null;
    this.justWon=false;
    this.suspendedAt=0;
    this.frameStamp=0;
    this.hiddenAt=0;
    this.initialize();
  }
  async initialize(){
    for(const el of qa('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
    for(let i=0;i<9;i++){
      const beat=document.createElement('button');
      beat.className='beat';beat.dataset.action='beat';beat.dataset.idx=i;
      $('beats').append(beat);
    }
    this.cells=qa('.beat');
    for(let a=1;a<=3;a++){
      const pad=document.createElement('button');
      pad.className='pad-key';pad.dataset.cue=a;
      $('pads').append(pad);
    }
    this.keys=qa('.pad-key');
    const recovered=this.store.current();
    const invalid=!recovered&&!!this.store.raw(KEYS.save);
    if(recovered){
      this.restore(recovered);
      if(recovered.recovered)this.recovered=true;
    }
    this.syncSecrets();
    this.setRole();
    await this.stage.prepare().catch(()=>this.artError=true);
    if(this.artError){
      $('loadline').textContent='One of the paper sets could not be loaded. Reload to try again.';
      return;
    }
    $('loading').hidden=true;$('app').hidden=false;
    this.stage.resize();this.stage.paint();this.paint();
    this.unlocked=true;
    const tick=t=>{this.frame(t);requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
    this.installGuards();
    const url=new URL(location.href);
    const restart=url.searchParams.has('restart');
    if(restart){
      url.searchParams.delete('restart');
      try {history.replaceState(null,'',url);}catch{}
    }
    if(invalid){this.stale=true;this.sheets.open('corrupt');}
    else if(recovered&&restart){
      if(this.resumeNote||this.recovered)this.sheets.open('away');
      this.sheets.handle('restart');
    }
    else if(this.resumeNote||this.recovered) this.sheets.open('away');
    else if(this.game.state[K.HOLD])this.toast('Your performance is paused.');
    else if(this.store.problem())this.toast('Private session. Use Export to keep this show.',5500);
    if(!invalid) this.save();
  }
  installGuards(){
    window.addEventListener('pagehide',()=>this.suspend());
    window.addEventListener('pageshow',()=>this.wake());
    document.addEventListener('visibilitychange',()=>document.hidden?this.suspend():this.wake());
    window.addEventListener('storage',event=>{
      if(event.key===KEYS.secrets){this.syncSecrets();this.paint();return;}
      if(event.key===KEYS.save&&event.newValue&&!this.stale&&event.newValue!==this.lastSave){
        this.stale=true;this.suspend();
        this.sheets.open('other');
      }
    });
    this.panel.addEventListener('cancel',e=>{e.preventDefault();this.sheets.back();});
    this.panel.addEventListener('click',event=>{
      if(event.target!==this.panel)return;
      const r=this.panel.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)this.sheets.back();
    });
  }
  syncSecrets(){
    const mask=this.store.secrets();
    for(let i=0;i<3;i++)if(mask&(1<<i))this.game.send('secret',i);
  }
  applyPrefs(){
    for(const [cl,key] of [['reduce','reduce'],['large','big'],['high','high']])cls(document.body,cl,this.prefs[key]);
    if(this.stage){this.stage.resize();this.stage.paint();}
    if(this.audio){this.audio.mix();this.renderCaption();}
  }
  readSave(source){return decode(this.game,source);}
  export(){
    const snapshot=this.sandboxCopy??this.game.snapshot();
    const file=new Blob([encode(snapshot)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download='encore-for-one-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  restore(data,applyTime=true){
    const g=this.game;
    if(!g.restore(data.score))return false;
    this.receipt=-1;
    this.resumeNote=null;
    if(applyTime)this.settle(data.time);
    if(g.state[K.RUN])g.send('pause',1);
    this.syncSecrets();
    this.setRole();
    this.stage.showChanged();
    return true;
  }
  save(){
    if(this.stale||this.sandboxCopy||!this.unlocked||!this.saving)return false;
    const ok=this.store.save();
    this.savedAt=performance.now();
    if(!ok&&!this.saveWarning){
      this.saveWarning=true;
      this.toast('Autosave unavailable. Export a copy in Menu → Saves.',5000);
    }
    this.lastSave=this.store.raw(KEYS.save);
    return ok;
  }
  suspend(){
    if(this.hiddenAt)return;
    this.hiddenAt=Date.now();
    this.save();
    this.audio.suspend();
  }
  wake(){
    if(!this.hiddenAt||document.hidden||this.stale)return;
    const t=this.hiddenAt;this.hiddenAt=0;
    this.last=0;
    if(this.running()&&Date.now()-t>1500)this.game.send('pause',1);
    if(!this.game.state[K.HOLD])this.audio.resume();
    this.settle(t);
    if(this.resumeNote&&!this.panel.open)this.sheets.open('away');
    else if(this.resumeNote)this.toast('The tour brought back '+fmt(this.resumeNote.gain)+' applause.');
    this.save();this.paint();
  }
  settle(stamp){
    const secs=Math.min(1e9,Math.max(0,Math.floor((Date.now()-stamp)/1000)));
    if(this.sandboxCopy||secs<1)return;
    const cap=this.game.read('cap'),rate=this.game.read('tour');
    const gain=this.game.send('offline',secs);
    const full=this.game.state[K.CASH]===K.LIMIT;
    if(rate>0&&(gain>0||full)&&secs>=30)this.resumeNote={secs,cap,gain,rate,full};
  }
  setRole(){
    const g=this.game,s=g.state;
    this.role=roles[s[K.ROLE]];
    this.letters=s[K.POSTCARDS];this.tracking=-1;
    this.marks=g.marks();
    this.selected=Math.max(0,g.read('next'));
    this.audio.setAct(s[K.ACT]);
    this.currentStep=-1;
    this.lastRole=s[K.ROLE];
    this.lastScene=s[K.SCENE];
    this.firstOverlay=false;
    this.lastSeen=-1;
    this.padLabels();
  }
  padLabels(){
    const pad=(this.controls?.pad??null)!==null;
    this.keys.forEach((button,i)=>{
      let inner=icon(this.role.icons[i],34)+'<span>'+this.role.cues[i]+'</span><kbd>'+(pad?PAD:KB)[i]+'</kbd>';
      html(button,inner);
      button.setAttribute('aria-description','Cue '+(i+1)+'. Press '+(pad?PAD:KB)[i]+'.');
    });
  }
  running(){return this.game.state[K.RUN]!==0;}
  planning(){return this.game.state[K.PENCIL]!==0;}
  roseReady(){
    const s=this.game.state,n=this.game.read('rose');
    return s[K.RUN]===K.LIVE&&!s[K.HOLD]&&!s[K.ROSE]&&n>=0&&s[K.CLOCK]>=K.INTERVAL*n-180&&s[K.CLOCK]<(n+1)*K.INTERVAL+180;
  }
  padStatus(on){
    $('gamepad').hidden=!on;this.sheets.legend();
    $('gamepad').textContent=on?'A · X · Y   Cues     ✦     D-pad   Focus     ✦     RS   Book':'';
    if(!on&&this.running()){
      this.game.send('pause',1);
      this.audio.suspend();this.save();
    }
    this.padLabels();this.paint();
    this.toast(on?'Gamepad ready. D-pad to focus, B to go back.':'Gamepad disconnected. Touch, mouse and keys still work.',3400);
  }
  renderCaption(){
    const c=this.caption;
    for(const el of [$('stageCaption'),$('dialogCaption')]){
      const show=c&&this.prefs.captions&&((el.id==='dialogCaption')===this.panel.open);
      el.hidden=!show;
      if(show)html(el,caption(c.who,c.line));
    }
  }
  toast(message,duration=2700){
    const el=$('toast');
    if(el.parentElement!==(this.panel.open?this.panel:document.body))(this.panel.open?this.panel:document.body).append(el);
    el.textContent=message;el.hidden=false;
    clearTimeout(this.toastTimer);
    this.toastTimer=setTimeout(()=>{el.hidden=true;},duration);
  }
  announce(message){text($('announce'),message);}
  reward(value,label,automatic=false){
    const el=$('gross');
    el.hidden=false;
    el.style.animation='none';void el.offsetWidth;el.style.animation='';
    html(el,'+'+fmt(value)+'<small>'+label+'</small>');
    clearTimeout(this.rewardTimer);
    this.rewardTimer=setTimeout(()=>{el.hidden=true;},automatic?1230:1650);
    this.announce(value+' applause. '+label);
  }
  rose(){
    const success=this.game.send('rose');
    if(!success)return;
    this.audio.fx('ding',.41,1.18);this.stage.caught();
    this.stage.label(this.stage.stageW*.5,230,success===2?'ENTRANCE SAVED!':'ROSE  +15 PTS','#ffe3aa');
    this.announce(success===2?'Missed entrance saved':'Rose caught');
    this.paint();
  }
  perform(a){
    if(!this.unlocked||this.panel.open||document.hidden||this.stale)return;
    const g=this.game,s=g.state;
    const plan=this.planning();
    if(s[K.HOLD]){this.act('resume');return;}
    if(s[K.RUN]&&s[K.RUN]!==K.LIVE)return;
    this.hintTime=0;
    const el=this.keys[a-1];
    if(!el)return;
    cls(el,'press',true);clearTimeout(el.timer);el.timer=setTimeout(()=>cls(el,'press',false),120);
    this.receipt=-1;
    if(plan){
      if(!g.send('note',this.selected,a)){
        this.toast('Strip full. Select a cue to replace it, or use Edit.',2000);
        return;
      }
      const next=g.read('next');
      this.playHit(s[K.ROLE],a,true,this.selected,'');
      if(next>=0&&g.read('count')<g.read('capacity'))this.selected=next;
    } else {
      const opening=s[K.RUN]===0,slot=g.send('strike',a)-1;
      if(slot<0){
        if(g.read('count')>=g.read('capacity'))this.hint('All cues in. Let them play or skip ahead.');
        else this.hint('One cue per beat. Watch the next mark.');
        return;
      }
      if(opening){
        this.currentStep=-1;this.last=performance.now();
        this.events(-1,s[K.CLOCK],true);
        if(!s[K.SHOWS])this.audio.say('vesper1');
      }
      const hit=this.marks[slot]===a;
      const exact=Math.floor(s[K.DRAFT+slot]/4)%4===1;
      const together=g.read('support',slot)>0;
      this.playHit(s[K.ROLE],a,true,slot,hit?(together?'DUET!':exact?'ON CUE!':'ON MARK'):'');
      this.announce(this.role.cues[a-1]+', beat '+(slot+1)+(hit?', on mark':''));
    }
    this.save();this.paint();
  }
  playHit(role,a,primary,i,indicator){
    const g=this.game;
    const fx=g.read(primary&&!g.state[K.RUN]?'fx':'performanceFx',i);
    const pan=(this.stage.place(role,this.stage.setting.act)/this.stage.stageW-.5);
    this.stage.cue(role,a,fx,primary,indicator);
    if(primary||this.chord<2)this.audio.cue(role,a,primary,pan);
    if(fx&&primary&&g.state[K.RUN]){
      // Lead with the specific duet that was just played, even if a basic
      // trick (such as the Trampoline) fired on that beat as well.
      const featured=[[3,2,0],[3,10,2],[4,5],[6,7],[8,9],[9,8,6]][role];
      const gag=[...featured,4,9,8,7,6,5,3,2,10,1,0,11].find(i=>fx&(1<<i));
      const name=gags[gag];
      if(name){
        const hasClock=[2,5].includes(this.stage.setting.act);
        this.stage.label(this.stage.stageW*(hasClock?.57:.5),hasClock?223:217,name.toUpperCase()+'!','#ffe082');
      }
      if(fx&0x1f0)this.audio.fx('laugh',.48);
      else if(fx&1)this.audio.fx('up',.19);
      else this.audio.fx('chime',.24,1.22);
    }
  }
  events(from,to,leading=false){
    const g=this.game,s=g.state,run=s[K.RUN];
    const reel=s[K.RUN]===K.REPLAY?s[K.ARCHIVE_STYLE+2]:s[K.RUN]===K.GALLERY?s[K.TAPE_STYLE+2]:s[K.ROLE];
    if(!run&&!g.owns(0))return;
    for(let j=Math.max(0,Math.floor(from/K.INTERVAL));j<=Math.min(8,Math.floor(to/K.INTERVAL));j++){
      const start=j*K.INTERVAL;
      if(start>from&&start<=to&&run){
        if(this.prefs.ticks&&!leading)this.audio.fx('tick',j%3===0?.26:.115,j%3===0?1.12:.91);
        if(run===K.LIVE&&this.marks[j])this.announce('Now '+this.role.cues[this.marks[j]-1]);
      }
      this.chord=0;
      for(let r=0;r<6;r++){
        if(r===reel&&run===K.LIVE)continue;
        const n=g.read('playing',r,j);
        if(!n)continue;
        const due=start+(n>>4);
        if(due>from&&due<=to){
          const main=r===reel&&run!==0;
          this.playHit(r,n%4,main,j,main&&this.marks[j]===n%4&&run===K.STAGED?'ON MARK':'');
          this.chord++;
        }
      }
    }
  }
  progress(ms){
    const g=this.game,s=g.state;
    if(s[K.HOLD]||pauseAt(this,s[K.RUN]))return;
    const coda=s[K.CODA],was=s[K.RUN], at=s[K.CLOCK], end=at+Math.floor((ms*g.read('speed')+s[K.TOUR_CARRY])/100);
    this.events(at,end);
    const result=g.send('step',ms);
    if(result){
      this.currentStep=-1;
      if(result===1)this.finished();
      if(result===2){
        if(!this.panel.open){
          this.reward(s[K.LAST_AUTO],'Clockwork show',true);
          this.audio.fx('coins',.13);
        }
        if(s[K.RUN]!==K.STAGED)this.events(-1,s[K.CLOCK]);
        this.save();
      }
      if(result===3){
        if(coda)this.sheets.showEnding();
        else if(was!==K.AUDITION)this.toast('End of the recording');
        this.save();
      }
      this.paint();
    }
  }
  finished(){
    const g=this.game,s=g.state,act=s[K.ACT],full=s[K.FULL];
    this.receipt=performance.now();
    this.marks=g.marks();
    this.selected=Math.max(0,g.read('next'));
    this.currentStep=-1;
    this.audio.fx(full?(g.read('ready')||act===5?'ovation':'claps'):'tick',full?.58:.17);
    if(full)this.stage.celebrate(s[K.MATCHES]===3);
    if(full&&s[K.MATCHES]===3&&g.owns(28)&&s[K.LAST_KIND]===K.STAGED)this.stage.notes();
    if(full&&s[K.MATCHES]===3&&g.owns(19)&&s[K.TIMED]>=3)this.stage.gold();
    if(full&&s[K.DUETS]&&g.owns(58)&&Array.from(s.slice(K.LAST,K.LAST+9)).some((v,i)=>v&&g.read('support',i)>=4))this.stage.standing=this.stage.t;
    let tip=full?(s[K.FRESH]?'New best take':receiptName[s[K.MATCHES]]):'Dress rehearsal';
    if(s[K.REPAIRED])tip='Bobbin saved the entrance';
    if(s[K.CHEERS])tip='Three cheers · comeback!';
    if(act===6&&s[K.RECENT]<s[K.CHALLENGE])tip='House request met!';
    if(s[K.POSTCARDS]!==this.letters){
      this.letters=s[K.POSTCARDS];this.tracking=-1;
      tip='Postcard received!';
      this.toast('Company → Tour postcards · '+received(this.letters)+' / 6',4600);
      this.audio.fx('chime',.28);
    }
    this.reward(s[K.PAY],tip);
    if(s[K.SHOWS]===1&&full)this.audio.say('vesper3');
    else if(s[K.REPAIRED])this.audio.say('pip5');
    else if(act===0&&s[K.SHOWS]===2&&s[K.CASH]>=g.read('cost',0)&&!g.owns(0))this.audio.say('vesper4');
    else if(act<6&&s[K.COUNTS+act]===2&&full)this.audio.say(roles[act].line);
    else if(act===0&&s[K.SHOWS]===3&&!full)this.audio.say('vesper2');
    else if(act===0&&full&&s[K.COUNTS]===4)this.audio.say('pip3');
    else if(act===1&&full&&[1,4,8].includes(s[K.COUNTS+1]))this.audio.say(({1:'odo1',4:'odo4',8:'odo5'})[s[K.COUNTS+1]]);
    else if(act===2&&full&&s[K.COUNTS+2]===4)this.audio.say('tock5');
    else if(act===3&&full&&[1,4,9].includes(s[K.COUNTS+3]))this.audio.say(({1:'lark2',4:'lark3',9:'lark5'})[s[K.COUNTS+3]]);
    else if(s[K.GAGS]&&s[K.SHOWS]%5===1&&act>=2)this.audio.say(s.slice(K.FX,K.FX+9).some(n=>n&16)?'tock2':'tock3');
    else if(s[K.DUETS]>1&&s[K.SHOWS]%8===2)this.audio.say('pip4');
    this.save();this.paint();
  }
  hint(value){
    this.hintText=value;this.hintTime=performance.now()+1500;
    this.paint();
  }
  act(action,btn){
    if(!this.unlocked)return;
    const g=this.game,s=g.state,mode=s[K.RUN],plan=this.planning();
    this.hintTime=0;
    if(this.panel.open){this.sheets.handle(action,btn);return;}
    if(this.stale)return;
    if(action==='sound'){
      this.prefs.muted=!this.prefs.muted;this.audio.mix();this.store.setPrefs(this.prefs);
      if(!this.prefs.muted)this.audio.fx('clack',.48);
    }else if(action==='resume'||action==='pause'){
      g.send('pause',action==='resume'?0:1-s[K.HOLD]);
      this.last=0;
      if(s[K.HOLD])this.audio.suspend();
      else {this.audio.resume();this.audio.unlock();}
    }else if(action==='rose')this.rose();
    else if(action==='speed'){
      g.send('speed',(s[K.SPEED]+1)%(1+g.read('speedMax')));
      this.audio.fx('clack',.44,1.35);
    }else if(action==='rewind'){
      if(g.send('rewind')){this.audio.fx('wind',.43,1.5);this.hint('Two beats back. Pick it up here.');}
    }else if(action==='skip'&&mode){
      const coda=s[K.CODA],result=g.send('skip');
      this.audio.resume();
      if(coda)this.sheets.showEnding();
      else if(result===1)this.finished();
      else this.audio.fx('clack',.2);
    }else if(['live','plan','togglePlan'].includes(action)){
      if(mode){this.hint('Finish or skip this take to change modes.');return;}
      this.receipt=-1;
      const next=action==='togglePlan'?!plan:action==='plan';
      g.send('plan',Number(next));
      this.selected=Math.max(0,g.read('next'));
      this.audio.fx('clack',.31);
      if(next&&s[K.SHOWS]&&!s[K.FULL]&&s[K.ROLE]===s[K.PAST_ROLE]&&!g.read('count')){
        g.send('edit',9);this.selected=Math.max(0,g.read('next'));
        this.hint('Kept one of each cue. Fill the empty marks.');
      }
    }else if(action==='beat'||action==='left'||action==='right'){
      if(mode)return;
      if(!plan)g.send('plan',1);
      const idx=action==='beat'?Number(btn.dataset.idx):(this.selected+(action==='right'?1:8))%9;
      if(plan&&idx===this.selected&&action==='beat'&&s[K.DRAFT+idx])g.send('note',idx,0);
      this.selected=idx;
      this.receipt=-1;
    }else if(action==='undo'&&!mode&&plan){
      g.send('edit',1);this.selected=Math.max(0,g.read('next'));this.receipt=-1;
    }else if(action==='erase'&&!mode&&plan)g.send('note',this.selected,0);
    else if((action==='run'||action==='audition')&&plan&&!mode){
      if(g.send('run',action==='run'?K.STAGED:K.AUDITION)){
        this.receipt=-1;this.currentStep=-1;this.last=performance.now();
        this.audio.resume();this.audio.unlock();
        this.audio.fx('switch',.52);
      }else this.hint('Add a cue to the strip first.');
    }else if(action==='tools'&&plan&&!mode)this.sheets.open('tools');
    else if(['menu','book','help','company','shop','ledger','postcards'].includes(action))this.sheets.open(action);
    else if(action==='next'){
      if(g.read('ready'))this.sheets.open('book');
      else this.sheets.open('shop');
    }
    this.save();this.paint();
  }
  frame(t){
    if(document.hidden)return;
    this.controls.poll(t);
    if(this.hiddenAt||this.stale)return;
    const delta=this.last?Math.max(0,Math.min(200,t-this.last)):0;
    this.last=t;
    this.timeDebt+=delta;
    const whole=Math.floor(this.timeDebt);
    this.timeDebt-=whole;
    if(whole>0)this.progress(whole);
    const s=this.game.state;
    const step=Math.floor(s[K.CLOCK]/K.INTERVAL);
    const active=s[K.RUN]!==0;
    if(t-this.lastRender>96||step!==this.currentStep){
      this.lastRender=t;this.paint(true);
      if(this.panel.open)this.sheets.poll?.();
    }
    if(!this.panel.open&&($('needle').hidden===false))$('needle').style.left=100*s[K.CLOCK]/K.LENGTH+'%';
    if(!s[K.HOLD]&&!pauseAt(this,s[K.RUN])){
      const fps=this.panel.open?12:this.prefs.economy?30:this.prefs.reduce?24:60;
      if(t-this.lastPaint>=1000/fps-1){
        const ts=this.lastPaint?Math.min((t-this.lastPaint)*.001,.14):0;
        this.stage.tick(ts*(active?Math.min(2,gSpeed(this.game)):1));
        this.lastPaint=t;
      }
    }
    if(t-this.savedAt>6500)this.save();
  }
  target(){
    const g=this.game,s=g.state,act=s[K.ACT];
    if(act===6&&this.tracking===s[K.ROLE]){
      const progress=s[K.RUN]>=K.REPLAY?0:g.read('preview',K.STAGED,9);
      const n=(progress&1)+(progress>>1);
      return ['Tour postcard',stops[this.tracking][0],n+' / 2',n/2,'postcards'];
    }
    if(act===6)return [s[K.SAB]?'Sandbox':'Encore '+(s[K.SCENE]+1),encoreOrders[s[K.SCENE]%5],s[K.CHALLENGE]+' met',1,'company'];
    if(!g.owns(0)){
      const price=g.read('cost',0),left=price-s[K.CASH];
      const mend=left>0&&s[K.SHOWS]&&!s[K.FULL]&&!g.read('count')&&!this.running();
      const cheers=g.read('comeback');
      return [mend?'Brass Key · '+left+' left':cheers?'Complete take · +'+cheers:'First purchase',
        left<=0?'Wind up Bobbin':mend?'Mend in Plan':s[K.SHOWS]?'Brass Key · '+left+' more':'Buy the Brass Key',
        small(s[K.CASH])+' / '+price,s[K.CASH]/price,mend?'plan':'shop'];
    }
    const played=s[K.SCENE],n=g.read('scenes'),goal=g.read('goal');
    if(g.read('ready'))return ['Act complete',act===5?'Choose an ending':'Send on tour',played+' / '+n,1,'book'];
    if(played<n)return ['Scene '+(played+1)+' of '+n,act===5?'Call the company':'Play all three cues',played+' / '+n,played/n,'book'];
    const due=Math.max(0,goal-s[K.GROSS]);
    return ['Act applause','Earn '+small(due)+' more',small(s[K.GROSS])+' / '+small(goal),s[K.GROSS]/goal,'book'];
  }
  paint(tick=false){
    if(!this.keys)return;
    const g=this.game,s=g.state,act=s[K.ACT],r=s[K.ROLE],mode=s[K.RUN],plan=this.planning(),live=mode===K.LIVE;
    const n=Math.floor(s[K.CLOCK]/K.INTERVAL),active=mode!==0,hold=!!s[K.HOLD];
    const ready=g.read('ready');
    if(this.lastRole!==r)this.setRole();
    const parts=this.role;
    const changed=n!==this.currentStep;
    this.currentStep=n;
    if(!tick)this.marks=g.marks();
    const intro=!s[K.SHOWS]&&!active;
    const amount=s[K.CASH];
    if(!tick||this.prices===undefined){
      this.prices=[];
      for(let id=0;id<88;id++){
        const rule=g.read('reason',id);
        if(rule===4||rule===0)this.prices.push(g.read('cost',id));
      }
    }
    const afford=this.prices.reduce((total,cost)=>total+(cost<=amount),0);
    const showReceipt=this.receipt>0&&performance.now()-this.receipt<3650;
    const cap=g.read('capacity'), used=g.read('count'), rose=this.roseReady();
    const pad=this.controls.pad!==null;
    html($('title'),'<span class="kicker">'+(act===6?s[K.SAB]?'Sandbox':'Encore':'Act '+parts.act)+'</span>'+parts.title+icon('chevron',14));
    text($('money'),s[K.SAB]?'∞':small(amount));
    attr($('wallet'),'title',fmt(amount)+' applause');
    html($('sound'),icon(this.prefs.muted?'mute':'sound'));
    attr($('sound'),'aria-label',this.prefs.muted?'Unmute audio':'Mute audio');
    const winding=!active&&!plan&&g.owns(0);
    const autoNote=winding?g.read('playing',r,n):0;
    const fired=autoNote&&s[K.CLOCK]%K.INTERVAL>=(autoNote>>4);
    const sign=winding?'Clockwork +'+small(g.read('auto'))+(fired?' · '+parts.cues[autoNote%4-1]:''):'';
    text($('recording'),hold?'Paused':active?['','Live • Take '+(s[K.SHOWS]+1),'On stage','Audition','Finale replay','Best show'][mode]:plan?'Writing desk':winding?sign:'Take '+String(s[K.SHOWS]+1).padStart(2,'0'));
    cls($('recording'),'winding',winding&&!hold);
    attr($('recording'),'data-kind',mode);
    hide($('resume'),!hold);hide($('rose'),!rose);
    if(rose)html($('rose'),icon('flower')+' Catch! '+(pad?'RB':''));
    const banner=s[K.CODA]?['','Open sky','Night train','Matinée'][s[K.ENDING]]:s[K.SAB]?'Sandbox':s[K.DIRECTOR]?'Auto-direct':s[K.RUN]===K.AUDITION?'No fee':'';
    hide($('banner'),!banner);text($('banner'),banner);
    cls(ticket,'planning',plan&&!active);
    cls(ticket,'has-cast',act>0);
    press($('plan'),plan);press($('live'),!plan);
    $('plan').disabled=active;$('live').disabled=active;
    hide($('undo'),!plan||active);
    $('undo').disabled=!s[K.CAN_UNDO];
    $('undo').title=s[K.CAN_UNDO]===2?'Redo':'Undo';
    hide($('tools'),!plan||active);
    hide($('rewind'),!live||!g.owns(12));
    $('rewind').disabled=!!s[K.REWOUND];
    hide($('audition'),!plan||active);$('audition').disabled=!used;
    hide($('run'),!plan||active);$('run').disabled=!used;
    hide($('skip'),!active);
    hide($('pause'),plan&&!active&&!hold);
    text($('speed'),g.read('speed')/100+'×');
    attr($('speed'),'aria-label','Playback speed '+g.read('speed')/100+'×');
    html($('pause'),icon(hold?'play':'pause'));
    attr($('pause'),'aria-label',hold?'Resume':'Pause');
    const keep=g.read('keep');
    html($('skip'),icon('skip')+(mode>=3?'<span class="txt">Stop</span>':'<span class="skip-label"><span class="txt">Skip</span><small>Keep '+keep+'%</small></span>'));
    const skip=mode>=3?'Stop preview':'Skip · Keep '+keep+'% of applause';
    attr($('skip'),'title',skip);
    attr($('skip'),'aria-label',skip);
    let nextCue=0,expected=-1;
    let message='';
    if(active){
      if(mode===K.STAGED)message='On stage · '+used+' cues · '+fmt(g.quote())+' applause';
      else if(mode===K.AUDITION)message='Audition · Your strip is safe.';
      else if(mode>=K.REPLAY)message=s[K.CODA]?'<b>Curtain call</b> · Your strongest finale.':'Watch the company you taught.';
      else if(live){
        let index=this.marks.findIndex((a,j)=>a&&j>=n&&!s[K.DRAFT+j]);
        expected=index;
        if(used>=cap)message=g.read('variety')===3?'All parts in. Here comes the bow!':'Strip full · Retake after the curtain.';
        else {
          nextCue=index>=0?this.marks[index]:[1,2,3].find(a=>!Array.from(s.slice(K.DRAFT,K.DRAFT+9)).some(v=>v%4===a))||0;
          if(nextCue){
            const now=index===n||index<0;
            message=(now?'Now · ':'Next · ')+'<b>'+parts.cues[nextCue-1]+'</b>'+(index<0?' to finish':now?'!':' on beat '+(index+1));
          }else message='Bonus cue · '+(cap-used)+' free';
        }
        if(rose)message='<b>Catch the rose!</b> '+(pad?'RB':'Tap it or press Space.');
      }
    }else if(plan){
      nextCue=this.marks[this.selected]||0;
      message=used?'<b>'+used+' / '+cap+' cues</b> · '+fmt(g.quote())+' applause'+(g.read('variety')<3?(g.owns(3)&&g.read('variety')===2&&used<cap?' · Safety Net':' · Use all three'):' · Ready!'):'<b>Untimed</b> · Pick a beat, then tap a cue.';
    }else{
      nextCue=this.marks[0];
      message=intro?'Cue the <b>Moon</b> to start. Follow the marks.':'Start with <b>'+parts.cues[nextCue-1]+'</b> or arrange a Plan.';
      if(!g.owns(0)&&s[K.CASH]>=g.read('cost',0))message='Open <b>Workshop</b> to wind up Bobbin.';
      else if(showReceipt&&s[K.FULL])message='<b>+'+fmt(s[K.PAY])+'</b> · '+s[K.MATCHES]+'/3 marks · '+(s[K.GAGS]?s[K.GAGS]+' gags':s[K.DUETS]?s[K.DUETS]+' duets':'Play the next take!');
      if(s[K.SHOWS]&&!s[K.FULL]&&(g.owns(0)||s[K.CASH]<g.read('cost',0))){
        const left=g.owns(0)?'Try all three cues.':(g.read('cost',0)-s[K.CASH])+' to the Brass Key.';
        message=left+' <b>Plan</b> keeps your cues, no timer.';
      }else if(!g.owns(0)&&s[K.SHOWS]&&s[K.CASH]<g.read('cost',0)&&!showReceipt){
        message='Start with <b>'+parts.cues[nextCue-1]+'</b> or use untimed <b>Plan</b>.';
      }
      if(ready)message=act===5?'Time to <b>choose an ending</b>.':'Ready to <b>send on tour</b>.';
    }
    if(hold)message='Paused · Resume when you’re ready.';
    if(this.hintTime>performance.now())message=this.hintText;
    html($('prompt'),'<span>'+message+'</span>');
    if(!tick||changed)this.cells.forEach((el,i)=>{
      const replay=mode>=K.REPLAY;
      const reel=mode===K.REPLAY?s[K.ARCHIVE_STYLE+2]:mode===K.GALLERY?s[K.TAPE_STYLE+2]:r;
      const strip=roles[reel];
      const mark=replay?0:this.marks[i], recorded=replay?g.read('playing',reel,i):(active||plan?s[K.DRAFT+i]:0);
      const hit=recorded%4, ink=hit||mark;
      const wind=winding?g.read('playing',reel,i):0;
      const detail=wind?' · Clockwork '+strip.cues[wind%4-1]+' at '+(wind>>4)+' ms':'';
      const cast=[];
      for(let k=0;k<6;k++)if(k!==reel&&g.read(replay?'playing':'arranged',k,i))cast.push(k);
      const activeBeat=active&&n===i;
      const focus=plan&&!active?i===this.selected:!active&&i===0;
      el.disabled=active;
      el.className='beat'+(mark?' mark':'')+(hit?' hit':'')+(focus?' focus':'')+(activeBeat?' now':'')+(i===expected&&used<cap?' coming':'');
      attr(el,'data-ink',ink);
      attr(el,'aria-description','Beat '+(i+1)+(mark?', mark '+strip.cues[mark-1]:'')+(hit?', recorded '+strip.cues[hit-1]:', empty')+detail+(cast.length?', with '+cast.map(k=>roles[k].name).join(' and '):''));
      if(!active)el.title='Beat '+(i+1)+detail+(plan&&this.selected===i&&hit?' · Tap to remove cue':' · Edit this beat')+(cast.length?' · '+cast.map(k=>roles[k].name).join(' + '):'');
      const extra=cast.length?'<span class="support">'+cast.map(k=>'<i style="--pip:'+labels[k]+'"></i>').join('')+'</span>':'';
      const pin=wind?'<span class="wind-pin" aria-hidden="true">'+icon(strip.icons[wind%4-1],14)+'</span>':'';
      html(el,'<span class="no">'+(i+1)+'</span>'+(ink?icon(strip.icons[ink-1])+'<span class="name">'+strip.cues[ink-1]+'</span>':'<span class="rest" aria-hidden="true">·</span>')+extra+pin);
    });
    const playingPin=fired?this.cells[n]?.querySelector('.wind-pin'):null;
    if(this.lastPin!==playingPin){
      this.lastPin?.classList.remove('sounding');
      playingPin?.classList.add('sounding');
      this.lastPin=playingPin;
    }
    $('needle').hidden=!active&&!winding;
    cls($('needle'),'idle',!active);
    this.keys.forEach((el,i)=>{
      el.disabled=(active&&!live)||hold;
      cls(el,'next',!hold&&nextCue===i+1);
      cls(el,'done',live&&Array.from(s.subarray(K.DRAFT,K.DRAFT+9)).some(n=>n%4===i+1));
    });
    const [k,label,amountText,percent,target]=this.target();
    const button=$('goal');
    attr(button,'data-action',target);
    const done=ready||(!g.owns(0)&&afford>0);
    cls(button,'is-ready',done);
    html(button,'<span class="goal-top"><span class="kicker">'+k+'</span><span>'+amountText+'</span></span><span class="goal-label">'+label+icon(done?'next':'chevron')+'</span><span class="meter"><i style="width:'+Math.min(100,percent*100).toFixed(1)+'%"></i></span>');
    hide($('offers'),afford===0);text($('offers'),String(afford));
    let note=icon('book')+'Your best take becomes a wind-up understudy.';
    if(s[K.SHOWS])note=icon('book')+'Last take '+money(s[K.PAY])+(s[K.FULL]?dot(s[K.MATCHES]+'/3 marks'):' · partial');
    if(g.owns(0))note+=dot('Bobbin +'+small(g.read('auto'))+' / show');
    if(g.read('tour'))note+=' · ' +money(g.read('tour')/10)+'/s on tour';
    html($('history'),note);
  }
}
const gSpeed=g=>g.read('speed')/100;
try { new Production(await loadEngine()); }
catch(e){$('loadline').textContent='The theatre could not open. Reload, or check that WebAssembly is enabled.';console.error(e);}
