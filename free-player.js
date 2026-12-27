// Generated index contains only the publicly recorded role + line pairs.
(()=>{
 'use strict';
 const M=ML,{S,T,h,btn,art}=M,settings=S.shelf.voice;
 const clips=new Map(/*verified-index*/[]);
 const saved='riizing-static-voices-v1';
 settings.gains??={};
 settings.fish=!settings.deviceOnly;
 M.aiReady=false;M.mascotReady=false;M.voiceOwner=false;M.voiceIds=[];
 const tell=msg=>{
   const label=document.querySelector('#drawer[open] .fish-status');
   if(label)label.textContent=msg;else M.toast(msg)
 };
 M.characterLevel=id=>(settings.gains[id]??100)/100;
 M.hasRecording=(id,text)=>clips.has(id+'|'+text);
 M.fishAudio=async(text,id,signal)=>{
   const index=clips.get(id+'|'+text);
   if(index===undefined||signal.aborted)return;
   const url=new URL('./clips/'+index+'.mp3',document.baseURI).href;
   let cache,response;
   try{cache=await caches.open(saved);response=await cache.match(url)}catch{}
   try{
     if(!response){
       if(!navigator.onLine)return;
       const timeout=new AbortController();
       const cancel=()=>timeout.abort();
       const timer=setTimeout(cancel,12000);
       signal.addEventListener('abort',cancel,{once:true});
       try{
         const r=await fetch(url,{method:'GET',credentials:'omit',redirect:'error',signal:timeout.signal});
         if(r.status!==200||!r.headers.get('content-type')?.startsWith('audio/'))return;
         const audio=await r.blob();
         if(!audio.size||signal.aborted)return;
         response=new Response(audio);
         if(cache)try{await cache.put(url,response.clone())}catch{}
       }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
     }
     const blob=await response.blob();
     if(!signal.aborted&&blob.size)return URL.createObjectURL(blob)
   }catch{}
 };
 M.fishPanel=()=>`<section class="fish-panel"><h3>${T('Character recordings','角色錄音')}</h3>
   <p>${T('Play saved voices. Other lines use course audio or device speech. Played recordings can be replayed offline when browser storage is available.','優先播放角色錄音。其他句子使用教材錄音或裝置語音。瀏覽器有可用空間時，已播放的錄音可離線重播。')}</p>
   <div class="actions">${btn('fish-toggle','',settings.fish?T('Use local speech','使用本機語音'):T('Use recordings','使用角色錄音'),'btn primary')}</div>
   <p class="fish-status" role="status"></p>
   <div class="fish-cast">${M.friends.map(({id})=>`<div class="fish-row">
     ${art(id,'face')}<span lang="ko">${h(M.name(id))}</span>
     ${btn('fish-preview',id,T('Preview','試聽'),'text-btn','speaker')}
     <input type="range" aria-label="${h(M.name(id))} · ${T('Volume','音量')}" min="0" max="100" value="${settings.gains[id]??100}" data-fish-level="${id}"><output>${settings.gains[id]??100}%</output>
   </div>`).join('')}</div>
   ${btn('fish-clear','',T('Clear cached character recordings','清除角色錄音快取'),'text-btn')}</section>`;
 M.on('fish-toggle',()=>{
   M.stopAudio();settings.fish=!settings.fish;settings.deviceOnly=!settings.fish;M.save();M.actions.voices()
 });
 M.on('fish-clear',async()=>{
   M.stopAudio();
   try{await caches.delete(saved);tell(T('Voice cache cleared.','已清除語音快取。'))}catch{tell(T('Audio storage unavailable.','無法存取語音快取。'))}
 });
 M.on('fish-preview',id=>{
   if(!Object.hasOwn(MALLANG_FISH,id))return;
   if(!M.characterLevel(id)||S.audio.muted||!S.audio.mascot)return tell(T('Raise the character volume to preview.','請調高角色音量再試聽。'));
   const text=M.introduction(id).full.ko;
   if(!M.hasRecording(id,text))return tell(T('Preview unavailable.','未能試聽。'));
   M.speak(text,S.prefs.speed,id,true,{status:mode=>tell(M.name(id)+' · '+(mode==='saved'?T('Recorded voice','角色錄音'):T('Preview unavailable.','未能試聽。')))})
 });
 document.addEventListener('input',e=>{
   const id=e.target.dataset.fishLevel;
   if(!Object.hasOwn(MALLANG_FISH,id))return;
   settings.gains[id]=Number(e.target.value);
   e.target.nextElementSibling.textContent=e.target.value+'%';M.updateVoice();M.save()
 });
})();
