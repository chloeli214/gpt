;(()=>{
 'use strict';
 const M=ML,{S,T,btn,h}=M;
 if(!M.local?.syncLink||M.loadFailed)return;
 const subtle=crypto.subtle,enc=new TextEncoder(),json=v=>JSON.stringify(v,(_,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
 const algo={name:'ECDSA',namedCurve:'P-256'};
 const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const hash=async text=>hex(await subtle.digest('SHA-256',enc.encode(text)));
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 function base64(buf){
   const a=new Uint8Array(buf);let result='';
   for(let i=0;i<a.length;i+=8192)result+=String.fromCharCode(...a.subarray(i,i+8192));
   return btoa(result)
 }
 const error=status=>Object.assign(Error('study sync'),{status});
 async function access(code){
   if(!/^[a-f0-9]{48}$/.test(code))throw error(404);
   const tag='rl-sync-v1|'+location.origin+'|';
   const slot=await hash(tag+'index|'+code);
   const key=await subtle.importKey('raw',await subtle.digest('SHA-256',enc.encode(tag+'encrypt|'+code)),'AES-GCM',false,['encrypt','decrypt']);
   return {slot,key}
 }
 async function request(body){
   const r=await fetch('/study-sync',{method:'POST',body:json(body),headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(14000)});
   if(!r.ok)throw error(r.status);
   return r.json()
 }
 const aad=(slot,version)=>enc.encode(slot+'|'+version);
 async function write(action,{slot,key},secret,version,progress){
   let sealed=null;
   if(action!=='delete'){
     const iv=random(12);
     sealed=base64(iv)+base64(await subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(slot,version+1)},key,enc.encode(json({secret,progress}))));
     if(sealed.length>800000)throw error(413)
   }
   const stamp=Date.now();
   const signing=await subtle.importKey('pkcs8',bytes(secret.private),algo,false,['sign']);
   const msg=json(['rl-progress-1',location.origin,slot,action,version,stamp,sealed]);
   const proof=hex(await subtle.sign({name:'ECDSA',hash:'SHA-256'},signing,enc.encode(msg)));
   return request({slot,action,stamp,version,proof,signer:secret.public,sealed})
 }
 async function read({slot,key},version=0){
   const r=await request({action:'read',slot,version});
   if(!r.sealed)return r;
   const buf=bytes(r.sealed);
   const plain=await subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:aad(slot,r.version)},key,buf.subarray(12));
   return {...r,...JSON.parse(new TextDecoder().decode(plain))}
 }
 const union=(a,b)=>[...new Set([...a,...b])];
 function maximum(a,b){
   return Object.fromEntries(union(Object.keys(a),Object.keys(b)).map(k=>[k,!Object.hasOwn(b,k)||a[k]>b[k]?a[k]:b[k]]))
 }
 // Reconcile each mutable card against this device's last common snapshot.
 function combine(local,remote,base={}){
   const map={};
   for(const k of union(Object.keys(remote),Object.keys(local))){
     const l=local[k],r=remote[k],prior=base[k];
     const result=json(l)===json(prior)?r:json(r)===json(prior)?l:l??r;
     if(result!==undefined)Object.defineProperty(map,k,{value:result,enumerable:true});
   }
   return map
 }
 const terms=new Set(M.C.words.map(w=>w.ko));
 const dict=(o,known)=>Object.fromEntries(Object.entries(o).filter(([k])=>known.has(k)));
 const collect=s=>({
   history:s.history.map(({uid,day,kind,id,xp,earned,turns,companion,score,total})=>({uid,day,kind,id,xp,earned,turns,companion,score,total})),
   attempts:s.attempts.map(({id,lesson,day,ok,independent})=>({id,lesson,day,ok,independent})),
   seconds:s.seconds,assessments:s.assessments,recalls:s.world.recalls,
   review:s.review,retention:s.retention,saved:s.saved,bookmarks:s.bookmarks,
   stars:dict(s.shelf.saved,terms),misses:dict(s.shelf.misses,terms),
   patterns:s.plus.patterns,level:s.profile.level,placement:s.placement,
   wins:s.pocket.wins.filter(x=>x.startsWith('fan-'))
 });
 function applyTo(state,x){
   for(const k of ['history','attempts','seconds','assessments','review','retention','saved','bookmarks','placement'])state[k]=x[k];
   state.profile.level=x.level;state.world.recalls=x.recalls;state.plus.patterns=x.patterns;
   state.pocket.wins=state.pocket.wins.filter(k=>!k.startsWith('fan-')).concat(x.wins);
   for(const [key,field] of [['saved','stars'],['misses','misses']]){
     const local=state.shelf[key];
     for(const k of Object.keys(local))if(terms.has(k))delete local[k];
     for(const [k,v] of Object.entries(x[field]))if(terms.has(k))local[k]=v
   }
 }
 function checked(x){
   const copy=structuredClone(S);applyTo(copy,x);
   const safe=collect(M.validateBackup(copy));
   if(safe.history.length!==x.history.length||safe.attempts.length!==x.attempts.length)throw error(422);
   return safe
 }
 function merge(a,b,base){
   const out={...a},seen=new Set(a.history.map(row=>row.uid));
   out.history=[...a.history,...b.history.filter(row=>!seen.has(row.uid))].sort((x,y)=>x.day.localeCompare(y.day)||x.uid.localeCompare(y.uid));
   // Older attempts have no IDs. Retain the larger multiplicity of identical rows.
   const count=new Map();
   for(const x of a.attempts)count.set(json(x),(count.get(json(x))||0)+1);
   out.attempts=a.attempts.concat(b.attempts.filter(x=>{
     const k=json(x),n=count.get(k)||0;count.set(k,n-1);return n<=0
   })).sort((x,y)=>x.day.localeCompare(y.day)||json(x).localeCompare(json(y)));
   for(const k of ['seconds','assessments','recalls','misses','patterns'])out[k]=maximum(a[k],b[k]);
   for(const k of ['review','retention','stars'])out[k]=combine(a[k],b[k],base?.[k]);
   for(const k of ['bookmarks','saved']){
     const asMap=xs=>Object.fromEntries(xs.map(x=>[x,true]));
     out[k]=Object.keys(combine(asMap(a[k]),asMap(b[k]),asMap(base?.[k]||[]))).sort()
   }
   out.wins=union(a.wins,b.wins).sort();
   out.level=base&&a.level===base.level?b.level:base&&b.level===base.level?a.level:Math.max(a.level,b.level);
   out.placement=!a.placement||b.placement?.level>a.placement.level?b.placement:a.placement;
   return out
 }
 const baseline=x=>Object.fromEntries(['level','review','retention','bookmarks','stars','saved'].map(k=>[k,x[k]]));
 // No stale tab may adopt a replacement link by clicking an old control.
 let vault,busy=false,timer,poll,linked=false,lastStatus='',again=false;
 const status=x=>{lastStatus=x;document.querySelectorAll('[data-sync-status]').forEach(e=>e.textContent=x)};
 const unavailable=()=>T('This pass changed in another tab. Reopen it before syncing.','其他分頁已變更通行證，請重新開啟。');
 async function guard(){
   await M.local.flush();
   if(!vault||!M.local.writable||!await vault.current())throw error(412)
 }
 function ui(){
   const active=!!vault?.value;
   const action=(key,label)=>btn('study-action',key,label,'btn outline');
   return '<section class="panel"><h2>'+T('Study sync','學習同步')+'</h2><p data-sync-status role="status">'+h(lastStatus)+'</p>'+
    '<p>'+T('Sync completed activities, scores, study time, level, saved course words, grammar bookmarks and review progress. Diaries, photos, chats, unfinished exercises, purchases, coins and Friends stay on this device.','同步已完成活動、成績、學習時間、程度、已儲存的課程詞彙、文法書籤和複習進度。日記、照片、對話、未完成練習、購買、金幣及好友只保留在本機。')+'</p>'+
    '<p>'+T('Only pair your own passes. Anyone with the code can read, change or delete synced progress. The encrypted copy expires after 180 days without a sync refresh. Local progress stays here.','只配對自己的通行證。擁有代碼的人可讀取、更改或刪除同步進度。加密副本在 180 天未更新後到期。本機進度會保留。')+'</p>'+
    (!vault?'':active?'<div class="actions">'+action('now',T('Sync now','立即同步'))+action('show',T('Show pairing code','顯示配對碼'))+action('unlink',T('Disconnect this device','中斷這部裝置'))+action('delete',T('Delete cloud copy for all devices','刪除所有裝置共用的雲端副本'))+'</div>':
     action('new',T('Start on this device','在這部裝置開始'))+'<form data-form="pair-study" class="paper-form"><label class="field">'+T('Or enter the code from your first device','或輸入第一部裝置的配對碼')+'<input type="password" name="pairing" maxlength="80" required autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="btn primary">'+T('Pair & merge','配對並合併')+'</button></form>')+'</section>'
 }
 M.route('sync',()=>M.phonePage(T('Automatic sync','自動同步'),ui()+'<p>'+T('Use the same browser on each device. Allow a moment after studying, then look for Synced. Offline changes are retried when you return. Each completed activity is kept. For overlapping study timers and identical attempts the larger count is kept.','每部裝置請固定使用同一瀏覽器。學習後請稍候並確認已同步。離線進度會在重新連線後重試。保留已完成活動，重疊計時和相同作答次數取較大值。')+'</p>'));
 const settings=M.settings;
 M.settings=()=>btn('go','sync','☁ '+T('Study sync','學習同步'),'btn primary')+settings();
 const phone=M.routes.phone;
 M.routes.phone=()=>phone().replace('<div class="rl-inbox">',()=>'<div class="rl-inbox">'+btn('go','sync','☁ '+T('Study sync','學習同步')+' · <span data-sync-status>'+h(lastStatus)+'</span>','rl-next'));
 const show=()=>M.drawer(T('Private pairing code','私人配對碼'),'<p>'+T('On your other device, sign in to a local pass and go to Settings → Study sync. Keep this code private.','在另一部裝置登入本機通行證，前往設定 → 學習同步。請保密此代碼。')+'</p><code id="pair-secret" style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">'+vault.value.code+'</code><div class="actions">'+btn('study-copy','',T('Copy','複製'),'btn primary')+'</div>');
 const clearCode=()=>{const el=document.querySelector('#pair-secret');if(el){el.textContent='';M.closeDrawer()}};
 document.querySelector('#drawer').addEventListener('close',clearCode);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearCode()});
 M.on('study-copy',async()=>{try{await guard();await navigator.clipboard.writeText(vault.value.code);M.toast(T('Copied','已複製'))}catch{M.toast(T('Select the code to copy it.','請選取代碼複製。'))}});
 function schedule(){
   clearTimeout(timer);timer=null;clearInterval(poll);
   linked=!!vault?.value;
   if(linked)poll=setInterval(()=>{if(!document.hidden)run('auto')},60000)
 }
 M.queueStudySync=()=>{
   if(!linked||timer)return;
   timer=setTimeout(()=>{timer=null;run('saved')},1400)
 };
 async function run(action,code){
   if(!vault||busy){if(busy&&['auto','saved'].includes(action))again=true;return}
   const link=vault.value,starting=['new','pair'].includes(action);
   if(starting===!!link)return;
   busy=true;
   try{
     await guard();
     if(action==='show'){show();return}
     if(action==='unlink'){
       if(confirm(T('Stop syncing here? Keep your code to reconnect.','停止本機同步？請保留代碼以便重新連接。'))){
         await vault.saveLink(null);schedule();status(T('Off','關閉'));M.render()
       }
       return
     }
     if(action==='delete'&&!confirm(T('Delete the encrypted cloud copy and revoke this code everywhere? Local progress stays.','刪除雲端副本並在所有裝置撤銷此代碼？本機進度會保留。')))return;
     if(starting&&!confirm(T('Enable encrypted online sync and combine progress on your own devices?','開啟加密網上同步並合併自己的裝置進度？')))return;
     if(action==='saved'&&await hash(json(collect(S)))===link.fingerprint)return;
     if(!navigator.onLine)throw error(503);
     status(T('Connecting…','連線中…'));
     const token=action==='new'?hex(random(24)):link?.code||code;
     const accessKey=await access(token);
     let secret=link?.secret,remote,version=link?.version||0;
     if(action==='new'){
       const keys=await subtle.generateKey(algo,true,['sign','verify']);
       secret={private:base64(await subtle.exportKey('pkcs8',keys.privateKey)),public:hex(await subtle.exportKey('raw',keys.publicKey))}
     }else{
       remote=await read(accessKey,version);
       if(remote.version<version)throw error(409);
       if(remote.secret)secret=remote.secret;
       version=remote.version
     }
     await guard();
     if(action==='delete'){
       await write('delete',accessKey,secret,version,null);
       await vault.saveLink(null);schedule();status(T('Deleted · local pass kept','已刪除 · 保留本機通行證'));M.render();return
     }
     if(remote?.progress){
       const a=collect(S),next=merge(a,checked(remote.progress),link?.base);
       if(json(a)!==json(next)){
         applyTo(S,next);M.save();await guard()
       }
     }
     const snapshot=structuredClone(collect(S)),fingerprint=await hash(json(snapshot));
     const same=remote?.progress?json(snapshot)===json(remote.progress):fingerprint===link?.fingerprint;
     if(!same||remote?.expires-Date.now()<150*86400000){
       await guard();
       const saved=await write(version?'put':'create',accessKey,secret,version,snapshot);version=saved.version
     }
     await guard();
     if(version!==link?.version||link.fingerprint!==fingerprint){
       await vault.saveLink({code:token,version,secret,fingerprint,base:baseline(snapshot)})
     }
     if(starting){schedule();if(M.current==='sync')M.render();if(action==='new')show()}
     if(starting&&await hash(json(collect(S)))!==fingerprint)M.queueStudySync();
     status(T('Synced','已同步')+' · '+new Date().toLocaleTimeString());
     if(remote?.progress&&['trail','passport','stats','missions'].includes(M.current)&&!document.querySelector('dialog[open]'))M.render()
   }catch(e){
     if(e.status===409&&link&&action!=='delete')setTimeout(()=>run('auto'),1800);
     status(e.status===429?T('Sync limit reached. Try again later.','同步已達上限，請稍後重試。'):e.status===412?unavailable():e.status===404?T('Code invalid, expired or deleted. Local progress kept.','代碼無效、到期或已刪除。本機進度已保留。'):
       e.status===413?T('Sync capacity reached. Save an encrypted backup.','同步空間不足，請儲存加密備份。'):
       e.status===401?T('Check the device clock.','請檢查裝置時間。'):
       T('Sync pending. Check connection and retry.','待同步。請檢查網絡後重試。'))
   }finally{busy=false;if(again){again=false;M.queueStudySync()}}
 }
 M.on('study-action',action=>run(action));
 M.forms['pair-study']=d=>{
   document.querySelector('[name=pairing]').value='';
   run('pair',String(d.get('pairing')).replace(/[\s-]/g,'').toLowerCase())
 };
 const resume=()=>{if(linked&&!document.hidden)run('auto')};
 window.addEventListener('online',resume);
 document.addEventListener('visibilitychange',resume);
 M.local.syncLink().then(v=>{
   vault=v;schedule();status(linked?T('Checking…','檢查中…'):T('Off','關閉'));
   if(M.current==='sync')M.render();
   if(linked)run('auto')
 }).catch(()=>status(unavailable()))
})();
