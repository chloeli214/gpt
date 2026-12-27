(()=>{
 const M=ML,{S,T,h,btn}=M;
 const roles=['female','male',...M.friends.map(f=>f.id)];
 const pace={bear:1.045,stone:.94,deer:.95,cat:.98,duck:1,puppy:1.065};
 const system=()=>globalThis.speechSynthesis?.getVoices().filter(v=>/^ko(-|_|$)/i.test(v.lang))||[];
 const config=S.shelf.voice;
 M.followCompanion=()=>!config.general||config.general==='companion';
 M.subjectReader=()=>{
   const [route,arg]=M.current.split('/');
   const subject=route==='lesson'?M.C.lessons.find(l=>l.id===arg)?.type:route==='place'?M.friends.find(f=>f.place===arg)?.type:route;
   return M.friends.find(f=>f.type===subject)?.id||({
     cards:'stone',review:'stone',dictionary:'stone',lexicon:'stone',favourites:'stone',
     patterns:'duck',journal:'duck',workshop:'duck','reading-work':'deer',
     sound:'cat',studio:'cat',guided:'bear',chat:'bear',real:'bear',match:'puppy',quiz:'puppy'
   })[subject]
 };
 // Only published study material may use the companion's remote voice.
 const study=new Set(Object.keys(globalThis.ML_AUDIO||{}));
 function include(value){
   if(typeof value==='string'){if(/[가-힣]/.test(value))study.add(value)}
   else if(value&&typeof value==='object')Object.values(value).forEach(include)
 }
 for(const f of M.friends)include(M.introduction(f.id));
 include(M.C);include(M.deckRows);include(M.parkWords);
 M.courseLine=text=>study.has(text)||M.thanksLines?.includes(text);
 const can=id=>M.voiceIds?.includes(id);
 const captions=()=>({female:T('Female','女聲'),male:T('Male','男聲'),...Object.fromEntries(M.friends.map(f=>[f.id,M.name(f.id)]))});
 const select=(k,label,value,items)=>`<label class="field">${label}<select data-change="set-voice" name="${k}">${items.map(([v,label])=>`<option value="${h(v)}" ${value==v?'selected':''}>${h(label)}</option>`).join('')}</select></label>`;
 M.on('voices',()=>{
   const voices=system(),names=captions(),cloud=roles.filter(can);
   const pick=(id,i)=>select(id,names[id],config[id]||'',[['',T('Automatic','自動')],...voices.map(v=>[v.name,v.name+' · '+T('Device','裝置')])]);
   M.drawer(T('Korean voices','韓語聲線'),`${M.fishPanel()}<p>${T('Learning audio uses the subject tutor first. If another character recorded the same study line, you’ll hear that recording. Local reading uses course audio or a Korean voice from your device.','學習時先播放科目老師的錄音，若只有其他角色錄製同一句教材，則會播放該角色的錄音。本機朗讀使用教材音訊或裝置的韓語語音。')}</p>
    ${cloud.length?`<p>${T('External speech sends each spoken line to the provider configured on your computer.','外部語音會將每次朗讀的內容傳給電腦設定的服務商。')}</p>${select('engine',T('Speech service','語音服務'),config.engine||'local',[['local',T('Local fallback','本機備援')],['cloud',T('External · ','外部 · ')+cloud.map(id=>names[id]).join(' / ')]])}`:''}
    ${select('general',T('Learning voice','教材聲線'),config.general||'companion',[['companion',T('Subject tutor • companion elsewhere','科目老師・其他使用同行夥伴')],['default',T('Yuna clips first','優先播放 Yuna')],...roles.slice(0,2).filter(k=>can(k)||voices.length).map(k=>[k,names[k]+' · '+T('when assigned','依指定聲線')])])}
    ${select('speed',T('Playback speed','播放速度'),S.prefs.speed,[[.75,T('Slow','慢速')],[1,T('Normal','正常')],[1.1,T('Native pace','自然語速')],...[.6,.9,1.25].map(x=>[x,x+'×'])])}
    <div class="mix-bars">${[['voice',T('Learning audio','教材聲音')],['mascot',T('Mascot speech','夥伴語音')],['characters',T('Character sounds','角色音效')]].map(([k,t])=>`<label><span>${t}</span><input type="range" data-gain="${k}" min="0" max="100" value="${S.audio[k]}"><output data-readout="${k}">${S.audio[k]}%</output></label>`).join('')}</div>
    <label class="field"><span><input type="checkbox" name="autoVoice" data-change="set-voice" ${S.prefs.autoVoice?'checked':''}> ${T('Read mascot replies aloud','自動朗讀夥伴回覆')}</span></label>
    ${btn('speak',M.introduction(S.profile.friend).full.ko,T('Test learning voice','試聽教材聲線'),'btn outline','speaker')}
    <p>${T('Korean device voices','裝置韓語聲線')} · ${voices.length}</p>
    ${voices.length?`<p>${T('Assign voices by listening. Browsers do not reliably identify gender.','可試聽後指定聲線，瀏覽器無法準確判斷性別。')}</p>`:''}
    <div class="voice-list">${roles.map((id,i)=>`<div>${voices.length?pick(id,i):names[id]}${btn('test-voice',id,T('Play','試聽'),'text-btn','speaker')}</div>`).join('')}</div>
    ${btn('stop-audio','',T('Stop','停止'),'btn outline')}${btn('preferences','',T('Settings','設定'),'text-btn')}`)
 });
 M.changes['set-voice']=el=>{
   if(el.name==='autoVoice')S.prefs.autoVoice=el.checked;
   else if(el.name==='speed')S.prefs.speed=Number(el.value);else config[el.name]=el.value;
   M.stopAudio();M.save()
 };
 M.on('test-voice',id=>M.speak(M.introduction(roles.indexOf(id)<2?S.profile.friend:id).full.ko,S.prefs.speed,id,false,{local:true}));
 M.voiceLines=a=>a.card&&!a.live?[...new Set([a.card.ko==='ㄱㅊ'?'괜찮아':a.card.ko,a.card.example.ko].filter(Boolean))]:a.read;
 const device=id=>{
   const voices=system();
   return voices.find(v=>v.name===config[id])||voices[Math.max(0,roles.indexOf(id)-2)%voices.length]||null
 };
 M.pickVoice=id=>device(id||config.general);
 M.voiceRate=(id,speed)=>speed*(pace[id]||1);
 M.speechSource=async(text,id,signal,preview=false,chat)=>{
   const role=id||config.general,clip=globalThis.ML_AUDIO?.[text];
   if(chat&&!chat.local)return config.fish&&M.hasRecording(id,text)?M.fishAudio(text,id,signal,false):null;
   if(!chat&&(preview||config.fish)&&Object.hasOwn(MALLANG_FISH,id)){
     const src=await M.fishAudio(text,id,signal,preview);
     if(src||preview||M.hasRecording(id,text)||signal.aborted)return src
   }else if(!chat&&config.engine==='cloud'&&navigator.onLine&&can(role)){
     try{
       const res=await fetch('./api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role,text}),signal:AbortSignal.any([signal,AbortSignal.timeout(22000)])});
       if(!res.ok||!res.headers.get('content-type')?.startsWith('audio/'))throw Error();
       const blob=await res.blob();if(!signal.aborted)return URL.createObjectURL(blob)
     }catch{if(!signal.aborted)M.toast(T('External speech unavailable. Using fallback.','外部語音暫時無法使用，改用備援。'))}
   }
   const preferred=role&&(config[role]||id)&&device(role);
   if(clip&&!preferred){
     if(config.fish&&M.followCompanion()&&!chat?.local)M.toast(T('Course audio · no character recording','教材朗讀 · 未有角色錄音'));
     return './assets/audio/'+clip
   }
   return null
 };
 system()
})();
