// A little articulated paper rig. All joints live in the parent's coordinate
// system. The bindings below are the pin locations on the scanned head sheet.
const TAU=Math.PI*2;
const {sin,cos}=Math;
const INK='#161217', BRASS='#eeb453', CREAM='#fff0c1';
const HEADS=[
  [74,12,510,603,308,590,115],
  [608,78,628,540,918,586,137],
  [94,638,454,603,320,1171,123],
  [672,633,550,575,891,1173,113],
  [32,24,542,569,293,484,134],
];
const PIGMENT=['#be2830','#326691','#b72841','#2ba5a3','#c690e7'];
const PANT=['#211c28','#1d303e','#231823','#173343','#26213a'];
const WAIST=[1,1.44,1.02,.89,.97];
const GLINT='rgba(255,209,123,.55)';

export function ellipse(c,x,y,rx,ry,fill,stroke,w=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
export function poly(c,p,fill,stroke,w=1){
  c.beginPath(); c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
export function seg(c,ax,ay,bx,by,stroke,w){
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();
}
export function star(c,x,y,r,fill,n=5,ratio=.47,rot=-Math.PI/2,stroke){
  const p=[];
  for(let i=0;i<2*n;i++){
    const a=rot+i*Math.PI/n,d=i%2?ratio*r:r;
    p.push(x+cos(a)*d,y+sin(a)*d);
  }
  poly(c,p,fill,stroke);
}
export function pin(c,x,y,r=4){
  ellipse(c,x,y,r,r,'#9b531d','#301c10',.85);
  ellipse(c,x-.6,y-.9,r*.75,r*.7,BRASS);
  ellipse(c,x-r*.23,y-r*.46,r*.33,r*.17,'#fff1b0');
}
function limb(c,length,w,col){
  const d=w/2;
  c.beginPath();c.moveTo(-d,0);c.arc(0,0,d,Math.PI,TAU);
  c.lineTo(d*.8,length);c.arc(0,length,d*.8,0,Math.PI);c.closePath();
  c.fillStyle=col;c.fill(); c.lineWidth=1.1;c.strokeStyle='#130f16';c.stroke();
  seg(c,-d,-1,-d*.8,length-2,GLINT,1.05);
  seg(c,d*.56,5,d*.23,length-5,'#0f0e1533',2.4);
}
function leg(c,side,d,knee,id,coat){
  c.save();
  c.translate(side*(id===1?15:10),-1);
  c.rotate(d);
  const w=[17,22,14,13,14][id];
  limb(c,42,w,PANT[id]);
  pin(c,0,.5,3.7);
  c.translate(0,42);c.rotate(knee);
  limb(c,40,w*.71,id===3?'#544c59':INK);
  pin(c,0,0);
  if(id===3){
    seg(c,-5,25,4,33,'#f8b770',2);seg(c,-4,33,5,25,'#efb572',1.7);
  }
  c.translate(0,39);c.rotate(-.7*knee-.5*d);
  c.scale(side,1);
  const shoe=id===3?'#b82638':INK;
  c.beginPath();c.moveTo(-7,-5);c.lineTo(6,-6);
  c.quadraticCurveTo(10,1,23,-1);c.quadraticCurveTo(28,0,28,6);
  c.quadraticCurveTo(16,10,2,7);c.lineTo(-6,8);c.closePath();
  c.fillStyle=shoe;c.fill();c.strokeStyle='#110f16';c.lineWidth=1.3;c.stroke();
  seg(c,-5,7,25,6,'#b67a3c',1.5);
  if(id!==3)poly(c,[0,-1,7,-2,10,2,2,3],coat===6?'#fff59d':BRASS);
  c.restore();
}
function hand(c,id,f,coat){
  c.scale(f,1);
  c.fillStyle=coat===4||id===2?'#ffefc8':'#14131b';
  c.strokeStyle='#1c1212';c.lineWidth=1.1;
  c.beginPath();c.moveTo(-6,-3);
  c.quadraticCurveTo(-10,5,-15,8);
  c.quadraticCurveTo(-17,15,-8,10);
  c.lineTo(-6,8);c.lineTo(-7,19);
  c.quadraticCurveTo(-5,27,-2,20);c.lineTo(0,12);c.lineTo(3,22);
  c.quadraticCurveTo(7,27,8,20);c.lineTo(6,10);c.lineTo(12,16);
  c.quadraticCurveTo(17,17,14,11);c.lineTo(6,2);c.lineTo(5,-3);c.closePath();
  c.fill();c.stroke();seg(c,-6,0,-11,6,GLINT,1);
}
function arm(c,id,side,upper,lower,wrist,coat,prop){
  c.save();
  c.translate(side*17*WAIST[id],-57);
  c.rotate(upper);
  const col=id===1?'#274568':id===3?'#173543':id===4?'#29234b':INK;
  limb(c,39,id===1?22:id===3?12:16,col);
  pin(c,0,0,4.5);
  c.translate(0,39); c.rotate(lower);
  limb(c,34,id===1?16:11,col);
  pin(c,0,0);
  poly(c,[-7,26,7,26,8,34,-8,34],id===1?'#f4dcac':PIGMENT[id],INK);
  seg(c,-7,28,7,28,'#efbf71',1.3);
  c.translate(0,37);
  c.rotate(wrist);
  if(prop){
    if(id===4){
      seg(c,0,-12,0,53,'#442e39',5);
      seg(c,-1,-11,-1,49,BRASS,2.2);
      star(c,0,51,19,BRASS,6,.5,0,'#593924');
      star(c,0,51,11,'#fffae9',6,.38);
      pin(c,0,51,3.6);
    }else if(id===2){
      seg(c,-6,-56,8,51,'#15121c',5);
      seg(c,-7,-56,7,51,'#b08039',1.2);
      pin(c,8,51,7.5);
      seg(c,-9,-56,-3,-56,BRASS,4);
    }else if(id===3){
      seg(c,0,-17,0,47,'#bc6b34',5);
      poly(c,[-6,39,6,39,8,64,1,61,-8,65],'#cf3234','#7a2830');
      seg(c,-5,39,5,39,BRASS,5);
      seg(c,4,44,4,61,'#ffa04c',1.4);
    }else if(id===1){
      seg(c,0,-10,0,46,'#663a23',5);
      ellipse(c,0,48,11,11,'#eac385','#4d251c',2);
      seg(c,-9,45,8,49,'#dc3545',3);
    }
  }
  hand(c,id,side,coat);
  c.restore();
}
function fan(c,t,id,coat){
  const radius=coat===7?58:53;
  const hue=id===3?'#1d8e92':id===4?'#635281':'#98203a';
  const p=[];
  for(let i=-6;i<=6;i++){
    const a=i*.188;
    p.push([sin(a)*radius, -9+(radius-(Math.abs(i)%2)*5)*cos(a)*.7+sin(t*4+i*.52)*2.5]);
  }
  for(let i=0;i<p.length-1;i++){
    poly(c,[-9,-12,9,-12,...p[i+1],...p[i]],i%2?hue:(id===3?'#0d515d':id===4?'#2c2449':'#611633'),INK,.65);
    seg(c,...p[i],...p[i+1],'#ffd47f',2.5);
  }
}
function cloak(c,t,id,coat,lean){
  c.save();c.translate(0,-52);
  const trail=sin(t*3.2)*8 + 35*lean, wide=coat===8?86:52;
  if(coat===8){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.rotate(.11*sin(t*8));
      for(let j=0;j<6;j++){
        c.rotate(.16);
        poly(c,[5,5,40,-37,wide,-43,wide-13,-22,15,10],'#e6d6ac','#785437',1.2);
        seg(c,15,-1,wide-6,-40,'#c59863',1.65);
      }
      c.restore();
    }
  }else{
    const tint=coat===3?'#e4ac30':coat===9?'#171329':id===2?'#92132a':'#b75028';
    for(let j=0;j<6;j++){
      const x0= -wide+2*wide*j/6, y=111+sin(j*1.2+t*3)*6;
      poly(c,[x0*.28,-5,(x0+19)*.27,-4,x0+trail+18,y-6,x0+trail+5,y+2,x0+trail,y-5],
        j%2?(coat===10?['#d35b40','#305273','#d39133'][(j-1)/2]:tint):'#39132d',INK,.9);
      seg(c,x0+trail+3,y-5,x0+trail+16,y-11,'#d89145',1.4);
    }
  }
  c.restore();
}
function head(c,atlas,id,lean,t,coat){
  c.save();c.translate(0,-64); c.rotate(lean);
  const [sx,sy,sw,sh,anchorX,anchorY,ht]=HEADS[id];
  const k=ht/sh;
  const x=(sx-anchorX)*k,y=(sy-anchorY)*k;
  c.drawImage(atlas,sx,sy,sw,sh,x,y,sw*k,sh*k);
  // Small hinged lids, spaced so the company never blinks in unison.
  const blink=(t+id*1.12)%(3.7+id*.35);
  if(blink<.125){
    const lids=[[[275,480],[343,480],34,51],[[882,388],[954,388],32,48],[[284,988],[360,988],29,38],[[844,1041],[933,1041],40,57],[[258,344],[336,344],33,55]][id];
    for(let z=0;z<2;z++){
      const [a,b]=lids[z],rx=lids[2]*k,ry=lids[3]*k;
      c.save();c.translate((a-anchorX)*k,(b-anchorY)*k);
      ellipse(c,0,0,rx,ry,INK);
      seg(c,-rx*.77,1,rx*.72,1,CREAM,1.5);c.restore();
    }
  }
  if(coat===6||coat===2){
    c.translate(0,[-85,-104,-91,-86,-98][id]);
    if(coat===6){
      poly(c,[-25,-10,-29,-36,-10,-25,0,-44,10,-26,27,-37,23,-9],BRASS,'#4f2716',1.6);
      seg(c,-22,-14,22,-14,'#fff6ac',3);ellipse(c,0,-21,4.5,6,'#c72533');
    }else{
      for(let j=-1;j<=1;j++){
        const tip=j*32;
        poly(c,[-17,10,16,10,tip*.67,-25,tip,-15],j?'#af2535':'#186872',INK);
        pin(c,tip,-13+2*sin(t*9),6);
      }
    }
  }
  if(coat===5){
    const yy=[-22,-51,-38,-26,-32][id];
    poly(c,[-29,yy-12,0,yy-5,29,yy-12,25,yy+9,8,yy+9,0,yy+5,-13,yy+10,-25,yy+7],'#a91937',BRASS,1.2);
    for(const side of [-1,1])ellipse(c,9*side,yy,4.5,3,CREAM);
  }
  c.restore();
}

// The free end of the line follows the puppet’s articulated hand. When
// the actor lets go, the brass ring springs back up to the pulley.
function pullLine(c,x,y,scale,hip,theta,upper,lower,wrist,grip,pull,t){
  const a=theta+upper,b=a+lower,d=b+wrist;
  const handX=x+scale*(-17*cos(theta)+57*sin(theta)-39*sin(a)-37*sin(b)-9*sin(d));
  const handY=y+scale*(hip-17*sin(theta)-57*cos(theta)+39*cos(a)+37*cos(b)+9*cos(d));
  const ax=x-83*scale;
  const cx=ax+(handX-ax)*grip;
  const cy=(handY-11*scale)*grip+(222+5*cos(t*2))*(1-grip);
  seg(c,ax-1,-1,cx-1,cy,'#472432',4.9);
  seg(c,ax,-1,cx,cy,'#b67632',3.2);
  seg(c,ax+1,-1,cx+1,cy,'#ffe5a5',1.1);
  c.save();c.translate(ax,57);c.rotate(.6+pull*2.6);
  ellipse(c,0,0,13,13,'#5c3325','#f3b659',2);
  for(let j=0;j<4;j++){c.rotate(Math.PI*.25);seg(c,-10,0,10,0,'#d39148',2);}
  pin(c,0,0,5);
  c.restore();pin(c,cx,cy-3,4.9);
  ellipse(c,cx,cy+12*scale,11*scale,13*scale,null,'#61372c',6);
  ellipse(c,cx,cy+12*scale,11*scale,13*scale,null,BRASS,3.1);
}

// angle zero points down the joint chain. Each limb has a paper pin at
// the previous segment's endpoint. The rigid parts never deform.
export function puppet(c,atlas,props,id,x,y,scale,t,p){
  const {hop,bow,pull,reach,spin,lean,walk,fall,flourish,coat,wind,flip}=p;
  const beat=sin(t*3.4+id*1.4),lift=sin(t*9+id);
  const torso=lean+beat*.036-1.15*bow;
  const hip=-88+bow*8+Math.abs(walk)*3+beat*1.3;
  const resting=.52+sin(t*3.2)*.073+reach*.9+flourish*.72;
  const liftL=p.haul?resting+(1.96+lift*.03-pull*1.28-resting)*p.grip:resting+pull*1.22;
  const elbowL=.52+.11*sin(t*3.4)-pull*.14;
  const wrist=.17-pull*.3;
  if(p.haul)pullLine(c,x,y-hop,scale,hip,torso,liftL,elbowL,wrist,p.grip,pull,t);
  c.save();
  c.translate(x,y-hop);
  c.rotate(fall*1.41);
  c.scale(scale*flip,scale);
  c.translate(0,hip);
  const kick=flourish*.52+spin*.32;
  const left=.24+walk*lift*.44+bow*.1+kick;
  const right=-.24-walk*lift*.36-.1*bow+kick*1.2;
  if(id===2||[3,8,9,10].includes(coat))cloak(c,t,id,coat,lean+spin);
  leg(c,-1,left,-.23-kick*1.1,id,coat);
  leg(c,1,right,.23-kick*.46,id,coat);
  c.rotate(torso);
  if(wind){
    c.save();c.translate(9,-31);c.rotate(-1.28+beat*.1);
    c.drawImage(props,1064,541,439,430,-22,3,44,44);
    c.restore();
  }
  const liftR=-.43+cos(t*3.2)*.12-reach*1.64+pull*.08-flourish*.66+bow*1.23;
  arm(c,id,-1,liftL,elbowL,wrist,coat,false);
  const w=WAIST[id];
  c.save();c.scale(w,1);
  poly(c,[-18,-59,0,-70,18,-59,12,-28,20,9,9,4,2,14,-11,8,-21,17,-12,-23],
    id===1?'#19345a':id===3?'#174452':id===4?'#272645':INK,'#281816',1.45);
  seg(c,-17,-57,-12,-22,GLINT,1.3);
  poly(c,[-12,-61,0,-26,12,-61],id===2?CREAM:PIGMENT[id]);
  poly(c,[-17,-60,-7,-45,-10,-43,0,-26,-10,-64],'#4d3941');
  poly(c,[17,-60,7,-45,10,-42,0,-26,11,-65],'#392832');
  for(let n=0;n<3;n++)pin(c,0,-24+n*9,2.2);
  if(id===0||coat===1){
    const shift=sin(t*4)*4;
    poly(c,[2,-65,28,-63,57,-55+shift,70,-59+shift,67,-51+shift,73,-48+shift,42,-48,8,-57],'#ad1c31','#651732');
    seg(c,14,-61,52,-54+shift,'#ea5e37',2);
    if(coat===1)poly(c,[-18,-54,-15,-62,19,-14,13,-8],'#db2733','#ed9e4b');
  }
  c.restore();
  if(id===3||id===4||coat===7)fan(c,t,id,coat);
  head(c,atlas,id,-.04+sin(t*2.4+id)*.093+bow*.22-pull*.13-flourish*.15,t,coat);
  poly(c,[-17*w,-67,4,-61,16*w,-67,12*w,-58,1,-54,-16*w,-59],PIGMENT[id],'#451420',.9);
  seg(c,-13*w,-66,0,-62,'#f28a54',1.1);
  pin(c,1,-60,3);
  arm(c,id,1,liftR,-.47+.12*sin(t*4.4)-.83*bow-.46*flourish,.16+sin(t*3.9)*.16,coat,id!==0);
  c.restore();
}
