(()=>{
 'use strict';
 const M=ML;
 const validDate=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
 M.cleanSizes=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([k,v])=>Object.hasOwn(M.furnishings,k)&&[75,100,125].includes(v)));
 M.cleanPocket=(p={})=>{
  p=p||{};
  const data={};
  for(const [name,max] of Object.entries({paper:3,rim:3,icons:2,charm:4,ribbon:4,sky:4,window:3,room:2,frame:2}))
    data[name]=Number.isInteger(p[name])&&p[name]>=0&&p[name]<=max?p[name]:0;
  for(const flag of ['night','lamp','rest'])data[flag]=p[flag]===true;
  data.sizes=M.cleanSizes(p.sizes);
  data.rooms=[0,1,2].map(i=>{
    const r=p.rooms?.[i];if(!r||!Object.hasOwn(M.wallpapers,r.wall))return null;
    const placed={},styles={};
    for(const k of Object.keys(M.furnishings)){
      const a=r.placed?.[k],s=r.styles?.[k];
      if(a&&[a.x,a.y].every(v=>Number.isFinite(v)&&v>=0&&v<=100))placed[k]={x:a.x,y:a.y,show:!!a.show};
      if(s&&[0,1,2,3].includes(s.turn)&&[0,1,2,3,4].includes(s.color))styles[k]={turn:s.turn,color:s.color}
    }
    return {placed,styles,sizes:M.cleanSizes(r.sizes),wall:r.wall}
  });
  data.parties=Object.fromEntries(M.friends.map(({id})=>[id,typeof p.parties?.[id]==="string"&&/^\d\d-\d\d$/.test(p.parties[id])?p.parties[id]:""]));
  const six=p.six||{};
  data.six={night:six.night===true,chat:Array.isArray(six.chat)?six.chat.filter(i=>[0,1,2,3,4,5].includes(i)).slice(-6):[],calls:{}};
  for(const {id} of M.friends){
    const c=six.calls?.[id];
    if(validDate(c?.date)&&[0,1].includes(c.branch))data.six.calls[id]={date:c.date,branch:c.branch}
  }
  data.resume=typeof p.resume==='string'&&/^[a-z-]+(\/[a-z0-9-]+)?$/.test(p.resume)?p.resume:'ticket';
  data.lastBackup=validDate(p.lastBackup)?p.lastBackup:'';
  data.wins=[...new Set((Array.isArray(p.wins)?p.wins:[]).filter(x=>typeof x==='string'&&/^[a-z0-9-]{1,48}$/.test(x)))];
  data.mistakes=(Array.isArray(p.mistakes)?p.mistakes:[]).filter(x=>Number.isInteger(x)&&x>=0&&x<100);
  return data
 };
 // Files are portable across devices. Only learning state enters the envelope.
 const enc=new TextEncoder(),header=enc.encode('RIIZING1');
 async function key(password,salt){
   if(password.length<12)throw Error('phrase');
   const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 M.packPass=async(password,state)=>{
   const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
   const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await key(password,salt),enc.encode(JSON.stringify(state)));
   const file=new File([header,salt,iv,body],'RIIZING-'+M.day()+'.rlpass',{type:'application/octet-stream'});
   if(file.size>240000000)throw Error('size');
   return file
 };
 M.unpackPass=async(password,file)=>{
   if(!file||file.size>240000000||file.size<52)throw Error('file');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!header.every((x,i)=>x===bytes[i]))throw Error('header');
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(24,36),additionalData:header},await key(password,bytes.slice(8,24)),bytes.subarray(36));
   return JSON.parse(new TextDecoder().decode(clear))
 };
 M.driveUI=()=>{
   const {S,btn,T,h}=M;
   let file,incoming,handle,busy=false;
   const msg=x=>{const el=document.querySelector('#rl-result');if(el)el.textContent=x};
   const error=()=>msg(T('Check your phrase, file and available storage. No restore was made.','請檢查密語、檔案和可用空間。未還原。'));
   const ready=()=>{S.pocket.lastBackup=M.day();M.save();M.toast(T('Backup date saved','已記錄備份日期'))};
   M.on('drive-confirm',ready);
   M.on('drive-save',async mode=>{
    if(!file)return;
    try{
     if(mode==='share')await navigator.share({files:[file]});
     else if(mode==='drive'){
       handle=await window.showSaveFilePicker({suggestedName:file.name});
       const writer=await handle.createWritable();await writer.write(file);await writer.close();ready()
     }else{
       const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
     }
    }catch(e){if(e.name!=='AbortError')error()}
   });
   M.forms.secure=async data=>{
    if(busy)return;busy=true;
    const result=document.querySelector('#rl-result');
    result.textContent=T('Working…','處理中…');
    try{
     const pass=data.get('phrase'),source=data.get('archive');
     document.querySelector('[data-form=secure]').reset();
     if(source?.size){
       const raw=await M.unpackPass(pass,source);M.validateBackup(raw);
       if(!result.isConnected)return;
       incoming=raw;
       result.innerHTML='<p>'+T('Restore replaces this local pass. Check the name and progress first. You can undo the import in Settings.','還原會取代本機進度，請先核對名稱和紀錄。可在設定復原。')+'</p><b>'+h(raw.profile.name)+' · '+raw.history.length+' '+T('activities','次活動')+' · '+raw.coins+' 🪙</b>'+btn('drive-restore','',T('Review replacement','確認取代'),'btn outline')
     }else{
       if(pass!==data.get('again'))throw Error();
       await M.local.flush();M.validateBackup(S);
       const encrypted=await M.packPass(pass,S);if(!result.isConnected)return;file=encrypted;
       result.innerHTML='<div class="actions">'+(navigator.canShare?.({files:[file]})?btn('drive-save','share',T('Share → Save to Files','分享 → 儲存到檔案'),'btn primary'):'')+
        (window.showSaveFilePicker?btn('drive-save','drive',T('Save to synced folder','儲存至同步資料夾')):'')+
        btn('drive-save','download',T('Download','下載'))+btn('drive-confirm','',T('I saved it','已儲存'),'btn outline')+'</div>'
     }
    }catch{if(result.isConnected)error()}finally{busy=false}
   };
   M.on('drive-restore',async()=>{
     if(!incoming||!confirm(T('Replace this device’s progress with the selected backup?','要用此備份取代本機進度嗎？')))return;
     try{await M.importState(incoming)}catch{error()}
   });
   M.route('drive',()=>{
     incoming=file=handle=null;
     return M.parkPage(T('Encrypted backup','加密備份'),'<section class="panel"><p>'+T('Save a private copy to iCloud Drive or your synced folder. On the other device, create a local pass and choose the latest file here. Sync is manual. Copies include diary, chats and photos, never your friend key. Keep your phrase safe. Lost phrases cannot be recovered.','將私人副本儲存到 iCloud 雲碟或同步資料夾。在另一部裝置建立本機通行證，再於此選擇最新檔案。手動同步包括日記、對話及照片，不含好友金鑰。請妥善保存密語，遺失無法復原。')+'</p><form data-form="secure" class="paper-form"><label class="field">'+T('Restore file · leave blank to create a backup','還原檔案 · 建立備份請留空')+'<input type="file" name="archive"></label><label class="field">'+T('Secret phrase · 12+ characters','密語 · 最少 12 字')+'<input type="password" name="phrase" required minlength="12" autocomplete="off"></label><label class="field">'+T('Repeat for a new backup only','僅新備份需重複輸入')+'<input type="password" name="again" autocomplete="off"></label><button class="btn primary">'+T('Prepare backup or inspect file','準備備份或檢查檔案')+'</button></form><div id="rl-result" role="status"></div>'+M.syncForm()+'</section>')
   })
 }
})();

