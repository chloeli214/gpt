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
 // A named speaker is a hard constraint. Only unassigned study lines may use
 // another tutor who has a recording of that same Korean text.
 // A missing named voice is never silently read by the device or a different character.
 let pending=null;
 M.offerReading=(text,id,speed)=>{
   pending={text,id,speed};
   M.drawer(T('Local reading','本機朗讀'),'<p>'+h(M.name(id))+T(' has no recording for this line.','沒有這句的錄音。')+'</p><p lang="ko">'+h(text)+'</p>'+
     btn('fish-local','',T('Play local reading','使用本機朗讀'),'btn primary','speaker'))
 };
 M.on('fish-local',()=>{
   if(!pending)return;
   const {text,id,speed}=pending;pending=null;M.closeDrawer();M.speak(text,speed,id,false,{local:true})
 });
 const proofs=/*verified-digests*/[];
 const byText=new Map();
 const key=text=>text.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[.。]$/u,'');
 for(const [pair,index] of clips){
   const split=pair.indexOf('|'),id=pair.slice(0,split),text=key(pair.slice(split+1));
   if(!byText.has(text))byText.set(text,new Map());
   const roles=byText.get(text);
   if(!roles.has(id))roles.set(id,index)
 }
 const lookup=(id,text)=>clips.get(id+'|'+text)??byText.get(key(text))?.get(id);
 M.hasRecording=(id,text)=>typeof text==='string'&&lookup(id,text)!==undefined;
 M.recordedReader=(text,id,generic)=>{
   if(!settings.fish||!generic||M.hasRecording(id,text))return id;
   const roles=byText.get(key(text));
   if(!roles)return id;
   const chosen=S.profile.friend;
   return roles.has(chosen)?chosen:roles.keys().next().value
 };
 const valid=async(blob,index)=>{
   if(!blob?.size||!blob.type.startsWith('audio/'))return false;
   const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
   return btoa(String.fromCharCode(...new Uint8Array(hash)))===proofs[index]
 };
 let storage;
 const openCache=()=>storage??=caches.open(saved).catch(e=>{storage=null;throw e});
 // Share one verified copy between offline downloads and on-demand playback.
 async function load(index,signal,saveOnly=false){
   const url=new URL('./clips/'+index+'.mp3',document.baseURI).href;
   let cache;
   try{
     cache=await openCache();
     const match=await cache.match(url);
     if(match){
       const blob=await match.blob();
       if(await valid(blob,index))return blob;
       await cache.delete(url)
     }
   }catch{if(saveOnly)throw Error('storage')}
   if(signal.aborted||!navigator.onLine)return;
   for(let pass=0;pass<2&&!signal.aborted;pass++){
     const timeout=new AbortController(),cancel=()=>timeout.abort();
     const timer=setTimeout(cancel,12000);
     signal.addEventListener('abort',cancel,{once:true});
     try{
       const r=await fetch(url,{credentials:'omit',redirect:'error',cache:pass?'reload':'default',signal:timeout.signal});
       if(r.status!==200){if(r.status===404)return;continue}
       const blob=await r.blob();
       if(!await valid(blob,index)||signal.aborted)continue;
       if(cache)try{await cache.put(url,new Response(blob))}catch{if(saveOnly)throw Error('storage')}
       return blob
     }catch(e){if(e.message==='storage')throw e}
     finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
   }
 }
 M.fishAudio=async(text,id,signal)=>{
   const index=lookup(id,text);
   if(index===undefined||signal.aborted)return;
   const blob=await load(index,signal).catch(()=>null);
   if(blob&&!signal.aborted)return URL.createObjectURL(blob)
 };
 let download=null,summary='';
 const label=()=>download?T('Pause download','暫停下載'):T('Save all voices · 60 MB','儲存全部語音 · 60 MB');
 const refresh=()=>{
   const b=document.querySelector('#drawer [data-act=fish-download]'),p=document.querySelector('#drawer .fish-offline');
   if(b)b.textContent=label();
   if(p)p.textContent=summary
 };
 M.on('fish-download',async()=>{
   if(download){download.abort();return}
   if(!navigator.onLine){summary=T('Reconnect to resume.','請重新連線再繼續。');refresh();return}
   const job=download=new AbortController(),queue=[...clips.values()];
   let complete=0,done=0,full=false;
   const show=()=>{summary=complete+' / '+clips.size+' '+T('saved on this device','已儲存於裝置');refresh()};
   show();
   async function worker(){
     while(queue.length&&!job.signal.aborted){
       try{if(await load(queue.pop(),job.signal,true))complete++}
       catch{full=true;job.abort()}
       if(++done%15===0)show();
       if(!navigator.onLine)job.abort()
     }
   }
   await Promise.all(Array.from({length:4},worker));
   download=null;
   show();
   if(complete!==clips.size)summary+=full?T(' · Check available storage.',' · 請檢查儲存空間。'):T(' · Tap Save all to resume.',' · 點「儲存全部」繼續。');
   refresh()
 });

 M.fishPanel=()=>`<section class="fish-panel"><h3>${T('Character recordings','角色錄音')}</h3>
   <p>${T('Play saved voices automatically. Save all on Wi-Fi for offline listening, or let this browser save them as you listen. Keep this tab open while downloading.','自動播放已錄製的角色語音。可用 Wi-Fi 下載全部錄音離線使用，或邊聽邊儲存。下載時請保持此分頁開啟。')}</p>
   <div class="actions">${btn('fish-toggle','',settings.fish?T('Use local speech','使用本機語音'):T('Use recordings','使用角色錄音'),'btn primary')}</div>
   ${btn('fish-download','',label(),'btn outline')}
   <p class="fish-offline" role="status">${h(summary)}</p>
   <p class="fish-status" role="status"></p>
   <div class="fish-cast">${M.friends.map(({id})=>`<div class="fish-row">
     ${art(id,'face')}<span lang="ko">${h(M.name(id))}</span>
     ${btn('fish-preview',id,T('Preview','試聽'),'text-btn','speaker')}
     <input type="range" aria-label="${h(M.name(id))} · ${T('Volume','音量')}" min="0" max="100" value="${settings.gains[id]??100}" data-fish-level="${id}"><output>${settings.gains[id]??100}%</output>
   </div>`).join('')}</div>
   ${btn('fish-clear','',T('Clear cached character recordings','清除角色錄音快取'),'text-btn')}</section>`;
 M.on('fish-toggle',()=>{
   M.stopAudio();settings.fish=!settings.fish;settings.deviceOnly=!settings.fish;
   if(settings.fish)settings.general='companion';
   M.save();M.actions.voices()
 });
 M.on('fish-clear',async()=>{
   M.stopAudio();
   if(download)return tell(T('Pause the download first.','請先暫停下載。'));
   try{storage=null;await caches.delete(saved);summary='';refresh();tell(T('Voice cache cleared.','已清除語音快取。'))}catch{tell(T('Audio storage unavailable.','無法存取語音快取。'))}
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
