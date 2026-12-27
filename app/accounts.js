(()=>{
 'use strict';
 const M=ML,app=document.querySelector('#app'),legacyKey='mallang.land.passport.v1',enc=new TextEncoder(),dec=new TextDecoder();
 const idOf=s=>s.normalize('NFKC').trim().toLowerCase(),random=n=>crypto.getRandomValues(new Uint8Array(n));
 const request=q=>new Promise((yes,no)=>{q.onsuccess=()=>yes(q.result);q.onerror=()=>no(q.error)});
 const done=tx=>new Promise((yes,no)=>{tx.oncomplete=yes;tx.onabort=()=>no(tx.error||Error('conflict'))});
 let db,existing=false,create=true,zh=/^zh/i.test(navigator.language),busy=false,legacy=null;
 const T=(en,tw)=>zh?tw:en;
 const read=id=>request(db.transaction('passes').objectStore('passes').get(id));
 async function derive(password,salt){
   const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function seal(id,key,value){
   const iv=random(12),bytes=enc.encode(value);
   const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},key,bytes);
   return {iv,body}
 }
 async function decrypt(id,key,record){
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:enc.encode(id)},key,record.body);
   return JSON.parse(dec.decode(bytes))
 }
 function activate(record,key,raw,recovered=false){
   let last=recovered?'':JSON.stringify(raw),pending=null,running=null,failed=false,replacing=false,restored=false,rev=record.rev;
   function warning(error){
     if(document.querySelector('#save-warning'))return;
     const note=document.createElement('div');note.id='save-warning';note.role='alert';
     note.textContent=error?.name==='QuotaExceededError'
       ?T('Storage full. Export your unsaved changes before leaving.','空間不足，離開前請匯出尚未儲存的變更。')
       :T('Changes unsaved. Check storage or close the other tab. Export before reloading.','變更尚未儲存。請檢查空間或關閉其他分頁，重新載入前請匯出。');
     for(const [key,label] of [['export',T('Export','匯出')],['retry-save',T('Retry save','重試儲存')]]){
       const b=document.createElement('button');b.dataset.act=key;b.textContent=label;note.append(b)
     }
     document.body.append(note)
   }
   async function commit(snapshot,restore=false){
     const now=await seal(record.id,key,snapshot);
     const tx=db.transaction('passes','readwrite'),store=tx.objectStore('passes'),q=store.get(record.id);
     const finished=done(tx);
     let failure;
     q.onsuccess=()=>{
       const old=q.result;
       if(!old||old.rev!==rev){tx.abort();return}
       const previous=recovered?old.previous:old.now;
       try{store.put({...old,previous,now,rev:rev+1,...(restore?{undo:previous}:{})})}
       catch(e){failure=e;tx.abort()}
     };
     try{await finished}catch(e){throw failure||e}
     rev++;recovered=false;M.queueStudySync?.()
   }
   async function write(){
     try{
       while(pending!==null){
         const snapshot=pending;pending=null;
         await commit(snapshot);
         document.querySelector('#save-warning')?.remove()
       }
     }catch(e){
       pending=null;failed=true;warning(e)
     }finally{running=null}
   }
   let purchase=null;
   const save=state=>{
     if(purchase)return true;
     if(M.loadFailed||failed||replacing)return false;
     const json=JSON.stringify(state);
     if(json===last)return true;
     pending=last=json;
     if(!running)running=Promise.resolve().then(write);
     return true
   };
   const drain=async()=>{while(running)await running;if(failed)throw Error('write')};
   const flush=async()=>{if(purchase)await purchase;await drain()};
   function trade(state){
     if(purchase||failed||replacing)throw Error('busy');
     const next=JSON.stringify(state);
     purchase=drain().then(()=>commit(next)).then(()=>{last=next},e=>{
       failed=true;warning(e);throw e
     }).finally(()=>{purchase=null});
     return purchase
   }
   async function replace(state){
     if(replacing||failed||M.trading||M.loadFailed)throw Error('busy');
     save(M.S);replacing=true;
     try{
       await flush();
       await commit(JSON.stringify(state),true);
       // Keep pagehide and any old callbacks from writing over the restored pass.
       restored=true;history.replaceState(null,'','#park');location.reload()
     }catch(e){replacing=false;throw e}
   }
      // Outside exportable learning state. Even a delete changes the version so
   // a tab cannot reuse an earlier view after a delete / re-enroll cycle.
   async function circleKey(){
     const label='riizing-friends-v2:'+record.id;
     const row=await read(record.id);
     const version=r=>r.circleVersion||String(r.circleV2?.iv||'empty');
     let epoch=version(row);
     let state=row.circleV2?await decrypt(label,key,row.circleV2):null;
     async function save(next){
       const replacement=next?await seal(label,key,JSON.stringify(next)):null;
       const nextEpoch=Array.from(random(16)).join('-');
       const tx=db.transaction('passes','readwrite'),store=tx.objectStore('passes');
       const finished=done(tx),q=store.get(record.id);
       q.onsuccess=()=>{
         const latest=q.result;
         if(!latest||version(latest)!==epoch){tx.abort();return}
         delete latest.circle;
         latest.circleVersion=nextEpoch;
         if(replacement)latest.circleV2=replacement;
         else delete latest.circleV2;
         store.put(latest)
       };
       await finished;
       epoch=nextEpoch;state=next;
       if(!next||(!next.pending&&!next.leaving&&!next.joining)){
         // An opaque change hint only. Every action also checks IndexedDB.
         try{localStorage.setItem('riizing.circle.changed',nextEpoch)}catch{}
       }
     }
     return {get state(){return state},save,get epoch(){return epoch},current:async()=>version(await read(record.id))===epoch}
   }
      // Separate from learning exports and Friends. Reject changes from stale tabs.
   async function syncLink(){
     const label='riizing-sync-1:'+record.id;
     const row=await read(record.id);
     let epoch=row.syncEpoch,link=row.syncLink?await decrypt(label,key,row.syncLink):null;
     async function current(){
       const r=await read(record.id);
       return !replacing&&!failed&&r.syncEpoch===epoch&&r.rev===rev
     }
     async function saveLink(next){
       const sealed=next?await seal(label,key,JSON.stringify(next)):null;
       const tag=Array.from(random(16)).join('-');
       const tx=db.transaction('passes','readwrite'),store=tx.objectStore('passes'),q=store.get(record.id);
       const end=done(tx);
       q.onsuccess=()=>{
         const r=q.result;
         if(!r||failed||replacing||r.rev!==rev||r.syncEpoch!==epoch){tx.abort();return}
         store.put({...r,syncLink:sealed,syncEpoch:tag})
       };
       await end;epoch=tag;link=next;
     }
     return {current,saveLink,get value(){return link}}
   }
   M.local={syncLink,circleKey,name:record.name,raw,lang:zh?'zh':'en',save,flush,replace,trade,canUndo:!!record.undo,
     recovery:()=>decrypt(record.id,key,record.undo),
     get writable(){return !failed&&!replacing&&!M.loadFailed},
     get replacing(){return replacing},
     retry(){if(!failed)return;failed=false;last='';save(M.S)}
   };
   window.addEventListener('beforeunload',e=>{if(running||purchase||failed||replacing&&!restored){e.preventDefault();e.returnValue=''}});

   window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
   app.innerHTML=`<p class="gate-load">${T('Opening your park pass…','正在打開護照…')}</p>`;
   for(const entry of document.querySelectorAll('script[data-module]')){
     const script=document.createElement('script');script.async=false;script.src=entry.dataset.module;
     script.onerror=()=>{app.textContent=T('Could not load the course. Reconnect and refresh.','課程無法載入，請連線後重新整理。')};
     document.head.append(script)
   }
 }
 function show(){
  document.documentElement.lang=zh?'zh-Hant':'en';
  const title=create?T('Create your park pass','建立樂園護照'):T('Welcome back','歡迎回來');
  const letters=(word,cls)=>`<span class="logo-word ${cls}">${[...word].map((c,i)=>`<span style="--turn:${[-5,2,-3,2,-3,3,-2][i]}deg">${c}</span>`).join('')}</span>`;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches?'#still':'';
  app.innerHTML=`<main class="gate">
   <section class="gate-scenery">
    <div class="gate-title"><div class="logo-ko" lang="ko"><span>✦</span> 라이징 랜드 <span>✦</span></div><h1 class="logo-title" aria-label="RIIZING LAND">${letters('RIIZING','coral')} ${letters('LAND','blue')}</h1>
    <div class="ribbon-wrap"><i>✦</i><div class="welcome-ribbon"><span>${T('My Korean Playground','我的韓語遊樂園')}</span></div><i>✦</i></div></div>
    <div class="gate-cast">${M.friends.map((f,i)=>`<img title="${f.en}" alt="${f.en}" src="./assets/friends/${f.id}/${['wave','idle','happy','idle','idle','happy'][i]}.svg${still}">`).join('')}</div>
   </section>
   <section class="gate-desk"><form id="gate-form">
    <div class="gate-top"><span>${M.icon('ticket')} ${T('Free edition','免費版')}</span><button type="button" id="gate-lang">${zh?'English':'繁體中文'}</button></div>
    <h2>${title}</h2><p class="free-note">${T("This pass stays in this browser. Your original progress is separate. Friends, auto-sync and live AI are off.","護照只存於這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI。")}</p>
    ${legacy?`<p class="legacy-notice">${T('We found your old park pass in this browser. Create a login to keep your progress and purchases.','找到這個瀏覽器中的舊護照。建立登入帳戶即可保留學習進度及購買紀錄。')}</p>`:''}
    <label class="field">${T('Username','使用者名稱')}<input id="gate-name" name="username" autocomplete="username" maxlength="32" required autocapitalize="none" spellcheck="false"></label>
    <label class="field">${T('Password','密碼')}<input name="password" type="password" autocomplete="${create?'new':'current'}-password" minlength="8" maxlength="256" required placeholder="${create?T('At least 8 characters','至少 8 個字元'):''}"></label>
    ${create?`<label class="field">${T('Confirm password','確認密碼')}<input name="confirm" type="password" autocomplete="new-password" required maxlength="256"></label>`:''}
    <div id="gate-error" role="alert"></div><button class="btn primary" type="submit">${M.icon(create?'passport':'ticket')}${create?T('Create local account','建立本機帳戶'):T('Log in','登入')}</button>
    <button type="button" class="text-btn" id="gate-switch">${create?T('Already have a pass? Log in','已有護照？登入'):T('Create a new account','建立新帳戶')}</button>
    <p class="gate-hint">${T('Have a backup? Create a new pass, then open Settings to import it. Keep your password safe. There is no reset.','有備份嗎？請先建立新護照，再到設定匯入。請妥善保管密碼，無法重設。')}</p>
   </form></section></main>`;
  document.querySelector('#gate-switch').onclick=()=>{if(!busy){create=!create;show()}};
  document.querySelector('#gate-lang').onclick=()=>{if(!busy){const name=document.querySelector('#gate-name').value;zh=!zh;show();document.querySelector('#gate-name').value=name}};
  document.querySelector('#gate-form').onsubmit=login
 }
 async function login(e){
  e.preventDefault();if(busy)return;busy=true;
  const form=e.target,button=form.querySelector('[type=submit]'),label=button.innerHTML;
  const alert=form.querySelector('#gate-error'),data=new FormData(form),name=data.get('username').trim(),id=idOf(name),password=data.get('password');
  alert.textContent='';button.disabled=true;button.textContent=T('Opening…','開啟中…');
  try{
   if(!name||!id||/[\u0000-\u001f]/.test(id)){alert.textContent=T('Choose a username.','請輸入使用者名稱。');return}
   // Unlock one silent context inside the submit gesture, before asynchronous login.
   try{
     const Audio=window.AudioContext||window.webkitAudioContext;
     const ctx=M.entryContext??=new Audio();
     ctx.resume().catch(()=>{});
     const pulse=ctx.createBufferSource();
     pulse.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
     pulse.connect(ctx.destination);pulse.start();
   }catch{}
   let record=await read(id),raw,key,recovered=false;
   if(create){
    if(record){alert.textContent=T('This username already has a pass. Log in or choose another name.','此名稱已使用，請登入或選其他名稱。');return}
    if(password!==data.get('confirm')){alert.textContent=T('The passwords do not match.','密碼不一致。');return}
    const salt=random(16);
    key=await derive(password,salt);
    raw=legacy||{version:1,profile:{name,themes:['friendship'],goals:['talk']},history:[],prefs:{},last:'welcome',lang:zh?'zh':'en',wizard:{step:2,answers:[],level:2,current:'',retake:false}};
    const now=await seal(id,key,JSON.stringify(raw));
    record={id,name,salt,now,rev:0};
    const tx=db.transaction('passes','readwrite');
    const store=tx.objectStore('passes');
    if(legacy){
      const check=store.count();
      check.onsuccess=()=>{if(check.result)tx.abort();else store.add(record)}
    }else store.add(record);
    await done(tx);
    const saved=await read(id);
    raw=await decrypt(id,key,saved.now);
    if(legacy&&raw?.version===1){
      // Preserve a concurrent update from an older tab.
      try{if(JSON.stringify(JSON.parse(localStorage.getItem(legacyKey)))===JSON.stringify(legacy))localStorage.removeItem(legacyKey)}catch{}
    }
   }else{
    const wrong=T('Check your username and password for this browser.','請確認此瀏覽器中的使用者名稱及密碼。');
    if(!record){alert.textContent=wrong;return}
    key=await derive(password,record.salt);
    try{raw=await decrypt(id,key,record.now)}
    catch{
     try{raw=await decrypt(id,key,record.previous);recovered=true;window.alert(T('Recovered the previous saved version. Make an export in Settings.','已復原上次備份，請到設定匯出。'))}
     catch{alert.textContent=wrong;return}
    }
   }
   activate(record,key,raw,recovered)
  }catch{alert.textContent=T('Could not open this local account. Check browser storage and try again.','無法開啟本機帳戶。請檢查瀏覽器儲存空間再試。')}
  finally{busy=false;button.disabled=false;button.innerHTML=label}
 }
 async function begin(){
   if(!crypto.subtle)throw Error('context');
   const q=indexedDB.open('mallang-land-local',1);
   q.onblocked=()=>{app.textContent=T('Close the other RIIZING LAND tabs to finish opening your pass.','請關閉其他樂園分頁以開啟護照。')};
   q.onupgradeneeded=()=>{
     if(!q.result.objectStoreNames.contains('passes'))q.result.createObjectStore('passes',{keyPath:'id'})
   };
   db=await request(q);db.onversionchange=()=>{db.close();window.alert(T('Storage has changed in another tab. Export any unsaved changes, then reload.','另一個分頁已更新資料庫。請先匯出尚未儲存的進度再重新載入。'))};
   existing=await request(db.transaction('passes').objectStore('passes').count())>0;
   create=!existing;
   if(create)try{const old=JSON.parse(localStorage.getItem(legacyKey));if(old?.version===1&&old.profile&&Array.isArray(old.history)){legacy=old;zh=old.lang==='zh'}}catch{}
   show()
 }
 begin().catch(()=>app.textContent=T('Local storage is unavailable. Use a regular browser window on HTTPS or run the included local server.','無法使用本機儲存。請使用一般瀏覽器視窗開啟 HTTPS 網頁，或啟動隨附的本機伺服器。'))
})();
