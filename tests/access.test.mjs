import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {store} from '../social/sqlite.mjs';
import {cleanup} from '../social/service.mjs';
import {lifetime,digest} from '../social/proof.mjs';
import {postgres} from '../social/postgres.mjs';
import {setup,fixture,identity} from './actors.mjs';

const day=86400000;
const room={wall:'rose',pieces:[{id:'lamp',x:20,y:30}]};
const query=(db,sql,...args)=>db.transaction(q=>q(sql,...args));

test('signature binds origin, exact message, nonce and signer. Replays and clock skew fail',async t=>{
  const {a,b,send,tick}=await setup(t);
  const p=a.packet({action:'list'});
  await send(p);await send(p,409);
  await send({...p,body:'{"action":"leave"}'},401);
  await send(a.packet({action:'list'},{'x-circle-key':b.key.pub}),401);
  await send(a.packet({action:'list'},{'x-circle-nonce':'1'.repeat(32)}),401);
  await send(a.packet({action:'join'},{authorization:'Bearer '+'a'.repeat(64)}),401);
  const stale=a.packet({action:'list'});
  tick(60001);await send(stale,401);tick(-120002);await send(stale,401);
});
test('lost reply retries with new proof, conflicting body and stale reshare cannot undo hide',async t=>{
  const {a,b,connect,send}=await setup(t);
  await connect();
  const old=a.mutation(await a(),'share',{field:'streak',value:12});
  const p=a.packet(old),delayed=a.packet(old);
  const first=await send(p);
  await send(p,409);
  const second=await send(a.packet(old));
  assert.equal(second.retry,true);assert.equal(second.rev,first.rev);
  await send(a.packet({...old,value:9}),409);
  await a('share',{field:'streak',value:null});
  await send(delayed,409);
  await send(a.packet(old),409);
  assert.equal((await b()).friends[0].streak,undefined);
});
test('old consent cannot approve a replacement invitation, even when actor revision has not changed',async t=>{
  const {a,b,A,B,send}=await setup(t);
  await a('request',{peer:B});
  const old=b.mutation(await b(),'accept',{peer:A});
  await a('cancel',{peer:B});await a('request',{peer:B});
  await send(b.packet(old),409);
  const current=b.mutation(await b(),'accept',{peer:A});
  const acceptance=await send(b.packet(current));
  await a('remove',{peer:B});await a('request',{peer:B});
  const replay=await send(b.packet(current));
  assert.equal(replay.retry,true);
  assert.deepEqual(replay.friends,[]);assert.deepEqual(replay.incoming,[A]);
  await send(b.packet({...old,rev:acceptance.rev}),409);
  assert.deepEqual((await a()).outgoing,[B]);
});
test('retiring a signing key requires proof of the new key, preserves code, invalidates old access and re-enrollment',async t=>{
  const {a,actor,A,send,tick,now}=await setup(t);
  const key=identity(),next=actor(key),rotate={action:'rotate',next:key.pub};
  await send(a.packet(rotate),401);
  await send(a.packet(rotate,{},identity()),401);
  tick(day);
  const stale=a.packet({action:'list'});
  await send(a.packet(rotate,{},key));
  await send(stale,401);await a('join',{},401);await a('leave',{},401);
  const v=await next();
  assert.equal(v.me,A);assert.equal(v.expires,now()+lifetime);
  await send(next.packet({action:'rotate',next:a.key.pub},{},a.key),409);
  assert.equal((await next()).me,A);
});
test('expiry denies access before cleanup, hides shared room, then purges expired data',async t=>{
  const {a,b,A,actor,connect,send,db,tick,now}=await setup(t);
  await connect();await a('share',{field:'room',value:room});
  tick(day);
  const key=identity(),live=actor(key);
  await send(b.packet({action:'rotate',next:key.pub},{},key));
  tick(lifetime-day);
  await a('list',{},401);await a('join',{},401);
  assert.deepEqual((await live()).friends,[]);
  await live('visit',{peer:A},403);
  await cleanup(db.transaction,now());
  assert.equal((await query(db,'SELECT code FROM rl_people WHERE code=?',A)).length,0);
  await a('join',{},401);
});
test('opt-out deletes relationships, blocks, private answers and snapshots. Lost deletion ACK is safe',async t=>{
  const {a,b,c,A,B,C,db,connect,actor,now,tick}=await setup(t);
  await connect();await c('request',{peer:A});await a('block',{peer:C});
  await a('share',{field:'room',value:room});
  await a('share',{field:'streak',value:88});
  await a('share',{field:'badges',value:['duck']});
  await b('sticker',{peer:A,item:1});await a('challenge',{peer:B});
  await a('leave');assert.deepEqual(await a('leave'),{left:true});
  await a('list',{},401);await a('join',{},401);await b('visit',{peer:A},403);
  for(const table of ['rl_links','rl_mail'])assert.deepEqual(await query(db,'SELECT * FROM '+table),[]);
  const fingerprint=digest(a.key.pub);
  assert.ok((await query(db,'SELECT nonce FROM rl_nonces WHERE owner=?',fingerprint)).length);
  tick(120001);await cleanup(db.transaction,now());
  assert.deepEqual(await query(db,'SELECT * FROM rl_nonces WHERE owner=?',fingerprint),[]);
  assert.equal((await query(db,'SELECT erased FROM rl_retired WHERE digest=?',fingerprint))[0].erased,1);
  assert.deepEqual(await query(db,'SELECT * FROM rl_people WHERE code=?',A),[]);
  assert.deepEqual((await b()).friends,[]);
  const clean=await actor()('join');
  assert.notEqual(clean.me,A);assert.deepEqual(clean.sharing,{room:false,badges:false,streak:false});
  assert.deepEqual(clean.friends,[]);assert.deepEqual(clean.blocked,[]);
});
// Pause the first transaction before its commit. Both signed calls are in
// flight, but WebCrypto completion order cannot choose which lock wins.
async function race(db,first,second){
  const original=db.transaction;
  const started=Promise.withResolvers(),resume=Promise.withResolvers();
  db.transaction=fn=>{
    db.transaction=next=>{resume.resolve();return original(next)};
    return original(async(...args)=>{
      const result=await fn(...args);
      started.resolve();await resume.promise;
      return result;
    });
  };
  try{
    const p=first();
    await Promise.race([started.promise,p]);
    await Promise.all([p,second()]);
  }finally{db.transaction=original;resume.resolve()}
}
test('both transaction orders for blocking versus mail and revocation versus stale share',async t=>{
  for(const first of [true,false]){
    const {a,b,A,B,send,connect,db}=await setup(t);
    await connect();
    const block=b.packet(b.mutation(await b(),'block',{peer:A}));
    const post=a.packet(a.mutation(await a(),'challenge',{peer:B}));
    await race(db,()=>send(first?block:post),()=>send(first?post:block,first?403:200));
    assert.deepEqual((await b()).friends,[]);
    assert.deepEqual(await query(db,'SELECT * FROM rl_mail WHERE item IS NOT NULL'),[]);
    const leave=a.packet({action:'leave'}),share=a.packet(a.mutation(await a(),'share',{field:'streak',value:1}));
    await race(db,()=>send(first?leave:share),()=>send(first?share:leave,first?401:200));
    await a('list',{},401);
  }
});
test('retention handles inactive users, expiry of unanswered invitations and daily invitation churn',async t=>{
  const {a,b,c,A,B,C,connect,db,now,tick}=await setup(t);
  await connect();await b('share',{field:'room',value:room});
  await a('challenge',{peer:B});await a('sticker',{peer:B,item:0});
  for(let i=0;i<18;i++){
    await a('request',{peer:C});await c('decline',{peer:A});
  }
  await a('request',{peer:C});await c('decline',{peer:A});
  await a('request',{peer:C},429);
  tick(day);await a('request',{peer:C});
  await cleanup(db.transaction,now());
  assert.deepEqual((await query(db,'SELECT kind FROM rl_mail')).map(v=>v.kind),['sticker']);
  tick(day*7);await cleanup(db.transaction,now());
  assert.deepEqual(await query(db,'SELECT * FROM rl_mail'),[]);
  assert.deepEqual(await query(db,'SELECT * FROM rl_nonces'),[]);
  assert.deepEqual((await c()).incoming,[]);
});
test('inbox quota and mail quotas reject overflow and reset',async t=>{
  const {a,b,A,B,db,connect,actor,tick}=await setup(t);
  await connect();
  const other=[];
  for(let i=0;i<21;i++){
    const x=actor();await x('join');other.push(x);
    await x('request',{peer:A},i===20?429:200);
  }
  const v=await a();
  assert.equal(v.incoming.length,20);
  // Seed synthetic historical sends to exercise the aggregate limit independently of pair limits.
  await db.transaction(async q=>{
    for(const code of v.incoming)for(const kind of ['sticker','challenge']){
      for(const pair of [[code,A],[A,code]])await q('INSERT INTO rl_mail(sender,recipient,day,kind) VALUES(?,?,?,?)',...pair,v.day,kind);
    }
  });
  await a('challenge',{peer:B},429);await b('challenge',{peer:A},429);
  tick(day);await b('challenge',{peer:A});
});
test('file persistence and forward migration quarantine old bearer records without exposing v1 data',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'circle-test-')),path=join(dir,'synthetic.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const old=new DatabaseSync(path);
  old.exec(readFileSync('netlify/database/migrations/20261226000100_park_friends.sql','utf8'));
  const legacy=identity(),code='AAAAAAAAAAAAAAAA';
  old.prepare('INSERT INTO rl_people(code,auth_hash,streak) VALUES(?,?,99)').run(code,digest(legacy.pub));
  old.close();
  let db=store(path),f=fixture(db),a=f.actor(),b=f.actor();
  await f.actor(legacy)('list',{},401);
  await a('join');await a('request',{peer:code},403);
  const A=(await a()).me,B=(await b('join')).me;
  await a('request',{peer:B});await b('accept',{peer:A});
  const packet=a.packet(a.mutation(await a(),'share',{field:'badges',value:['cat']}));
  await f.send(packet);
  db.close();db=store(path);t.after(db.close);
  f=fixture(db);
  await f.send(packet,409);
  assert.equal((await f.actor(a.key)()).me,A);
  assert.deepEqual((await f.actor(b.key)()).friends[0].badges,['cat']);
  assert.equal((await query(db,'SELECT streak FROM rl_people WHERE code=?',code))[0].streak,99);
});
test('Postgres adapter contract only: scoped ordered locks, timeout configuration, parameterization, rollback and release',async()=>{
  const log=[];
  const tx=postgres({connect:async()=>({query:async(sql,args)=>{log.push([sql,args]);return {rows:[]}},release:bad=>log.push(['release',bad])})});
  await assert.rejects(tx(async(q,lock)=>{
    await q('SELECT code FROM rl_people WHERE code IN (?,?) ORDER BY code'+lock,'B','A');
    throw Error('synthetic')
  }),/synthetic/);
  assert.match(log[1][0],/lock_timeout/);assert.match(log[2][0],/statement_timeout/);
  assert.deepEqual(log.at(-3),['SELECT code FROM rl_people WHERE code IN ($1,$2) ORDER BY code FOR UPDATE',['B','A']]);
  assert.deepEqual(log.at(-2),['ROLLBACK',undefined]);assert.deepEqual(log.at(-1),['release',false]);
});

