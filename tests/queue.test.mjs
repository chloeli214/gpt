import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import handler from '../netlify/functions/learn.mjs';
import pairs from '../saved-voices.json' with {type:'json'};
const origin='https://example.invalid';
const play=([role,text])=>handler(new Request(origin+'/api/fish',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({role,text})}));
test('old tabs can only retrieve queued clips, including on errors',async t=>{
 assert.ok(pairs.length>=2528);
 assert.equal(new Set(pairs.map(pair=>JSON.stringify(pair))).size,pairs.length);
 let reply,requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
   requests.push([new URL(url).pathname,options.method||'GET']);
   return reply()
 });
 reply=()=>new Response(null,{status:204});
 for(const pair of pairs){
   const [role,text]=pair;
   const r=await play(pair);
   assert.equal(r.status,404);
   assert.equal(r.headers.get('cache-control'),'no-store');
   assert.deepEqual(requests.splice(0),[['/api/recordings/'+role+'/'+createHash('sha256').update(text).digest('hex'),'GET']])
 }
 reply=()=>{throw Error('offline')};
 assert.equal((await play(pairs.at(-1))).status,502);
 reply=()=>new Response('invalid media');
 assert.equal((await play(pairs.at(-1))).status,404);
 reply=()=>new Response('fixture',{headers:{'content-type':'audio/mpeg'}});
 assert.equal(await (await play(pairs.at(-1))).text(),'fixture');
 assert.deepEqual(requests.splice(0).map(x=>x[1]),['GET','GET','GET']);
 await play(['bear','합성 테스트용 문장']);
 assert.deepEqual(requests,[['/api/fish','POST']])
});
