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
     return M.phonePage(T('Encrypted backup','加密備份'),'<section class="panel"><p>'+T('Save a private copy to iCloud Drive or your synced folder. On the other device, create a local pass and choose the latest file here. Sync is manual. Copies include diary, chats and photos, never your friend key. Keep your phrase safe. Lost phrases cannot be recovered.','將私人副本儲存到 iCloud 雲碟或同步資料夾。在另一部裝置建立本機通行證，再於此選擇最新檔案。手動同步包括日記、對話及照片，不含好友金鑰。請妥善保存密語，遺失無法復原。')+'</p><form data-form="secure" class="paper-form"><label class="field">'+T('Restore file · leave blank to create a backup','還原檔案 · 建立備份請留空')+'<input type="file" name="archive"></label><label class="field">'+T('Secret phrase · 12+ characters','密語 · 最少 12 字')+'<input type="password" name="phrase" required minlength="12" autocomplete="off"></label><label class="field">'+T('Repeat for a new backup only','僅新備份需重複輸入')+'<input type="password" name="again" autocomplete="off"></label><button class="btn primary">'+T('Prepare backup or inspect file','準備備份或檢查檔案')+'</button></form><div id="rl-result" role="status"></div>'+M.syncForm()+'</section>')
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
