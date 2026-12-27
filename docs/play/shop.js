import { stock } from './stock.js';
import { trades } from './trades.js';
import { K } from './engine.js';
import { roles, fmt, small, moods, springs } from './book.js';
import { icon } from './icons.js';
import { $,btn,sel,val,dis,tab,detail,foot,price,refocus } from './dialog-ui.js';

const packages=[
  ['In the spotlight','Live timing and fine footwork',[10,11,60,30,40,50,70,51,12,13,16,17,18,19,54,55,56,57,58,59]],
  ['The playwright','Better plans and a wind-up cast',[20,21,1,40,70,22,23,24,25,26,27,28,29,2,3,4,5,6,7,8,9]],
  ['The impresario','Bigger houses and elaborate sets',[70,71,40,30,31,41,72,73,74,75,76,77,78,79,32,33,34,35,36,37,38,39]],
  ['Stock up','Refill repeatable supplies',[80,81,82,83,84,85,86,87]],
];
const pairs=[2,4,6,8];
const gels=[41,42,45,48];
const kit=id=>id>=60&&id<70?[K.COAT,id-59,'Wear it']:
  pairs.includes(id)?[K.TEMPER,pairs.indexOf(id)+1,'Set temperament']:
  gels.includes(id)?[K.MOOD,gels.indexOf(id)+1,'Light it']:null;
const ids=Array.from({length:88},(_,i)=>i);
const firstOf=i=>i>=80?i-80:Math.floor(i/10);
const ready=(g,id)=>g.read('reason',id)===0;
const completed=g=>ids.slice(0,80).filter(id=>g.owns(id)).length;
const data=i=>'data-focus="node-'+i+'"'+val(i);
const branch=(g,i)=>ids.filter(id=>firstOf(id)===i);
const hasEffects=id=>[11,12,14,21,22,23,25,26,27,29].includes(id);

