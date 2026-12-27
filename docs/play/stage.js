import { puppet, ellipse, poly, seg, star, pin } from './puppets.js';
import { K } from './layout.js';

const { PI, cos, sin, abs, max, min, exp }=Math;
const TAU=2*PI;
const clamp=(t,a=0,b=1)=>max(a,min(b,t));
const ease=t=>1-(1-clamp(t))**3;
const bell=(t,d)=>sin(PI*clamp(t/d));
const impulse=(t,d=.8)=>t<0||t>d?0:ease(t/(d*.32))*(1-ease((t-d*.57)/(.43*d)));
const GOLD='#ffc25c', LEMON='#fff4c5', WOOD='#411620';
const COLORS=[GOLD,'#fc717c','#62ccc7','#e9aeec','#eee1a4','#f6d696'];
const PALETTE=['#ffd077','#ff7898','#79cbff','#80f9c4','#c697ff'];
const PROP=[[67,11,386,460],[514,65,507,365],[1064,25,422,420],[105,493,290,519],[543,524,448,448],[1060,538,443,437]];
const OPENING=['midnight','properties','wings','cast'];
const LATER=['scenes','morning','matinee'];
const rgb=(h,a)=>'rgba('+parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16)+','+a+')';
function rng(seed){let k=seed;return ()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);}
const R=rng(302585);
function grad(c,x,y,a,b,stops){
  const g=c.createLinearGradient(x,y,a,b);
  for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);
  return g;
}
function halo(c,x,y,rx,ry,h,a=.7){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const p=c.createRadialGradient(0,0,0,0,0,1);
  p.addColorStop(0,rgb(h,a));p.addColorStop(.42,rgb(h,a*.44));p.addColorStop(1,rgb(h,0));
  c.fillStyle=p;c.fillRect(-1,-1,2,2);c.restore();
}
function prop(c,atlas,i,x,y,w,theta=0,ratio=1){
  const [sx,sy,sw,sh]=PROP[i];
  const h=w*sh/sw;
  c.save();c.translate(x,y);c.rotate(theta);c.scale(ratio,1);
  c.drawImage(atlas,sx,sy,sw,sh,-w/2,-h/2,w,h);
  c.restore();
}
function cord(c,x,y,endX,endY,thick=1.7){
  seg(c,x+1.2,y,endX+1.2,endY,'#110f1c88',thick+1);
  seg(c,x,y,endX,endY,'#c99651',thick);
  seg(c,x-.8,y,endX-.8,endY,'#ffe2a0',thick*.32);
}
function honours(c,w,t,mask){
  const ribbon=['#964135','#253985','#481d41','#356863','#155077','#891f36'];
  // Six drop pendants hang from the valance. Only the earned ones appear.
  for(let i=0;i<6;i++){
    if(!(mask&(1<<i)))continue;
    const k=i%3,x=w*(i<3?.25+.073*k:.75-.073*(2-k)),h=k===1?53:38;
    c.save();c.translate(x,0);c.rotate(.048*sin(t*1.67+i*.57));
    poly(c,[-10,-6,10,-6,10,h,0,h+9,-10,h],ribbon[i],'#d7a65b',2);
    seg(c,-6,0,-6,h,'#e1bc78',1);
    seg(c,6,0,6,h,'#e1bc78',1);
    ellipse(c,0,h,18,18,'#462423','#e5a452',3);
    ellipse(c,0,h,15,15,ribbon[i],'#ffedb3',1.25);
    star(c,0,h,14,'#ffbe49');
    star(c,0,h-2,10,'#fff3ad');
    c.restore();
  }
  if(mask!==63)return;
  c.save();c.translate(w*.5,20);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let j=0;j<3;j++){
      const a=83-j*13,b=-10+j*15;
      poly(c,[16,3+j*6,43,b+4,a,b-8,a-14,b+8,38,b+15,17,10+j*5],'#e6a050','#6d3724',2);
      seg(c,24,7+j*6,a-8,b-1,'#ffe391',2.8);
    }
    c.restore();
  }
  ellipse(c,0,2,32,32,'#763523','#52233a',2);
  ellipse(c,0,0,30,30,'#b8722f','#ffe5a3',3);
  ellipse(c,0,0,24,24,'#6e1731','#3b1424',2);
  c.fillStyle='#ffe39a';c.textAlign='center';c.font='italic 760 34px Fraunces,serif';c.fillText('E',-1,11);
  star(c,0,34,7,'#ffe89b',4);c.restore();
}
function beam(c,x,y,u,v,w,color,a){
  const cone=grad(c,x,y,u,v,[rgb(color,a*.77),rgb(color,a*.49),rgb(color,a*.21)]);
  poly(c,[x-6,y,x+6,y,u+w,v,u-w,v],cone);
  poly(c,[x-2,y,x+2,y,u+w*.69,v,u-w*.93,v],rgb(color,a*.074));
  halo(c,u,v,w*1.45,32,color,.46);
}
function rose(c,x,y,r,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r/16,r/16);
  seg(c,-1,-3,6,34,'#407944',3.6);
  poly(c,[4,25,-11,15,-10,23,0,27],'#5b943e',GOLD);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    ellipse(c,cos(a)*8,sin(a)*6,8,8,i%2?'#e7343b':'#af112f','#741029');
  }
  ellipse(c,0,-2,9,8,'#fd5a53','#7b1122',2);
  ellipse(c,-1,0,5,4,'#a10c27','#f79568',1.5);c.restore();
}
function bolt(c,x,y,w,h,color){
  poly(c,[x+w*.1,y,x+w*.44,y+8,x+w*.02,y+h*.34,x+w*.36,y+h*.32,x-w*.36,y+h,x-w*.05,y+h*.52,x-w*.52,y+h*.54],color,'#ec9742',2);
}
// A folded peel follows through after the Baron's shoe leaves the boards.
function peel(c,x,y,a,still){
  const flight=still?0:bell(a-.18,1.04);
  c.save();c.translate(x+86*flight,y-68*flight);c.rotate(still?0:2*PI*ease((a-.18)/1.06));
  c.globalAlpha=impulse(a,1.58);
  poly(c,[-5,-3,-6,-23,-12,-36,-5,-39,3,-24,4,-4,15,-4,36,-15,29,-2,11,4,-4,2,-22,5,-37,-3,-39,-11,-16,-3],'#ffdb40','#7a4725',2.2);
  poly(c,[-4,-4,2,-7,9,1,17,13,29,17,12,19,5,13],'#ffe687','#7a4725',1.8);
  seg(c,-11,-38,-6,-40,'#66371e',5);
  c.restore();
}
function gear(c,x,y,r,t){
  c.save();c.translate(x,y);c.rotate(t);
  const p=[];
  for(let i=0;i<56;i++){
    const a=i/56*TAU,l=r*(i%4<2?1:.87);
    p.push(cos(a)*l,sin(a)*l);
  }
  poly(c,p,'#573047','#dea258',2.5);
  ellipse(c,0,0,r*.83,r*.83,'#21172c','#b67542',3);
  for(let k=0;k<8;k++){
    c.rotate(TAU/8);
    seg(c,0,r*.1,0,r*.81,'#9c6846',r*.115);seg(c,2,r*.1,2,r*.81,'#e3ab6b',1.8);
  }
  pin(c,0,0,r*.25);c.restore();
}
function paperBoat(c,x,y,roll){
  c.save();c.translate(x,y);c.rotate(roll);
  poly(c,[-75,-23,55,8,73,-20,45,16,-46,16],'#b47041','#37172c',2);
  poly(c,[-75,-23,-17,-7,30,14,-52,16],'#f2c48a','#5a2634');
  poly(c,[-42,5,-6,-45,33,3],'#ffe7ac','#531930');
  poly(c,[-48,14,73,-20,50,17],'#fcda92','#67221e');
  seg(c,-48,14,70,-20,'#fff4d3',2);c.restore();
}
function feather(c,x,y,t){
  c.save();c.translate(x,y);c.rotate(t);
  c.beginPath();c.moveTo(0,13);c.quadraticCurveTo(-16,-2,3,-15);c.quadraticCurveTo(10,6,0,13);
  c.fillStyle='#fff5cc';c.fill();seg(c,-2,18,3,-11,'#c17540',1);c.restore();
}
function board(c,w,y,h){
  const random=rng(77);
  c.fillStyle=grad(c,0,y,0,h,['#2f1727','#7b3726','#984c29','#63271e','#36131a']);
  c.fillRect(0,y,w,h-y);
  c.save();
  for(let j=-13;j<14;j++){
    const back=w*(.5+j/22), front=w*(.5+j/14.7);
    const x0=back-w/22, x1=front-w/14.7;
    poly(c,[x0,y,back,y,front,h-17,x1,h-17],`rgba(255,179,77,${.11*random()})`);
    seg(c,back,y,front,h-17,'#340e16',1.8);seg(c,back+1.8,y,front+1.8,h-17,'#fdac6360',1.3);
    for(let l=0;l<54;l++){
      const a=random(),b=random(),k=x0+(back-x0)*a,m=x1+(front-x1)*a;
      const cy=y+(h-y-17)*b,cx=k+(m-k)*b;
      c.globalAlpha=.16+random()*.23;
      seg(c,cx,cy,cx+(m-k)*.23+random()*1.2,cy+(h-y-17)*.23,random()>.38?'#2b1120':'#ffbd66',random()*1.2);
    }
    c.globalAlpha=1;
  }
  c.restore();
  seg(c,0,y,w,y,'#281424',3.5);
  c.fillStyle=grad(c,0,h-18,0,h,['#240f18','#6e301a','#2b0d17','#110d19']);
  c.fillRect(0,h-18,w,18);seg(c,0,h-18,w,h-18,'#df9048',2);
}
function lamp(c,x,y,r,t,h,bright){
  c.save();c.translate(x,y);
  const gold=grad(c,-r,0,r,0,['#542418','#b05524','#ffd380','#85391b','#34141d']);
  c.beginPath();c.arc(0,0,r,PI,TAU);c.closePath();
  c.fillStyle=gold;c.fill();c.lineWidth=2;c.strokeStyle='#381419';c.stroke();
  for(let i=0;i<6;i++){
    const a=-PI*(i+1)/7;
    seg(c,0,-2,cos(a)*(r-1),sin(a)*(r-1),'#541f14',1.5);
  }
  const k=bright?.87: .59;
  halo(c,0,-7,r*2.5,r*2.65,h,k);
  ellipse(c,0,-7,r*.39,r*.42,bright?'#fffbe0':'#ffe19a','#ffbd5b',1.7);
  c.fillStyle='#1e0c16'; c.fillRect(-r-3,-2,r*2+6,7);seg(c,-r,-.6,r,-.6,'#bb6033',2);
  c.restore();
}
function chandelier(c,x,y,t){
  cord(c,x,-10,x,y);
  c.save();c.translate(x,y);c.rotate(.055*sin(t));
  pin(c,0,0,9);
  for(let i=-3;i<=3;i++){
    const d=53-abs(i)*12;
    seg(c,0,0,i*20,15,'#dc9b4f',3);
    seg(c,i*20,15,i*20,d+15,GOLD,2);
    for(let j=0;j<3;j++)ellipse(c,i*20,d*j/3+15,2.6,3.4,'#fff2be');
    star(c,i*20,d+15,9,'#ffffe8',4,.37);
    halo(c,i*20,d+15,24,27,'#ffe19b',.8);
  }
  c.restore();
}
function trap(c,x,y,amount,width){
  c.save();c.translate(x,y);
  const w=width/2;
  poly(c,[-w,-9,w,-9,w+16,14,-w-16,14],amount>0?'#100d1a':'#54241b','#2a0f15',3);
  if(amount<.98){
    const l=(w+7)*(1-amount);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      poly(c,[w,-9,w-l,-9-27*amount,w+16-l,14-27*amount,w+16,14],'#783820','#c16a38',1);
      seg(c,w+3,-4,w+8,5,'#c7904a',6);
      c.restore();
    }
  }
  seg(c,-w-16,15,w+16,15,'#ffcc83',1.2);
  c.restore();
}
function standShadow(c,x,y,scale,hop){
  const width=100*scale*(1-clamp(hop/500,0,.4));
  halo(c,x,y+1,width,12,'#1d0a15',.94);
  c.save();c.translate(x,y);c.transform(1,0,-.83,1,0,0);
  halo(c,-12,9,width*.6,19,'#26101c',.6);c.restore();
}
function poster(c,x,y,hue){
  c.save();c.translate(x,y);
  poly(c,[-21,-38,21,-38,21,41,1,32,-21,41],hue,GOLD,2);
  star(c,0,-3,17,'#ffc878',6,.39);c.restore();
}
// Hands are separately pivoted around the pin in the illustrated clock face.
function theatreClock(c,atlas,x,y,diameter,tick,t){
  c.save();c.translate(x,y);c.rotate(.029*sin(t*1.1));
  const k=diameter/590;
  c.scale(k,k);
  c.drawImage(atlas,635,5,605,588,-300,-294,605,588);
  for(let n=0;n<2;n++){
    c.save();c.rotate(n?tick*PI/30:PI*(-1/6+tick/360));
    const l=n?119:82;
    poly(c,[-4,21,-5,-l+24,-12,-l+28,0,-l,12,-l+28,5,-l+24,4,21],n?'#8e2131':'#24162d','#301123',3);
    c.restore();
  }
  pin(c,0,0,12);c.restore();
}
function flyRail(c,w,morning,t,variant,still){
  if(t<=0)return;
  const f=still?1:ease(t/1.4);
  const a=w/2;
  const reach=a*f;
  // The night flats fly apart. A pair of gold-painted battens, their inner
  // bevels and their cast shadows move with the opening.
  c.save();c.beginPath();
  c.rect(a-reach,0,2*reach,455);c.clip();
  c.drawImage(morning,0,variant===2?630:0,1254,621,0,0,w,457);
  const tint=variant===3?'#ffe5a3':variant===2?'#aaccff':'#ffb695';
  halo(c,a,260,reach,230,tint,.31);
  if(!still){
    c.save();c.translate(a,278);c.rotate(t*.055);
    for(let i=0;i<16;i++){
      c.rotate(PI*.125);
      poly(c,[0,0,-146,-w*.85,118,-w*.85],rgb(tint,.16));
    }
    c.restore();
  }
  if(f<1)for(const sign of [-1,1]){
    const x=a+sign*reach;
    c.save();c.translate(x,0);c.scale(-sign,1);
    const shadow=grad(c,0,0,38,0,['#32172d7b','#32172d00']);
    c.fillStyle=shadow;c.fillRect(0,0,38,456);
    seg(c,1,0,1,456,'#4d2434',9);seg(c,3,0,3,456,'#e5a656',3);
    for(let y=22;y<455;y+=62)pin(c,5,y,5);
    c.restore();
  }
  c.restore();
}
function packImg(name,priority){
  const img=new Image();img.decoding='async';img.fetchPriority=priority;
  img.src=new URL('../art/'+name+'.webp',import.meta.url);
  return img;
}

