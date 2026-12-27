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