export class Shop{
  constructor(sheets){
    this.sheets=sheets;this.app=sheets.app;
    this.trade=0;this.id=0;this.pack=0;
  }
  initial(){
    const g=this.app.game;
    if(!g.owns(0)){this.trade=0;this.id=0;return;}
    if(this.id<80&&ready(g,this.id))return;
    const picked=this.suggest();
    this.trade=firstOf(picked);
    this.id=picked;
  }
  suggest(){
    const g=this.app.game;
    const list=ids.filter(i=>g.read('reason',i)===0&&i<80);
    const interests=this.app.planning()?[20,21,22,24,25,26,29,1,52,30,70,40]:[30,10,60,40,11,13,12,52,70,16,1,71];
    const cheapest=items=>items.sort((a,b)=>g.read('cost',a)-g.read('cost',b))[0];
    return interests.find(i=>list.includes(i))??list[0]??cheapest(ids.filter(i=>ready(g,i)))??
      cheapest(ids.filter(i=>g.read('reason',i)===4))??ids.find(i=>g.read('reason',i)===2)??this.id;
  }
  focus(id){
    this.trade=firstOf(id);this.id=id;
    this.sheets.render('node-'+id);
    this.scroll();
  }
  scroll(){
    const list=$('shopList'),active=list?.querySelector('[aria-pressed=true]');
    if(list&&active){
      if(active.offsetTop<list.scrollTop)list.scrollTop=active.offsetTop;
      if(active.offsetTop+active.offsetHeight>list.clientHeight+list.scrollTop)list.scrollTop=active.offsetTop+active.offsetHeight-list.clientHeight;
    }
    const nav=$('tradeTabs'),el=nav?.querySelector('[aria-pressed=true]');
    if(el&&nav.clientWidth<nav.scrollWidth)nav.scrollLeft=Math.max(0,el.offsetLeft-(nav.clientWidth-el.clientWidth)/2);
  }
  priceTag(){
    const g=this.app.game;
    return '<span class="wallet-tile" id="shopCash">'+price(fmt(g.state[K.CASH]))+'</span>';
  }
  shell(){
    const g=this.app.game;
    const done=ids.every(i=>g.read('reason',i)===1);
    return '<div class="shop-stats"><span><strong>'+completed(g)+'/80</strong> inventions</span>'+
      '<button data-action="suggest" id="suggest"'+dis(done)+'>'+icon('star',14)+(done?' All complete':' Suggest one')+'</button>'+
      '<button data-action="pack">'+icon('case',16)+' Bundles</button>'+
      '<button data-action="refund">'+icon('reset',16)+' Returns</button></div>'+
      '<div class="catalogue"><div class="tabs trade-tabs" id="tradeTabs" aria-label="Workshop branches">'+this.tabs()+'</div>'+
      '<div class="shop-list" id="shopList" aria-label="Inventions">'+this.list()+'</div>'+
      '<div id="offer" class="offer" aria-live="polite">'+this.offer()+'</div></div>';
  }
  tabs(){
    const g=this.app.game;
    return trades.map(([name,ic],n)=>{
      const any=branch(g,n).some(i=>ready(g,i));
      return tab('trade',n,icon(ic,20)+name+'<i class="trade-light'+(any?' on':'')+'"></i>',this.trade===n,' data-focus="trade-'+n+'"');
    }).join('');
  }
  list(){
    const g=this.app.game;
    return branch(g,this.trade).map(id=>{
      const how=g.read('reason',id),level=g.read('level',id);
      const flag=how===1?'done':how===0?'can':how===4?'save':'later';
      const status=how===1?icon('check',17):how===2?'Act '+roles[g.read('tier',id)].act:
        how===3?icon('lock',14):small(g.read('cost',id));
      return '<button data-action="inspect" '+data(id)+sel(id===this.id)+' class="stock '+flag+'"><span class="line-no">'+
        (id>=80?'∞':String(id%10+1).padStart(2,'0'))+'</span><span>'+stock[id][0]+(id>=80?' · '+level:'')+'</span><b>'+status+'</b></button>';
    }).join('');
  }
  preview(id){
    const g=this.app.game;
    if(![0,4].includes(g.read('reason',id))||this.app.running())return '';
    const diff=g.tryOut(sim=>{
      const rows=[];
      const check=()=>{
        const arr=[sim.read('auto'),sim.read('tour'),sim.read('window'),sim.read('capacity'),sim.read('cap')];
        arr.push(sim.quote(),sim.quote(K.LIVE));
        return arr;
      };
      sim.send('plan',1);
      if(!sim.read('count')){
        sim.marks().forEach((a,j)=>{if(a)sim.send('note',j,a);});
      }
      const before=check();
      sim.trial(id);
      const style=kit(id);
      if(style)sim.send('look',style[0],style[1]);
      const after=check();
      before.forEach((n,i)=>{
        if(after[i]!==n)rows.push(detail(['Next auto','Tour / 10s','On time ± ms','Cue limit','Away (hours)','Planned fee','Perfect live'][i],
          fmt(i===4?n/3600:n)+' → '+fmt(i===4?after[i]/3600:after[i])));
      });
      return rows.join('');
    });
    if(diff)return '<div class="quote">'+diff+'</div>';
    if(hasEffects(id))return '<small class="usage">'+(id>=21&&id!==29?'Find it in Plan → Edit tools.':id===29?'Enable it in Company.':'Use it from the cue desk.')+'</small>';
    return '';
  }
  offer(){
    const g=this.app.game,id=this.id,s=g.state;
    const tier=g.read('tier',id),priceNow=g.read('cost',id),how=g.read('reason',id);
    this.availability=how;
    this.wind=s[K.WINDS];
    const present=how===1,starter=id===0;
    const [name,effect]=stock[id], [trade,ic]=trades[this.trade];
    const prior=g.read('needs',id),kitFor=kit(id);
    let hint='',label=price(fmt(priceNow))+' Buy';
    if(this.app.running())hint='Finish the current take to shop.';
    else if(how===1){hint='Installed';label=icon('check')+' Installed';}
    else if(how===2)hint='Opens in Act '+roles[tier].act+(prior>=0&&!g.owns(prior)?' with '+stock[prior][0]+'.':'.');
    else if(how===3)hint='First buy '+stock[prior][0]+'.';
    else if(how===4)hint='Earn '+fmt(priceNow-s[K.CASH])+' more applause.';
    else if(id>=80)hint='Rank '+s[K.OWN+id]+' of 20';
    else hint=starter?'Your first automatic player.':(kitFor?'Equip after buying.':'Applies immediately.');
    if(how===0&&starter)label='Wind up Bobbin '+price(fmt(priceNow));
    let action=btn('buy',label,'buy',val(id)+dis(how!==0||this.app.running())+' data-focus="buy"');
    if(present&&kitFor){
      const on=g.state[kitFor[0]]===kitFor[1];
      action=btn('wear',on?icon('check')+' Equipped':kitFor[2],'buy',val(id)+dis(on||this.app.running()));
    }else if(how===3){
      action=btn('inspect','See '+stock[prior][0]+' '+icon('next',17),'plain',val(prior));
    }else if(present){
      const next=branch(g,this.trade).find(i=>ready(g,i));
      action=next!=null?btn('inspect','Next available '+icon('next',17),'plain',val(next)):
        ids.every(i=>g.read('reason',i)===1)?btn('close','Back to stage','plain'):btn('suggest','Suggest one '+icon('next',17),'plain');
    }
    return '<div class="offer-detail"><span class="seal">'+icon(ic,36)+'</span><div class="kicker">'+trade+' · '+(id>=80?'Repeatable':'Act '+roles[tier].act)+'</div>'+
      '<h3>'+name+'</h3><p>'+effect+'</p>'+this.preview(id)+'</div><div class="offer-foot"><p'+(how===4?' aria-live="off"':'')+'>'+hint+'</p>'+action+'</div>';
  }
  bundle(){
    const g=this.app.game;
    const refill=this.pack===3;
    const plan=g.tryOut(sim=>{
      const order=packages[this.pack][2];
      const selected=[],lines=new Map();
      let total=0;
      const add=i=>{
        const cost=sim.read('cost',i);
        if(sim.send('buy',i)){
          selected.push(i); total+=cost;
          const line=lines.get(i)??{id:i,n:0,amount:0};
          line.amount+=cost;
          line.n++;
          lines.set(i,line);
        }
      };
      if(refill&&!this.app.running()){
        // Keep the quote stable until the player explicitly requests another.
        // Even with a full box office this stops at eight lots of twenty.
        for(let j=0;j<160;j++){
          const next=order.filter(i=>ready(sim,i)).sort((a,b)=>sim.read('cost',a)-sim.read('cost',b))[0];
          if(next===undefined)break;
          add(next);
        }
      }else if(!refill)for(const i of [0,...order]){
        add(i);
        if(selected.length>=5)break;
      }
      return {selected,total,lines:[...lines.values()]};
    });
    this.bag=plan;
    return '<p class="lede">'+(refill?'Buy the cheapest open ranks first, up to your current balance. The list below is your whole order.':
      'Up to five available inventions for one style. You pay the listed prices. Clothes and gels wait in Company.')+'</p>'+
      '<div class="tabs wrap">'+packages.map(([name],n)=>tab('bundle',n,name,this.pack===n,dis(n===3&&g.state[K.ACT]<1))).join('')+'</div>'+
      '<h3>'+packages[this.pack][1]+'</h3>'+
      (plan.selected.length?'<div class="bundle-list">'+plan.lines.map(({id,n,amount})=>'<div><h4><span>'+stock[id][0]+(refill?' × '+n:'')+'</span><b>'+price(fmt(amount))+'</b></h4><p>'+stock[id][1]+'</p></div>').join('')+'</div>':
        '<p>Nothing in this bundle is ready to buy right now.</p>')+
      foot(btn('back','Back to workshop','plain'),btn('purchase-pack',(refill?'Buy '+plan.selected.length+(plan.selected.length===1?' rank ':' ranks '):'Buy bundle ')+price(fmt(plan.total)),'',dis(!plan.selected.length||this.app.running())));
  }
  returns(){
    const g=this.app.game;
    const amount=g.tryOut(sim=>sim.send('refund'));
    return '<p>Return every invention and rank except the Brass Key for <b>'+fmt(amount)+' applause</b>. All recorded performances, acts and tour companies stay. This clears the pencil strip, equipment and automation settings.</p>'+
      '<p>Try another trade. Every returned invention can be bought back at its original price.</p>'+
      foot(btn('back','Keep my kit','plain'),btn('return-all','Refund '+fmt(amount),'',dis(!amount||this.app.running())));
  }
  poll(){
    const g=this.app.game, cash=g.state[K.CASH];
    if(cash===this.cash)return;
    this.cash=cash;
    const badge=$('shopCash');
    if(badge)badge.innerHTML=price(fmt(cash));
    const list=$('shopList');
    if(!list)return;
    list.querySelectorAll('[data-action=inspect]').forEach(el=>{
      const id=+el.dataset.value;
      if(g.read('reason',id)<=3&&!ready(g,id))return;
      el.classList.toggle('can',ready(g,id));el.classList.toggle('save',!ready(g,id));
    });
    $('tradeTabs').querySelectorAll('.trade-light').forEach((el,n)=>{
      el.classList.toggle('on',branch(g,n).some(i=>ready(g,i)));
    });
    const what=$('offer');
    // Preserve the button under a finger or a focus ring as touring income
    // ticks in. Only rebuild the offer when it becomes available.
    const how=g.read('reason',this.id);
    if(how!==this.availability)what.innerHTML=this.offer();
    else if(how===4&&!this.app.running())
      what.querySelector('.offer-foot p').textContent='Earn '+fmt(g.read('cost',this.id)-cash)+' more applause.';
    if(this.wind!==g.state[K.WINDS]){
      this.wind=g.state[K.WINDS];
      const quote=what.querySelector('.quote');
      if(quote)quote.outerHTML=this.preview(this.id);
    }
  }
  handle(name,el){
    const g=this.app.game, val=Number(el?.dataset.value);
    if(name==='inspect'){this.focus(val);return true;}
    if(name==='trade'){
      this.trade=val;
      const options=branch(g,this.trade);
      this.id=options.find(i=>ready(g,i))??options.find(i=>g.read('reason',i)!==1)??options[0];
      this.sheets.render('trade-'+val);this.scroll();return true;
    }
    if(name==='suggest'){this.focus(this.suggest());return true;}
    if(name==='buy'&&g.send('buy',val)){
      this.app.audio.fx(val===0?'wind':'coins',.54);
      this.app.toast(stock[val][0]+' installed.');
      if(val===0&&this.app.prefs.autoVoice)this.app.audio.say('pip1',true);
      this.app.save();this.app.paint();
      if(val===0)this.sheets.open('windup',true);
      else{
        this.sheets.render('node-'+val);
        this.scroll();
      }
      return true;
    }
    if(name==='wear'){
      const [slot,v]=kit(val);
      if(g.send('look',slot,v)){
        this.app.save();this.app.paint();
        this.app.toast('Now using '+(slot===K.COAT?stock[val][0]:slot===K.MOOD?moods[v]:springs[v]));
        this.app.audio.fx('switch',.5);this.sheets.render('node-'+val);
      }
      return true;
    }
    if(name==='bundle'){this.pack=val;this.sheets.render();return true;}
    if(name==='pack'){
      this.pack=completed(g)===80?3:0;
      this.sheets.open('pack');return true;
    }
    if(name==='purchase-pack'&&this.bag){
      const first=!g.owns(0);
      let n=0;
      for(const i of this.bag.selected) n+=g.send('buy',i);
      this.app.save();this.app.audio.fx('coins',.66);
      this.sheets.back();
      if(first&&g.owns(0)){
        this.sheets.open('windup',true);
        if(this.app.prefs.autoVoice)this.app.audio.say('pip1',true);
      }else this.app.toast(n+(this.pack===3?(n===1?' rank':' ranks'):(n===1?' invention':' inventions'))+' installed.');
      return true;
    }
    if(name==='return-all'){
      const amount=g.send('refund');
      this.app.audio.fx('wind',.56,.78);
      this.app.save();this.sheets.back();
      this.app.toast('Refunded '+fmt(amount)+' applause.');return true;
    }
    return false;
  }
}
