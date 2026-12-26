import {createHash} from 'node:crypto';
import pairs from '../../saved-voices.json' with {type:'json'};
const queued=new Set(pairs.map(([id,text])=>id+'|'+text));
export const config={path:'/api/*'};
const backend='https://mallang-land-korean-park.lichloe214.chatgpt.site';
const noStore={'cache-control':'no-store'};
const json=(body,status=200)=>Response.json(body,{status,headers:noStore});
export default async function handler(req){
 const {pathname,origin}=new URL(req.url),status=pathname==='/api/status';
 if(req.method==='GET'&&(pathname==='/api/course-progress'||/^\/api\/recordings\/[a-z]+\/[0-9a-f]{64}$/.test(pathname))){
   try{
     const r=await fetch(backend+pathname,{redirect:'error',signal:AbortSignal.timeout(7000)});
     if(pathname==='/api/course-progress')return json(await r.json(),r.status);
     if(!r.ok||!r.headers.get('content-type')?.startsWith('audio/mpeg'))return new Response(null,{status:204,headers:noStore});
     return new Response(r.body,{headers:{'content-type':'audio/mpeg','Cache-Control':'public,max-age=86400','Netlify-CDN-Cache-Control':'public,s-maxage=604800'}})
   }catch{return json({error:'offline'},502)}
 }
 if(!status&&!['/api/mascot','/api/fish','/api/fish-status'].includes(pathname))return json({error:'owner'},403);
 if(status?req.method!=='GET':req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'request'},403);
 try{
   let body;
   if(!status){
     const raw=await req.text();if(raw.length>11000)return json({error:'size'},413);
     const {language,question,context,level,group,friend,history,role,text}=JSON.parse(raw);
     // Older tabs still POST on a cache miss. Never forward a queued pair to synthesis.
     if(pathname==='/api/fish'&&typeof role==='string'&&typeof text==='string'&&/^[a-z]+$/.test(role)&&queued.has(role+'|'+text.trim())){
       const hash=createHash('sha256').update(text.trim()).digest('hex');
       const clip=await fetch(backend+'/api/recordings/'+role+'/'+hash,{redirect:'error',signal:AbortSignal.timeout(7000)});
       if(clip.status!==200||!clip.headers.get('content-type')?.startsWith('audio/mpeg'))return json({error:'pending'},404);
       return new Response(clip.body,{headers:{...noStore,'content-type':'audio/mpeg'}})
     }
     body=JSON.stringify(pathname==='/api/mascot'?{task:'question',language,question,context,level,group,friend,history}:pathname==='/api/fish'?{role,text}:{})
   }
   const reply=await fetch(backend+pathname,{method:req.method,headers:{'Content-Type':'application/json',Origin:backend},body,redirect:'error',signal:AbortSignal.timeout(31000)});
   if(reply.headers.get('content-type')?.startsWith('application/json')){
     const info=await reply.json();
     return json(status?{available:false,voiceOwner:false,mascotReady:info.mascotReady===true,provider:info.provider,voices:[]}:info,reply.status)
   }
   if(pathname==='/api/fish'&&reply.ok&&reply.headers.get('content-type')?.startsWith('audio/mpeg'))return new Response(reply.body,{headers:{...noStore,'content-type':'audio/mpeg'}})
 }catch{}
 return json({error:'upstream'},502)
}
