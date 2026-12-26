import {webcrypto} from 'node:crypto';
const day=86400000;
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function progress(req,origin,transaction,clock=Date.now){
 if(req.url!==origin+'/study-sync'||req.method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return reply(403);
 try{
  if(Number(req.headers.get('content-length'))>802000)return reply(413);
  const raw=await req.text();if(Buffer.byteLength(raw)>802000)return reply(413);
  const data=JSON.parse(raw);
  const {action,slot,version,signer,proof,stamp,sealed}=data||{};
  if(typeof slot!=='string'||!/^[a-f0-9]{64}$/.test(slot)||!Number.isSafeInteger(version)||version<0||version>2147483646)return reply(400);
  if(action==='read'){
   return await transaction(async q=>{
    const [row]=await q('SELECT version,expires,CASE WHEN version=? THEN NULL ELSE sealed END AS payload FROM rl_sync WHERE slot=? AND sealed IS NOT NULL AND expires>?',version,slot,clock());
    if(!row)return reply(404);
    return reply(200,{version:row.version,sealed:row.payload,expires:Number(row.expires)})
   })
  }
  if(!['create','put','delete'].includes(action)||(action==='create')!==(version===0))return reply(400);
  if(action==='delete'?sealed!==null:typeof sealed!=='string'||sealed.length>800000||sealed.length<100||!/^[A-Za-z0-9+/]+={0,2}$/.test(sealed))return reply(400);
  if(!Number.isSafeInteger(stamp)||Math.abs(stamp-clock())>120000||typeof signer!=='string'||!/^04[a-f0-9]{128}$/.test(signer)||typeof proof!=='string'||!/^[a-f0-9]{128}$/.test(proof))return reply(401);
  const signed=JSON.stringify(['rl-progress-1',origin,slot,action,version,stamp,sealed]);
  const key=await webcrypto.subtle.importKey('raw',Buffer.from(signer,'hex'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await webcrypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Buffer.from(proof,'hex'),Buffer.from(signed)))return reply(401);
  return await transaction(async(q,lock)=>{
    const now=clock(),expires=now+(action==='delete'?300000:180*day);
    if(Math.abs(stamp-now)>120000)return reply(401);
    if(action==='create'){
      // Bound anonymous provisioning even across function instances.
      if(lock)await q('SELECT pg_advisory_xact_lock(76261005)');
      const [usage]=await q('SELECT COUNT(*) AS n FROM rl_sync');
      if(Number(usage.n)>=1000)return reply(429);
    }
    const rows=action==='create'?
      await q('INSERT INTO rl_sync(slot,signer,version,sealed,expires) VALUES(?,?,1,?,?) ON CONFLICT DO NOTHING RETURNING version',slot,signer,sealed,expires):
      await q('UPDATE rl_sync SET version=version+1,sealed=?,expires=? WHERE slot=? AND signer=? AND version=? AND sealed IS NOT NULL AND expires>? RETURNING version',sealed,expires,slot,signer,version,now);
    return rows.length?reply(200,{version:rows[0].version,expires}):reply(409)
  })
 }catch(e){return reply(e instanceof SyntaxError||e.name==='DataError'?400:503)}
}
export const pruneProgress=(transaction,now=Date.now())=>transaction(q=>q('DELETE FROM rl_sync WHERE expires<=?',now));