// Desktop folder sync is deliberate, session-only, and append-only. Never overwrite another device's copy.
(()=>{
 const M=ML;
 let sync=null,running=false;
 M.syncStatus=()=>sync?.label||'';
 M.syncForm=()=>!window.showDirectoryPicker?'':sync?
  '<p id="rl-sync-state">'+M.h(sync.label)+'</p>'+M.btn('drive-stop','',M.T('Stop folder sync','停止資料夾同步')):
  '<details><summary>'+M.T('Back up to a synced folder this session','本次登入期間備份至同步資料夾')+'</summary><p>'+
  M.T('Choose a folder in your cloud drive. A new encrypted file is saved now and every 10 minutes after changes while this page is open. Older copies stay in your folder until you delete them. Restore the newest file manually on another device.','選擇雲端硬碟的同步資料夾。現在儲存一份加密檔案，網頁開啟期間每十分鐘如有變更便另存新檔。舊檔案需自行刪除。請在另一部裝置手動還原最新檔案。')+
  '</p><form class="paper-form" data-form="sync-folder"><label class="field">'+M.T('New backup phrase','新備份密語')+'<input type="password" name="syncphrase" minlength="12" required autocomplete="off"></label><label class="field">'+M.T('Repeat phrase','再次輸入')+'<input type="password" name="syncagain" minlength="12" required autocomplete="off"></label><button class="btn outline">'+M.T('Select folder & start','選擇資料夾並開始')+'</button></form></details>';
 M.bindSync=()=>{
  const {S,T}=M;
  const stop=()=>{sync=null;if(M.current==='drive')M.render()};
  M.on('drive-stop',stop);
  window.addEventListener('pagehide',()=>{sync=null});
  async function push(){
   const job=sync;
   if(!job||running||M.local.replacing||M.trading||M.loadFailed)return;
   running=true;
   try{
    await M.local.flush();
    const data=JSON.stringify(S);
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
    const fingerprint=Array.from(new Uint8Array(hash)).join('-');
    if(fingerprint===job.last)return;
    const raw=JSON.parse(data);M.validateBackup(raw);
    const file=await M.packPass(job.phrase,raw);
    if(sync!==job||M.local.replacing)return;
    const name='RIIZING-'+new Date().toISOString().replace(/:/g,'-')+'-'+crypto.randomUUID()+'.rlpass';
    const dest=await job.folder.getFileHandle(name,{create:true});
    const stream=await dest.createWritable();
    if(sync!==job){await stream.abort();return}
    await stream.write(file);await stream.close();
    if(sync!==job)return;
    job.last=fingerprint;job.label=T('Last local copy · ','上次本機副本 · ')+new Date().toLocaleString();
    S.pocket.lastBackup=M.day();M.save();
    const status=document.querySelector('#rl-sync-state');if(status)status.textContent=job.label;
    M.toast(job.label)
   }catch{if(sync===job){stop();M.toast(T('Folder backup stopped. Check permission and space.','資料夾備份已停止，請檢查權限與空間。'))}}finally{running=false}
  }
  M.forms['sync-folder']=async data=>{
   const phrase=data.get('syncphrase');
   if(!phrase||phrase!==data.get('syncagain'))return M.toast(T('Phrases must match','密語必須相符'));
   try{
    const folder=await showDirectoryPicker({mode:'readwrite'});
    if(sync||M.current!=='drive')return;
    sync={folder,phrase,label:T('Folder sync on','資料夾同步已開啟')};M.render();await push()
   }catch(e){if(e.name!=='AbortError')M.toast(T('Folder unavailable','無法使用資料夾'))}
  };
  setInterval(push,600000)
 }
})();

