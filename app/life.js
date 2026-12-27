(function(){
  'use strict';
  const M=ML,{T,L,S,C,h,art,icon,btn,bi}=M,p=S.profile;
  const page=(id,body)=>{const a=M.place(id);return `<main class="shell narrow" id="main">${M.backbar()}${M.pageHead(L(a),L(a.detail),a.icon,a.tint)}${body}</main>`};
  const saveView=()=>{M.save();M.render()};
  const money=()=>M.chip(`${icon('coin')} ${S.coins} ${T('coins','枚金幣')}`,'butter');
  M.route('passport',()=>{
    const list=[
      ['ticket',T('Park member','樂園會員'),T('Create a park pass','製作通行證'),S.joined,'ticket'],
      ...M.friends.slice(0,5).map(f=>[M.place(f.place).icon,L(f.role),T('Pass a lesson at ','通過一堂課・')+L(M.place(f.place)),C.lessons.some(l=>l.type===f.type&&M.passed(l.id)),'place/'+f.place]),
      ['game',T('Game lover','遊戲達人'),T('Finish a game','完成一場遊戲'),S.history.some(r=>r.kind==='game'),'arcade'],
      ['mail',T('Pen pal','小筆友'),T('Write a diary entry','寫一篇日記'),S.diary.length>0,'post'],
      ['star',T('Regular visitor','常客'),T('Learn three days in a row','連續學習三天'),longestStreak()>=3,'stats'],
      ['train',T('All aboard','全員上車'),T('Pass a chapter','完成一章'),C.chapters.some(M.chapterPassed),'trail']
    ];
    return page('stamps',`${M.rewardGallery()}<section class="panel passport"><div class="summary-id">${M.avatar('avatar-small')}<div><h2>${h(p.name||T('Park explorer','樂園探險家'))}</h2><p>${list.filter(a=>a[3]).length} / ${list.length} ${T('stamps collected','枚印章')}</p></div>${money()}</div><div class="stamp-grid">${list.map(([ic,name,ex,won,to])=>`<button data-act="go" data-v="${to}" class="stamp ${won?'won':''}"><span class="imprint">${M.friends.find(f=>'place/'+f.place===to)?art(M.friends.find(f=>'place/'+f.place===to).id,'face'):icon(ic)}</span><b>${name}</b><small>${won?T('Collected','已收集'):ex}</small></button>`).join('')}</div></section>`);
  });
  function longestStreak(){const dates=M.activeDays();let best=0,current=0,previous=0;
    for(const d of dates){const now=Date.parse(d+'T00:00:00Z');current=now-previous===86400000?current+1:1;previous=now;best=Math.max(best,current)}return best}
  M.profileEditor=()=>`<form data-form="profile" class="panel"><h2>${T('My profile','個人檔案')}</h2>${M.profileFields()}<h3>${T('My companion','我的同行夥伴')}</h3>${M.companions()}
      ${M.interests()}<h3>${T('Daily goal','每日目標')}</h3>${M.duration()}<div class="actions end"><button type="submit" class="btn primary">${T('Save profile','儲存檔案')}</button></div></form>`;
  M.forms.profile=data=>{
    const name=String(data.get('name')).trim();if(!name||!p.themes.length||!p.goals.length)return M.toast(T('Add a name, an interest and a goal.','請填寫名字，並選擇興趣和目標。'));
    p.name=name;p.minutes=Number(data.get('minutes'));
    S.plan=null;saveView();M.savedNotice(T('Your profile is saved.','個人檔案已儲存。'))
  };
  let postTab='diary',openLetter='';
  M.route('post',()=>{
    const unread=M.newMail()+C.letters.filter(l=>!S.letters.includes(l.id)).length+M.friends.filter(f=>M.friendship(f.id)>=2&&!M.bond(f.id).post).length;
    const tabs=`<div class="segmented topics">${[['diary',T('My diary','我的日記')],['calendar',T('Calendar','日曆')],['letters',`${T('Letters','信箱')} · ${unread}`]].map(([id,name])=>`<button data-act="post-tab" data-v="${id}" aria-pressed="${id===postTab}">${name}</button>`).join('')}</div>`;
    if(postTab==='letters')return page('post',tabs+M.mailView()+M.secretMail()+C.letters.map(l=>`<section class="panel mail-card"><button class="letter-top" data-act="letter" data-v="${l.id}">${art(l.friend,'face','round-face')}<b>${T('From','來自')} ${h(M.name(l.friend))}</b><span>${S.letters.includes(l.id)?T('Read','已讀'):T('New','新信')}</span></button>${openLetter===l.id?`<section class="stationery">${M.stationery(l.friend)}${btn('write-reply',l.friend,T('Write a diary reply','寫在日記裡回覆'),'btn outline','mail')}</section>`:''}</section>`).join(''));
    return page('post',tabs+M.journal(postTab));
  });
  M.on('post-tab',v=>{postTab=v;M.render()});
  M.showJournal=()=>{postTab='diary';M.render(true);document.querySelector('[name="journal"]')?.focus()};
  M.on('letter',v=>{openLetter=openLetter===v?'':v;if(!S.letters.includes(v))S.letters.push(v);saveView()});
  M.on('write-reply',v=>{M.leaveEdit();S.draft=((S.draft?S.draft+'\n':'')+M.name(v)+'에게,\n').slice(0,2000);M.showJournal()});
  let offlineBusy=false,offlineDone=false;
  M.settings=()=>{
    const pref=S.prefs, langOpts=[['en','English'],['zh','繁體中文']];
    const select=(name,list,value)=>`<select data-change="preference" name="${name}">${list.map(([id,label])=>`<option value="${id}" ${String(id)===String(value)?'selected':''}>${label}</option>`).join('')}</select>`;
    const toggles=[['translations',T('Translations','顯示翻譯')],['roman',T('Romanisation','顯示羅馬拼音')],['pron',T('Korean sound guides','顯示韓語發音提示')],['dual',T('Chinese and English together','中英文解說並列')],['motion',T('Park & mascot animations','樂園與角色動畫')],['nudges',T('Occasional mascot messages','夥伴主動訊息')],['autoVoice',T('Read tutor replies aloud','自動朗讀夥伴回覆')]];
    return M.sleepControl()+`<div class="actions">${h(M.local.name)} ${btn('logout','',T('Log out','登出'),'btn outline')}</div>${M.audioShortcut()}<div class="settings-voice-row"><button type="button" class="btn outline" data-act="ai-settings" ${M.voiceOwner?'':'hidden'}>${T('AI Mascot Connection','AI 夥伴連線')}</button>${btn('voices','',T('Korean voices & speed','韓語聲線與速度'),'btn outline','speaker')}</div><div class="settings-list"><label>${T('Interface language','介面語言')}${select('lang',langOpts,S.lang)}</label>
      ${toggles.map(([k,label])=>`<label>${label}<input role="switch" data-change="preference" type="checkbox" name="${k}" ${pref[k]?'checked':''}></label>`).join('')}
      <label>${T('Korean text size','韓語字體大小')}${select('size',[18,21,24,28,32,36].map(i=>[i,i+' px']),pref.size)}</label>
      <label>${T('Audio speed','播放速度')}${select('speed',[.6,.75,.9,1,1.1,1.25].map(n=>[n,n+'×']),pref.speed)}</label>
      <label>${T('Park time','樂園時段')}${select('phase',Object.entries(M.phases).map(([id,o])=>[id,L(o)]),pref.phase)}</label>
      <div class="sound-example">${M.line(C.lessons[0].lines[0])}</div></div><div class="actions">${btn('events','',T('Season & birthday','季節與生日'),'btn outline','flower')}</div><h3>${T('Your progress','學習進度')}</h3><p>${T('Free edition · This browser only. No automatic sync.','免費版 · 只存於此瀏覽器，不會自動同步。')}</p>
      <p>${T('An unencrypted export includes private diary entries, photos and chats. Keep your file private.','未加密的匯出檔包含私人日記、相片及對話。請妥善保管。')}</p><div class="actions">${btn('export','',T('Export','匯出'),'btn outline','passport')}${btn('import-file','',T('Import','匯入'),'btn outline','book')}${M.local.canUndo?btn('undo-import','',T('Undo last restore','復原上次匯入'),'btn outline'):''}</div>
      <h3>${T('Offline learning','離線學習')}</h3><p>${T('Save the lessons, course audio, music and artwork on Wi-Fi. Character recordings are saved separately as you play them.','請用 Wi-Fi 儲存課程、教材錄音、音樂與插畫。播放過的角色錄音會另外儲存。')}</p>
      ${M.canCache()?`<button type="button" class="btn primary" data-act="download" ${offlineBusy?'disabled':''}>${icon('download')}${offlineBusy?T('Downloading…','下載中…'):offlineDone?T('Refresh offline pack','更新離線教材'):T('Download offline pack','下載離線教材')}</button><p id="pack-status" role="status">${offlineDone?T('Available offline.','已可離線使用。'):''}</p>`:`<p>${T('Open the hosted app to install it. The downloaded project already includes the lessons and audio.','請透過網站安裝應用程式。下載版已包含課程與錄音。')}</p>`}
      ${btn('install','',T('Install on this device','安裝到這部裝置'),'btn outline','home')}
      ${location.hostname==='mallang-land-korean-park.lichloe214.chatgpt.site'&&!M.voiceOwner?`<p><a class="text-btn" target="_top" href="/signin-with-chatgpt?return_to=%2F">${T('Park owner sign-in','樂園擁有者登入')}</a></p>`:''}`;
  };
  M.on('logout',M.onLogout);
  M.on('preferences',()=>M.drawer(T('Settings','設定'),M.settings()));
  M.changes.preference=el=>{
    const k=el.name,v=el.type==='checkbox'?el.checked:['size','speed'].includes(k)?Number(el.value):el.value;
    if(k==='lang')S.lang=v;else S.prefs[k]=v;const d=document.querySelector('#drawer'),scroll=d.scrollTop;
    M.save();M.render();M.actions.preferences();d.scrollTop=scroll;d.querySelector(`[name="${k}"]`)?.focus({preventScroll:true})
  };
  M.exportPass=state=>{
    const backup=JSON.stringify(state);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([backup],{type:'application/json'}));a.download=`riizing-land-${M.day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  M.on('export',()=>M.exportPass({...S,sessions:{},wizard:null,last:'park'}));
  let incoming,undo=false;
  M.on('import-file',()=>{const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.onchange=async()=>{
    try{const file=input.files[0];if(!file||file.size>240000000)throw Error();const data=JSON.parse(await file.text());incoming=null;undo=false;M.validateBackup(data);incoming=data;
      M.drawer(T('Restore this passport?','匯入這份護照？'),`<p>${T('This replaces this account’s profile, progress and diary. Settings keeps one previous copy for undo.','匯入會取代此帳戶的個人檔案、學習記錄與日記。設定中可復原上一次匯入。')}</p><div class="actions">${btn('close','',T('Cancel','取消'),'btn outline')}${btn('restore','',T('Restore progress','確認匯入'),'btn primary')}</div>`)
    }catch{M.drawer(T('Couldn’t open that file','無法讀取檔案'),`<p>${T('Choose a RIIZING LAND JSON export.','請選擇從樂園匯出的 JSON 檔案。')}</p>${btn('import-file','',T('Choose file','選擇檔案'),'btn primary')}`)}
  };input.click()});
  M.on('undo-import',async()=>{
    try{
      incoming=await M.local.recovery();M.validateBackup(incoming);undo=true;
      M.drawer(T('Undo last restore?','復原上次匯入？'),`<p>${T('Replace this pass, including changes since the restore, with the previous saved copy?','要用先前的備份取代目前的護照及匯入後的變更嗎？')}</p><div class="actions">${btn('close','',T('Cancel','取消'),'btn outline')}${btn('restore','',T('Restore previous copy','復原先前備份'),'btn primary')}</div>`)
    }catch{incoming=null;M.toast(T('Previous copy unavailable. No changes made.','無法開啟備份，沒有變更。'))}
  });
  M.on('restore',async()=>{try{if(M.local.replacing)return;if(undo)await M.local.replace(incoming);else await M.importState(incoming)}catch{M.closeDrawer();M.toast(T('Check the file and available storage.','請檢查檔案和儲存空間。'))}});
  M.on('download',async()=>{
    if(offlineBusy)return;offlineBusy=true;M.actions.preferences();
    const status=text=>{const el=document.querySelector('#pack-status');if(el)el.textContent=text};
    try{
      if(!M.swRegistration)throw Error();
      await M.swRegistration;
      const controller=(await navigator.serviceWorker.ready).active;
      await new Promise((resolve,reject)=>{
        const channel=new MessageChannel();
        const timer=setTimeout(()=>reject(Error()),180000);
        channel.port1.onmessage=e=>{const data=e.data;if(data.progress){status(`${data.progress} / ${data.total}`);return}
          clearTimeout(timer);channel.port1.close();data.ok?resolve():reject(Error())};
        controller.postMessage({action:'download'},[channel.port2]);
      });offlineDone=true;M.toast(T('Your park is ready offline.','樂園已可離線使用。'))
    }catch{offlineDone=false;M.toast(T('Download interrupted. Check your connection and retry.','下載中斷，請檢查連線再重試。'))}
    finally{offlineBusy=false;if(document.querySelector('#pack-status')){M.actions.preferences();document.querySelector('#pack-status')?.scrollIntoView({block:'nearest'})}}
  });
  M.checkPack=async()=>{try{if(M.canCache())offlineDone=Boolean(await caches.match(new URL('./.offline-ready',document.baseURI)))}catch{}};
  M.on('install',async()=>{
    if(M.installEvent){await M.installEvent.prompt();M.installEvent=null;return}
    M.drawer(T('Install RIIZING LAND','安裝樂園'),`<p>${T('On iPhone or iPad, open in Safari, tap Share, then Add to Home Screen. On a laptop, open the browser menu and choose Install or Add to Dock when available.','在 iPhone 或 iPad 上用 Safari 開啟，點「分享」，再選「加入主畫面」。在電腦上，從瀏覽器選單選擇「安裝」或「加入 Dock」。')}</p>${btn('preferences','',T('Back to Settings','返回設定'),'btn primary')}`)
  });
})();
