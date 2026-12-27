import { lines } from '../audio/lines.js';
export { lines };
const assets = new URL('../audio/',import.meta.url);
const limit=(value,max)=>Math.min(Math.max(0,value),max);

// This performance has three independent buses. Timing is supplied by Blood.
// Playback is allowed to fail silently on devices without Web Audio.
export class Orchestra {
  constructor(prefs,onCaption) {
    this.prefs=prefs;
    this.onCaption=onCaption;
    this.buffers=new Map();
    this.active=new Map();
    this.pending=new Map();
    this.vno=0;
    this.song='waltz';
    this.held=false;
    this.starting=false;
  }
  unlock() {
    if(this.held) return;
    if(!this.ctx){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try {
        const c=this.ctx=new Context({latencyHint:'interactive'});
        this.master=c.createGain();
        const compressor=c.createDynamicsCompressor();
        compressor.threshold.value=-7;
        compressor.ratio.value=6;
        compressor.attack.value=.003;
        compressor.release.value=.18;
        this.master.connect(compressor).connect(c.destination);
        for(const name of ['music','effects','speech']){
          this[name]=c.createGain(); this[name].connect(this.master);
        }
        this.mix();
        for(const stem of ['rope','trap','tick','clack','claps','switch','chime','wind'])this.load(stem);
      }catch{this.ctx=null;return;}
    }
    if(this.ctx.state!=='running') this.ctx.resume().catch(()=>{});
    if(!this.current&&!this.starting) this.track(this.song);
  }
  mix(){
    if(!this.ctx)return;
    const p=this.prefs, time=this.ctx.currentTime;
    const set=(bus,v,fade=.035)=>bus.gain.setTargetAtTime(v,time,fade);
    set(this.master,p.muted?0:.92);
    set(this.music,p.music/100*(this.talking?.23:.86),this.talking?.055:.27);
    set(this.effects,p.effects/100*(this.talking?.52:.9));
    set(this.speech,p.speech/100);
    if(p.muted||!p.music)return;
    if(!this.current&&!this.starting) this.track(this.song);
  }
  load(id) {
    if(!this.ctx) return Promise.resolve(null);
    if(this.buffers.has(id))return this.buffers.get(id);
    const p=fetch(new URL(id+'.mp3',assets)).then(res=>{
      if(!res.ok)throw new Error('Missing sound');
      return res.arrayBuffer();
    }).then(data=>this.ctx.decodeAudioData(data)).catch(()=>{this.buffers.delete(id);return null;});
    this.buffers.set(id,p);
    return p;
  }
  async track(id) {
    this.song=id;
    if(!this.ctx||this.prefs.muted||!this.prefs.music||this.current?.id===id)return;
    const ticket=this.starting=Symbol();
    const audio=await this.load(id);
    if(this.starting!==ticket)return;
    this.starting=false;
    if(!audio||this.song!==id)return;
    const c=this.ctx, t=c.currentTime, old=this.current;
    if(old){
      old.bus.gain.cancelScheduledValues(t);
      old.bus.gain.setTargetAtTime(0,t,.33);
      old.src.stop(t+1.9);
      old.src.onended=()=>this.buffers.delete(old.id);
    }
    const src=c.createBufferSource(),bus=c.createGain();
    bus.gain.value=0;
    src.buffer=audio; src.loop=true;
    src.connect(bus).connect(this.music);
    bus.gain.setTargetAtTime(1,t,old?.4:.12);
    this.current={id,src,bus}; src.start();
  }
  setAct(act){this.track(['waltz','umbrella','umbrella','housetops','waltz','housetops','housetops'][act]||'waltz');}
  async fx(id,volume=1,rate=1,pan=0){
    if(!this.ctx||this.held||this.prefs.muted||!this.prefs.effects)return;
    const time=performance.now();
    if(time-(this.pending.get(id)??-1000)<70)return;
    this.pending.set(id,time);
    const sound=await this.load(id);
    if(!sound||this.held||performance.now()-time>650||this.active.size>=11)return;
    const c=this.ctx,src=c.createBufferSource(), bus=c.createGain();
    src.buffer=sound; src.playbackRate.value=rate;
    bus.gain.value=limit(volume,1.2);
    src.connect(bus);
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner(); p.pan.value=pan;
      bus.connect(p).connect(this.effects);
    }else bus.connect(this.effects);
    this.active.set(src,id);src.onended=()=>this.active.delete(src);
    src.start();
  }
  cue(role,action,lead=true,pan=0){
    const id=[['rope','trap','claps'],['roll','thunder','rattle'],['wood','laugh','down'],['up','coins','clack'],['switch','chime','rope'],['ding','velvet','ovation']][role][action-1];
    const level=['up','down','ding','chime'].includes(id)?.39:id==='ovation'?.58:.83;
    this.fx(id,level*(lead?1:.36),lead?1:1.08,pan);
  }
  quiet(){
    ++this.vno;
    clearTimeout(this.captionTimer);
    if(this.spoken){
      const old=this.spoken;this.spoken=null;
      old.onended=null;
      try { old.stop(); }catch{}
    }
    this.talking=false;
    this.onCaption(null);
    this.mix();
  }
  async say(key,force=false){
    if(!lines[key]||(!force&&(!this.prefs.autoVoice||this.talking||this.held)))return;
    this.quiet();
    const token=this.vno;
    this.talking=true;
    const [who,line,length]=lines[key];
    const audio=(!this.prefs.muted&&this.prefs.speech&&this.ctx)?await this.load(key):null;
    if(token!==this.vno)return;
    this.onCaption({who,line,key});
    const done=()=>{
      if(token!==this.vno)return;
      this.spoken=null;
      this.talking=false;this.mix();
      this.captionTimer=setTimeout(()=>this.onCaption(null),480);
    };
    if(!audio){this.captionTimer=setTimeout(done,length);return;}
    this.mix();
    const src=this.ctx.createBufferSource();
    this.spoken=src;src.buffer=audio;src.connect(this.speech);
    src.onended=done;src.start();
  }
  suspend(){
    this.held=true;
    this.ctx?.suspend().catch(()=>{});
  }
  resume(){
    this.held=false;
    if(this.ctx)this.ctx.resume().catch(()=>{});
  }
}
