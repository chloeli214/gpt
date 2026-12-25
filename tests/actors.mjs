import assert from 'node:assert/strict';
import {generateKeyPairSync,randomBytes,sign} from 'node:crypto';
import {friends} from '../social/service.mjs';
import {store} from '../social/sqlite.mjs';

export const origin='http://127.0.0.1:4289';
const id=()=>randomBytes(16).toString('hex');
export function identity(){
  const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const {x,y}=publicKey.export({format:'jwk'});
  const pub='04'+[x,y].map(s=>Buffer.from(s,'base64url').toString('hex')).join('');
  return {pub,proof:data=>sign('sha256',Buffer.from(data),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('hex')}
}
export function fixture(db,start=Date.parse('2026-12-24T15:59:59Z'),endpoint=origin){
  let now=start;
  const send=async(packet,status=200)=>{
    const r=await friends(new Request(endpoint+'/friends-api',packet),endpoint,db.transaction,now);
    const data=await r.json();
    if(Array.isArray(status))assert.ok(status.includes(r.status),JSON.parse(packet.body).action+' returned '+r.status);
    else assert.equal(r.status,status,JSON.parse(packet.body).action+' returned '+r.status);
    assert.match(r.headers.get('cache-control'),/no-store/);
    return data
  };
  function actor(key=identity()){
    const packet=(b,headers={},next)=>{
      const body=JSON.stringify(b),nonce=id(),stamp=String(now);
      const msg=['circle-v2',endpoint,'POST /friends-api',key.pub,stamp,nonce,body].join('\n');
      return {method:'POST',body,headers:{origin:endpoint,'content-type':'application/json','x-circle-key':key.pub,
        'x-circle-nonce':nonce,'x-circle-time':stamp,'x-circle-proof':key.proof(msg),
        ...(next?{'x-circle-next':next.proof(msg)}:{}),...headers}};
    };
    const mutation=(view,action,fields={})=>({action,...fields,op:id(),rev:view.rev,
      ...(fields.peer&&action!=='request'?{instance:view.instances[fields.peer]??null}:{})});
    const user=async(action='list',fields={},status=200,override={})=>{
      let b={action,...fields};
      if(!['join','list','visit','leave','rotate'].includes(action))
        b=mutation(await user(),action,fields);
      return send(packet(b,override),status);
    };
    return Object.assign(user,{key,packet,mutation});
  }
  return {db,actor,send,now:()=>now,tick:(ms=1000)=>now+=ms}
}
export async function setup(t,database=store()){
  t.after(()=>database.close());
  const f=fixture(database);
  const a=f.actor(),b=f.actor(),c=f.actor();
  const A=(await a('join')).me,B=(await b('join')).me,C=(await c('join')).me;
  const connect=async()=>{await a('request',{peer:B});await b('accept',{peer:A})};
  return {...f,a,b,c,A,B,C,connect};
}
