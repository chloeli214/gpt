(()=>{
 'use strict';
 const M=ML,{S,T,h,art,btn}=M,settings=S.shelf.voice,ids=MALLANG_FISH;
 settings.gains??={};
 const online=true;
 if(online){
   settings.fish=!settings.deviceOnly;
   fetch('/api/status',{cache:'no-store'}).then(r=>r.json()).then(info=>{
     M.mascotReady=!!info.mascotReady;M.aiProvider=info.provider;M.aiModel=info.model;
     if(!info.voiceOwner)return;
     const control=document.querySelector('[data-act=ai-settings]');if(control)control.hidden=false;
     M.voiceOwner=true;
     const panel=document.querySelector('.fish-online');if(panel)panel.hidden=false;
     return fetch('/api/fish-status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
   }).catch(()=>{})
 }
 const base=location.origin;
 const store='mallang-fish-lines-1';
 let rejected=false,connected=false,notice='',known;
 const sample=id=>M.introduction(id).full.ko;
 function publicLine(text){
   // Only shipped scripts are eligible for the device cache. Tutor replies stay transient.
   known??=new Set([...M.friends.flatMap(f=>f.lines.map(l=>l.ko)),...M.C.letters.map(l=>l.body.ko),
     ...M.parkChats.flatMap(c=>c.slice(3).map(row=>row[0])),...M.parkVoiceLines,...M.mailVoiceLines]);
   return M.courseLine(text)||known.has(text)||M.clubTerms?.some(row=>row.ko===text)
 }
 const errorText=k=>({
   signin:T('Reopen the park from its official link.','請使用樂園官方連結重新開啟。'),
   server:T('The online voice service needs configuration.','線上語音服務尚未設定。'),
   key:online?T('Fish Audio rejected the key. Use a new API key.','金鑰未通過，請使用新的 API 金鑰。'):T('Fish Audio rejected the key. Restart the launcher with a new API key, then tap Preview.','金鑰未通過。請使用新金鑰重啟服務，再按試聽。'),
   credit:T('Check your Fish Audio API credits.','請檢查 Fish Audio API 餘額。'),
   access:T('Check access to this voice in Fish Audio.','請確認有權使用此聲線。'),
   model:T('Check this voice and model in Fish Audio.','請確認此聲線與模型可用。'),
   limit:T('The speech character limit has been reached.','已達語音字數上限。'),
   busy:T('Please wait before trying again.','請稍後再試。'),
   invalid:T('Fish Audio could not read this line.','無法朗讀這句話。'),
   setup:online?T('The park owner needs to connect Fish Audio once.','請樂園擁有者先連接 Fish Audio。'):T('Restart the server with your Fish Audio key.','請使用 Fish Audio 金鑰重啟服務。'),
   network:online?T('Check your connection and try again.','請確認網路並重試。'):T('Start the Mac launcher and allow local network access.','請先在 Mac 啟動語音服務，並允許本機網路存取。')
 })[k]||T('Fish Audio is unavailable.','暫時無法使用 Fish Audio。');
 const tell=text=>{
   notice=text;
   const node=document.querySelector('#drawer[open] .fish-status');
   if(node)node.textContent=text;else if(text)M.toast(text)
 };
 async function call(route,data,signal){
   let r;
   try{r=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'same-origin',redirect:'error',cache:'no-store',body:JSON.stringify(data),signal})}
   catch{throw Error('network')}
   if(!r.ok){const info=await r.json().catch(()=>({}));throw Error(info.error||'network')}
   return r
 }
 const selection=()=>settings.fish?T('Park voices on','樂園聲音已開啟'):T('Fish Audio off','Fish Audio 已關閉');
 M.fishPanel=()=>`<section class="fish-panel">
   <div class="quiz-top"><h3>Fish Audio</h3>${M.chip(selection(),settings.fish?'mint':'cream')}</div>
   <p>${T('Saved character voices play automatically when requested. New lines use the park’s Fish Audio credits. Personal replies are never shared.','優先播放樂園已儲存的角色語音。新台詞使用樂園的 Fish Audio 點數，私人回覆不會分享。')}</p>
   ${online?`<details class="fish-online" ${M.voiceOwner?"":"hidden"}><summary>${T('Connect Fish Audio','連接 Fish Audio')}</summary>
   <p>${T('Set up once for the park. Your key is encrypted on the server. All park visitors share a limit of 3,000 characters per UTC day.','只需設定一次。金鑰加密儲存在伺服器，全樂園每日共用 3,000 字（UTC）。')}</p>
   <a href="https://fish.audio/app/developers/get-started/" target="_blank" rel="noopener noreferrer">${T('Get an API key','取得 API 金鑰')}</a>
   <label class="field">Fish Audio API key<input id="fish-secret" type="password" autocomplete="off" spellcheck="false" autocapitalize="none" maxlength="512"></label>
   <div class="actions">${btn('fish-warm','',T('Prepare six greetings','預先產生六句問候'),'btn outline')}${btn('fish-save','',T('Verify & save','驗證並儲存'),'btn primary')}${btn('fish-remove','',T('Remove key','移除金鑰'),'text-btn')}</div></details>`:''}
   <div class="actions">${btn('fish-check','',T('Check connection','檢查連線'),'btn outline')}<button type="button" class="btn primary" data-act="fish-toggle" ${online||connected||settings.fish?'':'disabled'}>${settings.fish?T('Turn off','關閉'):T('Use Fish Audio','使用 Fish Audio')}</button></div>
   <p class="fish-status" role="status">${h(notice)}</p>
   <div class="fish-cast">${M.friends.map(({id})=>`<div class="fish-row">
    ${art(id,'face')}<a lang="ko" href="https://fish.audio/app/m/${ids[id]}/" rel="noopener noreferrer" target="_blank">${h(M.name(id))}</a>
    ${btn('fish-preview',id,T('Preview','試聽'),'text-btn','speaker')}
    <input type="range" aria-label="${h(M.name(id))} · ${T('Volume','音量')}" min="0" max="100" value="${settings.gains[id]??100}" data-fish-level="${id}"><output>${settings.gains[id]??100}%</output>
   </div>`).join('')}</div>
   <details><summary>${T('Setup, usage and offline replay','設定、用量及離線重播')}</summary>
   <p>${online?T('No personal API key is needed. Choose My companion as the learning voice. Played built-in lines can be replayed offline.','不用個人金鑰，教材聲線請選「我的夥伴」。已播放的內建台詞可離線重播。'):T('Run Start Fish Audio.command on your Mac. Enter your key only in Terminal. Keep that window open. If the browser blocks the connection, use the local app in that window.','請在 Mac 執行 Start Fish Audio.command，只在終端機輸入金鑰，並保持視窗開啟。瀏覽器若阻擋連線，可使用終端機顯示的本機網址。')}</p>
   <p>${T('When enabled, character speech including tutor replies is sent for synthesis. Your companion also reads exercises and A Little Korean. New lines may use credits. Built-in lines can replay from this browser. Personal replies are never saved to the voice cache.','開啟後會傳送角色台詞和夥伴回覆以產生語音。夥伴也會朗讀練習和韓語單字卡，新台詞可能產生費用。內建台詞可在此瀏覽器重播，私人回覆不會儲存至語音快取。')}</p>

   ${btn('fish-clear','',T('Clear saved audio','清除語音快取'),'text-btn')}</details></section>`;
 async function configure(remove,b){
   if(!online||!M.voiceOwner)return;
   if(remove&&!confirm(T('Remove the online key for all your devices?','從所有裝置移除線上金鑰？')))return;
   const field=document.querySelector('#fish-secret'),key=field.value.trim();
   if(!remove&&!key){field.focus();return}
   field.value='';b.disabled=true;M.stopAudio();
   tell(T('Connecting…','連線中…'));
   try{
     const result=await (await call(remove?'fish-remove':'fish-setup',remove?{}:{key},AbortSignal.timeout(14000))).json();
     if(!(remove?result.removed:result.saved))throw Error('network');
     connected=!remove;rejected=false;
     if(!remove){settings.fish=true;settings.deviceOnly=false;M.save()}
     notice=remove?T('Key removed. Saved recordings remain available.','已移除線上金鑰。'):T('Key saved. Park voices are ready to preview.','已儲存金鑰。可以試聽了。');
     M.actions.voices()
   }catch(e){tell(errorText(e.message))}finally{b.disabled=false}
 }
 M.on('fish-warm',async(_,b)=>{
   if(!M.voiceOwner||!confirm(T('Generate missing greetings for all six friends using park credits?','使用樂園點數產生六位夥伴尚未儲存的問候？')))return;
   b.disabled=true;let n=0;
   try{
     for(const {id} of M.friends){
       tell(M.name(id)+' · '+(n+1)+'/6');
       const r=await call('fish',{role:id,text:sample(id)},AbortSignal.timeout(22500));
       if(!r.headers.get('content-type')?.startsWith('audio/mpeg'))throw Error('audio');
       await r.arrayBuffer();n++
     }
     tell(T('All six greetings are ready.','六句問候已準備好。'))
   }catch(e){tell(n+'/6 · '+errorText(e.message))}finally{b.disabled=false}
 });
 M.on('fish-save',(_,b)=>configure(false,b));
 M.on('fish-remove',(_,b)=>configure(true,b));
 M.on('fish-check',async(_,b)=>{
   b.disabled=true;tell(T('Checking connection…','檢查中…'));
   try{
     const r=await call('fish-status',{},AbortSignal.timeout(5000)),info=await r.json();
     if(info.provider!=='fish')throw Error('network');
     connected=true;rejected=false;
     tell(T('Connected. Preview to check a voice.','已連接語音服務。請試聽聲線。')+' · '+info.remaining+T(' characters left',' 字可用'))
   }catch(e){connected=false;tell(errorText(e.message))}
   finally{b.disabled=false;const t=document.querySelector('[data-act=fish-toggle]');if(t)t.disabled=!(online||connected||settings.fish)}
 });
 M.on('fish-toggle',()=>{
   if(!online&&!connected&&!settings.fish)return;
   M.stopAudio();settings.fish=!settings.fish;settings.deviceOnly=!settings.fish;notice='';M.save();M.actions.voices()
 });
 M.on('fish-clear',async()=>{
   M.stopAudio();
   try{await caches.delete(store);tell(T('Saved audio cleared.','已清除語音快取。'))}catch{tell(T('Audio storage unavailable.','無法存取語音快取。'))}
 });
 M.on('fish-preview',id=>{if(!Object.hasOwn(ids,id))return;
   if(!M.characterLevel(id))return tell(T('Raise the volume for ','請調高 ')+M.name(id)+T(' to preview.',' 的音量再試聽。'));
   if(S.audio.muted||!S.audio.mascot)return tell(T('Unmute character voices under Sound & music.','請在「聲音與音樂」開啟角色聲音。'));
   M.speak(sample(id),S.prefs.speed,id,true)});
 document.addEventListener('input',e=>{
   const id=e.target.dataset.fishLevel;
   if(!Object.hasOwn(ids,id))return;
   settings.gains[id]=Number(e.target.value);
   e.target.nextElementSibling.textContent=e.target.value+'%';M.updateVoice();M.save()
 });
 let warmTimer,previousView='';
 const visited=new Set();
 // A queued character + line must never fall through to generation, even on a miss.
 const prepared=new Set(/*saved-pairs*/[]),pending=new Map();
 M.hasRecording=(id,text)=>prepared.has(id+'|'+text);
 function recording(id,text,key,cache){
   if(pending.has(key))return pending.get(key);
   const job=(async()=>{
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
     const r=await fetch('/api/recordings/'+id+'/'+hash,{signal:AbortSignal.timeout(8500)});
     if(r.status!==200||!r.headers.get('content-type')?.startsWith('audio/mpeg'))return;
     const data=await r.blob();
     if(!data.size)return;
     if(cache)try{await cache.put(key,new Response(data))}catch{}
     return data
   })().catch(()=>undefined).finally(()=>pending.delete(key));
   pending.set(key,job);
   return job
 }
 M.warmVoices=()=>{
   clearTimeout(warmTimer);
   if(!settings.fish||!navigator.onLine||!globalThis.caches||navigator.connection?.saveData||document.hidden)return;
   const role=M.subjectReader()||S.profile.friend;
   const lines=[...document.querySelectorAll('main [data-act="speak"],main [data-act="friend-voice"],main [data-act="chat-voice"]')].sort((a,b)=>Number(b.dataset.act==='chat-voice')-Number(a.dataset.act==='chat-voice')).map(el=>{
     const v=el.dataset.v||'';
     return el.dataset.act!=='speak'?[v.split('|')[0],v.slice(v.indexOf('|')+1)]:[role,v]
   }).filter(([id,t])=>ids[id]&&t&&(M.hasRecording(id,t)||publicLine(t))).slice(0,4);
   const page=M.current+JSON.stringify(lines);
   previousView=page;
   warmTimer=setTimeout(async()=>{
     try{
       const cache=await caches.open(store);
       for(const [id,t] of lines){
         if(previousView!==page||document.hidden||!settings.fish)return;
         const key=location.origin+'/.voice/'+ids[id]+'/'+encodeURIComponent(t);
         if(visited.has(key)||await cache.match(key))continue;
         if(visited.size>300)visited.clear();visited.add(key);
         await recording(id,t,key,cache)
       }
     }catch{}
   },650)
 };
 M.characterLevel=id=>(settings.gains[id]??100)/100;
 M.fishAudio=async(text,id,signal,preview)=>{
   let cache,url,blob;
   const name=M.name(id);
   const status=msg=>{if(!signal.aborted&&(preview||document.querySelector('#drawer[open] .fish-status')))tell(name+' · '+msg)};
   const saved=M.hasRecording(id,text);
   url=location.origin+'/.voice/'+ids[id]+'/'+encodeURIComponent(text);
   if((saved||publicLine(text))&&location.protocol!=='file:'){
     try{
       cache=await caches.open(store);
       const cached=await cache.match(url);if(cached)blob=await cached.blob()
     }catch{cache=null}
   }
   if(signal.aborted)return;
   if(saved&&!blob?.size){
     blob=await recording(id,text,url,cache);
     if(signal.aborted)return;
     if(!blob){
       status(T('Recording unavailable. Trying local audio.','錄音暫時無法播放，正在嘗試本機語音。'));
       return
     }
   }
   if(blob){status(T('Saved Fish Audio','已儲存的 Fish Audio'));return URL.createObjectURL(blob)}
   try{
     if(rejected&&!preview&&!online)throw Error('key');
     if(!navigator.onLine)throw Error('offline');
     status(T('Preparing voice…','正在產生語音…'));
     const r=await call('fish',{role:id,text},AbortSignal.any([signal,AbortSignal.timeout(22500)]));
     if(!r.headers.get('content-type')?.startsWith('audio/mpeg'))throw Error('audio');
     rejected=false;blob=await r.blob();
     if(signal.aborted)return;
     connected=true;
     const toggle=document.querySelector('[data-act=fish-toggle]');if(toggle)toggle.disabled=false;
     if(cache)try{await cache.put(url,new Response(blob))}catch{}
     status('Fish Audio');
     if(!signal.aborted)return URL.createObjectURL(blob)
   }catch(e){
     if(e.message==='key')rejected=true;
     if(!signal.aborted)tell(name+' · '+errorText(e.message)+(preview?'':T(' Using local audio.',' 已切換本機語音。')))
   }
 };
})();