;
(function(){
  'use strict';
  const M=globalThis.ML,C=M.C=globalThis.ML_CONTENT;
  const key='mallang.land.passport.v1';
  const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const clamp=(n,min,max,fallback)=>Number.isFinite(+n)?Math.min(max,Math.max(min,+n)):fallback;
  const text=(s,limit=90)=>typeof s==='string'?s.slice(0,limit):'';
  const ids=(a,allowed)=>Array.isArray(a)?[...new Set(a.filter(x=>allowed.includes(x)))]:[];
  M.h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  M.day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  M.uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const dateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const fids=M.friends.map(x=>x.id), itemIds=M.items.map(x=>x.id), lids=C.lessons.map(x=>x.id);
  function defaults(){
    return {version:1,audio:M.cleanAudio(),lang:(navigator.language||'').toLowerCase().startsWith('zh')?'zh':'en',joined:false,
      profile:{name:'',avatar:'',friend:'bear',names:{},themes:['friendship'],goals:['talk'],minutes:10,level:1,outfit:'',decor:''},
      prefs:{nudges:true,autoVoice:false,translations:true,roman:false,pron:false,dual:false,size:24,speed:1,phase:'auto',motion:true},
      shelf:M.cleanShelf?.()||{},companions:[],world:M.cleanWorld(),coach:C.cleanCoach(),coins:0,owned:[],history:[],seconds:{},diary:[],draft:'',letters:[],review:{},sessions:{},wizard:null,placement:null,last:'park',plan:null,
      saved:[],retention:{},attempts:[],intervals:[1,3,7,14,30],excerpts:[],readingNotes:{},bookmarks:[],assessments:{},studio:{}};
  }
  function cleanState(raw){
    if(!isObject(raw)||raw.version!==1)throw Error('version');
    const base=defaults(), p=isObject(raw.profile)?raw.profile:{}, pref=isObject(raw.prefs)?raw.prefs:{};
    const s=base,pp=s.profile;
    s.shelf=M.cleanShelf?.(raw.shelf)||{};s.plus=M.readExtras(raw.plus);s.audio=M.cleanAudio(raw.audio,M.personalLists(s.plus));s.joined=raw.joined===true;s.lang=raw.lang==='zh'?'zh':'en';
    pp.name=text(p.name,32);pp.friend=fids.includes(p.friend)?p.friend:'bear';
    pp.avatar=typeof p.avatar==='string'&&p.avatar.length<410000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(p.avatar)?p.avatar:'';
    for(const id of fids)if(text(p.names?.[id],22))pp.names[id]=text(p.names[id],22);
    pp.themes=ids(p.themes,Object.keys(M.themes));pp.goals=ids(p.goals,Object.keys(M.goals));
    pp.minutes=Math.round(clamp(p.minutes,1,240,10));pp.level=Math.round(clamp(p.level,0,6,1));
    for(const k of ['nudges','autoVoice','translations','roman','pron','dual','motion'])if(typeof pref[k]==='boolean')s.prefs[k]=pref[k];
    s.prefs.size=clamp(pref.size,18,38,24);s.prefs.speed=clamp(pref.speed,.55,1.35,1);
    if(Object.hasOwn(M.phases,pref.phase))s.prefs.phase=pref.phase;
    s.coins=Math.floor(clamp(raw.coins,0,Number.MAX_SAFE_INTEGER,0));s.owned=ids(raw.owned,itemIds);
    for(const k of ['outfit','decor'])pp[k]=s.owned.includes(p[k])&&M.items.find(i=>i.id===p[k])?.type===k?p[k]:'';
    s.companions=ids(raw.companions,fids);
    if(s.joined||raw.placement||raw.history?.length||s.companions.length||s.owned.length)s.companions=Array.from(new Set([...s.companions,pp.friend]));
    s.world=M.cleanWorld(raw.world,s);
    s.history=(Array.isArray(raw.history)?raw.history:[]).filter(r=>isObject(r)&&dateOK(r.day)&&['lesson','game','chat','review','writing','sound'].includes(r.kind))
      .map(r=>({uid:text(r.uid),day:r.day,kind:r.kind,id:text(r.id),xp:typeof r.xp==='number'?clamp(r.xp,0,20,0):null,earned:clamp(r.earned,0,200,0),turns:clamp(r.turns,0,100,0),companion:fids.includes(r.companion)?r.companion:'',score:clamp(r.score,0,999,0),total:clamp(r.total,0,999,0)}));
    for(const [d,v] of Object.entries(isObject(raw.seconds)?raw.seconds:{}))if(dateOK(d))s.seconds[d]=clamp(v,0,86400,0);
    s.coach=C.cleanCoach(raw.coach);
    s.diary=(Array.isArray(raw.diary)?raw.diary:[]).filter(r=>isObject(r)&&dateOK(r.day)&&text(r.body)).map(r=>({id:text(r.id),day:r.day,photos:C.cleanPhotos(r.photos),original:text(r.original,2000),body:text(r.body,2000),prompt:text(r.prompt)}));
    s.draft=text(raw.draft,2000);s.letters=ids(raw.letters,C.letters.map(x=>x.id));
    const wordIds=C.words.map(x=>x.card);
    for(const [id,d] of Object.entries(isObject(raw.review)?raw.review:{}))if(wordIds.includes(id)&&dateOK(d))s.review[id]=d;
    s.placement=isObject(raw.placement)?{level:Math.round(clamp(raw.placement.level,0,6,1)),correct:clamp(raw.placement.correct,0,40,0),total:clamp(raw.placement.total,0,40,0),skills:{}}:null;
    if(s.placement)for(const [skill,level] of Object.entries(raw.placement.skills||{}))if(/^[a-z]+$/.test(skill))s.placement.skills[skill]=Math.round(clamp(level,0,6,0));
    if(Array.isArray(raw.intervals)&&raw.intervals.length===5)s.intervals=raw.intervals.map(n=>Math.round(clamp(n,1,365,1))).sort((a,b)=>a-b);
    for(const id of wordIds)if(raw.retention?.[id]!=null)s.retention[id]=Math.floor(clamp(raw.retention[id],0,5,0));
    s.saved=ids(raw.saved,C.words.map(w=>w.ko));
    s.bookmarks=ids(raw.bookmarks,Object.values(C.patterns).flatMap(g=>g.parts.map((v,i)=>g.id+'-'+i)));
    s.attempts=(Array.isArray(raw.attempts)?raw.attempts:[]).filter(x=>isObject(x)&&dateOK(x.day)).map(x=>({id:text(x.id),lesson:text(x.lesson),day:x.day,ok:!!x.ok,independent:!!x.independent}));
    for(const ch of C.chapters){
      if(raw.assessments?.[ch.id]!=null)s.assessments[ch.id]=clamp(raw.assessments[ch.id],0,100,0);
      if(isObject(raw.readingNotes?.[ch.id]))s.readingNotes[ch.id]={short:text(raw.readingNotes[ch.id].short,500),summary:text(raw.readingNotes[ch.id].summary,1200)};
    }
    s.excerpts=(Array.isArray(raw.excerpts)?raw.excerpts:[]).filter(x=>typeof x==='string').slice(0,100).map(x=>x.slice(0,500));
    for(const [id,entry] of Object.entries(raw.studio||{}))if(/^s[0-9]+$/.test(id)&&isObject(entry))s.studio[id]=Object.fromEntries(Object.entries(entry).filter(([k])=>['ko','meaning','literal','tone','alt','word','gloss','grammar','pron'].includes(k)).map(([k,v])=>[k,text(v,600)]));
    if(isObject(raw.plan)&&dateOK(raw.plan.day))s.plan={day:raw.plan.day,lessons:ids(raw.plan.lessons,lids),signature:text(raw.plan.signature,190)};
    s.walletVersion=1;
    s.ledger=M.readLedger(raw,s.coins,dateOK);
    // On-device activities use bounded values. A portable backup resumes from saved learning results.
    s.last=text(raw.last,100)||'park';
    s.pocket=M.cleanPocket(raw.pocket);
    return s;
  }
  let raw=M.local?.raw;
  if(!M.local)try{raw=JSON.parse(localStorage.getItem(key))}catch{M.loadFailed=true}
  const S=M.S=(()=>{try{
      if(!raw&&!M.local)return cleanState({version:1});
      if(!isObject(raw.profile)||!Array.isArray(raw.history))throw Error('shape');
      return cleanState(raw)
    }catch{M.loadFailed=true;return defaults()}})();
  if(raw?.version===1){
    if(isObject(raw.sessions))S.sessions=raw.sessions;
    if(isObject(raw.wizard)&&Number.isInteger(raw.wizard.step)&&raw.wizard.step>=1&&raw.wizard.step<=8)S.wizard=raw.wizard;
  }
  if(S.placement){S.joined=true;if(!S.wizard?.retake||S.wizard.step!==6)S.wizard=null;if(raw?.wizard?.step>=7)S.last='ticket'}
  S.plus||=M.readExtras();Object.assign(M.playlists,M.personalLists(S.plus));
  const previous=M.local?.raw?.audio;
  if(previous?.enabled===false&&previous.entryMusic===undefined){
    const defaults=M.cleanAudio({});
    if(Object.keys(defaults).every(k=>k==='enabled'||k==='entryMusic'||JSON.stringify(previous[k])===JSON.stringify(defaults[k])))S.audio.enabled=true;
  }
  if(M.local&&!M.loadFailed)M.local.raw=null;
  M.T=(en,zh)=>S.lang==='zh'?zh:en;
  M.L=o=>o?.[S.lang]??o?.en??'';
  M.bi=(o,dual=true)=>!o?'':M.h(M.L(o))+(S.prefs.dual&&dual&&o.en!==o.zh?`<span class="second-lang" lang="${S.lang==='en'?'zh-Hant':'en'}">${M.h(o[S.lang==='en'?'zh':'en'])}</span>`:'');
  M.toast=msg=>{if(M.tutorTip?.(msg))return;const box=document.querySelector('#toast');box.textContent=msg;box.classList.add('show');clearTimeout(M.toastTimer);M.toastTimer=setTimeout(()=>box.classList.remove('show'),3200)};
  M.save=()=>{if(M.loadFailed)return false;try{if(M.local)return M.local.save(S);localStorage.setItem(key,JSON.stringify(S));return true}catch{M.toast(M.T('Device storage is full or unavailable. Export your passport in Settings.','裝置無法儲存資料，請到設定匯出護照。'));return false}};
  M.savedNotice=async message=>{
    if(!M.save())return;
    try{await M.local.flush();M.toast(message)}catch{} // The persistent storage warning has retry and export.
  };
  M.validateBackup=raw=>{
    M.checkBackup(raw,dateOK);
    const safe=cleanState(raw);
    M.checkRestored(raw,safe);
    return safe
  };
  M.importState=raw=>M.local.replace(M.validateBackup(raw));
  M.onLogout=async()=>{M.stopAudio();M.stopMic();M.save();try{await M.local.flush();history.replaceState(null,'',location.pathname+location.search);location.reload()}catch{M.closeDrawer()}};
  M.friend=id=>M.friends.find(f=>f.id===id)||M.friends[0];
  M.name=id=>M.friend(id).en;
  // Keep the course objects and word-order indexes stable across companion changes.
  const introductions=new Map(M.friends.map(({id,en:name})=>{
    const ending=(name.charCodeAt(name.length-1)-0xac00)%28?'이에요':'예요';
    const form=name+ending;
    const sound=({deer:'우락빠미에요',cat:'토냥더기에요',stone:'송용도리예요'})[id]||form;
    const full=C.line('안녕하세요. 저는 '+form+'.','Hello, I’m '+name+'.','你好，我叫'+name+'。','안녕하세요. 저는 '+sound+'.','A');
    const short=C.line('저는 '+form+'.','I’m '+name+'.','我叫'+name+'。','저는 '+sound+'.');
    return [id,{name,form,full,short}]
  }));
  M.introduction=id=>introductions.get(M.friend(id).id);
  const hello=C.lessons.find(l=>l.id==='hello-conversation'),grammar=C.lessons.find(l=>l.id==='hello-grammar');
  let previousName;
  M.refreshGreeting=()=>{
    const {name,full}=M.introduction('bear');
    if(name===previousName)return;
    previousName=name;
    Object.assign(hello.title,C.pair('Hello, I’m '+name,'你好，我叫'+name));
    Object.assign(hello.intro,C.pair('At the park gate, '+name+' makes a new friend. Try introducing yourself with your own name.',name+'在樂園門口認識了新朋友。試著換成自己的名字來介紹自己。'));
    Object.assign(hello.lines[0],full);
    Object.assign(hello.questions[1].prompt,C.pair('What is Minjun telling '+name+' with 대만에서 왔어요?','珉俊說 대만에서 왔어요，是在告訴'+name+'什麼？'));
    const {name:guard,form,short}=M.introduction('duck');
    Object.assign(grammar.lines[0],short);
    const q=grammar.questions.find(q=>q.kind==='order');
    q.tokens[0]=q.solution[2]=form+'.';
    Object.assign(q.prompt,C.pair('Say hello first, then introduce yourself as '+guard+'.','先問好，再介紹自己叫'+guard+'。'));
    Object.assign(q.explain,C.pair('안녕하세요 opens the exchange. 저는 is the topic and '+form+' completes the introduction.','先用 안녕하세요 問好，再以 저는 作主題，最後用 '+form+' 說出名字。'))
  };
  M.refreshGreeting();
  M.place=id=>M.places.find(p=>p.id===id);
  M.art=(id,pose='idle',cls='',alt='')=>`<img class="friend-art ${cls}" src="./assets/friends/${fids.includes(id)?id:'bear'}/${pose}.svg${M.moving?.()??S.prefs.motion?'':'#still'}" alt="${M.h(alt)}" draggable="false">`;
  M.getPose=(id,defaultPose='idle')=>id===S.profile.friend&&S.profile.outfit&&defaultPose==='idle'?S.profile.outfit:defaultPose;
  M.avatar=cls=>S.profile.avatar?`<img class="${cls}" src="${S.profile.avatar}" alt="">`:M.art(S.profile.friend,'face',cls);
  M.btn=(act,value,label,cls='btn',icon='')=>`<button type="button" class="${cls}" data-act="${act}" data-v="${M.h(value)}">${icon?M.icon(icon):''}${label}</button>`;
  M.iconBtn=(act,value,label,icon,cls='icon-btn')=>`<button type="button" class="${cls}" title="${M.h(label)}" aria-label="${M.h(label)}" data-act="${act}" data-v="${M.h(value)}">${M.icon(icon)}</button>`;
  M.actions={};M.changes={};M.forms={};M.routes={};
  M.on=(key,fn)=>M.actions[key]=fn;
  M.route=(name,fn)=>M.routes[name]=fn;
  M.shuffle=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
  M.done=id=>S.history.some(x=>x.kind==='lesson'&&x.id===id);
  M.passed=id=>S.history.some(x=>x.kind==='lesson'&&x.id===id&&x.total>0&&x.score/x.total>=.6);
  M.wordLines=()=>C.words.map(w=>({...w,id:w.card}));
  M.reviewDue=()=>M.wordLines().filter(w=>S.review[w.id]&&S.review[w.id]<=M.day())
    .sort((a,b)=>(S.shelf.misses[b.ko]||0)-(S.shelf.misses[a.ko]||0));
  M.noteMiss=ko=>{if(ko)S.shelf.misses[ko]=(S.shelf.misses[ko]||0)+1};
  M.reviewMark=(id,known)=>{
    M.wordEvent?.(C.words.find(w=>w.card===id)?.ko,known,S.retention[id]);
    if(!known)M.noteMiss(C.words.find(w=>w.card===id)?.ko);
    const d=new Date();
    if(known&&S.retention[id]>0&&(S.world.recalls[id]===M.day()||S.review[id]>M.day()))return;
    const stage=known?Math.min(5,(S.retention[id]||0)+1):0;
    if(known)S.world.recalls[id]=M.day();
    S.retention[id]=stage;
    if(known)d.setDate(d.getDate()+S.intervals[stage-1]);
    S.review[id]=M.day(d);M.recordBadges?.();M.save()
  };
  M.phase=()=>{if(S.prefs.phase!=='auto')return S.prefs.phase;const hr=new Date().getHours();return hr<6||hr>=20?'night':hr<12?'morning':hr<17?'afternoon':'sunset'};
  M.line=(line,{translation=true,audio=true,friend=''}={})=>`<div class="k-line"><div class="k-top"><span class="hangul" lang="ko">${M.h(line.ko)}</span>${audio?M.iconBtn(friend?'friend-voice':'speak',friend?friend+'|'+line.ko:line.ko,M.T('Play Korean','播放韓語'),'speaker','sound-btn'):''}</div>${S.prefs.roman&&line.roman?`<small class="roman">${M.h(line.roman)}</small>`:''}${S.prefs.pron&&line.pron?`<small class="pron" lang="ko">[${M.h(line.pron)}]</small>`:''}${translation&&S.prefs.translations?`<p>${M.bi(line)}</p>`:''}</div>`;
  let player=null,utterance,voiceGain,speechSerial=0,cancelLine,request;
  M.voiceBus='voice';
  M.updateVoice=()=>{
    const value=S.audio.muted?0:S.audio[M.voiceBus]/100*(M.characterLevel?.(M.speakerId)??1);
    if(voiceGain)voiceGain.gain.value=value;
    else if(player)player.volume=value;
    if(utterance)utterance.volume=value
  };
  M.stopAudio=()=>{
    speechSerial++;request?.abort();
    if(player)player.pause();
    if(utterance)globalThis.speechSynthesis?.cancel();
    cancelLine?.(true);
    M.sound?.speak(false)
  };
  M.speak=async(input,speed=S.prefs.speed,id='',preview=false,chat)=>{
    M.stopAudio();
    M.voiceBus=M.friends.some(f=>f.id===id)?'mascot':'voice';
    if(!id&&M.followCompanion())id=M.subjectReader()||S.profile.friend;
    M.speakerId=id;
    request=new AbortController();
    if(S.audio.muted||!S.audio[M.voiceBus]||M.characterLevel(id)===0){
      M.toast(M.T('Korean audio is muted. Open Sound & music in Settings.','韓語已靜音。請到設定開啟「聲音與音樂」。'));return
    }
    if(M.sound.state.mic)M.stopMic();
    M.sound.speak(true);
    const serial=speechSerial,queue=Array.isArray(input)?input:[input];
    try{
      for(const entry of queue){
        if(serial!==speechSerial)break;
        const generic=M.voiceBus==='voice'&&M.followCompanion()&&!chat&&!preview;
        const reader=M.recordedReader?M.recordedReader(entry,id,generic):id;
        M.speakerId=reader;
        if(reader&&M.characterLevel(reader)===0){M.toast(M.T('This reader is muted in Voices.','此角色已在語音設定中靜音。'));break}
        const recorded=!chat?.local&&(preview||S.shelf.voice.fish)&&M.hasRecording(reader,entry);
        if(M.voiceBus==='mascot'&&!recorded&&S.shelf.voice.fish&&!chat&&!preview&&M.offerReading){
          M.offerReading(entry,id,speed);break
        }
        const local=await M.speechSource(entry,reader,request.signal,preview,chat);
        if(serial!==speechSerial){if(local?.startsWith('blob:'))URL.revokeObjectURL(local);break}
        if(recorded&&!local&&!chat?.status){
          M.toast(M.T('Recording unavailable. Reconnect and tap again.','未能讀取錄音。請連線再試。'));break
        }
        if(local){
          chat?.status?.('saved');
          const ok=await new Promise(resolve=>{
            const a=player=new Audio(local);
            const stalled=setTimeout(()=>{finish(false);a.pause()},Math.max(30000,entry.length*1100));
            const finish=cancelLine=played=>{
              clearTimeout(stalled);
              a.onended=a.onpause=a.onerror=null;
              if(player===a){voiceGain?.disconnect();voiceGain=null;player=cancelLine=null}
              resolve(played)
            };
            try{
              // iOS may ignore HTMLMediaElement.volume. Route it through a gain
              // node on those devices, keeping native pitch-preserving rate control.
              a.volume=.5;
              if(a.volume!==.5){a.volume=1;voiceGain=M.sound.connectVoice(a)}
              a.preservesPitch=true;a.playbackRate=speed;M.updateVoice();
              a.onended=()=>finish(true);a.onerror=()=>finish(false);a.onpause=()=>finish(true);
              a.play().catch(()=>finish(false))
            }catch{finish(false)}
          });
          if(local.startsWith('blob:'))URL.revokeObjectURL(local);
          if(ok||serial!==speechSerial)continue
        }
        if(chat?.status){chat.status(local?'failed':'pending');break}
        if(recorded){M.toast(M.T('Playback failed. Tap to retry.','播放失敗，請再試。'));break}
        if(preview&&!M.hasRecording(reader,entry)){
          if(local){const info=document.querySelector('#drawer .fish-status');if(info)info.textContent=M.T('Could not play this preview. Try again.','無法試聽，請重試。')}
          break
        }
        if(!chat?.local&&S.shelf.voice.fish&&M.followCompanion())M.toast(M.T('Device reading · no character recording','裝置朗讀 · 未有角色錄音'));
        const synth=globalThis.speechSynthesis;
        const voice=M.pickVoice(reader);
        if(!voice){M.toast(M.T('Korean audio is unavailable on this device. Open the transcript to read along.','此裝置無法播放韓語語音，可展開逐字稿閱讀。'));break}
        await new Promise(resolve=>{
          const u=utterance=new SpeechSynthesisUtterance(entry);
          u.lang='ko-KR';u.voice=voice;u.rate=M.voiceRate(reader,speed);
          M.updateVoice();
          const stalled=setTimeout(()=>{if(utterance===u){M.stopAudio();M.toast(M.T('Speech timed out. Try again.','語音逾時，請重試。'))}},Math.max(30000,entry.length*1100));
          u.onend=u.onerror=cancelLine=()=>{clearTimeout(stalled);if(utterance===u){utterance=cancelLine=null}resolve()};
          try{synth.speak(u)}catch{u.onerror()}
        })
      }
    }finally{if(serial===speechSerial)M.sound.speak(false)}
  };
  M.on('speak',v=>M.speak(v));
  M.pageHead=(title,sub,icon,tint='sky')=>`<div class="page-title"><span class="large-icon tint-${tint}">${M.icon(icon)}</span><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div></div>`;
  M.backbar=(text=M.T('Park map','樂園地圖'),to='park')=>`<div class="backbar">${M.btn('go',to,text,'text-btn','back')}</div>`;
  M.formatDate=date=>new Date(date+'T12:00:00').toLocaleDateString(S.lang==='zh'?'zh-Hant':'en',{month:'short',day:'numeric'});
  M.chip=(text,tint='cream')=>`<span class="chip tint-${tint}">${text}</span>`;
  M.closeDrawer=()=>{const d=document.querySelector('#drawer');if(d.open)d.close()};
  M.drawer=(title,html)=>{const d=document.querySelector('#drawer');d.innerHTML=`<div class="dialog-head"><h2 id="drawer-title">${title}</h2>${M.radioDialogLink?.()||''}${M.iconBtn('close','',M.T('Close','關閉'),'close')}</div>${html}`;if(!d.open)d.showModal();d.scrollTop=0};
  M.on('close',M.closeDrawer);
  const offlineState=()=>location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  M.canCache=()=>offlineState()&&'serviceWorker'in navigator&&'caches'in globalThis;
})();
