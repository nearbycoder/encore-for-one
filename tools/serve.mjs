// Static server for local runs. Mirror the GitHub Pages project path.
import {createServer} from 'node:http';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const docs=fileURLToPath(new URL('../docs/',import.meta.url));
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.vtt':'text/vtt','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.txt':'text/plain'};
export function serve(port=0,host='127.0.0.1'){
  const server=createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,'http://localhost');
      if(u.pathname==='/'){res.writeHead(302,{Location:'/encore-for-one/'});res.end();return;}
      const name=decodeURIComponent(u.pathname.replace(/^\/encore-for-one\/?/,''));
      let file=path.resolve(docs,name||'.');
      if(!file.startsWith(docs)&&file!==path.resolve(docs))throw Error();
      const meta=await stat(file);
      if(meta.isDirectory()){
        if(!u.pathname.endsWith('/')){res.writeHead(301,{Location:u.pathname+'/'+u.search});res.end();return;}
        file=path.join(file,'index.html');
      }
      const {size}=meta.isDirectory()?await stat(file):meta;
      const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Accept-Ranges':'bytes'};
      let start=0,end=size-1;
      if(req.headers.range){
        const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if(m&&(m[1]||m[2])){
          start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
          if(m[1]&&m[2])end=Math.min(Number(m[2]),end);
          if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
          res.statusCode=206;
          headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
        }
      }
      headers['Content-Length']=end-start+1;
      res.writeHead(res.statusCode,headers);
      if(req.method==='HEAD'||size===0)res.end();
      else await pipeline(createReadStream(file,{start,end}),res);
    }catch{
      if(!res.headersSent){res.writeHead(404);res.end('No such bill');}
      else res.destroy();
    }
  });
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,host,()=>resolve({server,url:'http://'+host+':'+server.address().port+'/encore-for-one/'}));
  });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {url}=await serve(Number(process.env.PORT||47931));
  console.log('Serving '+url);
}
