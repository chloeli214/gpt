import {randomBytes} from 'node:crypto';
import {authenticate,authorize,reserve,erase,rotate,deleteChildren,retirement,fail} from './proof.mjs';

const furniture = new Set(('window shelf rug bed desk plant loveseat sofa lamp plushie bunting flowers lanterns event-spring event-summer event-autumn event-winter event-birthday bunny-chair blue-chair fairy-lights petal-lights cat-chime tea-table berry-kotatsu cherry-bonsai sun-pot picnic-photos night-photos rail-poster moon-poster daisy-rug turtle-plush bunny-shelf melon-lamp cloud-bed lilac-sofa mint-desk winter-wreath pumpkin-glow hoshi-clock shoji sakura-drape tatami-rug chabudai cat-cushion paper-lamp deer-pot bear-print').split(' '));
const medals = ['bear','stone','deer','cat','duck','puppy'];
const noteMax={gift:5,card:11,guest:5,pose:5,together:0,words:2,ear:2};
const actions = {
  note:['peer','kind','item'],
  join:[], list:[], leave:[], rotate:['next'], retirement:['next'], share:['field','value'], request:['peer'], accept:['peer'],
  decline:['peer'], cancel:['peer'], remove:['peer'], block:['peer'], unblock:['peer'],
  visit:['peer'], sticker:['peer','item'], challenge:['peer'], answer:['peer','day','item']
};

const exact = (x,keys)=>x && typeof x==='object' && !Array.isArray(x) &&
  Object.keys(x).length===keys.length && keys.every(k=>Object.hasOwn(x,k));
const integer = (v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
function validate(field,v){
  if(!['room','badges','streak'].includes(field))fail();
  if(v===null)return;
  if(field==='streak'){
    if(!integer(v,36500))fail();
  }else if(field==='badges'){
    if(!Array.isArray(v)||v.length>6||new Set(v).size!==v.length||!v.every(id=>medals.includes(id)))fail();
  }else{
    if(!exact(v,['wall','pieces'])||!['cream','rose','sky','mint'].includes(v.wall)||
      !Array.isArray(v.pieces)||v.pieces.length>furniture.size||
      !v.pieces.every(p=>exact(p,['id','x','y'])&&furniture.has(p.id)&&integer(p.x,100)&&integer(p.y,100))||
      new Set(v.pieces.map(p=>p.id)).size!==v.pieces.length)fail();
  }
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}});
const hkDay=now=>new Date(now+8*3600000).toISOString().slice(0,10);
const cutoff=day=>new Date(Date.parse(day)-6*86400000).toISOString().slice(0,10);
export async function cleanup(tx,now=Date.now()){
  const day=hkDay(now);
  await tx(async(q,lock='')=>{
    // Match reserve() before taking account locks. Reversing these lets
    // retirement hold a nonce while waiting for an account held by cleanup.
    await q('DELETE FROM rl_nonce_limits WHERE expires<?',now);
    await q('DELETE FROM rl_nonces WHERE expires<?',now);
    const expired=await q('SELECT code,auth_hash FROM rl_people WHERE valid_until<=? ORDER BY code LIMIT 25'+lock,now);
    await erase(q,lock,expired,{
      links:['pending_until<=?',now],
      mail:["day<? OR (day<? AND (kind='challenge' OR item IS NULL))",cutoff(day),day]
    });
  });
}
export async function friends(req,origin,transaction,time){
  const clock=time===undefined?Date.now:()=>time;
  try{
    const auth=await authenticate(req,origin,clock());
    const {b}=auth;
    if(typeof b?.action!=='string'||!Object.hasOwn(actions,b.action))fail();
    const keys=['action',...actions[b.action]];
    if(!['join','list','visit','rotate','leave','retirement'].includes(b.action))keys.push('rev','op');
    if(keys.includes('peer')){
      if(typeof b.peer!=='string'||!/^[A-F0-9]{16}$/.test(b.peer))fail();
      if(!['request','visit'].includes(b.action)){
        keys.push('instance');
        if(b.instance!==null&&(typeof b.instance!=='string'||!/^[a-f0-9]{32}$/.test(b.instance)))fail();
      }
    }
    if(!exact(b,keys))fail();
    const result=await transaction(async(q,lock='')=>{
      // Commit the reservation even if a later policy check rejects the
      // request. Only transient database failures roll back the transaction.
      if(!await reserve(q,auth,clock()))return {failure:429};
      await q('SAVEPOINT circle_action');
      try{
        if(b.action==='retirement')return await retirement(q,lock,auth,clock);
        const {self,now,retry,removed}=await authorize(q,lock,auth,clock);
        if(removed)return {left:true};
        if(b.action==='leave'){
          await erase(q,lock,[self]);
          return {left:true};
        }
        if(b.action==='rotate')await rotate(q,self,b.next,now);
        if(b.op&&!retry)await q('UPDATE rl_people SET revision=revision+1,last_op=?,last_digest=? WHERE code=?',
          b.op,auth.fingerprint,self.code);
        const data=await run(q,lock,self,retry?{action:'list'}:b,now);
        return {...data,retry};
      }catch(e){
        if(!e.http)throw e;
        await q('ROLLBACK TO SAVEPOINT circle_action');
        return {failure:e.http};
      }
    });
    if(result.failure)fail(result.failure);
    return reply(result);
  }catch(e){return reply({error:'friends'},e.http||503)}
}