test('denied future revision stays spent when that revision becomes current',async t=>{
  const {a,send}=await setup(t);
  const future=a.mutation(await a(),'share',{field:'streak',value:8});
  future.rev++;
  const original=a.packet(future);
  await send(original,409);
  const updated=await a('share',{field:'streak',value:null});
  assert.equal(updated.rev,future.rev);
  await send(original,409);
  assert.equal((await a()).sharing.streak,false);
  const fresh=await send(a.packet(future));
  assert.equal(fresh.sharing.streak,true);
  assert.equal((await send(a.packet(future))).retry,true);
});
test('unknown actor, missing or expired peer, and business rejection burn authenticated nonces',async t=>{
  const {a,b,B,send,actor,db,now}=await setup(t);
  const stranger=actor(),early=stranger.packet({action:'leave'});
  await send(early,401);await stranger('join');await send(early,409);await stranger();
  const missing=a.packet(a.mutation(await a(),'request',{peer:'0000000000000000'}));
  await send(missing,403);await send(missing,409);
  await query(db,'UPDATE rl_people SET valid_until=? WHERE code=?',now()-1,B);
  const expired=a.packet(a.mutation(await a(),'request',{peer:B}));
  await send(expired,403);
  await query(db,'UPDATE rl_people SET valid_until=? WHERE code=?',now()+day,B);
  await send(expired,409);
  const denied=a.packet({action:'visit',peer:B});
  await send(denied,403);
  await a('request',{peer:B});await b('accept',{peer:(await a()).me});
  await b('share',{field:'room',value:room});
  await send(denied,409);
  assert.deepEqual((await a('visit',{peer:B})).visit.room,room);
});

