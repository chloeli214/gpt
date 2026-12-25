import assert from 'node:assert/strict';
import {fixture,identity} from './actors.mjs';
import {digest} from '../social/proof.mjs';
import {cleanup} from '../social/service.mjs';

// Hold an actual row lock until the second session is observably blocked.
// No third connection, sleep ordering, artificial lock or retry loop.
export async function overlap(db,name,prefix,first,second){
  let signal,paused=false,observed=false;
  const ready=new Promise(resolve=>{signal=resolve}),errors=[];
  const wrap=hold=>async fn=>{
    try{
      return await db.transaction((q,lock)=>fn(async(sql,...args)=>{
        const result=await q(sql,...args);
        if(hold&&!paused&&sql.startsWith(prefix)){
          paused=true;signal();
          const until=Date.now()+1100;
          do{
            await q('SELECT pg_stat_clear_snapshot()');
            const [check]=await q(`SELECT EXISTS(SELECT 1 FROM pg_stat_activity
              WHERE pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`);
            if(check.waiting){observed=true;break}
            await new Promise(resolve=>setTimeout(resolve,5));
          }while(Date.now()<until);
          assert.ok(observed,'missing PostgreSQL lock wait: '+name);
        }
        return result;
      },lock))
    }catch(e){errors.push(e.code||e.message);throw e}
  };
  const p=first(wrap(true));
  await Promise.race([ready,p]);
  const results=await Promise.allSettled([p,second(wrap(false))]);
  assert.deepEqual(errors,[],name+' SQL errors: '+errors.join(','));
  for(const r of results)if(r.status==='rejected')throw r.reason;
  assert.ok(observed);
  console.log(name+': verified lock wait and two successful commits')
}

export async function nonceOverlap(db,pool,now,reverse){
  const f=fixture(db,now-130000),a=f.actor(),hash=digest(a.key.pub);
  await a('join');f.tick(130000);
  const p=a.packet({action:'list'});
  const list=tx=>fixture({transaction:tx},now).send(p);
  const sweep=tx=>cleanup(tx,now);
  if(reverse)await overlap(db,'sweep vs ordinary nonce reservation','DELETE FROM rl_nonce_limits',sweep,list);
  else await overlap(db,'ordinary nonce reservation vs sweep','INSERT INTO rl_nonce_limits',list,sweep);
  assert.equal((await pool.query('SELECT nonce FROM rl_nonces WHERE owner=$1',[hash])).rowCount,1);
  await f.send(p,409);
  assert.equal((await pool.query('SELECT owner FROM rl_nonce_limits WHERE owner=$1',[hash])).rowCount,1)
}

export async function childOverlap(db,pool,now,reverse){
  const f=fixture(db,now-8*86400000),a=f.actor(),b=f.actor();
  const A=(await a('join')).me,B=(await b('join')).me;
  await a('request',{peer:B});await b('accept',{peer:A});
  await a('challenge',{peer:B});await b('remove',{peer:A});
  await a('request',{peer:B}); // now have a pending invitation plus a mail tombstone
  f.tick(8*86400000);
  const list=b.packet({action:'list'}),leave=a.packet({action:'leave'});
  assert.equal((await pool.query('SELECT * FROM rl_links WHERE sender=$1 AND pending_until<=$2',[A,now])).rowCount,1);
  assert.equal((await pool.query('SELECT * FROM rl_mail WHERE sender=$1 AND item IS NULL',[A])).rowCount,1);
  const prune=tx=>fixture({transaction:tx},now).send(list);
  const erase=tx=>fixture({transaction:tx},now).send(leave);
  if(reverse)await overlap(db,'deletion vs expired links and mail','DELETE FROM rl_links',erase,prune);
  else await overlap(db,'expired links and mail vs deletion','DELETE FROM rl_links',prune,erase);
  for(const table of ['rl_links','rl_mail']){
    assert.equal((await pool.query('SELECT * FROM '+table+' WHERE sender=$1 OR recipient=$1',[A])).rowCount,0);
  }
  await a('list',{},401);assert.deepEqual((await b()).incoming,[]);
}

export async function fingerprintOverlap(db,pool,now,mode){
  const f=fixture(db,now),a=f.actor(),b=f.actor(),target=digest(b.key.pub);
  const A=(await a('join')).me,B=(await b('join')).me;
  const next=identity(),rotate={action:'rotate',next:b.key.pub};
  const packet=a.packet(rotate,{},b.key);
  let interleaved=false;
  // Complete a concurrent owner's transition between the first history
  // read and the active-key query, with real proof of BOTH synthetic keys.
  const tx=fn=>db.transaction((q,lock)=>fn(async(sql,...args)=>{
    const result=await q(sql,...args);
    if(!interleaved&&sql.startsWith('SELECT 1 FROM rl_retired')&&args[0]===target){
      assert.equal(result.length,0);interleaved=true;
      if(mode==='leave')await b('leave');
      else await f.send(b.packet({action:'rotate',next:next.pub},{},next));
    }
    return result;
  },lock));
  const result=await fixture({transaction:tx},now).send(packet,409);
  assert.ok(interleaved);
  const both=await pool.query('SELECT 1 FROM rl_people p JOIN rl_retired r ON p.auth_hash=r.digest');
  assert.equal(both.rowCount,0,'active and retired fingerprint overlap after '+mode);
  assert.equal(result.error,'friends');
  assert.equal((await a()).me,A);
  await b('list',{},401);
  if(mode==='rotate')assert.equal((await f.actor(next)()).me,B);
  const nonce=packet.headers['x-circle-nonce'];
  assert.equal((await pool.query('SELECT 1 FROM rl_nonces WHERE owner=$1 AND nonce=$2',[digest(a.key.pub),nonce])).rowCount,1);
  await f.send(packet,409);
  await f.send(a.packet(rotate,{},b.key),409);
  console.log('rotation vs target '+mode+': 409, no active/retired overlap, original signer preserved')
}