async function run(q,lock,self,b,now){
  const {action,peer,field,value,item}=b;
  const me=self.code,day=hkDay(now),oldestSticker=cutoff(day);
  await deleteChildren(q,lock,
    ['(sender=? OR recipient=?) AND pending_until<=?',me,me,now],
    ["(sender=? OR recipient=?) AND (day<? OR (day<? AND (kind='challenge' OR item IS NULL)))",
      me,me,oldestSticker,day]);
  let visit;
  if(action==='share'){
    validate(field,value);
    await q('UPDATE rl_people SET '+field+'=? WHERE code=?',
      value===null||field==='streak'?value:JSON.stringify(value),me);
  }
  if(actions[action].includes('peer')){

    const pair=[me,peer,peer,me];
    const where=' WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)';
    const links=await q('SELECT * FROM rl_links'+where,...pair);
    const blocked=links.some(l=>l.state==='blocked');
    const link=links[0];
    const incoming=link?.sender===peer;
    const current=action==='unblock'?links.find(l=>l.sender===me):link;
    if(blocked&&action!=='unblock')fail(403);
    if(current&&Object.hasOwn(b,'instance')&&current.instance!==b.instance)fail(409);
    const instance=randomBytes(16).toString('hex');
    const clear=async()=>{
      await q('DELETE FROM rl_links'+where,...pair);
      // Tombstones keep today's send limits even if the pair reconnects.
      await q('UPDATE rl_mail SET item=NULL,answer=NULL'+where,...pair);
      await q('UPDATE rl_notes SET item=NULL'+where,...pair);
    };
    if(action==='unblock'){
      await q("DELETE FROM rl_links WHERE sender=? AND recipient=? AND state='blocked'",me,peer);
    }else if(action==='block'){
      if(!link)fail(403);
      await clear();
      await q("INSERT INTO rl_links(sender,recipient,state,instance) VALUES(?,?,'blocked',?)",me,peer,instance);
    }else if(action==='request'){
      if(link)fail(403);
      const count=self.quota_day===day?self.invites:0;
      if(count>=20)fail(429);
      for(const id of [me,peer]){
        if((await q("SELECT sender FROM rl_links WHERE (sender=? OR recipient=?) AND state='pending' AND pending_until>?",id,id,now)).length>=20)fail(429);
      }
      await q('UPDATE rl_people SET quota_day=?, invites=? WHERE code=?',day,count+1,me);
      await q("INSERT INTO rl_links VALUES(?,?,'pending',?,?)",me,peer,instance,now+7*86400000);
    }else if(['accept','decline','cancel'].includes(action)){
      if(link?.state!=='pending'||incoming!==(action!=='cancel'))fail(403);
      if(action==='accept'){
        for(const id of [me,peer]){
          if((await q("SELECT sender FROM rl_links WHERE (sender=? OR recipient=?) AND state='friends'",id,id)).length>=40)fail(429);
        }
        await q("UPDATE rl_links SET state='friends',instance=?,pending_until=NULL"+where,instance,...pair);
      }
      else await clear();
    }else{
      if(link?.state!=='friends')fail(403);
      if(action==='remove')await clear();
      if(action==='note'){
        if(typeof b.kind!=='string'||!Object.hasOwn(noteMax,b.kind)||!integer(item,noteMax[b.kind]))fail();
        if(b.kind==='guest'&&(await q('SELECT room FROM rl_people WHERE code=?',peer))[0].room===null)fail(403);
      }
      if(action==='visit'||action==='sticker'){
        const [owner]=await q('SELECT room FROM rl_people WHERE code=?',peer);
        if(owner.room===null)fail(403);
        visit={peer,room:JSON.parse(owner.room)};
      }
      if(action==='challenge'||action==='sticker'||action==='note'){
        if(action==='sticker'&&!integer(item,3))fail();
        for(const id of [me,peer]){
          const count=await q('SELECT kind FROM rl_mail WHERE day=? AND (sender=? OR recipient=?) UNION ALL SELECT kind FROM rl_notes WHERE day=? AND (sender=? OR recipient=?)',day,id,id,day,id,id);
          if(count.length>=80)fail(429);
        }
        if(action==='note'){
          if(!(await q('INSERT INTO rl_notes(sender,recipient,day,kind,item) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING day',me,peer,day,b.kind,item)).length)fail(409);
        }else{
        const question=new Date(day).getUTCDay();
        const sent=await q('INSERT INTO rl_mail(sender,recipient,day,kind,item) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING day',
          me,peer,day,action,action==='sticker'?item:question);
        if(!sent.length)fail(409);
        }
      }
      if(action==='answer'){
        if(!integer(item,2)||b.day!==day)fail(409);
        const changed=await q("UPDATE rl_mail SET answer=? WHERE sender=? AND recipient=? AND day=? AND kind='challenge' AND item IS NOT NULL AND answer IS NULL RETURNING day",item,peer,me,day);
        if(!changed.length)fail(409);
      }
    }
  }
  const [profile]=await q('SELECT * FROM rl_people WHERE code=?',me);
  const result={me,day,rev:profile.revision,expires:Number(profile.valid_until),instances:{},sharing:{room:profile.room!==null,badges:profile.badges!==null,streak:profile.streak!==null},
    incoming:[],outgoing:[],blocked:[],friends:[],visit};
  const rows=await q(`SELECT l.sender,l.state,l.instance,p.code,p.room,p.badges,p.streak FROM rl_links l
    JOIN rl_people p ON p.code=CASE WHEN l.sender=? THEN l.recipient ELSE l.sender END
    WHERE (l.sender=? OR l.recipient=?) AND p.valid_until>?`,me,me,me,now);
  const denied=new Set(rows.filter(r=>r.state==='blocked').map(r=>r.code));
  const mail=await q('SELECT sender,recipient,kind,item,answer,day FROM rl_mail WHERE (sender=? OR recipient=?) AND item IS NOT NULL AND day>=?',me,me,
    oldestSticker);
  const notes=await q('SELECT * FROM rl_notes WHERE (sender=? OR recipient=?) AND item IS NOT NULL AND day>=? ORDER BY day DESC',me,me,oldestSticker);
  for(const r of rows){
    if(denied.has(r.code)){
      if(r.state==='blocked'&&r.sender===me){result.blocked.push(r.code);result.instances[r.code]=r.instance}
      continue;
    }
    result.instances[r.code]=r.instance;
    if(r.state==='pending'){
      result[r.sender===me?'outgoing':'incoming'].push(r.code);
      continue;
    }
    const f={code:r.code,open:r.room!==null,stickers:[],sent:[]};
    if(r.badges!==null)f.badges=JSON.parse(r.badges);
    if(r.streak!==null)f.streak=r.streak;
    for(const m of mail){
      if(m.recipient===r.code&&m.day===day)f.sent.push(m.kind);
      if(m.sender!==r.code)continue;
      if(m.kind==='sticker')f.stickers.push({day:m.day,item:m.item});
      else if(m.day===day)f.challenge={item:m.item,answer:m.answer};
    }
    const pair=notes.filter(n=>n.sender===r.code||n.recipient===r.code);
    f.notes=[];
    for(const n of pair){
      const mine=n.sender===me;
      if(mine&&n.day===day)f.sent.push(n.kind);
      if(['ear','words'].includes(n.kind)){
        if(n.day!==day||(!mine&&!f.sent.includes(n.kind)&&!pair.some(x=>x.kind===n.kind&&x.sender===me&&x.day===day)))continue;
      }
      f.notes.push({mine,kind:n.kind,item:n.item,day:n.day});
    }
    if(!f.notes.length)delete f.notes;
    result.friends.push(f);
  }
  return result;
}
