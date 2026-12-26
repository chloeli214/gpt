// Explicitly isolated integration gate. Never accepts a DSN or ambient PG* settings.
// Run on Unix with Node 22.13+, pg, initdb and pg_ctl already available.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import assert from 'node:assert/strict';
import {postgres} from '../social/postgres.mjs';
import {digest,lifetime} from '../social/proof.mjs';
import {fixture,identity} from './actors.mjs';
import {cleanup} from '../social/service.mjs';
import {contention} from "./pg-contention.mjs";
import {nonceOverlap,childOverlap,fingerprintOverlap} from "./pg-overlap.mjs";

for(const k of Object.keys(process.env))if(k.startsWith('PG')||k.startsWith('NETLIFY')||k.startsWith('RIIZING_FRIENDS'))delete process.env[k];
const binaries=['initdb','pg_ctl'];
const missing=binaries.filter(name=>{try{execFileSync(name,['--version']);return false}catch{return true}});
try{import.meta.resolve('pg')}catch{missing.push('pg')}
if(missing.length)throw Error('Not run. Missing isolated PostgreSQL prerequisites: '+missing.join(', '));
const {default:pg}=await import('pg');
const dir=mkdtempSync('/tmp/riizing-pg-'),data=dir+'/data';
const exec=(cmd,...args)=>execFileSync(cmd,args,{cwd:dir,env:{PATH:process.env.PATH,HOME:dir,LC_ALL:'C'}});
let started=false,pool;
const start=()=>{
  exec('pg_ctl','-D',data,'-l',dir+'/log','-o',"-c listen_addresses='' -k "+dir,'-w','start');
  started=true;
  pool=new pg.Pool({host:dir,port:5432,user:'fixture',database:'postgres',ssl:false,
    max:2,connectionTimeoutMillis:2500,query_timeout:5000,idleTimeoutMillis:10000});
};
async function stop(){
  if(pool){await pool.end();pool=null}
  if(started){exec('pg_ctl','-D',data,'-m','fast','-w','stop');started=false}
}
const rows=async(sql,...params)=>(await pool.query(sql,params)).rows;
const count=async(sql,...params)=>(await rows(sql,...params)).length;
try{
  exec('initdb','-D',data,'--no-locale','--auth-local=trust','--auth-host=reject','-U','fixture');
  start();
  const migration=file=>pool.query(readFileSync('netlify/database/migrations/'+file+'.sql','utf8'));
  await migration('20261226000100_park_friends');
  const legacy=identity(),L='0000000000000000',R='0000000000000001';
  await rows("INSERT INTO rl_people(code,auth_hash,streak) VALUES($1,$2,19),($3,'legacy',2)",L,digest(legacy.pub),R);
  await rows("INSERT INTO rl_links VALUES($1,$2,'friends')",L,R);
  await rows("INSERT INTO rl_mail VALUES($1,$2,'2026-12-24','challenge',2,1)",L,R);
  await migration('20261226000200_circle_access');
  await migration('20261226000300_circle_nonce_limit');
  await migration('20261226000400_circle_notes');
  await migration('20261226000500_study_sync');
  const db={transaction:postgres(pool)};
  const {actor,send,now,tick}=fixture(db);
  assert.deepEqual(await rows('SELECT streak,valid_until FROM rl_people WHERE code=$1',L),[{streak:19,valid_until:null}]);
  assert.deepEqual(await rows('SELECT state,instance FROM rl_links WHERE sender=$1',L),[{state:'friends',instance:null}]);
  assert.deepEqual(await rows('SELECT answer FROM rl_mail WHERE sender=$1',L),[{answer:1}]);
  await actor(legacy)('list',{},401);await actor(legacy)('join',{},401);
  await db.transaction(async q=>{
    const [r]=await q('SHOW transaction_isolation');
    assert.equal(r.transaction_isolation,'read committed');
  });
  for(const reverse of [false,true]){
    await nonceOverlap(db,pool,now(),reverse);
    await childOverlap(db,pool,now(),reverse);
  }
  for(const mode of ["leave","rotate"])await fingerprintOverlap(db,pool,now(),mode);
  await contention(db,pool,now());
  const a=actor(),b=actor(),c=actor();
  const A=(await a('join')).me,B=(await b('join')).me;
  await c('join');
  await a('request',{peer:'0000000000000000'},403);
  await a('request',{peer:B});await b('accept',{peer:A});
  const old=a.mutation(await a(),'share',{field:'streak',value:5});
  await send(a.packet(old));await a('share',{field:'streak',value:null});
  await send(a.packet(old),409);
  // Opposing requests touch the same pair in reverse order. Require ordered
  // acquisition and one winner, with no hidden timeout or duplicate edge.
  const left=actor(),right=actor();
  const l=await left('join'),r=await right('join');
  const results=await Promise.all([
    send(left.packet(left.mutation(l,'request',{peer:r.me})),[200,403]),
    send(right.packet(right.mutation(r,'request',{peer:l.me})),[200,403])
  ]);
  assert.equal(results.filter(x=>x.me).length,1);
  assert.equal(await count('SELECT state FROM rl_links WHERE sender IN ($1,$2)',l.me,r.me),1);
  const pinned=await pool.connect();
  try{
    await pinned.query('BEGIN');
    await pinned.query('SELECT code FROM rl_people WHERE code=$1 FOR UPDATE',[A]);
    await c(); // Independent user must still progress.
    await a('list',{},503);
    await assert.rejects(db.transaction(async q=>{
      await q('UPDATE rl_people SET streak=800 WHERE code=?',B);
      await q('SELECT code FROM rl_people WHERE code=? FOR UPDATE',A);
    }),e=>e.code==='55P03'); // lock timeout, not pool starvation
    assert.equal((await rows('SELECT streak FROM rl_people WHERE code=$1',B))[0].streak,null);
  }finally{await pinned.query('ROLLBACK');pinned.release()}
  assert.equal((await a()).me,A); // rolled-back connection is reusable

  // Two distinct requests with exactly one slot left. Also race identical
  // signed bytes and check no duplicate or overflow row survives.
  const limited=actor(),hash=digest(limited.key.pub);
  await limited('join');
  const exact=limited.packet({action:'list'});
  const replays=await Promise.all([send(exact,[200,409]),send(exact,[200,409])]);
  assert.equal(replays.filter(x=>x.me).length,1);
  await rows(`INSERT INTO rl_nonces(owner,nonce,expires)
    SELECT $1,'seed-'||i,$2 FROM generate_series(1,253) AS s(i)`,hash,now()+60000);
  const attempts=[limited.packet({action:'list'}),limited.packet({action:'list'})];
  const admission=await Promise.all(attempts.map(p=>send(p,[200,429])));
  assert.equal(admission.filter(x=>x.me).length,1);
  assert.equal(await count('SELECT nonce FROM rl_nonces WHERE owner=$1',hash),256);
  await send(attempts[admission.findIndex(x=>!x.me)],429);

  // Simultaneous invitations competing for the twentieth incoming slot.
  const target=actor(),x=actor(),y=actor();
  const inbox=await target('join'),vx=await x('join'),vy=await y('join');
  await rows(`INSERT INTO rl_people(code,auth_hash,valid_until)
    SELECT 'seed-'||i,'synthetic-'||i,$1 FROM generate_series(1,19) AS s(i)`,now()+lifetime*3);
  await rows(`INSERT INTO rl_links(sender,recipient,state,instance,pending_until)
    SELECT code,$1,'pending','fixture',$2 FROM rl_people WHERE code LIKE 'seed-%'`,inbox.me,now()+86400000);
  const requests=await Promise.all([[x,vx],[y,vy]].map(([user,view])=>
    send(user.packet(user.mutation(view,'request',{peer:inbox.me})),[200,429])));
  assert.equal(requests.filter(v=>v.me).length,1);
  assert.equal((await target()).incoming.length,20);

  // Two accepted friends competing for one remaining daily mail slot.
  const u=actor(),v=actor(),w=actor();
  const U=(await u('join')).me,V=(await v('join')).me,W=(await w('join')).me;
  for(const [writer,code] of [[v,V],[w,W]]){
    await writer('request',{peer:U});await u('accept',{peer:code});
  }
  const day=(await u()).day;
  await rows(`INSERT INTO rl_people(code,auth_hash,valid_until)
    SELECT 'mail-'||i,'inert-'||i,$1 FROM generate_series(1,79) AS s(i)`,now()+lifetime*3);
  await rows(`INSERT INTO rl_mail(sender,recipient,day,kind)
    SELECT code,$1,$2,'sticker' FROM rl_people WHERE code LIKE 'mail-%'`,U,day);
  const sends=await Promise.all([v,w].map(writer=>writer('challenge',{peer:U},[200,429])));
  assert.equal(sends.filter(x=>x.me).length,1);
  assert.equal(await count('SELECT kind FROM rl_mail WHERE day=$1 AND recipient=$2',day,U),80);

  const block=b.packet(b.mutation(await b(),'block',{peer:A}));
  const post=a.packet(a.mutation(await a(),'challenge',{peer:B}));
  await Promise.all([send(block),send(post,[200,403])]);
  assert.deepEqual((await a()).friends,[]);
  const revoke=a.packet({action:'leave'});
  const snapshot=a.packet(a.mutation(await a(),'share',{field:'streak',value:9}));
  await Promise.all([send(revoke),send(snapshot,[200,401])]);
  await a('list',{},401);
  await cleanup(db.transaction,now());
  assert.equal((await pool.query('SELECT * FROM rl_people WHERE code=$1',[A])).rowCount,0);
  // Race retirement checks with rotation. A live original OR replacement
  // always prevents erasure. Recheck the same key after a real server restart.
  const original=actor(),next=identity(),replacement=actor(next);
  const {me}=await original('join');
  const proof={action:'retirement',next:next.pub};
  const rotate={action:'rotate',next:next.pub};
  await Promise.all([send(original.packet(proof,{},next),409),send(original.packet(rotate,{},next))]);
  await original('list',{},401);
  const saved=replacement.packet(replacement.mutation(await replacement(),'share',{field:'streak',value:4}));
  await send(saved);
  await stop();start();db.transaction=postgres(pool);
  assert.equal((await replacement()).me,me);
  assert.equal((await replacement()).sharing.streak,true);
  await send(saved,409);
  await original('join',{},401);await a('join',{},401);
  tick(lifetime+1);
  await replacement('list',{},401);
  await Promise.all([cleanup(db.transaction,now()),send(original.packet(proof,{},next))]);
  assert.equal(await count('SELECT code FROM rl_people WHERE code=$1',me),0);
  await stop();start();db.transaction=postgres(pool);
  await replacement('join',{},401);
  assert.deepEqual(await send(original.packet(proof,{},next)),{retired:true});
  assert.equal(await count('SELECT * FROM rl_links WHERE recipient=$1',inbox.me),0);
  assert.equal(await count('SELECT * FROM rl_mail WHERE recipient=$1',U),0);
  for(const file of ['circle','circle-cleanup']){
    const fn=await import('../netlify/functions/'+file+'.mjs');
    assert.equal(typeof fn.default,'function');
  }
  console.log('Isolated PostgreSQL migrations, scoped locks, contention, privacy, cleanup and function imports passed');
}finally{
  await stop();
  rmSync(dir,{recursive:true,force:true});
}
