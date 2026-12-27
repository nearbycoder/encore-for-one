import { K } from './engine.js';
import { MAX_BYTES,KEYS } from './storage.js';
import { roles,head,fmt,gags,endings,timeLabel,small } from './book.js';
import { lines } from './sound.js';
import { icon } from './icons.js';
import { Shop } from './shop.js';
import { Company } from './company.js';
import { $,btn,nav,sel,val,dis,tab,detail,foot,mask,progress,switchBtn,refocus,link,stars } from './dialog-ui.js';

const titles={postcards:'Tour postcards',shop:'Workshop',pack:'Trade bundles',refund:'Return your kit?',windup:'Meet your understudy',company:'Company',reel:'Cut the reel',menu:'In the wings',ledger:'Box office',tools:'Edit your strip',help:'How to play',book:'Prompt book',story:'The programme',choice:'Choose an ending',ending:'Curtain call',credits:'Credits',options:'Settings',saves:'Your production',confirm:'Replace this show?',away:'While you were away',other:'Another tab is playing',corrupt:'The score is unreadable',voices:'Listen backstage'};
const overline={postcards:'Letters from the road',shop:'Spend applause',company:'Backstage',book:'Your production',choice:'Eleven and one minute',ending:'The end',menu:'Encore for One',help:'First rehearsal',windup:'A trick in the stalls',away:'Tour receipts'};
const section=(title,body)=>'<div class="section"><h3>'+title+'</h3>'+body+'</div>';
const pill=(label,info)=>'<div class="pill"><b>'+info+'</b><span>'+label+'</span></div>';
const summary=(...pills)=>'<div class="totals">'+pills.join('')+'</div>';
const nActs=['I','II','III','IV','V','VI'];
const mainTabs=['menu','shop','company','book','ledger','options','help'];
const slotName=data=>data?'Act '+nActs[Math.min(5,data.score[K.ACT])]+' · '+fmt(data.score[K.SHOWS])+' takes · '+new Date(data.time).toLocaleString():'No backup yet';