test('recovery finishes the exact pending key before a delayed rotation arrives',async t=>{
  const {a,A,send,actor}=await setup(t);
  const next=identity(),rotate={action:'rotate',next:next.pub};
  const delayed=a.packet(rotate,{},next);
  const delayedWrite=a.packet(a.mutation(await a(),'share',{field:'streak',value:3}));
  await actor(next)('list',{},401);
  assert.equal((await a()).me,A);
  await send(a.packet(rotate,{},next));
  await send(delayed,401);
  await send(delayedWrite,401);
  const actual=await actor(next)();
  assert.equal(actual.me,A);
  assert.equal(actual.sharing.streak,false);
});
test('concurrent retries yield one send, and retry after a block returns no former friend data',async t=>{
  const {a,b,A,B,connect,send,db}=await setup(t);
  await connect();
  const op=a.mutation(await a(),'challenge',{peer:B});
  const results=await Promise.all([send(a.packet(op)),send(a.packet(op))]);
  assert.equal(results.filter(v=>v.retry).length,1);
  assert.equal((await query(db,'SELECT * FROM rl_mail')).length,1);
  await b('block',{peer:A});
  const retry=await send(a.packet(op));
  assert.deepEqual(retry.friends,[]);
  assert.deepEqual(await query(db,'SELECT * FROM rl_mail WHERE item IS NOT NULL'),[]);
});
test('transient database failure rolls back the operation and permits a freshly signed retry',async t=>{
  const {a,send,db}=await setup(t);
  const op=a.mutation(await a(),'share',{field:'streak',value:3});
  const original=db.transaction;
  db.transaction=fn=>original(async q=>{
    await fn(q);
    throw Error('simulated database outage');
  });
  await send(a.packet(op),503);
  db.transaction=original;
  assert.equal((await a()).sharing.streak,false);
  assert.equal((await send(a.packet(op))).sharing.streak,true);
  assert.equal((await send(a.packet(op))).retry,true);
});

