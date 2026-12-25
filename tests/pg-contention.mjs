// Only called by postgres.mjs, against its temporary socket-only cluster.
import assert from 'node:assert/strict';
import {fixture} from './actors.mjs';
import {digest,lifetime} from '../social/proof.mjs';
import {overlap} from './pg-overlap.mjs';
import {cleanup} from '../social/service.mjs';

export async function contention(db,pool,now){
  const count=async(sql,...values)=>(await pool.query(sql,values)).rowCount;
  for(const first of ['retirement','cleanup']){
    const start=now-lifetime-1;
    const f=fixture(db,start),user=f.actor(),hash=digest(user.key.pub);
    const {me}=await user('join');
    f.tick(lifetime+1);
    const packet=user.packet({action:'retirement',next:null});
    const retire=tx=>fixture({transaction:tx},now).send(packet);
    const sweep=tx=>cleanup(tx,now);
    if(first==='retirement')await overlap(db,'retirement vs sweep','INSERT INTO rl_nonces',retire,sweep);
    else await overlap(db,'sweep vs retirement','SELECT code,auth_hash FROM rl_people',sweep,retire);
    assert.equal(await count('SELECT code FROM rl_people WHERE code=$1',me),0);
    assert.equal(await count('SELECT digest FROM rl_retired WHERE digest=$1 AND erased=1',hash),1);
    await f.send(packet,409);
    assert.deepEqual(await f.send(user.packet({action:'retirement',next:null})),{retired:true});
    await user('join',{},401);
    console.log(first+' first: lock wait observed, both committed, replay refused')
  }

  // Block retirement after nonce reservation, then inject an SQL failure
  // after erasure. Neither failed transaction may leave partial state.
  const f=fixture(db,now-lifetime-1),user=f.actor();
  const {me}=await user('join'),hash=digest(user.key.pub);
  await user('share',{field:'streak',value:9});
  f.tick(lifetime+1);
  const proof={action:'retirement',next:null};
  for(const expected of ['55P03','22012']){
    let sqlstate;
    const fault=async fn=>{
      try{return await db.transaction(async(q,lock)=>{
        const value=await fn(q,lock);
        if(expected==='22012')await q('SELECT 1/0');
        return value
      })}catch(e){sqlstate=e.code;throw e}
    };
    const pinned=expected==='55P03'?await pool.connect():null;
    const packet=user.packet(proof);
    try{
      if(pinned){
        await pinned.query('BEGIN');
        await pinned.query('SELECT code FROM rl_people WHERE code=$1 FOR UPDATE',[me])
      }
      await fixture({transaction:fault},now).send(packet,503);
    }finally{
      if(pinned){await pinned.query('ROLLBACK');pinned.release()}
    }
    assert.equal(sqlstate,expected);
    assert.equal(await count('SELECT code FROM rl_people WHERE code=$1 AND streak=9',me),1);
    assert.equal(await count('SELECT digest FROM rl_retired WHERE digest=$1',hash),0);
    assert.equal(await count('SELECT nonce FROM rl_nonces WHERE owner=$1 AND nonce=$2',hash,packet.headers['x-circle-nonce']),0);
    await user('list',{},401);
    console.log(expected+': surfaced 503, fully rolled back, expired identity denied');
  }
  const retry=user.packet(proof);
  assert.deepEqual(await f.send(retry),{retired:true});
  await f.send(retry,409);
  assert.equal(await count('SELECT code FROM rl_people WHERE code=$1',me),0);
  assert.equal(await count('SELECT digest FROM rl_retired WHERE digest=$1',hash),1);
  console.log('fresh retry committed once and exact replay refused')
}
