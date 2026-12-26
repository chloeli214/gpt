import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {identity} from './actors.mjs';
import {store} from '../social/sqlite.mjs';
import {progress,pruneProgress} from '../social/sync.mjs';
import {origin,createHandlers} from '../social/runtime.mjs';

function setup(t){
 const db=store();t.after(db.close);
 let stamp=Date.now();
 const slot=randomBytes(32).toString('hex'),owner=identity(),other=identity();
 const url=origin+'/study-sync';
 const request=(body,from=origin)=>new Request(url,{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)});
 const packet=(action,version,key=owner)=>{
   const sealed=action==='delete'?null:randomBytes(200).toString('base64');
   return {slot,action,version,stamp,sealed,signer:key.pub,proof:key.proof(JSON.stringify(['rl-progress-1',origin,slot,action,version,stamp,sealed]))}
 };
 const send=async(body,status,from)=>{
   const r=await progress(request(body,from),origin,db.transaction,()=>stamp);
   assert.equal(r.status,status);assert.match(r.headers.get('cache-control'),/no-store/);return r.json()
 };
 return {db,slot,owner,other,packet,send,request,read:{action:'read',slot,version:0},advance:ms=>stamp+=ms}
}
test('sync signed updates, tampering, other signer, cross-origin and competing versions',async t=>{
 const {send,packet,read,other,db,request}=setup(t);
 const initial=packet('create',0);
 await send(initial,403,'https://other.invalid');await send(read,404);
 await send({...initial,sealed:'AAA'+initial.sealed},401);
 await send(initial,200);await send(initial,409);
 await send(packet('put',1,other),409);await send(packet('delete',1,other),409);
 const a=packet('put',1),b=packet('put',1);
 const results=await Promise.all([a,b].map(body=>progress(request(body),origin,db.transaction,()=>body.stamp)));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const winner=results[0].ok?a:b;
 await send(a,409);
 assert.equal((await send(read,200)).sealed,winner.sealed);
 assert.equal((await send({...read,version:2},200)).sealed,null);
 await send({...a,sealed:'a'.repeat(802100)},413)
});
test('cloud deletion blocks replay and expiry purges only encrypted sync data',async t=>{
 const {send,packet,read,db,advance}=setup(t);
 const create=packet('create',0);await send(create,200);
 await send(packet('delete',1),200);await send(read,404);await send(create,409);
 assert.equal((await db.transaction(q=>q('SELECT sealed FROM rl_sync')))[0].sealed,null);
 const later=advance(310000);await pruneProgress(db.transaction,later);
 await send(create,401);await send(packet('create',0),200);
 const expired=advance(181*86400000);await send(read,404);await pruneProgress(db.transaction,expired);
 assert.equal((await db.transaction(q=>q('SELECT slot FROM rl_sync'))).length,0)
});
test('sync cannot run in previews, on another site or without production opt in',async t=>{
 const {db,request,read}=setup(t);
 const site={id:'test',name:'riizing-land',url:origin},deploy={context:'production',published:true};
 const env={URL:origin,SITE_ID:site.id,RIIZING_FRIENDS_SITE_ID:site.id,NETLIFY_DB_URL:'local'};
 let opens=0;const h=createHandlers(env,async()=>{opens++;return db.transaction});
 const run=async context=>(await h.progress(request(read),context)).status;
 assert.equal(await run({site,deploy}),503);env.RIIZING_SYNC='enabled';
 assert.equal(await run({site,deploy:{...deploy,published:false}}),503);
 assert.equal(await run({site:{...site,id:'another'},deploy}),503);assert.equal(opens,0);
 assert.equal(await run({site,deploy}),404);assert.equal(opens,1)
});