test('interrupted rotation after expiry and cleanup needs definitive dual-key confirmation',async t=>{
  for(const swept of [false,true]){
    const {a,actor,send,db,now,tick}=await setup(t);
    const next=identity(),pending=actor(next);
    const rotate={action:'rotate',next:next.pub},resolve={action:'retirement',next:next.pub};
    await send(a.packet(resolve,{},next),409);
    tick(lifetime+1);
    if(swept)await cleanup(db.transaction,now());
    await send(a.packet(rotate,{},next),401);
    await pending('list',{},401);
    await send(a.packet(resolve),401);
    await send(a.packet(resolve,{},identity()),401);
    assert.deepEqual(await send(a.packet(resolve,{},next)),{retired:true});
    await send(a.packet(rotate,{},next),401);
    await a('join',{},401);
    const clean=await actor()('join');
    assert.deepEqual(clean.sharing,{room:false,badges:false,streak:false});
  }
});
test('recovery refuses to discard active replacement even after original lifetime, or on clock skew',async t=>{
  const {a,A,actor,send,tick}=await setup(t);
  const next=identity(),pending=actor(next);
  const resolve={action:'retirement',next:next.pub};
  tick(day);
  await send(a.packet({action:'rotate',next:next.pub},{},next));
  tick(lifetime-day+10);
  await send(a.packet(resolve,{},next),409);
  assert.equal((await pending()).me,A);
  const wrongClock=a.packet(resolve,{},next);
  tick(61000);
  await send(wrongClock,401);
  tick(day);
  assert.deepEqual(await send(a.packet(resolve,{},next)),{retired:true});
});
test('256-slot bound, overflow replay fence, recovery and idle retention',async t=>{
  const {a,b,send,db,now,tick}=await setup(t);
  const hash=digest(a.key.pub);
  const count=async()=>Number((await query(db,'SELECT COUNT(*) AS n FROM rl_nonces WHERE owner=?',hash))[0].n);
  const v=await a();
  for(let i=2;i<256;i++)await a();
  assert.equal(await count(),256);
  tick(30000);
  const request=a.mutation(v,'share',{field:'streak',value:42});
  const refused=a.packet(request);
  await send(refused,429);
  for(let i=0;i<40;i++)await a('list',{},429);
  assert.equal(await count(),256);
  await b();
  tick(30001);
  await cleanup(db.transaction,now());
  assert.equal(await count(),0);
  await send(refused,429);
  assert.equal(await count(),0);
  tick(30000);await send(refused,401);
  assert.equal((await a()).sharing.streak,false);
  await send(a.packet(request));
  assert.equal((await a()).sharing.streak,true);
  tick(120001);await cleanup(db.transaction,now());
  assert.deepEqual(await query(db,'SELECT * FROM rl_nonces'),[]);
  assert.deepEqual(await query(db,'SELECT * FROM rl_nonce_limits'),[]);
});

