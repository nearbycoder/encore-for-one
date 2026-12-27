import {K} from './engine.js';
import {postcard,received} from './postcards.js';
import {roles,fmt,head,moods,springs,small,gags,encoreOrders} from './book.js';
import {stock} from './stock.js';
import {btn,nav,val,dis,sel,tab,detail,foot,stars,switchBtn} from './dialog-ui.js';
import {icon} from './icons.js';

const captions={
  control:'A temperament changes all supporting reels. Your recorded tape stays intact.',
  mood:'Choose one lighting gel. Colors change how the audience scores a scene.',
  wear:'The lead wears one costume. Watch the tradeoff as well as the bonus.',
};
const setups=[
  ['control',K.TEMPER,'spring',springs,[0,2,4,6,8],'Play each cue exactly as it was recorded.'],
  ['mood',K.MOOD,'gel',moods,[0,41,42,45,48],'Natural footlights. No mood bonuses or penalties.'],
  ['wear',K.COAT,'coat',['Plain coat',...stock.slice(60,70).map(a=>a[0])],[0,60,61,62,63,64,65,66,67,68,69],'No costume bonuses or penalties.'],
];
const rowLabel=(r,j,n)=>roles[r].name+' beat '+(j+1)+', '+(n?roles[r].cues[n%4-1]+', '+(n>>4)+' ms':'rest');
const mini=(g,r,arranged=false,action='',active=-1)=>{
  const s=g.state;
  const out=[];
  for(let j=0;j<9;j++){
    const n=arranged?g.read('arranged',r,j):s[K.REELS+r*9+j],a=n%4;
    const info=rowLabel(r,j,n);
    const tag=action?'button':'span';
    out.push('<'+tag+' '+(action?'data-action="'+action+'"'+val(j)+' data-focus="pos-'+j+'"':'')+
      ' title="'+info+'" aria-label="'+info+'" class="minibeat cue-'+a+(j===active?' picked':'')+'">'+(a?icon(roles[r].icons[a-1],17):'·')+'</'+tag+'>');
  }
  return '<div class="mini">'+out.join('')+'</div>';
};
export class Company{
  constructor(sheets){
    this.sheets=sheets;this.app=sheets.app;this.tab=0;
    this.selected=0;this.from=-1;
  }
  shell(){
    const g=this.app.game,s=g.state;
    const sections=['Reels','Style','Souvenirs'];
    if(s[K.ACT]===6)sections.push('Encore');
    return '<div class="tabs spread">'+sections.map((name,i)=>tab('companyTab',i,name,this.tab,' data-focus="co-'+i+'"')).join('')+'</div>'+
      [()=>this.list(),()=>this.style(),()=>this.medals(),()=>this.encore()][this.tab]?.();
  }
  list(){
    const g=this.app.game,s=g.state;
    const rows=roles.map((r,i)=>{
      const known=s[K.QUALITY+i]>0;
      const open=s[K.ACT]>=i;
      if(!open)return '';
      return '<button class="reel-row" data-action="reel" '+val(i)+dis(!known)+' data-focus="reel-'+i+'">'+head(r.id)+
        '<span class="reel-label"><b>'+r.name+'</b><small>'+(known?s[K.HAS_PIN+i]?'Pinned':s[K.QUALITY+i]+' merit':'Awaiting take')+'</small></span>'+
        mini(g,i)+icon(known?'chevron':'lock',16)+'</button>';
    }).join('');
    return '<p>Play all three different cues to teach a part. The highest-merit take stays. Open any learned reel to move notes, lock a favorite or restore the original.</p>'+
      '<div class="reels">'+rows+'</div>'+
      detail('Next automatic curtain',g.owns(0)?'+'+fmt(g.read('auto')):'Needs the Brass Key')+
      detail('Touring companies','+'+fmt(g.read('tour')/10)+' / sec')+
      '<div class="sheet-actions wrap">'+btn('ledger','Box office','plain')+btn('replay','Replay best show','',val(K.GALLERY)+dis(!s[K.BEST_PAY]||this.app.running()))+'</div>'+
      (s[K.ACT]===6?btn('companyTab','Encore options '+icon('next',16),'navlink',val(3)):'');
  }
  reel(){
    const g=this.app.game,s=g.state,r=this.selected,info=roles[r],can=!this.app.running();
    const label=this.from===-1?'Select a recorded cue, then a destination. Occupied beats swap places.':'Move '+roles[r].cues[s[K.REELS+r*9+this.from]%4-1]+' from beat '+(this.from+1)+'. Select a destination.';
    const timeline=Array.from({length:9},(_,j)=>{
      const n=s[K.REELS+r*9+j];
      return n?'<span>'+ (j+1)+' · '+info.cues[n%4-1]+' <small>+'+(n>>4)+' ms</small></span>':'';
    }).join('');
    return '<div class="pull">'+head(info.id)+'<div><div class="kicker">Act '+info.act+' · '+info.name+'</div><h3>'+info.person+'</h3></div></div>'+
      '<h4>'+(s[K.HAS_PIN+r]?'Pinned':'Best take')+' · '+fmt(s[K.QUALITY+r])+' best merit</h4>'+
      '<div class="fullreel">'+mini(g,r,false,'arrange',this.from)+'</div><div class="cue-info">'+timeline+'</div>'+
      '<p class="notice">'+(can?label:'Finish this take before editing the reel.')+'</p>'+
      (s[K.ROLE]!==r?'<p><b>On stage · '+springs[s[K.TEMPER]]+'</b></p>'+mini(g,r,true):'')+
      '<p class="fineprint">Moving a cue pins this version. Your highest-merit take is still kept. The key pays for that best take even when you play a different arrangement.</p>'+
      foot(btn('resetReel','Restore best','plain',dis(!s[K.HAS_PIN+r]||!can)),
        btn('pin','Pin last take','plain',dis(!can||s[K.PAST_ROLE]!==r||!s[K.FULL]||r!==s[K.ROLE])),
        btn('useReel',r===s[K.ROLE]?'Edit in Plan':'Borrow in Plan','',val(r)+dis(!can||(!g.owns(21)&&r!==s[K.ROLE]))))+
      (s[K.ROLE]!==r&&!g.owns(21)?'<small>Carbon Paper lets you borrow this part for your current role.</small>':'');
  }
  style(){
    const g=this.app.game,s=g.state;
    return '<p>Change one choice in each row at any curtain. The original outfit, lighting and playback are always free.</p>'+
      setups.map(([text,slot,q,names,map,description],index)=>{
        const chosen=s[slot];
        return '<div class="costumes"><h3>'+['Temperament','Lighting','Costume'][index]+'</h3><small>'+captions[text]+'</small>'+
          '<div class="tabs wrap">'+names.map((name,j)=>{
            const ok=g.read(q,j);
            return '<button class="tab look" data-action="'+(ok?'style':'find')+'" '+val(ok?j:map[j])+' data-key="'+slot+'" data-focus="look-'+slot+'-'+j+'"'+sel(chosen===j)+dis(ok&&this.app.running())+'>'+(ok?'':icon('lock',13))+name+'</button>';
          }).join('')+'</div><p class="fineprint">'+(chosen?stock[map[chosen]][1]:description)+'</p></div>';
      }).join('')+
      (g.owns(29)?switchBtn('toggle','direct','Auto-direct',!!s[K.DIRECTOR],s[K.ACT]===5?'The finale is yours to play. Auto-direct returns in Encore.':'Stage a printed plan every other curtain. Enter Plan to turn it off.',this.app.running()||s[K.ACT]===5):'')+
      foot(btn('shop','Visit workshop','plain'),btn('close','Back to stage'));
  }
  medals(){
    const g=this.app.game,s=g.state;
    const rows=roles.filter((_,i)=>s[K.ACT]>=i).map((r,i)=>{
      const rating=s.slice(K.STARS+i*6,K.STARS+i*6+6);
      return '<div class="mark-row"><span>'+r.name+'</span>'+Array.from(rating).map((n,j)=>'<span class="stamp" title="'+r.scenes[j]+'">'+n+'/3</span>').join('')+'</div>';
    });
    return '<h3>'+s[K.STAR]+' / 108 score marks</h3><p>Keep your highest number of matched cues on each of the six printed variations per part. The third ending opens at 60 marks or with all three hidden playbill cues.</p>'+
      '<div class="mark-table">'+rows.join('')+'</div>'+
      detail('Footlights on the playbill',String([1,2,4].filter(n=>s[K.SECRET]&n).length)+' / 3')+
      detail('Roses caught',fmt(s[K.ROSES]))+detail('Entrances rescued',fmt(s[K.CATCHES]+s[K.SAVES]))+
      detail('Duets on complete takes',fmt(s[K.TOT_PAIRS]))+detail('Longest chain',s[K.BEST_CHAIN]+' beats')+
      '<h3>The gag book</h3><div class="gag-book">'+gags.map((name,i)=>{
        const id=i<10?30+i:i===10?43:7;
        const found=!!(s[K.DISCOVERED]&(1<<i));
        return '<button class="'+(found?'found':'')+'" data-action="find" '+val(id)+'>'+icon(found?'star':g.owns(id)?'eye':'lock',16)+name+'</button>';
      }).join('')+'</div><p class="fineprint">Open a gag to see its trigger. Complete a take with it to ink a gold star.</p>';
  }
  postcard(){return postcard(this);}
  encore(){
    const g=this.app.game,s=g.state;
    return '<h3>Play another part</h3><p>Change the lead. Put your own twist on every recording and answer rotating house requests for a 50% bonus.</p>'+
      '<div class="tabs wrap">'+roles.map((r,i)=>tab('role',i,r.name,s[K.ROLE]===i,dis(this.app.running()))).join('')+'</div>'+
      '<p class="notice"><b>Request '+(s[K.SCENE]+1)+'</b> · '+encoreOrders[s[K.SCENE]%5]+'.</p>'+
      detail('Requests met',fmt(s[K.CHALLENGE]))+detail('Endings found',[1,2,4].filter(i=>i&s[K.ENDINGS]).length+' / 3')+
      nav('postcards','Tour postcards','star',received(s[K.POSTCARDS])+' of 6 letters · Find a new staging challenge.')+
      nav('replay','Replay the finale','play','Watch your best original production.',val(K.REPLAY)+dis(this.app.running()))+
      nav('reprise','Change the ending','reset','Return to Act VI with every reel intact.',dis(this.app.running()||this.app.sandboxCopy))+
      nav('sandbox',this.app.sandboxCopy?'Leave sandbox':'Open sandbox','star',this.app.sandboxCopy?'Return to your permanent production.':'All eighty inventions on a throwaway copy. No changes saved.',dis(this.app.running()))+
      nav('credits','Credits','theatre','The people and materials behind the stage.');
  }
  tools(){
    const g=this.app.game,s=g.state;
    const options=[
      [0,'Clear strip','close',-1],[2,'Copy last take','reset',-1],[3,'Copy current reel','key',-1],
      [4,'Roll left','back',22],[5,'Roll right','next',22],[6,'Reverse','reset',23],[7,'Pin to marks','pin',25],[8,'Stamp all marks','pen',26],
    ];
    return '<p>Change the score without starting the clock. Tap any beat to edit it, or tap a selected cue again to erase it.</p>'+
      '<div class="tool-grid">'+options.map(([n,title,ic,needs])=>{
        const ok=needs===-1||g.owns(needs);
        const invalid=n===2?!s[K.SHOWS]:n===3?!s[K.QUALITY+s[K.ROLE]]:n!==8&&!g.read('count');
        return btn(ok?'edit':'find',icon(ok?ic:'lock',17)+(ok?title:stock[needs][0]),'plain',val(ok?n:needs)+dis(ok&&invalid));
      }).join('')+'</div>'+
      (g.owns(21)?'<h4>Borrow a part</h4><div class="tabs wrap">'+roles.map((r,i)=>s[K.QUALITY+i]?tab('useReel',i,r.name,false):'').join('')+'</div>':
        '<p class="fineprint">Unlock Carbon Paper to borrow another role. New tools arrive with each act.</p>')+
      foot(btn('eraseBeat','Erase beat '+(this.app.selected+1),'plain',dis(!s[K.DRAFT+this.app.selected])),btn('close','Back to Plan'));
  }
  handle(name,el){
    const x=Number(el?.dataset.value);
    const g=this.app.game,s=g.state,ui=this.sheets;
    if(name==='destination'){
      this.destination=x;ui.render('stop-'+x);return true;
    }
    if(name==='untrack'){this.app.tracking=-1;ui.close();return true;}
    if(name==='rehearse'&&s[K.ACT]===6&&!this.app.running()){
      if(s[K.ROLE]!==x)g.send('role',x);
      g.send('plan',1);
      this.app.setRole();this.app.stage.showChanged();
      this.app.tracking=s[K.POSTCARDS]&(1<<x)?-1:x;
      this.app.audio.fx('velvet',.42);ui.close();return true;
    }
    if(name==='companyTab'){
      this.tab=x;ui.render('co-'+x);return true;
    }
    if(name==='reel'){this.selected=x;this.from=-1;ui.open('reel');return true;}
    if(name==='arrange'){
      if(this.app.running())return true;
      if(this.from===-1){
        if(s[K.REELS+this.selected*9+x])this.from=x;
        else this.app.toast('First choose a recorded cue.');
      }else{
        g.send('arrange',this.selected,this.from*9+x);this.from=-1;
        this.app.audio.fx('clack',.43);
      }
      ui.render('pos-'+x);this.app.save();this.app.paint();return true;
    }
    if(name==='resetReel'||name==='pin'){
      if(name==='pin')g.send('pin');
      else g.send('arrange',this.selected,81);
      this.from=-1;this.app.save();ui.render();this.app.toast(name==='pin'?'Last take pinned.':'Best take restored.');return true;
    }
    if(name==='style'){
      const slot=Number(el.dataset.key);
      g.send('look',slot,x);
      this.app.audio.fx('switch',.52);
      this.app.save();ui.render('look-'+slot+'-'+x);this.app.stage.paint();return true;
    }
    if(name==='role'){
      if(g.send('role',x)){
        this.app.setRole();this.app.stage.showChanged();this.app.save();
        this.app.audio.fx('velvet',.43);ui.close();
      }
      return true;
    }
    if(name==='useReel'||name==='edit'||name==='eraseBeat'){
      g.send('plan',1);
      if(name==='eraseBeat')g.send('note',this.app.selected,0);
      else g.send('edit',name==='useReel'?3:x,name==='useReel'?x:s[K.ROLE]);
      this.app.selected=Math.max(0,g.read('next'));
      this.app.audio.fx('clack',.45);this.app.save();ui.close();
      return true;
    }
    return false;
  }
}
