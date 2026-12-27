export class Controls {
  constructor(app) {
    this.app=app;
    this.pad=null;
    this.prev=[];
    this.navigation=false;
    this.lastRepeat=0;
    this.downSince=0;
    this.type='mouse';
    this.listeners=[];
    this.bind(window,'gamepadconnected',event=>this.connect(event.gamepad));
    this.bind(window,'gamepaddisconnected',event=>this.disconnect(event.gamepad));
    this.bind(document,'keydown',event=>this.keyboard(event));
    this.bind(document,'pointerdown',e=>{
      this.type=e.pointerType==='touch'?'touch':'mouse';
      this.navigation=false;
      this.app.audio.unlock();
      document.body.classList.remove('pad');
      const btn=e.target.closest('.pad-key');
      if(btn&&!btn.disabled&&e.button===0&&e.isPrimary){
        e.preventDefault();
        this.early=btn;
        app.perform(+btn.dataset.cue);
      }
    });
    this.bind(document,'pointercancel',()=>{this.early=null;});
    this.bind(document,'click',e=>{
      const el=e.target.closest('button,[data-action]');
      if(!el||el.disabled)return;
      if(el.closest('.pad-key')&&e.detail>0&&this.early===el){this.early=null;return;}
      this.early=null;
      this.app.audio.unlock();
      if(el.dataset.cue)app.perform(+el.dataset.cue);
      else if(el.dataset.action)app.act(el.dataset.action,el);
    });
  }
  bind(el,type,fn){
    el.addEventListener(type,fn);
    this.listeners.push([el,type,fn]);
  }
  keyboard(e){
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const a=this.app;
    this.type='key';
    this.navigation=false;
    document.body.classList.remove('pad');
    a.audio.unlock();
    if(a.panel.open) {
      if(e.key==='Escape'){e.preventDefault();a.sheets.back();return;}
      if(a.sheets.name==='shop'){
        if(e.code==='KeyB'){e.preventDefault();if(!e.repeat)this.buyOffer();return;}
        if(e.target.closest('.stock,.trade-tabs')&&e.code.startsWith('Arrow')){
          e.preventDefault();
          this.move(Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'),
            Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp'));
          this.navigation=false;
        }
      }
      return;
    }
    if(e.target.matches('input,textarea,select'))return;
    let name=({KeyP:'togglePlan',KeyS:'skip',KeyW:'shop',KeyC:'company',KeyH:'help',KeyB:'book',
      KeyU:'undo',KeyR:'rewind',KeyM:'sound',KeyF:'speed',KeyV:'audition',KeyE:'tools',
      KeyG:'rose',Escape:'menu',Slash:'help',Backspace:'erase',Delete:'erase',
      ArrowLeft:'left',ArrowRight:'right'})[e.code];
    const cue=({Digit1:1,Digit2:2,Digit3:3,Numpad1:1,Numpad2:2,Numpad3:3,KeyJ:1,KeyK:2,KeyL:3})[e.code];
    const focusOnButton=e.target.closest('button,a')&&e.target.matches(':focus-visible');
    if(e.code==='Space'){
      if(a.roseReady())name='rose';
      else if(!focusOnButton)name='pause';
    }
    if(e.code==='Enter'&&!focusOnButton)name=a.running()?'skip':'run';
    if(!name&&!cue)return;
    e.preventDefault(); if(e.repeat&&name!=='left'&&name!=='right')return;
    if(cue||['togglePlan','left','right','undo','erase','run','skip','audition'].includes(name))document.activeElement?.blur();
    if(cue)a.perform(cue);
    else a.act(name);
  }
  connect(p){
    if(!p||p.mapping!=='standard'||this.pad!==null)return;
    this.pad=p.index; this.prev=[];this.type='pad';
    this.app.padStatus(true);
  }
  disconnect(p){
    if(p.index!==this.pad)return;
    this.pad=null;this.prev=[];this.navigation=false;
    document.body.classList.remove('pad');
    this.app.padStatus(false);
  }
  focusable(){
    return Array.from((this.app.panel.open?this.app.panel:document.getElementById('app'))
      .querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, [tabindex="0"]'))
      .filter(el=>el.getClientRects().length&&el.offsetWidth>0&&!el.closest('[hidden]'));
  }
  buyOffer(){
    const item=this.app.panel.querySelector('#offer .button:not([disabled])');
    item?.click();
  }
  move(dx,dy){
    const entering=!this.navigation;
    this.navigation=true;
    const current=document.activeElement, all=this.focusable(),a=this.app;
    if(!all.length)return;
    const focus=el=>{
      el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});
    };
    if(!a.panel.open&&entering&&this.type==='pad'){
      const el=document.getElementById(dy<0?'menu':dy>0?'workshop':dx>0?'goal':a.running()?'speed':'plan');
      if(el&&all.includes(el)){focus(el);return;}
    }
    if(a.sheets.name==='shop'&&current.matches('.stock')){
      if(dy){
        const next=dy>0?current.nextElementSibling:current.previousElementSibling;
        if(next){next.click();return;}
        if(dy<0){focus(document.getElementById('suggest'));return;}
      }
      if(dx<0){focus(a.panel.querySelector('.trade-tabs [aria-pressed=true]'));return;}
      if(dx>0){
        const offer=a.panel.querySelector('#offer .button:not([disabled])');
        if(offer){focus(offer);return;}
      }
    }
    if(a.sheets.name==='shop'&&current.matches('.trade-tabs .tab')){
      if(dx>0){focus(a.panel.querySelector('.stock[aria-pressed=true]'));return;}
      if(dy){
        const next=dy>0?current.nextElementSibling:current.previousElementSibling;
        if(next){next.click();return;}
      }
    }
    if(a.sheets.name==='shop'&&current.closest('#offer')&&dx<0){
      focus(a.panel.querySelector('.stock[aria-pressed=true]'));return;
    }
    if(current.matches('input[type="range"]')&&dx){
      dx>0?current.stepUp():current.stepDown();
      current.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    const box=el=>{
      const r=el.getBoundingClientRect();
      return {x:r.left+r.width*.5,y:r.top+r.height*.5,l:r.left,r:r.right,t:r.top,b:r.bottom};
    };
    let best=null, dmin=Infinity;
    if(all.includes(current)){
      const a=box(current);
      for(const el of all){
        if(el===current)continue;
        const b=box(el), delta=(b.x-a.x)*dx+(b.y-a.y)*dy;
        if(delta<4)continue;
        const cross=dx?Math.max(0,b.t-a.b,a.t-b.b):Math.max(0,b.l-a.r,a.l-b.r);
        const drift=dx?Math.abs(b.y-a.y):Math.abs(b.x-a.x);
        const cost=delta+cross*4+drift*.33;
        if(cost<dmin){dmin=cost;best=el;}
      }
      if(!best) best=all[(all.indexOf(current)+dx+dy+all.length)%all.length];
    }
    focus(best??all[0]);
  }
  poll(time){
    if(!navigator.getGamepads||document.hidden)return;
    let pads;
    try { pads=navigator.getGamepads(); }catch{return;}
    if(this.pad===null){
      const connected=Array.from(pads).find(p=>p?.connected&&p.mapping==='standard');
      if(!connected)return;
      this.connect(connected);
    }
    const p=pads[this.pad];
    if(!p?.connected){this.disconnect({index:this.pad});return;}
    const a=this.app, keys=p.buttons.map(k=>k.pressed||k.value>.55);
    keys[12]||=p.axes[1]<-.65; keys[13]||=p.axes[1]>.65;
    keys[14]||=p.axes[0]<-.65; keys[15]||=p.axes[0]>.65;
    const pressed=i=>keys[i]&&!this.prev[i];
    const direction=keys.slice(12,16).indexOf(true);
    const changed=keys.some((k,i)=>k&&!this.prev[i]);
    if(changed){
      a.audio.unlock();this.type='pad';document.body.classList.add('pad');
      this.lastRepeat=time;this.downSince=time;
    }
    if(direction>=0&&(pressed(12+direction)||(time-this.downSince>420&&time-this.lastRepeat>165))){
      this.lastRepeat=time;
      this.move([0,0,-1,1][direction],[-1,1,0,0][direction]);
    }
    if(pressed(9)) {
      if(a.panel.open)a.sheets.back();else a.act('menu');
    }else if(a.panel.open||this.navigation){
      if(pressed(1)){
        if(a.panel.open)a.sheets.back();
        else {this.navigation=false;document.activeElement.blur();a.announce('Performance controls');}
      }
      if(pressed(0)){
        const el=document.activeElement;
        if(this.focusable().includes(el))el.click();
        else this.move(0,1);
      }
      if(a.sheets.name==='shop'){
        if(pressed(2))this.buyOffer();
        if(pressed(3))a.sheets.shop.focus(a.sheets.shop.suggest());
        if(pressed(4)||pressed(5)){
          const i=(a.sheets.shop.trade+(pressed(4)?7:1))%8;
          a.panel.querySelector('.trade-tabs [data-value="'+i+'"]').click();
          a.panel.querySelector('.stock[aria-pressed=true]')?.focus({preventScroll:true});
        }
      }else{
        if(a.panel.open&&pressed(4))a.panel.scrollBy(0,-a.panel.clientHeight*.7);
        if(a.panel.open&&pressed(5))a.panel.scrollBy(0,a.panel.clientHeight*.7);
      }
    }else{
      if(pressed(0))a.perform(1);
      else if(pressed(2))a.perform(2);
      else if(pressed(3))a.perform(3);
      else if(pressed(1))a.act(a.running()?'pause':'undo');
      if(pressed(4))a.act('togglePlan');
      if(pressed(5))a.act('rose');
      if(pressed(6))a.act('speed');
      if(pressed(7))a.act(a.running()?'skip':'run');
      if(pressed(8))a.act('shop');
      if(pressed(10))a.act('company');
      if(pressed(11))a.act('book');
    }
    this.prev=keys;
  }
}
