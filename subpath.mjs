// Local, read-only server. No remote calls or data storage.
import {createServer} from 'node:http';
import {createReadStream,statSync,realpathSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
const root=realpathSync(fileURLToPath(new URL('public/',import.meta.url)));
const port=Number(process.argv[2]||43875);
const host='127.0.0.1:'+port;
const origin='http://'+host;
const types={'.m4a':'audio/mp4','.mp3':'audio/mpeg','.wav':'audio/wav','.aac':'audio/aac','.ogg':'audio/ogg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.txt':'text/plain'};
const server=createServer((request,response)=>{
 const deny=status=>{response.writeHead(status);response.end()};
 if(request.headers.host!==host||!['HEAD','GET'].includes(request.method)||request.headers.origin&&request.headers.origin!==origin)return deny(403);
 try{
   const u=new URL(request.url,origin); if(!u.pathname.startsWith('/gpt/'))return deny(404); const rel=decodeURIComponent(u.pathname.slice(5))||'index.html';
   if(rel.includes('\\')||rel.split('/').some(p=>p.startsWith('.')))return deny(404);
   const path=resolve(root,rel);
   if(!path.startsWith(root+sep)||realpathSync(path)!==path)return deny(404);
   const stat=statSync(path),mime=types[extname(path)];
   if(!mime||!stat.isFile())return deny(404);
   const size=stat.size;
   const headers={'Content-Type':mime,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache','Cross-Origin-Resource-Policy':'same-origin','Accept-Ranges':'bytes','X-Frame-Options':'DENY'};
   const range=request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
   const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),size-1):size-1;
   if(end<start){response.setHeader('Content-Range','bytes */'+size);return deny(416)}
   if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
   response.writeHead(range?206:200,{...headers,'Content-Length':end-start+1});
   if(request.method==='HEAD')return response.end();
   const stream=createReadStream(path,{start,end});stream.on('error',()=>response.destroy());response.once('close',()=>stream.destroy());stream.pipe(response)
 }catch{return deny(404)}
});
server.on('error',err=>{console.error('Could not start. If another RIIZING LAND window is running, use that window.',err.code);process.exitCode=1});
server.listen(port,'127.0.0.1',()=>{
 console.log('RIIZING LAND  '+origin+'/');
 console.log('Keep this window open while studying. Press Control+C to stop.');
 if(process.argv.includes('--open')&&process.platform==='darwin')execFile('/usr/bin/open',[origin+'/'])
});