export class Sheets{
  constructor(app){
    this.app=app;
    this.el=app.panel;
    this.stack=[];
    this.name='';
    this.shop=new Shop(this);
    this.co=new Company(this);
    this.storyPage=0;this.helpPage=0;
    this.pending=null;
    this.rendered=0;
    this.el.addEventListener('input',e=>this.input(e));
    this.el.addEventListener('change',e=>this.file(e));
  }
  get g(){return this.app.game;}
  get s(){return this.g.state;}
  get busy(){return this.app.running();}
  get freeze(){
    return !['shop','company','pack','windup','ledger','reel','book','story','tools','voices'].includes(this.name)||!!this.s[K.DIRECTOR];
  }
  open(name,replace=false){
    if(!titles[name])return;
    if(!this.el.open){this.stack=[];this.original=document.activeElement;}
    else if(!replace){
      const btn=document.activeElement;
      this.stack.push({name:this.name,scroll:this.el.scrollTop,focus:btn?.dataset?.focus,action:btn?.dataset?.action});
    }
    if(name==='postcards')this.co.destination=this.s[K.ROLE];
    if(name==='company')this.co.tab=this.s[K.ACT]===6?3:0;
    if(name==='shop')this.shop.initial();
    if(name==='help')this.helpPage=0;
    if(name==='story')this.storyPage=Math.min(5,this.s[K.ACT]);
    this.name=name;
    this.render();
    if(!this.el.open){
      this.el.showModal();document.body.classList.add('open-sheet');
      this.app.audio.fx('wood',.24,1.16);
    }
    this.el.scrollTop=0;
    this.app.renderCaption();
    this.focal();
    if(name==='shop')this.shop.scroll();
  }
  back(){
    if(this.name==='other'||this.name==='corrupt')return;
    if(this.stack.length){
      const last=this.stack.pop();
      this.name=last.name;
      this.render(last.focus);
      this.el.scrollTop=last.scroll;
      if(!last.focus&&last.action){
        const first=Array.from(this.el.querySelectorAll('[data-action]')).find(b=>b.dataset.action===last.action);
        first?.focus({preventScroll:true});
      }
      if(this.name==='shop')this.shop.scroll();
      return;
    }
    this.close();
  }
  close(){
    if(this.app.stale)return;
    const was=this.name;
    this.el.close();this.name='';this.stack=[];
    document.body.classList.remove('open-sheet');
    this.app.controls.navigation=false;
    if(this.original?.isConnected)this.original.focus({preventScroll:true});
    if(this.app.controls.pad!==null)document.activeElement?.blur();
    if(was==='away')this.app.resumeNote=null;
    this.app.last=0;this.app.renderCaption();this.app.save();
    this.app.paint();
  }
  focal(){
    let target=this.el.querySelector('[data-first]:not([disabled])');
    if(this.name==='shop')target=this.el.querySelector('.stock[aria-pressed=true]');
    if(!target&&this.app.controls?.pad!==null)target=this.el.querySelector('.sheet-body button:not([disabled])');
    if(!target)target=$('panelTitle');
    target?.focus({preventScroll:true});
  }
  legend(){
    const el=$('padLegend');
    el.hidden=this.app.controls?.pad===null;
    if(!el.hidden)el.textContent=this.name==='shop'?'LB / RB  Trades  ·  ↑ ↓  Browse  ·  X  Offer  ·  Y  Suggest  ·  B  Back':'D-pad  Move  ·  A  Choose  ·  B  Back  ·  LB / RB  Scroll';
  }
  render(focus=''){
    const name=this.name;
    const hold=this.busy;
    const old=this.el.scrollTop;
    const block=name==='other'||name==='corrupt';
    this.el.dataset.page=name;this.legend();
    const label=name==='shop'?this.shop.priceTag():'';
    const top='<header class="sheet-head">'+(this.stack.length&&!block?mask('back','Go back','back'):'')+
      '<div class="heading"><div class="kicker">'+(overline[name]||'Encore for One')+'</div><h2 id="panelTitle" tabindex="-1">'+titles[name]+'</h2></div>'+label+
      (block?'':mask('close','Close and return to stage','close'))+'</header>';
    const body=this.content();
    const warning=hold&&mainTabs.includes(name)?'<div class="hold">Take paused while you read. Finish it to change your production.</div>':'';
    $('dialogContent').innerHTML=top+warning+'<div class="sheet-body">'+body+'</div>';
    this.el.scrollTop=old;
    if(this.el.open){
      if(focus)refocus(focus);
      if(!this.el.contains(document.activeElement))this.focal();
    }
    this.rendered=performance.now();
  }
  poll(){
    if(performance.now()-this.rendered<300)return;
    this.rendered=performance.now();
    if(this.name==='shop')this.shop.poll();
    if(this.name==='book'&&$('bookAction')){
      const ready=!!this.g.read('ready');
      if(ready!==this.bookReady)this.render();
      else if($('bookTotal'))$('bookTotal').textContent=fmt(this.s[K.GROSS])+' / '+fmt(this.g.read('goal'));
    }
  }
  content(){
    switch(this.name){
      case 'shop':return this.shop.shell();
      case 'refund':return this.shop.returns();
      case 'pack':return this.shop.bundle();
      case 'company':return this.co.shell();
      case 'postcards':return this.co.postcard();
      case 'reel':return this.co.reel();
      case 'tools':return this.co.tools();
      case 'menu':return this.menu();
      case 'book':return this.book();
      case 'story':return this.story();
      case 'choice':return this.choice();
      case 'ending':return this.ending();
      case 'ledger':return this.ledger();
      case 'options':return this.options();
      case 'help':return this.help();
      case 'voices':return this.voices();
      case 'credits':return this.credits();
      case 'saves':return this.saves();
      case 'confirm':return this.confirm();
      case 'away':return this.away();
      case 'other':return '<p>This tab stopped saving so two shows don’t overwrite each other. Switch back to the newer one or load its save here.</p>'+foot(btn('export','Export this copy','plain'),btn('takeover','Load newer save'));
      case 'corrupt':return '<p>We could not validate this browser’s save or either backup. Keep a copy before starting again.</p>'+foot(btn('raw','Download damaged file','plain'),btn('discard','Start a fresh show'));
      case 'windup':return '<div class="pull">'+head('pip','large-head')+'<div><h3>“Wind me up!”</h3><p>'+(this.g.read('auto')?'Bobbin has kept your best take, down to the millisecond. Watch him earn <b>'+fmt(this.g.read('auto'))+' applause</b> every nine beats while you wait or work.':'Bobbin needs a complete take first. Play Moon, Trapdoor and Bow in one show, then he’ll perform it for you every nine beats.')+'</p></div></div>'+
        '<p>Blue pins show his cues. The colored marks are yours to play next. Rearrange his reel in Company or send the act on tour to play the storm.</p>'+
        foot(btn('company','See the reel','plain'),btn('close','Watch Bobbin '+icon('play',17),'','data-first'));
      default:return '';
    }
  }
  menu(){
    return '<div class="menu-grid">'+
      nav('help','How to play','help','Live, Plan and controls')+
      nav('options','Settings','sound','Sound, timing and access')+
      nav('saves','Saves','folder','Export, import or start over')+
      nav('book','Prompt book','book','Story and next goal')+
      nav('company','Company','duet','Reels, style and encores')+
      nav('credits','Credits','theatre','The making of the show')+
      '</div>'+ (this.app.sandboxCopy?'<p class="notice">Sandbox · Your original save is safe.</p>':'')+
      foot('<a class="button plain" href="../">Playbill</a>',this.busy?btn('stop','Abandon take','plain'):'',btn('close','Back to stage','','data-first'));
  }
  book(){
    const g=this.g,s=this.s,act=s[K.ACT],r=roles[Math.min(5,act)];
    if(act===6)return this.co.encore()+foot(btn('story','Read the story','plain'),btn('company','Company'));
    this.bookReady=!!g.read('ready');
    const need=g.read('scenes'),goal=g.read('goal');
    const complete=s[K.SCENE]>=need;
    const call=act===5?'Choose an ending':'Tour & begin Act '+roles[act+1]?.act;
    const controls=this.bookReady?
      btn(act===5?'choice':'advance',call+' '+icon('next',18),'','id="bookAction" data-first'+dis(this.busy)):
      btn(s[K.CASH]>=g.read('cost',0)&&!g.owns(0)?'shop':'close',!g.owns(0)&&s[K.CASH]>=g.read('cost',0)?'Buy the Brass Key':'Play the next take','','id="bookAction" data-first');
    return '<div class="pull">'+head(r.id,'large-head')+'<div><div class="kicker">Act '+r.act+' · '+r.name+'</div><h3>'+r.title+'</h3><p>'+r.entry+'</p></div></div>'+
      (s[K.SCENE]>=2?'<blockquote>'+r.note+'</blockquote>':'')+
      '<div class="booking">'+detail('Complete takes',s[K.SCENE]+' / '+need)+progress(s[K.SCENE],need)+
      (goal?detail('Act applause','<span id="bookTotal">'+fmt(s[K.GROSS])+' / '+fmt(goal)+'</span>')+progress(s[K.GROSS],goal):'')+
      (!g.owns(0)?detail('Buy the Brass Key',fmt(g.read('cost',0))+' applause'):'')+'</div>'+
      '<p>'+(this.bookReady?r.exit:!complete?'Use all three different cues in a single take. Follow the marks for a higher fee. '+r.lesson:'Every fee counts, including automatic shows and tours. Spending applause never reduces this total.')+'</p>'+
      foot(btn('story','Read the programme','plain'),controls);
  }
  story(){
    const i=this.storyPage,r=roles[i],s=this.s;
    return '<div class="tabs wrap">'+roles.map((row,n)=>tab('page',n,'Act '+row.act,i===n,dis(n>s[K.ACT]))).join('')+'</div>'+
      '<div class="pull">'+head(r.id)+'<div><div class="kicker">'+r.person+'</div><h3>'+r.title+'</h3></div></div>'+
      '<p>'+r.entry+'</p>'+(s[K.COUNTS+i]>=2?'<p>'+r.note+'</p>':'')+
      ((s[K.ACT]>i||s[K.ACT]===i&&this.g.read('ready'))?'<p>'+r.exit+'</p>':'')+
      '<div class="scenes">'+r.scenes.map((title,j)=>'<div><span>'+title+'</span>'+stars(s[K.STARS+6*i+j])+'</div>').join('')+'</div>'+
      foot(btn('voice','Listen '+icon('sound',18),'plain','data-key="'+r.voice+'"'),btn('voices','All voices','plain'),btn('back','Back'));
  }
  choice(){
    const g=this.g;
    return '<p class="lede">'+roles[5].exit+'</p><div class="menu-grid one">'+endings.map(([choice,title],i)=>{
      const locked=i===2&&!g.read('secret');
      return nav('end',locked?'A hidden ending':choice,locked?'lock':['star','case','key'][i],locked?'Earn 60 score marks or find all three footlights on the playbill.':(this.s[K.ENDINGS]&(1<<i)?'Seen · ':'')+title,val(i+1)+dis(locked));
    }).join('')+'</div><p class="fineprint">The encore lets you revisit this choice with your current cast.</p>';
  }
  ending(){
    const s=this.s,[,title,story]=endings[s[K.ENDING]-1];
    return '<div class="closing"><div class="lineup">'+head(['clock','hatbox','bouquet'][s[K.ENDING]-1],'ending-mark')+'</div><h3>'+title+'</h3><p>'+story+'</p><strong>Fin</strong></div>'+
      summary(pill('Takes',s[K.SHOWS]),pill('Score marks',s[K.STAR]),pill('Applause',small(s[K.EARNED])))+
      foot(btn('replay','Replay finale','plain',val(K.REPLAY)),btn('credits','Credits','plain'),btn('company','Play an encore '+icon('next',16),'','data-first'));
  }
  ledger(){
    const g=this.g,s=this.s;
    let last='';
    if(s[K.SHOWS]){
      const [lead,duets,sets,lights,wardrobe,rate,keep,,busy,used]=s.slice(K.BREAKDOWN,K.BREAKDOWN+10);
      const role=roles[s[K.PAST_ROLE]];
      const names=gags.filter((_,i)=>s.slice(K.FX,K.FX+9).some(n=>n&(1<<i)));
      last=section('Last take · +'+fmt(s[K.PAY]),
        '<p>'+role.name+' · '+(s[K.LAST_KIND]===1?'Live':'Plan')+' · '+role.scenes[s[K.LAST_SCENE]]+'</p>'+
        summary(pill('Marks',s[K.MATCHES]+'/3'),pill('Duets',s[K.DUETS]),pill('Gags',s[K.GAGS]),pill('Busy beats',busy))+
        '<div class="receipt">'+detail('Lead · '+used+' cues',lead+' pts')+detail('Company / sets',duets+' / '+sets+' pts')+
        detail('Lights / costume',lights+' / '+wardrobe+' pts')+detail('House multiplier',rate+'%')+detail('Fee kept',keep+'%')+
        detail('Merit',s[K.RATING])+'</div>'+
        (names.length?'<p class="notice">'+names.join(' · ')+'</p>':'')+
        (!s[K.FULL]?'<p class="fineprint">A partial performance earns at most 8 points per cue. Use all three kinds of cue to teach this part.</p>':'')+
        (s[K.PAID_ROSE]?'<p>Rose caught · +15 lead points.</p>':'')+
        (s[K.BONUS]?'<p>'+(s[K.CHEERS]?'Three cheers for your first complete take after a false start':'Extra fee')+' before any cut · +'+fmt(s[K.BONUS])+'</p>':''));
    }
    return summary(pill('In hand',fmt(s[K.CASH])),pill('All time',fmt(s[K.EARNED])))+
      '<div class="receipt">'+detail('Automatic · every 9 beats','+'+fmt(g.read('auto')))+detail('Tours · per second','+'+fmt(g.read('tour')/10))+
      detail('Offline cap',g.read('cap')/3600+' hours')+detail('Best show',fmt(s[K.BEST_PAY]))+'</div>'+
      '<p>Only previous acts tour while you’re away. They earn the same touring rate until the cap. Your live show waits for you.</p>'+last+
      foot(btn('company','See Company','plain'),btn('close','Back to stage'));
  }
  options(){
    const p=this.app.prefs,g=this.g,s=this.s;
    const sw=(k,label,desc='')=>switchBtn('pref',k,label,p[k],desc);
    const sliders=[['music','Music'],['effects','Effects'],['speech','Voices']].map(([k,title])=>
      '<label class="slider">'+title+'<input type="range" min="0" max="100" step="1" data-key="'+k+'" value="'+p[k]+'"><output id="'+k+'Out">'+p[k]+'</output></label>').join('');
    return section('Sound',sw('muted','Mute all')+sliders+sw('autoVoice','Character lines')+sw('captions','Voice captions')+sw('ticks','Beat clacks')+
      '<div class="sheet-actions">'+btn('voice','Check voices '+icon('sound',16),'plain','data-key="vesper2"')+'</div>')+
      section('Timing',switchBtn('toggle','wide','Generous timing',!!s[K.WIDE],'Live precision window ±'+g.read('window')+' ms. Finish a take to change timing.',this.busy)+
      (g.owns(11)?switchBtn('toggle','snap','Magnetic chalk',!!s[K.MAGNET],'Pull nearby cues to their marks.',this.busy):'')+
      '<p class="fineprint">Choose Plan on the cue desk for fully untimed play. Cycle playback speed to 0.5× for slow motion.</p>')+
      section('Display',sw('reduce','Reduce motion','Quieter movement and no flying particles.')+sw('calm','Soften lighting','Tame lightning and marquee highlights.')+
      sw('big','Larger text')+sw('high','High contrast')+sw('economy','Battery saver','Limit the stage to 30 frames per second.'))+
      foot(btn('close','Done'));
  }
  voices(){
    const s=this.s;
    return '<p class="fineprint">Lines appear as you play. Choose any line to listen.</p>'+
      roles.slice(0,5).filter((_,i)=>i<=s[K.ACT]).map((r,i)=>{
        const unlocked=Object.keys(lines).filter(k=>k.startsWith(r.id)&&
          (s[K.ACT]>i||(i===4&&s[K.ACT]>=5)||Number(k.slice(-1))<=Math.min(i===4?6:5,1+s[K.COUNTS+i])));
        return '<div class="pull">'+head(r.id)+'<h3>'+r.person+'</h3></div><div class="menu-grid one">'+unlocked.map(k=>nav('voice',lines[k][1],'sound','','data-key="'+k+'"')).join('')+'</div>';
      }).join('');
  }
  help(){
    const pages=[
      '<h3>Three cues make a take.</h3><p>In <b>Live</b>, press the first marked cue to start. Watch the red needle. Press each button when it crosses that cue’s colored beat. The beat number appears above your buttons.</p>'+
      '<p>Every take has nine beats. An early or late cue still counts. One cue can occupy each beat. Keep the audience interested by playing each of the three different actions. A complete take advances the scene.</p>'+
      '<p>When a rose flies in, catch it for 15 points and a chance to rescue a missed entrance. The speed button cycles through normal, faster and half-speed play. Skip keeps at least '+this.g.read('skipMin')+'% of the fee.</p>',
      '<h3>No clock required.</h3><p>Choose <b>Plan</b>. Select a beat, then a cue. We select the next missing mark for you. You can ignore the suggested marks, tap a filled beat twice to erase it, or use Undo.</p>'+
      '<p>Open the three dots for more tools. After an incomplete live show, enter Plan to keep one of each cue on its mark. Add the missing cues. The eye auditions a draft for free. <b>Stage it</b> plays it for applause.</p>'+
      '<p>Your best complete take is saved by merit, including marks, precision, extra cues and duets. Switch modes at a curtain. Starting a live take clears the pencil strip.</p>',
      '<h3>A theatre you teach.</h3><p>Buy the <b>Brass Key</b> for 72 applause. Every nine beats between takes, the company earns a fee from your best reels. A blue needle plays the blue pins. Your next cues are on the colored marks. Your pencil score stays separate.</p>'+
      '<p>Small dots under the strip show supporting entrances. Match one for a duet. Reorder a recorded part in Company and combine props with Trick sets. Equip a costume, gel or temperament under Style.</p>'+
      '<p>The act title opens the prompt book. Meet both goals, then send the company on tour. Past acts earn while you play. Workshop → Returns refunds every purchase except the key.</p>',
      '<h3>Hands, keys & pad</h3><p>Tap or click the controls. All editing works without dragging. Tab moves between buttons, Enter activates them and Escape goes back.</p>'+
      detail('Three cues','1 · 2 · 3 or J · K · L')+detail('Live / Plan','P')+detail('Select beat / erase','← → / Delete')+detail('Stage / audition','Enter / V')+
      detail('Tools / undo','E / U')+detail('Skip / speed / rewind','S / F / R')+detail('Catch rose','G or Space')+detail('Workshop / company','W / C')+detail('In the shop','Arrows to browse · B for offer')+
      detail('Mute / prompt book','M / B')+detail('Pause when unfocused','Space')+
      '<h4>Standard gamepad</h4>'+detail('Cues / Live or Plan','A · X · Y / LB')+detail('Catch / play or skip','RB / RT')+detail('Tempo / pause or undo','LT / B')+detail('Menu / shop','Start / Select')+detail('Company / prompt book','LS / RS click')+detail('In the shop','LB, RB for trades · X for offer · Y to suggest')+
      '<p>D-pad or left stick enters focus navigation. A activates, B goes back or leaves navigation. In other panels LB and RB scroll. Press a pad button to connect. Some browsers need a tap or key to enable sound.</p>',
    ];
    return '<div class="tabs spread">'+['Live','Plan','Progress','Controls'].map((n,i)=>tab('helpTab',i,n,this.helpPage===i)).join('')+'</div>'+pages[this.helpPage]+
      foot(btn('close','Got it','plain'),this.helpPage<3?btn('helpTab','Next '+icon('next',16),'',val(this.helpPage+1)):btn('options','Settings'));
  }
  credits(){
    return '<div class="closing"><div class="lineup">'+roles.slice(0,5).map(r=>head(r.id)).join('')+'</div><h3>Encore <em>for One</em></h3><p>An original game by nearbycoder.<br>Every entrance performed or arranged by you.</p></div>'+
      '<div class="receipt">'+detail('Clockwork','Blood 0.0.24 · WebAssembly')+detail('Stage','Canvas 2D & Web Audio')+detail('Art & sound','OpenAI ImageGen & Sound')+
      detail('Type','Fraunces, DM Sans & Barlow')+detail('Production','nearbycoder with Codex')+'</div>'+
      '<p>Bobbin played the understudy. Odo made the weather. Baron Tock borrowed the minute. Lark painted the houses. Vesper lent the moon her voice.</p>'+
      '<p><b>Original score</b> · The Brass Waltz, The Upturned Umbrella and Dancing Housetops. Music, sound effects and fictional voices were generated with Sound. Cutouts were generated with ImageGen. Puppet rigs, animation and effects are in the game source.</p>'+
      '<p class="fineprint">Code under MIT. Original art and sound under CC BY 4.0 where applicable. Fonts under SIL OFL 1.1. No account, ads or analytics.</p>'+
      foot(link('https://github.com/nearbycoder/encore-for-one','Source'),link('https://buymeacoffee.com/nearbycoder','Buy a coffee'),btn('close','Back to stage'));
  }
  saves(){
    const app=this.app;
    const backup=app.store.load(KEYS.backup);
    return '<p>Autosaved on this device. Export a portable copy for a different browser. Imports are checked before they can replace anything.</p>'+
      (app.store.problem()?'<p class="notice">This browser blocked local storage. Export before leaving.</p>':'')+
      (app.sandboxCopy?'<p class="notice">Leave the sandbox to manage saves. Your permanent production is unchanged.</p>':'')+
      '<div class="menu-grid one">'+nav('export','Export JSON','print','Download the permanent production.')+
      nav('import','Import a save','folder','Choose an Encore for One JSON file.',dis(!!app.sandboxCopy))+
      '<input type="file" accept="application/json,.json" id="importFile" hidden>'+
      nav('restore','Restore safety copy','undo',slotName(backup),dis(!backup||!!app.sandboxCopy))+
      nav('restart','Start over','reset','Keep a safety copy of this production first.',dis(!!app.sandboxCopy))+'</div><div id="fileError" role="alert"></div>';
  }
  confirm(){
    const reset=this.pending?.kind==='restart';
    return '<p>'+(reset?'Start from the first curtain with no applause or purchases?':'Load this production?<br><strong>'+slotName(this.pending?.data)+'</strong>')+'</p>'+
      '<p>We will put this show in the safety slot, replacing its previous contents. Export a file first to keep an extra copy.</p>'+
      foot(btn('back','Cancel','plain'),btn('export','Export first','plain'),btn('commit',reset?'Start fresh':'Load this show'));
  }
  away(){
    const q=this.app.resumeNote;
    return (this.app.recovered?'<p class="notice">The newest save could not be read. We restored a validated earlier copy.</p>':'')+
      (q?'<div class="pull">'+head('pip')+'<div><div class="kicker">Your tour earned</div><h3>+'+fmt(q.gain)+' applause</h3></div></div>'+
      detail('Away',timeLabel(q.secs))+detail('Touring time',timeLabel(Math.min(q.secs,q.cap)))+
      detail('Touring rate',fmt(q.rate/10)+' / sec')+detail('Limit',timeLabel(q.cap))+
      (q.full?'<p class="notice">The box office is full. It can hold '+fmt(K.LIMIT)+' applause.</p>':'')+
      '<p>Your stage waited for you. Only touring acts performed while the theatre was closed.</p>':'')+
      foot(btn('close','Return to the stage','','data-first'));
  }
  input(e){
    const el=e.target;
    if(!el.matches('.slider input'))return;
    const key=el.dataset.key;
    this.app.prefs[key]=el.valueAsNumber;
    $(key+'Out').textContent=el.value;
    this.app.audio.mix();this.app.store.setPrefs(this.app.prefs);
  }
  async file(e){
    const el=e.target;
    if(el.id!=='importFile')return;
    const f=el.files?.[0];el.value='';
    if(!f||this.app.sandboxCopy)return;
    const msg=$('fileError');
    if(f.size>MAX_BYTES){msg.textContent='That file is too large. A score is under 48 KB.';return;}
    let data=null;
    try { data=this.app.readSave(await f.text()); }catch{}
    if(!data){msg.textContent='Could not read an intact Encore for One save. Your current production is safe.';return;}
    if(this.name!=='saves'||!el.isConnected||this.app.stale)return;
    this.pending={kind:'import',data};
    this.open('confirm');
  }
  transition(){
    const app=this.app;
    app.receipt=-1;
    app.audio.quiet();app.audio.resume();
    app.setRole();app.stage.showChanged();app.stage.paint();
    app.audio.fx('velvet',.68);
    app.save();app.paint();
  }
  finish(){
    const app=this.app;
    this.stack=[];
    this.g.send('replay',K.REPLAY,1);
    this.transition();this.close();
    app.audio.fx('wind',.4,1.12);
  }
  showEnding(){
    const app=this.app;
    this.stack=[];
    app.audio.resume();
    app.audio.fx('ovation',.56);
    app.stage.celebrate(true);
    this.open('ending',true);
    if(app.prefs.autoVoice)app.audio.say('vesper7',true);
  }
  changePage(){
    this.stack=[];
    this.transition();
    this.open('book',true);
    if(this.app.prefs.autoVoice)this.app.audio.say(roles[this.s[K.ROLE]].voice,true);
  }
  handle(name,el){
    const app=this.app,g=this.g,s=this.s;
    const n=Number(el?.dataset.value),key=el?.dataset.key;
    if(this.shop.handle(name,el)||this.co.handle(name,el))return;
    if(name==='close'){this.close();return;}
    if(name==='back'){this.back();return;}
    if(Object.hasOwn(titles,name)){this.open(name);return;}
    if(name==='find'){this.open('shop');this.shop.focus(n);return;}
    if(name==='stop'){
      const final=s[K.CODA];g.send('stop');app.audio.resume();
      if(final){this.showEnding();app.save();return;}
      app.receipt=-1;app.stage.showChanged();this.close();return;
    }
    if(name==='toggle'||name==='pref'){
      if(name==='toggle'){
        const i=({direct:K.DIRECTOR,wide:K.WIDE,snap:K.MAGNET})[key];
        if(i!==undefined&&g.send(key,1-s[i]))app.save();
      }else if(typeof app.prefs[key]==='boolean'){
        app.prefs[key]=!app.prefs[key];
        if(key==='muted'&&!app.prefs.muted){app.audio.resume();app.audio.unlock();}
        if(key==='autoVoice'&&!app.prefs.autoVoice)app.audio.quiet();
        app.store.setPrefs(app.prefs);
        app.applyPrefs();
      }
      app.audio.fx('clack',.31);
      this.render();
      this.el.querySelector('[data-action="'+name+'"][data-key="'+key+'"]')?.focus({preventScroll:true});
      app.paint();return;
    }
    if(name==='voice'){
      app.audio.resume();app.audio.unlock();
      app.audio.say(key,true);return;
    }
    if(name==='helpTab'||name==='page'){
      if(name==='page')this.storyPage=n;else this.helpPage=n;
      this.render();
      this.el.scrollTop=0;
      this.el.querySelector('.tab[aria-pressed=true]')?.focus({preventScroll:true});return;
    }
    if(name==='advance'||name==='reprise'){
      if(!app.sandboxCopy&&g.send(name))this.changePage();
      return;
    }
    if(name==='end'&&g.send('end',n)){this.finish();return;}
    if(name==='replay'&&g.send('replay',n)){
      g.send('pause',0);
      app.audio.resume();app.receipt=-1;app.stage.showChanged();
      app.audio.fx('wind',.52);this.close();return;
    }
    if(name==='sandbox'){
      if(app.sandboxCopy){
        if(!g.restore(app.sandboxCopy))return;
        app.sandboxCopy=null;
        app.syncSecrets();
      }else{
        const current=g.snapshot();
        if(!g.valid(current)||!g.send('sandbox'))return;
        app.sandboxCopy=current;
      }
      this.transition();
      this.close();
      app.toast(app.sandboxCopy?'Sandbox · All inventions are yours. Nothing will be saved.':'Welcome back to your production.',3500);
      return;
    }
    if(name==='export'){app.export();return;}
    if(name==='import'&&!app.sandboxCopy){$('importFile').click();return;}
    if((name==='restore'||name==='restart')&&!app.sandboxCopy){
      this.pending={kind:name,data:name==='restore'?app.store.load(KEYS.backup):null};
      if(name==='restore'&&!this.pending.data){app.toast('No usable backup found.');return;}
      this.open('confirm');return;
    }
    if(name==='commit'&&this.pending&&!app.sandboxCopy){
      if(!app.store.checkpoint()&&!this.pending.warned){
        app.toast('A backup could not be made. Export first or select again to continue.',5500);
        this.pending.warned=true;return;
      }
      if(this.pending.kind==='restart'){g.reset();app.resumeNote=null;app.syncSecrets();}
      else if(!app.restore(this.pending.data,false)){app.toast('This save is no longer valid.');return;}
      this.pending=null;
      this.transition();this.close();app.toast('Production loaded.');return;
    }
    if(name==='raw'){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([app.store.raw(KEYS.save)||''],{type:'application/octet-stream'}));
      link.download='encore-unreadable.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return;
    }
    if(name==='takeover'||name==='discard'){
      if(name==='takeover'){
        const data=app.store.current();
        if(!data){this.open('corrupt',true);return;}
        if(!app.restore(data))return;
      }else {g.reset();app.syncSecrets();}
      app.sandboxCopy=null;
      app.stale=false;app.hiddenAt=0;
      this.transition();this.close();
      if(app.resumeNote)this.open('away');
    }
  }
}
