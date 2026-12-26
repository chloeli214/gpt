import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './actors.mjs';
import {cleanup} from '../social/service.mjs';
const send=(actor,peer,kind,item=0,status=200)=>actor('note',{peer,kind,item},status);
test('private by default, closed guestbook, allowlisted messages, quotas and blocking',async t=>{
 const {a,b,c,A,B,connect}=await setup(t);
 await send(a,B,'card',0,403);await connect();
 await send(c,B,'gift',0,403);await send(a,B,'guest',0,403);
 await send(a,B,'gift','test',400);await send(a,B,'pose',6,400);
 await send(a,B,'__proto__',0,400);await send(a,B,'card',11);
 await send(a,B,'card',0,409);await send(a,B,'together');
 await b('share',{field:'room',value:{wall:'cream',pieces:[]}});
 await send(a,B,'guest',2);await send(a,B,'pose',5);await send(a,B,'gift',1);
 assert.equal((await b()).friends[0].notes.length,5);
 await b('block',{peer:A});await send(a,B,'words',0,403);
 assert.equal((await a()).friends.length,0);
 await b('unblock',{peer:A});await connect();
 assert.equal((await a()).friends[0].notes,undefined);
 await send(a,B,'card',2,409);
});
test('duels hide rival choices until submission, expire and cascade on opt-out',async t=>{
 const {a,b,A,B,connect,tick,now,db}=await setup(t);await connect();
 for(const kind of ['ear','words']){
   await send(a,B,kind,1);assert.equal((await b()).friends[0].notes?.some(n=>n.kind===kind)||false,false);
   await send(b,A,kind,2);assert.equal((await a()).friends[0].notes.filter(n=>n.kind===kind).length,2)
 }
 await send(b,A,'gift');tick(86400000);
 assert.equal((await a()).friends[0].notes.length,1);
 tick(7*86400000);await cleanup(db.transaction,now());
 assert.equal((await db.transaction(q=>q('SELECT * FROM rl_notes'))).length,0);
 await send(a,B,'card');await a('leave');
 assert.equal((await db.transaction(q=>q('SELECT * FROM rl_notes'))).length,0);
});
test('single revision retry, replay rejection, blocked race, and stale instance after reconnect',async t=>{
 const {a,b,A,B,connect,send:post,db}=await setup(t);await connect();
 const view=await a(),body=a.mutation(view,'note',{peer:B,kind:'card',item:3});
 const packet=a.packet(body);await post(packet);await post(packet,409);
 assert.equal((await post(a.packet(body))).retry,true);
 assert.equal((await b()).friends[0].notes.length,1);
 const stale=a.mutation(await a(),'note',{peer:B,kind:'gift',item:2});
 await Promise.all([post(a.packet(stale),[200,403,409]),b('block',{peer:A})]);
 assert.deepEqual((await a()).friends,[]);
 assert.equal((await db.transaction(q=>q('SELECT * FROM rl_notes WHERE item IS NOT NULL'))).length,0);
 await b('unblock',{peer:A});await connect();
 await post(a.packet({...stale,rev:(await a()).rev}),409);
 assert.equal((await b()).friends[0].notes,undefined)
});
test('notes and prior mail share the daily limit and tomorrow works',async t=>{
 const {a,b,A,B,connect,db,actor,tick}=await setup(t);await connect();
 const {day}=await a();
 for(let i=0;i<10;i++){
  const c=actor(),peer=(await c('join')).me;
  await db.transaction(async q=>{
    for(const kind of ['card','gift','together','guest','pose','ear','words'])
      await q('INSERT INTO rl_notes VALUES(?,?,?,?,?)',peer,A,day,kind,0);
    await q("INSERT INTO rl_mail(sender,recipient,day,kind,item) VALUES(?,?,?,'sticker',1)",peer,A,day)
  })
 }
 await send(a,B,'card',0,429);await b('challenge',{peer:A},429);
 tick(86400000);await send(a,B,'card')
});
