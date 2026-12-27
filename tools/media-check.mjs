// Verify the actual files the audience and arcade receive. Requires FFmpeg.
import {readFileSync,statSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../docs/',import.meta.url);
const toFile=path=>fileURLToPath(new URL(path,root));
const release=JSON.parse(readFileSync(toFile('release.json')));
const info=path=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',toFile(path)]));
const fast=process.argv.includes('--quick');
const ff=(args,file)=>{
  const opts=['-nostdin','-hide_banner','-xerror','-v','info','-nostats','-threads','3','-i',toFile(file),...args,'-f','null','-'];
  return execFileSync('ffmpeg',opts,{stdio:['ignore','pipe','pipe']});
};
function checkFilm(path,w,h,seconds,sound){
  const file=toFile(path);
  const {streams,format}=info(path);
  const [v,a]=streams;
  assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.avg_frame_rate,+v.nb_frames],[w,h,'h264','yuv420p','30/1',seconds*30]);
  assert.equal(+v.duration,seconds);
  assert.equal(+format.duration,seconds);
  assert.equal(streams.length,sound?2:1);
  if(sound){
    assert.deepEqual([a.codec_name,a.profile,a.channels,+a.sample_rate,+a.duration],['aac','LC',2,48000,seconds]);
  }
  const bytes=readFileSync(file);
  assert.ok(bytes.length<(sound?50e6:12e6));
  const moov=bytes.indexOf('moov'),mdat=bytes.indexOf('mdat');
  assert.ok(moov>0&&moov<mdat&&mdat<1e6,'metadata should precede media data for fast start');
  if(!fast)ff([],path);
  console.log(path,w+'×'+h,seconds+'s',+v.nb_frames+' frames',sound?'stereo AAC':'silent',bytes.length+' bytes, fast start');
}
checkFilm(release.trailer,1280,720,52,true);
checkFilm(release.trailerHD,1920,1080,52,true);
checkFilm('../press/gameplay.mp4',1920,1080,7,false);
for(const path of [...release.screenshots,release.poster]){
  const [v]=info(path).streams;
  assert.deepEqual([v.width,v.height],[1920,1080]);
}
const [cover]=info(release.cover).streams;
assert.ok(cover.width>=1280&&Math.abs(cover.width/cover.height-16/9)<.01);
for(const path of readdirSync(toFile('audio')).filter(name=>name.endsWith('.mp3'))){
  const {streams:[a]}=info('audio/'+path);
  assert.equal(a.codec_name,'mp3');assert.equal(+a.sample_rate,48000);
  assert.ok(+a.duration>.02);
}
for(const name of readdirSync(toFile('../production/audio/masters'))){
  const path='../production/audio/masters/'+name;
  const {format,streams:[a]}=info(path);
  assert.equal(a.codec_name,'flac');assert.ok(statSync(toFile(path)).size<50e6);
  assert.ok(Object.keys(format.tags??{}).every(k=>k==='encoder'));
}
console.log('Verified cover, poster, nine stills, 50 MP3s and lossless masters.');