test('lost enrollment response before code persistence recovers with the same key or proves retirement after expiry',async t=>{
  for(const swept of [false,true]){
    const {actor,send,db,now,tick}=await setup(t);
    const joining=actor(),proof={action:'retirement',next:null};
    await send(joining.packet(proof),401); // Never delivered. Keep the key.
    const assigned=await joining('join');
    await send(joining.packet(proof),409); // Active. Never clear.
    tick(lifetime-100);
    const resumed=await joining('join');assert.equal(resumed.me,assigned.me);assert.equal(resumed.expires,assigned.expires); // No lifetime extension.
    tick(101);
    if(swept)await cleanup(db.transaction,now());
    await joining('join',{},401);
    assert.deepEqual(await send(joining.packet(proof)),{retired:true});
    await joining('join',{},401);
    assert.deepEqual(await query(db,'SELECT code FROM rl_people WHERE auth_hash=?',digest(joining.key.pub)),[]);
    const clean=await actor()('join');
    assert.notEqual(clean.me,assigned.me);
    assert.deepEqual(clean.sharing,{room:false,badges:false,streak:false});
  }
});
test('concurrent enrollment retries and delayed first delivery converge on one private identity',async t=>{
  const {actor,send,tick,db}=await setup(t);
  const key=identity(),tab=actor(key),second=actor(key);
  const delayed=tab.packet({action:'join'});
  const skewed=tab.packet({action:'retirement',next:null});
  tick(61000);await send(skewed,401);tick(-61000);
  const [one,two]=await Promise.all([tab('join'),second('join')]);
  assert.equal(one.me,two.me);
  assert.equal((await send(delayed)).me,one.me);
  assert.equal((await query(db,'SELECT code FROM rl_people WHERE auth_hash=?',digest(key.pub))).length,1);
  await send(delayed,409);
  assert.deepEqual((await second()).sharing,{room:false,badges:false,streak:false});
});
