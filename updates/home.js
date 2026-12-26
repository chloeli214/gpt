(()=>{
  'use strict';
  const M=ML,{S,h,T,L,btn,iconBtn,icon,art}=M;
  const state=()=>S.shelf.home??={};
  const band=()=>M.band(S.placement?.level??S.profile.level);
  const repeatIcon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 8 0 0 1 14-3l2 2m0-5v5h-5m5 5a8 8 0 0 1-14 3l-2-2m0 5v-5h5"/></svg>';
  const currentLevel=()=>L(M.C.levels[band()]);

  // Keep the existing floating tutor accessible without covering the speaker and save controls.
  M.dockByDaily=(dock,rect)=>{
    const daily=document.querySelector('.park-daily')?.getBoundingClientRect();
    if(!daily||rect.left>daily.right||rect.bottom<daily.top-6||rect.top>daily.bottom+10)return false;
    const portrait=document.querySelector('.pass-graphic').getBoundingClientRect();
    const pair=document.querySelector('.park-daily .pair-friends').getBoundingClientRect();
    const chat=document.querySelector('.park-talk').getBoundingClientRect();
    const [more,cards]=[...document.querySelectorAll('.park-daily .daily-footer button')].map(b=>b.getBoundingClientRect());
    const title=document.querySelector('.park-daily .phrase-title').getBoundingClientRect();
    const spots=[
      [title.right-51,title.top+(title.height-48)/2,matchMedia('(max-width:700px)').matches],
      [portrait.right-68,portrait.top+16],
      [daily.right-62,daily.top-62],
      [(more.right+cards.left-48)/2,more.top, cards.left-more.right>=62],
      [(pair.left+pair.right-48)/2,pair.top-67,pair.top-chat.top>=83]
    ];
    const player=document.querySelector('#music-bar:not([hidden])')?.getBoundingClientRect();
    for(const [x,y,free=true] of spots){
      if(player&&x+48>player.left&&x<player.right&&y<player.bottom+10&&y+48>player.top)continue;
      if(!free||y<14||y+50>rect.bottom)continue;
      const clear=[x+4,x+44].every(a=>[y+6,y+42].every(b=>
        !document.elementsFromPoint(a,b).some(el=>el.closest('#main button,#main a,#main input,.app-header button'))));
      if(!clear)continue;
      dock.style.setProperty('--park-x',x+'px');dock.style.setProperty('--park-y',y+'px');
      dock.classList.add('daily-dock');return true
    }
    return false
  };
  // Use complete, recorded cards only. The same keys drive flashcard scheduling and saves.
  function pool(level){
    const items=new Map();
    for(const w of [...M.parkWords,...M.deckWords()]){
      if(w.level!==level||items.has(w.ko)||/안녕하세요|제 이름|저는 .*예요/.test(w.ko+' '+w.example?.ko))continue;
      if(w.origin||!w.zh||!w.en||!w.pron||!w.lemma||!w.note?.zh||!w.note?.en||!w.similar||
         !ML_AUDIO[w.ko]||!ML_AUDIO[w.example?.ko])continue;
      items.set(w.ko,w)
    }
    return items
  }
  function dailyWords(next=false){
    const r=state(),today=M.day(),level=band(),items=pool(level);
    if(!next&&r.day===today&&r.level===level&&r.words?.length===3&&r.words.every(k=>items.has(k)))
      return r.words.map(k=>items.get(k));
    const recent=r.recent||[],picks=[];
    const candidates=M.shuffle([...items.values()]).filter(w=>!r.words?.includes(w.ko)).map(w=>{
      const {stage,due}=M.cardStatus(w);
      const age=recent.indexOf(w.ko);
      return {w,age,rest:stage>=3?2:due>today?1:0,
        review:stage===0?3:due&&due<=today?2:M.savedWord(w)?1:0}
    });
    // Reserve at most one place for review. Give new cards room between repeats.
    const due=candidates.filter(c=>!c.rest&&c.review&&!recent.slice(-12).includes(c.w.ko))
      .sort((a,b)=>b.review-a.review||a.age-b.age);
    if(due.length)picks.push(due[0].w);
    if(!recent.some(k=>items.has(k))){
      for(const w of M.parkWords)if(w.level===level&&picks.length<3&&
        candidates.some(c=>c.w===w&&!c.review&&!c.rest))picks.push(w)
    }
    for(const c of candidates){
      const {w,age,rest,review}=c;
      const common=['daily','social','digital','uni','pop','youth'].includes(w.group);
      c.rank=rest*1000+(age<0?0:20+age)+(review?5:0)+(common?0:2)
    }
    candidates.sort((a,b)=>a.rank-b.rank);
    while(picks.length<3){
      const options=candidates.filter(c=>!picks.includes(c.w));
      const pick=options.find(c=>c.rank===options[0].rank&&!picks.some(w=>w.group===c.w.group))||options[0];
      picks.push(pick.w)
    }
    const words=picks.map(w=>w.ko);
    Object.assign(r,{level,day:today,words,recent:[...recent.filter(k=>!words.includes(k)),...words].slice(-60)});
    return picks
  }
  const play=w=>iconBtn('speak',w.ko,T('Listen to ','聆聽 ')+w.ko,'speaker','sound-btn');
  function save(w){
    const done=M.savedWord(w),label=done?T('Saved','已收藏'):T('Save','收藏');
    return `<button type="button" data-act="home-save" data-v="${h(w.ko)}" class="home-save" aria-label="${label} · ${h(w.ko)}" aria-disabled="${done}">${done?'✓':icon('heart')}<span>${label}</span></button>`
  }
  function wordRows(words){
    return words.map((w,i)=>`<li>
      <button type="button" class="daily-detail" data-act="home-term" data-v="${h(w.ko)}" title="${T('View word card','查看單字卡')}">
        <span class="word-number" aria-hidden="true">${i+1}</span>
        <span class="daily-ko" lang="ko"><strong>${h(w.ko)}</strong><span>[${h(w.pron)}]</span></span>
        <span class="daily-meanings"><span lang="zh-Hant">${h(w.zh)}</span> · <span lang="en">${h(w.en)}</span><span lang="ko">${h(w.example.ko)}</span></span>
      </button>
      <div class="daily-tools">${play(w)}${save(w)}</div>
    </li>`).join('')
  }
  M.homeWords=()=>`<article class="phrase-card" aria-labelledby="daily-title">
    <div class="phrase-title">${icon('cup')}<h2 id="daily-title">${T('A little Korean','韓語單字卡')}</h2>
      <span class="daily-level">${currentLevel()}</span></div>
    <ol class="daily-list" aria-live="polite" aria-atomic="true">${wordRows(dailyWords())}</ol>
    <div class="daily-footer">${btn('more-words','',repeatIcon+T('More words','換三個詞'),'btn outline')}
      ${btn('go','cards',T('Open flashcards','開啟單字卡'),'btn primary','cards')}</div>
    </article>`;
  M.on('more-words',()=>{
    M.stopAudio();
    document.querySelector('.daily-list').innerHTML=wordRows(dailyWords(true));M.recheckDock();M.save()
  });
  M.on('home-save',(key,el)=>{
    const w=pool(band()).get(key);
    if(!w||M.savedWord(w))return;
    M.saveTerm(w);
    for(const b of document.querySelectorAll('[data-act="home-save"]'))if(b.dataset.v===key){
      const focused=b===el,parent=b.parentNode;
      b.outerHTML=save(w);
      if(focused)parent.querySelector('.home-save').focus({preventScroll:true})
    }
  });
  function pattern(w){
    if(w.grammar)return w.grammar;
    if(w.collocation)return w.collocation;
    if(w.pos==='noun'&&/[가-힣]$/.test(w.ko)){
      const final=(w.ko.charCodeAt(w.ko.length-1)-44032)%28;
      return w.ko+(final?'이':'가')+' · '+w.ko+(final?'은':'는')
    }
    if(['verb','adjective'].includes(w.pos)&&w.lemma.endsWith('다'))return w.lemma+' → '+w.lemma.slice(0,-1)+'고';
    return ''
  }
  M.on('home-term',key=>{
    const w=pool(band()).get(key);if(!w)return;
    const grammar=pattern(w);
    const extra=M.parkUse[key]||M.corpus.find(l=>w.pos==='noun'&&l.ko!==w.example.ko&&l.zh&&l.en&&
      ML_AUDIO[l.ko]&&l.ko.length>key.length+3&&l.ko.split(' ').some(t=>[key,key+'이',key+'가',key+'을',key+'를',key+'은',key+'는'].includes(t)));
    M.drawer(`<span lang="ko">${h(w.ko)}</span> ${play(w)}`,
      `<div class="home-slip"><div class="home-category">${M.groupName(w.group)} · ${currentLevel()}</div>
      ${M.termDetails({...w,grammar:''})}
      ${grammar?`<div class="home-pattern"><small>${T('Common pattern','常見搭配')}</small><b lang="ko">${h(grammar)}</b></div>`:''}
      ${extra?`<details class="home-more"><summary>${T('Another example','再看一個例句')}</summary>
        <div class="slip-example">${M.line(extra,{translation:false})}<p>${h(extra.zh)}</p><p>${h(extra.en)}</p></div></details>`:''}
      <div class="daily-footer">${save(w)}${btn('go','cards',T('Open flashcards','開啟單字卡'),'btn primary','cards')}</div></div>`)
  });

  // Keep a shuffled cycle per learner. Map encounters cannot interrupt a line being read.
  const casts=['stone deer','bear duck','cat puppy','stone bear','duck cat','deer puppy','stone duck','bear cat','deer duck','stone puppy','deer cat','duck puppy','deer bear','stone cat','bear puppy'];
  // Keep the four complete sets with their recorded speakers. Also use the
  // matching characters for two partially recorded chats while the queue runs.
  const recorded=new Map([
    ['오늘 뭐 읽을 거야?','stone deer'],['우산 챙겼어?','bear duck'],
    ['‘점메추’라고 톡이 왔어.','stone deer'],['공강 때 뭐 해?','stone deer']
  ]);
  const partial=new Map([['붕어빵은 팥이야, 슈크림이야?','cat puppy'],['설날에 떡국 먹었어?','stone bear']]);
  const castFor=(index,fallback)=>recorded.get(M.parkChats[index]?.[3][0])||partial.get(M.parkChats[index]?.[3][0])||casts[fallback];
  function chat(next=false){
    const r=state(),today=M.day(),chats=r.chats??=[];
    if(next||!chats.length||r.chatDay!==today){
      const prior=castFor(chats.at(-1),r.cast||0);
      if(chats.length){
        r.cast=((r.cast||0)+1)%casts.length;
        if(casts[r.cast]===prior)r.cast=(r.cast+1)%casts.length
      }
      const last=M.parkChats[chats.at(-1)];
      if(chats.length===M.parkChats.length){
        r.previous=chats.slice(-12);chats.length=0
      }
      const blocked=[...(r.previous||[]).slice(chats.length),...chats];
      const choices=M.shuffle(M.parkChats.map((_,i)=>i).filter(i=>!blocked.includes(i)));
      const different=choices.filter(i=>castFor(i,r.cast||0)!==prior);
      const changed=different.find(i=>recorded.has(M.parkChats[i][3][0]))??
        different.find(i=>partial.has(M.parkChats[i][3][0]))??different[0];
      chats.push(last?(changed??choices[0]):0);
      r.chatDay=today
    }
    return M.parkChats[chats.at(-1)]
  }
  let reveal=false;
  function duo(next){
    const [first,stone,deer,...lines]=chat(next);
    const [left,right]=castFor(state().chats.at(-1),state().cast||0).split(' ');
    const pair=[[left,stone],[right,deer]].map(([id,pose])=>
      btn('go','friend/'+id,art(id,pose,'',M.name(id)),'chat-friend')).join('');
    const translations=S.prefs.translations||reveal;
    const messages=lines.map(([k,e,z],i)=>{
      const isRight=(first==='deer')!==Boolean(i%2),id=isRight?right:left;
      return `<div class="chat-line by-${isRight?'deer':'stone'}"><div><b lang="ko">${h(M.name(id))}</b><span role="button" tabindex="0" class="keep-chat" data-act="expression" data-v="${h(k)}" lang="ko" title="${T('Save this line','收藏這句')}">${h(k)}</span>
        ${translations?`<small>${h(T(e,z))}</small>`:''}</div>
        ${iconBtn('chat-voice',id+'|'+k,T('Listen to ','聆聽 ')+M.name(id)+' · '+k,'speaker','sound-btn')}</div>`
    }).join('');
    return `<div class="chat-cast"><div class="pair-friends">${pair}</div>
      ${btn('next-moment','',repeatIcon+T('Next chat','下一段'),'btn outline')}
      ${S.prefs.translations?'':btn('show-chat-meaning','',translations?T('Hide translation','隱藏翻譯'):T('Translate','看翻譯'),'text-btn')}</div>
      <div class="meeting-copy">${messages}<small class="chat-source" role="status"></small></div>`
  }
  function refreshChat(next,el){
    const box=document.querySelector('.park-talk');
    box.innerHTML=duo(next);M.recheckDock();
    box.querySelector('[data-act="'+el.dataset.act+'"]').focus({preventScroll:true});
    M.save()
  }
  M.on('chat-voice',(value,el)=>{
    const [id,...rest]=value.split('|'),ids=castFor(state().chats.at(-1),state().cast||0).split(' ');
    const label=el.closest('.meeting-copy').querySelector('.chat-source');
    const status=mode=>{
      const text={saved:T('Saved character voice','已儲存的角色語音'),pack:T('Built-in reading','內置朗讀'),device:T('Device voice','裝置語音'),missing:T('Korean voice unavailable','韓語語音暫時無法使用')};
      label.textContent=M.name(id)+' · '+text[mode]
    };
    label.textContent='';
    M.speak(rest.join('|'),S.prefs.speed,id,false,{ids,side:ids.indexOf(id),status})
  });
  M.on('show-chat-meaning',(_,el)=>{reveal=!reveal;refreshChat(false,el)});
  M.on('next-moment',(_,el)=>{M.stopAudio();refreshChat(true,el);M.warmVoices?.()});
  M.meetingView=()=>`<section class="park-talk" aria-label="${T('Park chat','樂園對話')}" aria-live="polite">${duo(false)}</section>`
})();
