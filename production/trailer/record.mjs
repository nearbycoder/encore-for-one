// Film genuine instrumented input at 30 fps. The production game is served
// unchanged. Audio for the narrated edit is mixed separately from the stems.
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {once} from 'node:events';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {studio} from './camera.mjs';
import {scene} from '../../tests/scenes.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const cache=resolve(root,'.local','rushes');
const fps=30;
const press={
  name:'gameplay',act:5,options:{mood:4,speed:2},frames:210,
  events:[[.2,1],[2,2],[3.8,3],[4.58,'#rose']],
};
const silent=['-an','-c:v','libx264','-threads','4','-preset','slow','-crf','16','-maxrate','11M','-bufsize','9M','-pix_fmt','yuv420p','-g','60','-profile:v','high','-level:v','4.1','-movflags','+faststart'];
const master=['-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','9','-pix_fmt','yuv444p','-g','30'];
export async function record(rig,shot,isPress=false){
  const output=isPress?resolve(root,'press/gameplay.mp4'):resolve(cache,shot.name+'.mkv');
  await mkdir(dirname(output),{recursive:true});
  const g=scene(shot.act,shot.options);
  if(shot.setup)shot.setup(g);
  const a=await rig.camera(g,{width:1280,height:720,scale:1.5});
  const recorder=await a.page.context().newCDPSession(a.page);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','pipe:0',
    ...(isPress?silent:master),output],{stdio:['pipe','ignore','inherit']});
  const done=once(ff,'exit');
  let queue=Array.from(shot.events),started=Date.now();
  console.log('Recording '+shot.name);
  try{
    for(let n=0;n<shot.frames;n++){
      const until=(shot.start??0)+n/fps;
      while(queue.length&&queue[0][0]<=until+1e-6){
        const [at,press]=queue.shift();
        await a.until(at*1000);
        if(typeof press==='number')await a.hit(press);
        else if(press.startsWith('key:'))await a.page.keyboard.press(press.slice(4));
        else await a.input(press);
      }
      await a.until(until*1000);
      const {data}=await recorder.send('Page.captureScreenshot',{format:'png',fromSurface:true,optimizeForSpeed:true,clip:{x:0,y:0,width:1280,height:720,scale:1.5}});
      const png=Buffer.from(data,'base64');
      if(png.readUInt32BE(16)!==1920||png.readUInt32BE(20)!==1080)throw Error('Unexpected capture size');
      if(!ff.stdin.write(png))await once(ff.stdin,'drain');
      if(n%60===59)console.log('  '+(n+1)+'/'+shot.frames+' · '+Math.round((Date.now()-started)/1000)+'s');
    }
  }finally{
    ff.stdin.end();
    const [code]=await done;
    await a.close();
    if(code)throw Error('FFmpeg exited with '+code);
  }
}
async function run(){
  const body=process.argv.slice(2);
  const rig=await studio();
  try{
    if(body.includes('press'))await record(rig,press,true);
    if(!body.length||body.some(a=>a!=='press')){
      const {shots}=await import('./shots.mjs');
      for(const shot of shots)if(!body.length||body.includes(shot.name))await record(rig,shot);
    }
  }finally{await rig.close();}
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))await run();
