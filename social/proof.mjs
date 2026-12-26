import {createHash,webcrypto,randomBytes} from 'node:crypto';
const subtle=webcrypto.subtle;
const dayMs=86400000;
export const lifetime=90*dayMs;
export const fail=(http=400)=>{throw Object.assign(Error('circle'),{http})};
export const digest=value=>createHash('sha256').update(value).digest('hex');
const isId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
async function verify(pub,signature,message){
  if(typeof pub!=='string'||!/^04[a-f0-9]{128}$/.test(pub)||!signature||!/^[a-f0-9]{128}$/.test(signature))fail(401);
  try{
    const key=await subtle.importKey('raw',Buffer.from(pub,'hex'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(await subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Buffer.from(signature,'hex'),Buffer.from(message)))return;
  }catch{}
  fail(401);
}
export async function authenticate(req,origin,now){
  if(req.method!=='POST'||req.url!==origin+'/friends-api'||req.headers.get('origin')!==origin||
     req.headers.get('content-type')!=='application/json')fail(403);
  const h=k=>req.headers.get('x-circle-'+k);
  const pub=h('key'),nonce=h('nonce'),stamp=h('time');
  if(req.headers.has('authorization')||!isId(nonce)||!/^\d{13}$/.test(stamp)||Math.abs(now-Number(stamp))>60000)fail(401);
  const raw=await req.text();
  if(Buffer.byteLength(raw)>6000)fail(413);
  const message=['circle-v2',origin,'POST /friends-api',pub,stamp,nonce,raw].join('\n');
  await verify(pub,h('proof'),message);
  let b;
  try{b=JSON.parse(raw)}catch{fail()}
  if(b?.action==='rotate'||(b?.action==='retirement'&&b.next!==null))await verify(b.next,h('next'),message);
  return {hash:digest(pub),nonce,stamp:Number(stamp),fingerprint:digest(raw),b};
}

// Independent of membership: even a correctly signed request sent before
// enrollment must not become valid when the same key later joins.
export async function reserve(q,{hash,stamp,nonce},now){
  // The upsert serializes reservations only for this key, even before join.
  // A refused packet must stay refused after a slot is freed. Saturation
  // covers the entire currently admissible timestamp range with one fence.
  const [limit]=await q(`INSERT INTO rl_nonce_limits(owner,blocked_through,expires)
    VALUES(?,0,?) ON CONFLICT(owner) DO UPDATE SET expires=CASE
    WHEN rl_nonce_limits.expires>excluded.expires THEN rl_nonce_limits.expires
    ELSE excluded.expires END RETURNING blocked_through`,hash,now+120000);
  if(stamp<=Number(limit.blocked_through))return false;
  await q('DELETE FROM rl_nonces WHERE owner=? AND expires<?',hash,now);
  if((await q('SELECT nonce FROM rl_nonces WHERE owner=? LIMIT 256',hash)).length>=256){
    await q('UPDATE rl_nonce_limits SET blocked_through=? WHERE owner=?',now+60000,hash);
    return false;
  }
  const inserted=await q('INSERT INTO rl_nonces VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING nonce',hash,nonce,stamp+60000);
  if(!inserted.length)fail(409);
  return true;
}

// A pair of failed logins cannot distinguish clock skew from expiry. Require
// proof of both keys and serialize with every possible in-flight handoff.
// Never report safe erasure while either key is active or the original
// identity is unknown. Expired rows are retired under the same locks.
export async function retirement(q,lock,{hash,b,stamp},clock){
  const target=b.next===null?hash:digest(b.next);
  const rows=await q('SELECT code,auth_hash,valid_until FROM rl_people WHERE auth_hash IN (?,?) ORDER BY code'+lock,hash,target);
  const now=clock();
  if(Math.abs(now-stamp)>60000)fail(401);
  if(rows.some(r=>!r.valid_until||Number(r.valid_until)>now))fail(409);
  await erase(q,lock,rows);
  if(!(await q('SELECT digest FROM rl_retired WHERE digest=?',hash)).length)fail(401);
  return {retired:true};
}

// Both participants are locked in primary-key order before inspecting the pair.
// Recheck the credential after waiting for locks, including concurrent retirement.
export async function authorize(q,lock,auth,clock){
  const {hash,b,stamp,fingerprint}=auth;
  if(b.action==='join'){
    await q('INSERT INTO rl_people(code,auth_hash,valid_until) VALUES(?,?,?) ON CONFLICT(auth_hash) DO NOTHING',
      randomBytes(8).toString('hex').toUpperCase(),hash,clock()+lifetime);
    if((await q('SELECT 1 FROM rl_retired WHERE digest=?',hash)).length)fail(401);
  }
  const [account]=await q('SELECT code FROM rl_people WHERE auth_hash=?',hash);
  if(!account){
    if(b.action==='leave'&&(await q('SELECT 1 FROM rl_retired WHERE digest=? AND erased=1',hash)).length)return {removed:true};
    fail(401);
  }
  const me=account.code;
  const records=await q('SELECT * FROM rl_people WHERE code IN (?,?) ORDER BY code'+lock,me,b.peer??me);
  const self=records.find(p=>p.code===me);
  const now=clock();
  if(!self||self.auth_hash!==hash||Number(self.valid_until)<=now||Math.abs(now-stamp)>60000)fail(401);
  if(b.peer===me)fail();
  if(b.peer&&!records.some(r=>r.code===b.peer&&Number(r.valid_until)>now))fail(403);
  let retry=false;
  if(!['join','list','visit','leave','rotate'].includes(b.action)){
    if(!isId(b.op)||!Number.isSafeInteger(b.rev)||b.rev<0)fail();
    if(b.op===self.last_op){
      if(self.last_digest!==fingerprint)fail(409);
      retry=true;
    }else{
      if(b.rev!==self.revision)fail(409);
    }
  }
  return {self,now,retry};
}

export async function rotate(q,self,next,now){
  const hash=digest(next);
  if((await q('SELECT 1 FROM rl_retired WHERE digest=?',hash)).length||
     (await q('SELECT 1 FROM rl_people WHERE auth_hash=?',hash)).length)fail(409);
  await q('INSERT INTO rl_retired(digest,erased) VALUES(?,0)',self.auth_hash);
  try{
    await q('UPDATE rl_people SET auth_hash=?,valid_until=?,revision=revision+1,last_op=NULL,last_digest=NULL WHERE code=?',
      hash,now+lifetime,self.code);
  }catch(e){
    if(e.code==='23505'&&e.constraint==='rl_people_auth_hash_key')fail(409);
    throw e
  }
  // The unique index now protects this assignment. At READ COMMITTED the
  // old owner may have retired between the two optimistic reads. Check again
  // in a new statement after claiming the key, exactly as join does. A
  // conflict rolls back the entire action, including our own retirement.
  if((await q('SELECT 1 FROM rl_retired WHERE digest=?',hash)).length)fail(409);
}

// Lock the complete child set in primary key order, links before mail.
// In particular, a batch must not alternate between tables per account.
export async function deleteChildren(q,lock,links,mail){
  for(const [table,key,[where,...args]] of [
    ['rl_links','sender,recipient',links],
    ['rl_mail','sender,recipient,day,kind',mail],
    ['rl_notes','sender,recipient,day,kind',mail]
  ]){
    const predicate=lock
      ? `(${key}) IN (SELECT ${key} FROM ${table} WHERE ${where} ORDER BY ${key}${lock})`
      : where;
    await q(`DELETE FROM ${table} WHERE ${predicate}`,...args);
  }
}

export async function erase(q,lock,people,expiry){
  if(!people.length&&!expiry)return;
  const codes=people.map(p=>p.code);
  const slots=codes.map(()=>'?').join(',');
  const match=codes.length?`(sender IN (${slots}) OR recipient IN (${slots}))`:'1=0';
  const children=condition=>condition
    ? [match+' OR ('+condition[0]+')',...codes,...codes,...condition.slice(1)]
    : [match,...codes,...codes];
  for(const row of people)await q('INSERT INTO rl_retired(digest,erased) VALUES(?,1)',row.auth_hash);
  await deleteChildren(q,lock,children(expiry?.links),children(expiry?.mail));
  if(codes.length)await q(`DELETE FROM rl_people WHERE code IN (${slots})`,...codes);
}