export class Theatre {
  constructor(canvas,game,prefs){
    this.canvas=canvas;
    this.c=canvas.getContext('2d',{alpha:false});
    this.game=game;
    this.prefs=prefs;
    this.images={};this.t=0;
    this.bursts=[];this.labels=[];
    this.hits=new Float64Array(24).fill(-100);
    this.tricks=new Float64Array(12).fill(-100);
    this.standing=-100;this.gilt=-100;this.ovation=-100;this.raise=-100;this.rose=-100;
    this.dust=Array.from({length:88},()=>[R(),R(),R(),R()]);
    this.stageW=1440;this.stageH=570;
    this.lastAct=-1;
    this.cache=document.createElement('canvas');
    this.needCache=true;
    this.resizeObserver=new ResizeObserver(()=>{this.resize();this.paint();});
    this.resizeObserver.observe(canvas);
  }
  async load(keys,priority){
    await Promise.all(keys.map(async k=>{
      if(this.images[k])return;
      const image=packImg(k,priority);await image.decode();this.images[k]=image;
    }));
  }
  async prepare(){
    // A fresh score only needs the first four plates. Bring in the other
    // three at low priority after the first playable frame. A returning
    // player in a later act gets the complete set up front.
    const opening=this.game.state[K.ACT]===0;
    await this.load(opening?OPENING:[...OPENING,...LATER],'auto');
    this.loaded=true;this.resize();
    if(opening)setTimeout(()=>this.bringInSets(),3300);
  }
  bringInSets(){
    if(this.loadingSets||LATER.every(k=>this.images[k]))return;
    this.loadingSets=true;
    this.load(LATER,'low').then(()=>{
      this.loadingSets=false;this.needCache=true;this.paint();
    },()=>{
      this.setError=true;
      setTimeout(()=>{this.loadingSets=false;},10000);
    });
  }
  resize(){
    const css=this.canvas.getBoundingClientRect();
    if(!css.width||!css.height)return;
    const ratio=min(devicePixelRatio||1,this.prefs.economy?1:2,(this.prefs.economy?1150:2400)/css.width);
    const a=Math.round(css.width*ratio),b=Math.round(css.height*ratio);
    if(this.canvas.width!==a||this.canvas.height!==b){
      this.canvas.width=a;this.canvas.height=b;
      this.stageW=clamp(570*a/b,760,2110);
      this.needCache=true;
    }
  }
  time(r,a){return this.t-this.hits[4*r+a];}
  trick(i){return this.t-this.tricks[i];}
  showChanged(){
    this.hits.fill(-100);this.tricks.fill(-100);
    this.bursts.length=0;this.labels.length=0;
    this.standing=-100;this.gilt=-100;this.ovation=-100;this.raise=this.t;
    this.needCache=true;
  }
  spray(x,y,n,type='star',tone=0,energy=1){
    if(this.prefs.reduce)return;
    const cap=this.prefs.economy?52:190;
    for(let i=0;i<n&&this.bursts.length<cap;i++){
      const a=R()*2.9+.12, v=(95+R()*235)*energy;
      this.bursts.push({x,y,vx:cos(a)*v,vy:-sin(a)*v,t:this.t,spin:R()*12-6,d:.88+R()*1.15,type,
        w:5+R()*9,hue:tone||COLORS[Math.floor(R()*COLORS.length)]});
    }
  }
  label(x,y,text,hue=LEMON){
    this.labels.push({x,y,text,hue,t:this.t});
  }
  place(id,act){
    const layout=[
      [.59],[.44,.66],[.31,.74,.52],[.245,.76,.41,.59],
      [.19,.81,.34,.66,.50],[.19,.81,.34,.66,.50],
    ];
    return this.stageW*(layout[min(5,act)]?.[id]??.5);
  }
  get setting(){
    const s=this.game.state;
    const replay=s[K.RUN]===K.REPLAY?K.ARCHIVE_STYLE:s[K.RUN]===K.GALLERY?K.TAPE_STYLE:0;
    const role=replay?s[replay+2]:s[K.ROLE];
    const act=this.game.read('backdrop');
    return {role,act,coat:replay?s[replay+1]:s[K.COAT],mood:replay?s[replay]:s[K.MOOD]};
  }
  cue(r,a,fx=0,primary=true,indicator=''){
    const {act}=this.setting;
    this.hits[r*4+a]=this.t;
    const w=this.stageW, x=this.place(r,act);
    const where=r===0&&a===1?w*(act?.285:.35):x;
    if(primary){
      this.spray(where,r===0&&a===1?276:373,10,'star',a===2?'#f2a964':GOLD,.8);
      if(indicator){
        const offset=(act===2||act===5)&&abs(x-w*.5)<w*.1;
        this.label(offset?w*.405:x,offset?178:act>=3?192:135,indicator);
      }
    }
    for(let i=0;i<12;i++)if((fx>>i)&1 && this.trick(i)>.12){
      this.tricks[i]=this.t;
      if(i===1)this.spray(this.place(0,act),453,27,'feather',0,1.35);
      if(i===9)this.spray(w*.5,486,40,'rose',0,1.7);
      if(i===3||i===7)this.spray(where,436,17,'star','#fde8a1',1.45);
    }
    if(r===5&&a===2){
      for(let n=0;n<4;n++)this.spray(this.place(n,act),390,11,'star',0,1.14);
    }
    if(r===3&&a===3)this.spray(x,431,9,'star','#5bd4bd');
  }
  celebrate(great){
    this.ovation=this.t;
    this.spray(this.stageW*.28,470,great?36:14,'paper',0,1.6);
    this.spray(this.stageW*.72,470,great?36:14,'paper',0,1.6);
  }
  notes(){
    this.spray(this.stageW*.5,360,24,'note','#fff4c4',1.44);
  }
  gold(){
    this.gilt=this.t;
    this.spray(this.stageW*.5,342,33,'star','#ffd27e',1.6);
  }
  caught(){
    this.rose=this.t;
    this.spray(this.stageW*.5,297,15,'rose',0,.82);
  }
  plate(act){
    this.needCache=false;
    const W=this.stageW, H=570, fy=456;
    const {midnight,scenes,morning}=this.images;
    const plate=this.cache;plate.width=this.canvas.width;plate.height=this.canvas.height;
    const c=plate.getContext('2d',{alpha:false});
    c.setTransform(plate.width/W,0,0,plate.height/H,0,0);
    c.fillStyle='#171124';c.fillRect(0,0,W,H);
    if(act===0||act===5)c.drawImage(midnight,0,0,W,fy+4);
    else{
      const a=act%2===0;
      c.drawImage(act<3?scenes:morning,0,a?630:0,1254,621,0,0,W,fy+4);
    }
    board(c,W,fy,H);
    const g=grad(c,0,0,0,140,['#09051bce','#1406224d','#110d2000']);
    c.fillStyle=g;c.fillRect(0,0,W,140);
    const v=grad(c,0,0,W,0,['#0a0616c8','#1b132615','#17102900','#130d2110','#0a0616c8']);
    c.fillStyle=v;c.fillRect(0,0,W,H);
    const random=rng(668);
    c.fillStyle='#ffdda423';
    for(let i=0;i<3300;i++)c.fillRect(random()*W,random()*H,1.35,.91);
    this.lastAct=act;
  }
  tick(dt){
    this.t+=min(dt,.15);
    this.paint();
  }
  paint(){
    if(!this.loaded||!this.canvas.width||!this.canvas.height)return;
    const c=this.c,w=this.stageW,h=570;
    const g=this.game,s=g.state,t=this.t,{act,role,coat,mood}=this.setting;
    if(act>0&&!LATER.every(k=>this.images[k])){
      // A late-game file may have just been imported on a slow connection.
      this.bringInSets();
      c.save();c.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
      c.fillStyle='#1a0e1b';c.fillRect(0,0,w,h);
      c.fillStyle=GOLD;c.textAlign='center';c.font='bold 38px serif';
      c.fillText(this.setError?'Reconnecting to the wings…':'Raising the scenery…',w/2,h/2,w*.9);
      c.restore();return;
    }
    const {properties:props,cast,wings,matinee}=this.images;
    const calm=this.prefs.calm,still=this.prefs.reduce;
    const anim=still?1:t;
    const own=n=>g.read('decor',n);
    if(this.needCache||act!==this.lastAct)this.plate(act);
    c.setTransform(1,0,0,1,0,0);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.drawImage(this.cache,0,0);
    c.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
    c.lineCap='round'; c.lineJoin='round';
    const crowd=act>=3;
    const fy=485;
    const curtain=impulse(t-this.ovation,1.22);
    const free=impulse(this.time(5,2),3.5);
    const together=impulse(this.time(5,3),2.65);
    const playerX=this.place(role<5?role:4,act);
    const coda=s[K.CODA]?s[K.ENDING]:0;
    const finale=act===5;
    const opening=this.time(5,2);
    const unfolded=finale&&(opening<9.5||coda===3||s[K.ACT]===5&&g.read('ready'));
    if(unfolded)flyRail(c,w,this.images.morning,opening,coda,still);
    if(this.gilt+1.75>t&&!calm){
      c.save();c.globalCompositeOperation='lighter';
      halo(c,w*.5,370,w*.64,315,'#ffb530',.35*impulse(t-this.gilt,1.75));
      c.restore();
    }
    const flash=impulse(this.time(4,2),3);
    const gel=coda===1?1:coda===2?2:coda===3?3:mood===4?[1,2,3][Math.floor(s[K.CLOCK]/3600)]||0:mood;
    const light=PALETTE[flash>.25?((gel+1)%4)||2:gel]||GOLD;
    if(act===2){
      gear(c,w*.13,420,83,anim*.21);gear(c,w*.855,474,110,-anim*.155);
    }
    if(own(71))for(const ax of [.135,.865])poster(c,w*ax,142,'#8b1932');
    c.save(); c.globalCompositeOperation='lighter';
    if(mood||flash>.1){
      c.fillStyle=grad(c,0,0,0,520,[rgb(light,.18),rgb(light,.052),rgb(light,.13)]);
      c.fillRect(0,0,w,h);
    }
    const sweep=impulse(this.time(4,3),2.75);
    const follow=act>=4||own(44);
    const spot=impulse(this.time(4,1),2.9);
    const target=playerX+sin(anim*1.52)*11;
    const lx=follow? w*.5+(still?0:(w*.32*sin(anim*2.8)*sweep))+(role<4?(target-w*.5)*(1-sweep):0):target;
    beam(c,w*(act===0?.71:.73),16,lx,fy+12,w*(crowd?.136:.166),light, .37+.3*spot);
    if(act>=1){
      beam(c,w*.235,26,w*.375,fy+14,w*.155,act===1?'#98dfff':'#ffd89e',.275+.14*together);
    }
    if(act>=4||own(44)){
      beam(c,w*.52,14,w*.62-w*.14*sin(anim*.83),fy+11,w*.142,light,.29);
    }
    if(own(40)||act===5)halo(c,w*.5,467,w*.5,171,light,.195);
    c.restore();
    if(act===2||finale) {
      const key=impulse(this.time(5,1),2);
      const clockY=act===2?121:114;
      const sw=act===2?128:139;
      const passed=finale&&this.time(5,3)<9.1;
      const turn=passed?ease(this.time(5,3)*3):(act===2?-impulse(this.time(2,2),1.55):0);
      halo(c,w*.5,clockY,118,115,light,.25+key*.46);
      cord(c,w*.5,-8,w*.5,clockY-41,1.85);
      theatreClock(c,matinee,w*.5,clockY+sin(anim*1.84)*4,sw+key*21,turn,anim);
      if(passed||key>.01){
        const glow=passed?impulse(this.time(5,3),1.66):key;
        for(let j=0;j<12;j++){
          const a=TAU*j/12+anim*.43;
          star(c,w*.5+cos(a)*(72+glow*21),clockY+sin(a)*(72+glow*21),glow*9,LEMON,4);
        }
      }
    }
    const left=w*.164,right=w*.838;
    for(const [x0,y0,sz,d] of [[left,191,52,0],[w*.225,118,37,1],[right,194,57,2],[w*.78,112,32,3]]){
      const x=x0+sin(anim*1.7+d)*9;
      const y=y0+sin(anim*1.35+d*1.9)*3;
      cord(c,x0,-4,x,y-8,1.55);
      prop(c,props,2,x,y,sz,.15*sin(anim*1.5+d));
    }
    const moonT=this.time(0,1);
    const pull=impulse(moonT,1.56);
    const moonX=w*(act===0?.336:act===1?.302:.32)+sin(anim*1.45)*8+(still?0:sin(moonT*4.2)*exp(-moonT*1.2)*32);
    const mSize=min(w*(act===0?.222:.149),act===0?235:155);
    const moonY=(act===0?247:160)+sin(anim*.93)*5+(still?0:-pull*(act===0?77:41)-sin(moonT*9.2)*exp(-moonT*2.6)*47);
    const hasMoon=moonT<10||s[K.QUALITY]>0;
    const moonGlow=impulse(this.trick(8),2.38);
    cord(c,w*(act?.32:.336),-17,moonX-mSize*.14,moonY-mSize*.46,2.85);
    if(own(38)||act===0)cord(c,w*(act?.35:.387),-16,moonX+mSize*.22,moonY-mSize*.51,1.7);
    c.save();
    c.globalCompositeOperation='lighter';
    halo(c,moonX,moonY,mSize*.84,mSize*.81,'#ffd77e', (hasMoon?.21:.1)+.33*pull+.25*moonGlow);
    if(moonGlow>.1){
      ellipse(c,moonX,moonY,mSize*.7,mSize*.7,null,rgb('#fff4ad',moonGlow),4);
      for(let i=0;i<15;i++)star(c,moonX+cos(i*TAU/15+anim)*mSize*.68,moonY+sin(i*TAU/15+anim)*mSize*.68,8*moonGlow,'#fff9bc',4);
    }
    c.restore();
    c.save();
    c.globalAlpha=hasMoon?1:.86;
    prop(c,props,0,moonX,moonY,mSize,.095*sin(anim*1.44)+.13*pull);
    c.restore();
    if(act>=1){
      const cloud=impulse(this.time(1,1),2.3);
      const x=w*(act>=2?.678:.551)+sin(anim*.74)*min(w*.016,19)-(act>=2?26:33)*cloud;
      const y=144+cos(anim*.93)*8+23*cloud;
      const u=min(w*(act>=2?.192:.237),272);
      cord(c,w*(act>=2?.676:.555),-3,x+25,y-21,2.9);
      prop(c,props,1,x,y,u,-.043*sin(anim*1.3));
      const rain=impulse(this.time(1,3),3);
      if(rain>.02){
        for(let i=0;i<(still?15:68);i++){
          const px=x+(this.dust[i][0]-.5)*u,py=y+31+((anim*1.7+this.dust[i][1])%1)*280;
          seg(c,px,py,px-4,py+14,rgb('#b7efff',rain*.94),2.1);
        }
      }
      const strike=impulse(this.time(1,2),calm?1.3:1.08);
      if(strike>.01){
        c.save();c.globalAlpha=strike;
        if(!calm)halo(c,x,290,135,196,'#fff5bf',.56);
        bolt(c,x,y+36,min(98,w*.096),204,'#ffdf55');
        if(own(43))bolt(c,x+u*.29,y+18,41,110,LEMON);
        c.restore();
      }
      const sheet=impulse(this.trick(10),1.67);
      if(sheet>.01){
        c.save();
        c.globalAlpha=sheet*(calm?.36:.78);
        if(!calm)halo(c,x,252,w*.21,223,'#b6e6ff',.56);
        for(const sign of [-1,1]){
          const a=x+sign*u*.35;
          poly(c,[a,y+40,a+sign*18,y+47,a+sign*30,y+114,a+sign*6,y+109,a+sign*55,y+218,a-sign*17,y+95,a+sign*10,y+99],
            '#fffbe6','#81bded',2);
        }
        c.restore();
      }
    }
    if(act>=3){
      const house=impulse(this.time(3,1),2.31),turn=impulse(this.time(3,2),1.65),kick=impulse(this.time(3,3),1.69);
      for(let j=0;j<3;j++){
        const p=(act>=4?[.117,.428,.877]:[.165,.50,.85])[j], k=j*1.9+anim*2.9;
        const x=w*p+sin(k)*(house*19+turn*27+6), y=410-36*(j%2)-abs(sin(k))*(turn*41+kick*69+9);
        const tilt=sin(k)*(.062+.24*turn)+kick*(j===0?-.2:.2);
        prop(c,props,3,x,y,(82+j*10)*clamp(w/1350,.55,1.06),tilt,j%2?-1:1);
        if(this.trick(7)<2.2)halo(c,x,y,68,94,'#ffdc68',impulse(this.trick(7),2.2)*.53);
      }
    }
    if(act>=4||own(44)){
      const angle=sin(anim*1.55)*.1+sweep*.42*sin(anim*2.8);
      cord(c,w*.7,0,w*.7,78,3);
      prop(c,props,4,w*.7,81,89,angle);
      halo(c,w*.7-6,85,40,39,light,.45+.38*spot);
    }
    this.drawTricks(c,w,t,anim,props);
    if(own(77)){
      if(!finale&&act!==2)chandelier(c,w*.505,42,anim*.82);
      else{
        c.save();c.translate(w*.605,3);c.scale(.67,.67);
        chandelier(c,0,42,anim*.82);c.restore();
      }
    }
    if(!still){
      c.save();c.globalCompositeOperation='lighter';
      for(let n=0;n<(this.prefs.economy?22:own(46)?88:50);n++){
        const [a,b,speed,l]=this.dust[n];
        const x=a*w+13*sin(t*speed*2), y=(b*520+t*(12+speed*17))%520;
        const r=.65+l*1.62;
        const opacity=(.6+.4*sin(t*1.7+l*17))*(own(46)?.69:.49);
        if(n%9===1)star(c,x,y,r*2.3,rgb('#ffd669',opacity),4,.21);
        else ellipse(c,x,y,r,r,rgb('#fff4c7',opacity));
      }
      c.restore();
    }
    const dropAge=this.time(0,2),door=impulse(dropAge,1.77);
    const trapX=this.place(0,act);
    const baronX=this.place(2,act);
    const z=clamp(w/(act>=4?1350:crowd?1250:act===2?1130:900),act>=4?.655:.71,1.16);
    trap(c,trapX,fy+1,door,133*z);
    if(this.trick(3)<1.6){
      const charge=impulse(this.trick(3),1.6);
      halo(c,trapX,fy,135,51,'#fff39d',charge*.72);
      c.save();c.globalAlpha=charge;
      for(const sign of [-1,1]){
        const edge=trapX+sign*58*z;
        poly(c,[edge,fy,edge+sign*51,fy-14,edge+sign*42,fy-6,edge+sign*116,fy-8,edge+sign*28,fy+4,edge+sign*34,fy-3],
          '#fffdd0','#fdbc53',1.6);
      }
      c.restore();
    }
    if(this.trick(4)<1.58)peel(c,baronX+21,fy,this.trick(4),still);
    const ids=Array.from({length:min(5,act+1)},(_,i)=>i);
    const active=role<5?role:4;
    ids.sort((a,b)=>(a===active)-(b===active));
    const spotlight=impulse(this.time(5,2),3.9);
    for(const id of ids){
      const age=[1,2,3].map(a=>this.time(id,a));
      const leading=id===active;
      const gather=finale?impulse(this.time(5,1),3.2):0;
      const baseX=this.place(id,act)+(2-[0,4,1,3,2][id])*(still?0:gather*12);
      const isPip=id===0,isBaron=id===2,isDance=id===3,isOdo=id===1,isLight=id===4;
      const entering=impulse(age[0],2);
      const middle=impulse(age[1],1.15);
      const ending=impulse(age[2],1.83);
      const bow=clamp((isPip?ending:0)+.67*curtain+together*.92+(finale?gather*.25:0));
      const surprise=isPip&&dropAge<2.1;
      const vanish=surprise?impulse(dropAge,1.45):0;
      const spring=surprise?bell(dropAge-1.02,1):0;
      const mirror=impulse(this.trick(5),2);
      const shock=isBaron?bell(this.trick(4),1.47):0;
      const kick=isDance?ending:0;
      const flip=isDance&&age[1]<1.45&&!still&&cos(age[1]*6.9)<-.04?-1:1;
      const sway=still?0:isBaron?entering*34-shock*min(86,w*.063):isDance?sin(t*6)*middle*26:isOdo?sin(t*10)*middle*8:isLight?sin(t*5)*ending*19:-pull*19;
      const x=baseX+sway;
      const y=fy+(leading?9:id%2?0:-8);
      const sc=z*(act>=4?.78:crowd?.86:act===0?1.12:.98)*(leading?1.09:finale?.99:.88);
      let hop=sin(anim*2.66+id*.71)*2+2;
      if(isPip)hop+=pull*16-vanish*310+spring*(this.trick(0)<2.1?139:69);
      if(isOdo)hop+=middle*24+entering*8;
      if(isBaron)hop+=entering*22+middle*16+shock*113;
      if(isLight)hop+=entering*44+12*middle+ending*18;
      if(isDance)hop+=kick*73+middle*abs(sin(anim*6.4))*39;
      hop+=free*(19+22*(id%2));
      if(still)hop=surprise?-vanish*112:hop*.12;
      const opts={
        hop,bow, pull:isPip?pull:isOdo?middle:0, reach:isOdo?entering:isDance?kick:isBaron?middle:isLight?clamp(.31+entering+middle*.59):.1,
        haul:isPip&&act===0,grip:clamp(1-max(bow*1.35,door*2,spring*1.1)),
        spin:isDance?middle:0,lean:surprise?-.13*spring:isBaron?.23*middle:isDance?(-.25*kick+.16*middle):.02,
        walk:isBaron?entering:isPip?pull:0,fall:isBaron?.89*ending*(still?.33:1):0,
        flourish:isDance?kick:ending*(isPip?.68:.49)+.33*together,
        coat:leading?coat:0,wind:own(0)&&(!leading||isPip)&&spotlight<.65,flip,
      };
      if(!surprise||hop>0)standShadow(c,x,y+3,sc,max(hop,0));
      else{
        c.save();c.beginPath();c.rect(0,0,w,fy+13);c.clip();
      }
      if(!leading&&free<.2&&s[K.QUALITY+id]>0){
        cord(c,baseX+12,-3,x,y-147*sc-hop,1.16);
      }
      if(mirror>.01&&id===2){
        c.save();c.globalAlpha=.65*mirror;
        puppet(c,cast,props,id,x-81,y,sc*.88,anim-.2,{...opts,flip:-1});
        c.restore();
      }
      puppet(c,isLight?matinee:cast,props,id,x,y,sc,anim+id*.34,opts);
      if(surprise&&hop<=0)c.restore();
    }
    if(this.trick(6)<2.4)paperBoat(c,w*.35+impulse(this.trick(6),2.4)*111,472,.1*sin(anim*6));
    this.drawParticles(c,t);
    if(own(70)||finale){
      for(let i=0;i<11;i++){
        const b=i/10;
        if(b>.22&&b<.78)continue;
        const x=b*w,y=556+sin(anim*2+i)*3-(still?0:impulse(t-this.standing,1.47)*24);
        ellipse(c,x,y,29,18,'#190e1c');ellipse(c,x,y-16,15,15,'#1a1021');
        if(i%2===0){
          ellipse(c,x,y-25,22,5,'#241327');
          c.fillStyle='#231124';c.fillRect(x-14,y-44,28,19);
        }
      }
    }
    const n=own(40)?12:8;
    for(let i=0;i<n;i++){
      const x=w*(.083+.834*i/(n-1));
      lamp(c,x,552,(own(40)?16:19)*min(1.25,w/900),t,light,own(40)||i===Math.floor(s[K.CLOCK]/1200)%n);
    }
    if(own(74)){
      for(const side of [0,1]){
        c.save();c.translate(w*side,0);c.scale(side?-1:1,1);
        poly(c,[32,177,w*.117,196,w*.12,261,30,239],'#661932','#c58342',3);
        for(let j=1;j<=3;j++)star(c,w*(.055+j*.014),215+3*j,7,GOLD);
        c.restore();
      }
    }
    c.drawImage(wings,0,0,w,h);
    if(own(47)){
      const lit=!calm&&s[K.BREAKDOWN+7]>=3;
      for(let i=0;i<19;i++){
        const x=w*(.16+.68*i/18),y=17+sin(i*1.23)*7;
        if(lit)halo(c,x,y,15,15,'#ffb662',.73);
        star(c,x,y,5.6,lit?'#ffefac':'#dfb26a',4);
      }
    }
    if(s[K.ACT]===6&&s[K.POSTCARDS]&&s[K.RUN]<K.REPLAY)honours(c,w,anim,s[K.POSTCARDS]);
    if(coda&&this.time(5,3)<2.7){
      const arrival=impulse(this.time(5,3),2.7);
      const k=min(122,w*.13);
      const cx=w*(coda===2?.21:.8);
      if(arrival>.02){
        c.save();c.globalAlpha=arrival;c.translate(cx,527-110*arrival);c.rotate((arrival-1)*.5);
        if(coda===2)c.drawImage(matinee,31,609,565,640,-k*.5,-k*.53,k,k*1.09);
        else c.drawImage(matinee,640,618,593,633,-k*.5,-k*.53,k,k*1.1);
        c.restore();
      }
    }
    this.drawLabels(c,t);
  }
  drawTricks(c,w,t,anim,props){
    const rainbow=impulse(this.trick(2),2.5);
    if(rainbow>.01){
      c.save();c.translate(w*.475,408);c.scale(1,.72);c.globalAlpha=rainbow*.69;
      ['#ec493f','#fa9652','#ffdf73','#4bbaa9','#7397d9','#b78cd1'].forEach((col,i)=>{
        c.beginPath();c.arc(0,0,w*.241-i*10,PI,TAU);c.lineWidth=10;c.strokeStyle=col;c.stroke();
      });
      c.restore();
    }
    if(this.trick(11)<1.4){
      const u=impulse(this.trick(11),1.4);
      c.save();c.translate(w*.86,429-u*94);c.rotate(u*.8);
      seg(c,-15,127,0,1,'#1e1826',24);ellipse(c,0,0,23,26,LEMON,'#20131c',2);
      for(let j=-2;j<=2;j++)seg(c,j*6,6,j*14,-32+abs(j)*6,LEMON,11);
      pin(c,-2,17,5);c.restore();
    }
  }
  drawParticles(c,t){
    if(!this.bursts.length)return;
    this.bursts=this.bursts.filter(p=>{
      const a=t-p.t;
      if(a>p.d)return false;
      const x=p.x+p.vx*a,y=p.y+p.vy*a+183*a*a;
      const spin=a*p.spin;
      c.save();c.globalAlpha=clamp((p.d-a)*2.8);
      if(p.type==='star')star(c,x,y,p.w,p.hue,4,.26,spin);
      if(p.type==='paper'){
        c.translate(x,y);c.rotate(spin);c.fillStyle=p.hue;c.fillRect(0,0,p.w*1.2,cos(spin)*8);
      }
      if(p.type==='note'){
        c.translate(x,y);c.rotate(spin);c.fillStyle='#ffefbf';c.fillRect(-11,-8,22,16);
        for(let j=0;j<3;j++)seg(c,-8,-4+j*4,6-j,-4+j*4,'#79412a',1);
      }
      if(p.type==='feather')feather(c,x,y,spin);
      if(p.type==='rose')rose(c,x,y,p.w*.8,spin);
      c.restore();return true;
    });
  }
  drawLabels(c,t){
    this.labels=this.labels.filter(p=>{
      const age=t-p.t;
      if(age>1.12)return false;
      c.save();c.globalAlpha=clamp(3*(1.12-age));c.textAlign='center';
      c.font='700 32px Barlow, sans-serif';
      c.lineWidth=7;c.strokeStyle='#291329';c.fillStyle=p.hue;
      const y=p.y-(this.prefs.reduce?0:27*ease(age));
      c.strokeText(p.text,p.x,y);c.fillText(p.text,p.x,y);c.restore();return true;
    });
  }
}
