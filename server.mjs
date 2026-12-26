import {createServer} from 'node:http';
import {readFileSync,createReadStream,statSync} from 'node:fs';
import {extname} from 'node:path';
const files=JSON.parse(readFileSync('release.json','utf8'));
const backend='https://mallang-land-korean-park.lichloe214.chatgpt.site';
const types={'.webmanifest':'application/manifest+json','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.m4a':'audio/mp4','.txt':'text/plain'};
const host=process.env.RENDER_EXTERNAL_HOSTNAME;
files['app/circle.js']=true;
const localFriends=process.argv.includes('--local-friends');
if(localFriends&&host)throw Error('Local friends tests require loopback');
const social=localFriends?await import('./social/service.mjs'):null;
const database=localFriends?(await import('./social/sqlite.mjs')).store(process.env.FRIENDS_LOCAL_FILE||':memory:'):null;
const port=Number(process.env.PORT||4289);
const origin=host?'https://'+host:'http://127.0.0.1:'+port;
const send=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))};
async function api(req,res,path){
 const status=path==='/api/status';
 if(!status&&!['/api/mascot','/api/fish','/api/fish-status'].includes(path))return send(res,403,{error:'owner'});
 if(status?req.method!=='GET':req.method!=='POST'||req.headers.origin!==origin||!/^application\/json(;|$)/i.test(req.headers['content-type']||''))return send(res,403,{error:'request'});
 let body;
 if(!status){
   let raw='';req.setEncoding('utf8');
   for await(const chunk of req){raw+=chunk;if(raw.length>11000)return send(res,413,{error:'size'})}
   const data=JSON.parse(raw);
   if(path==='/api/mascot'){
     const {language,question,context,level,group,friend,history}=data;
     body=JSON.stringify({task:'question',language,question,context,level,group,friend,history})
   }else body=JSON.stringify(path==='/api/fish'?{role:data.role,text:data.text}:{})
 }
 // Only public learner operations. Never relay browser cookies or identity headers.
 const upstream=await fetch(backend+path,{method:req.method,headers:{Origin:backend,'Content-Type':'application/json'},body,redirect:'error',signal:AbortSignal.timeout(31000)});
 if(upstream.headers.get('content-type')?.startsWith('application/json')){
   const data=await upstream.json();
   if(status)return send(res,upstream.status,{available:false,mascotReady:data.mascotReady===true,voiceOwner:false,voices:[],provider:data.provider});
   return send(res,upstream.status,data)
 }
 if(path!=='/api/fish'||!upstream.ok||!upstream.headers.get('content-type')?.startsWith('audio/mpeg'))return send(res,502,{error:'upstream'});
 const clip=Buffer.from(await upstream.arrayBuffer());
 res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'private, no-store','Content-Length':clip.length});res.end(clip)
}
createServer(async(req,res)=>{
 try{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const path=decodeURIComponent(new URL(req.url,origin).pathname);
  if(localFriends){
    if(req.headers.host!==new URL(origin).host)return send(res,403,{});
    res.setHeader('Content-Security-Policy',"connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'");
  }
  if(path==='/healthz')return send(res,200,{ready:true});
  if(localFriends&&['/friends-api','/study-sync'].includes(path)){
    if(req.method!=='POST')return send(res,405,{});
    let body='';
    for await(const chunk of req){
      body+=chunk;
      if(body.length>(path==='/study-sync'?802000:6000))return send(res,413,{});
    }
    const endpoint=path==='/study-sync'?(await import('./social/sync.mjs')).progress:social.friends;
    const response=await endpoint(new Request(origin+path,{method:'POST',headers:req.headers,body}),origin,database.transaction);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    return res.end(await response.text());
  }
  if(localFriends&&path.startsWith('/api/'))return send(res,path==='/api/status'?200:503,{available:false});
  if(path.startsWith('/api/'))return await api(req,res,path);
  const name=path==='/'?'index.html':path.slice(1);
  if(!Object.hasOwn(files,name)||!['GET','HEAD'].includes(req.method))return send(res,404,{error:'missing'});
  const file='public/'+name,size=statSync(file).size;
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=range?Number(range[1]):0,end=range?.[2]?Math.min(size-1,Number(range[2])):size-1;
  if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
  res.setHeader('Content-Type',types[extname(name)]||'application/octet-stream');
  res.setHeader('Cache-Control',name.startsWith('assets/')?'public, max-age=86400':'no-cache');
  res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Length',end-start+1);
  if(range){res.statusCode=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)}
  if(req.method==='HEAD')return res.end();
  createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
 }catch{if(!res.headersSent)send(res,502,{error:'upstream'});else res.destroy()}
}).listen(port,host?'0.0.0.0':'127.0.0.1',()=>console.log('Ready',port))
