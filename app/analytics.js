(function(){
  'use strict';
  const M=ML,{T,L,S,C,bi,h,icon,art,btn}=M;
  const lessons=new Map(C.lessons.map(l=>[l.id,l]));
  const total=(a,fn)=>a.reduce((sum,x)=>sum+fn(x),0);
  const time=n=>n>=3600?T(`${Math.floor(n/3600)}h ${Math.floor(n/60)%60}m`,`${Math.floor(n/3600)}小時 ${Math.floor(n/60)%60}分`):n>=60?T(`${Math.floor(n/60)}m ${n%60}s`,`${Math.floor(n/60)}分 ${n%60}秒`):T(`${n}s`,`${n}秒`);
  const words=()=>M.deckWords().filter(w=>M.cardStatus(w).stage>0||S.world.recalls[w.card]);
  const mastered=()=>M.deckWords().filter(w=>M.cardStatus(w).stage>=3);
  const grammar=()=>C.lessons.filter(l=>l.type==='grammar'&&M.passed(l.id)&&S.attempts.some(a=>a.lesson===l.id&&a.independent&&a.ok));
  M.grammarCount=()=>grammar().length+Object.values(S.plus.patterns).filter(v=>v===2).length;
  const patternTotal=()=>Object.keys(C.patterns).length+(M.patternLines?.length||0);
  const chapters=()=>C.chapters.filter(M.chapterPassed);
  const chats=()=>S.history.filter(r=>r.kind==='chat');
  const published=()=>S.diary.filter(e=>/[가-힣]/.test(e.body));
  const badgeCriteria=()=>[
    ['book','deer',T('Page turner','閱讀之星'),T('Pass a reading lesson','通過閱讀課'),C.lessons.some(l=>l.type==='reading'&&M.passed(l.id)),'reading'],
    ['cards','stone',T('Word keeper','單字收藏家'),T('Master five words','掌握五個單字'),mastered().length>=5,'review'],
    ['heart','bear',T('Good company','好夥伴'),T('Reach friendship 3','好感等級達到三'),M.friends.some(f=>M.friendship(f.id)>=3),'friend/'+S.profile.friend],
    ['music','cat',T('Sound check','聽力達人'),T('Pass a listening lesson','通過聆聽課'),C.lessons.some(l=>l.type==='listening'&&M.passed(l.id)),'place/theatre'],
    ['label','duck',T('Sentence builder','造句達人'),T('Master one pattern','掌握一項文法'),M.grammarCount()>0,'grammar'],
    ['camera','puppy',T('Photo club','攝影社'),T('Collect a photo of all six friends','收集六位朋友的照片'),M.friends.every(f=>M.bond(f.id).album.length),'friend/'+S.profile.friend]
  ];
  M.recordBadges=()=>{
    M.unlockExtras?.();
    for(const [,id,,,earned] of badgeCriteria())if(earned&&!S.world.badges.includes(id)){S.world.badges.push(id);M.sound?.cue('badge')}
  };
  const medals=()=>badgeCriteria().map(([ic,id,name,goal,earned,to])=>[ic,id,name,goal,earned||S.world.badges.includes(id),to]);
  M.recordBadges();
  M.badgeRack=()=>{
    const a=medals();
    return `<div class="quiz-top"><h2>${T('Achievement badges','成就徽章')}</h2><b>${a.filter(r=>r[4]).length} / ${a.length}</b></div><div class="medal-grid">${a.map(([ic,id,title,goal,won,to])=>btn('go',to,`<span class="medal ${won?'earned':''}">${art(id,'face')}${icon(ic)}</span><b>${title}</b><small>${won?T('Earned','已獲得'):goal}</small>`,'medal-link')).join('')}</div>${M.collectionBadges()}`
  };
  M.rewardGallery=()=>{
    return M.passLinks()+`<section class="panel"><div class="life-title">${M.player()}${M.questLink()}</div></section><section class="panel">${M.badgeRack()}</section>
      <section class="panel"><div class="quiz-top"><h2>${T('Sticker book','貼紙簿')}</h2><b>${S.world.stickers.length} / 6</b></div><p>${T('Earn XP with each companion to collect their favourite item.','與不同夥伴一起賺取 XP，收集他們最愛的物品。')}</p>
      <div class="medal-grid stickers">${M.favourites.map(v=>btn('go','friend/'+v.friend,`${M.sticker(v.id)}<b>${L(v)}</b><small>${h(M.name(v.friend))}</small>`,'medal-link '+(S.world.stickers.includes(v.id)?'earned':'missing'))).join('')}</div></section>
      <section class="panel"><h2>${T('Photocard album','小卡相簿')}</h2><div class="photo-album">${M.friends.map(f=>{
        const photo=M.bond(f.id).album[0];
        return btn('visit-album',f.id,photo?M.collectionCard(f.id,photo):`<span class="empty-shot">${icon('camera')} ${h(M.name(f.id))}</span>`,'photo-link')
      }).join('')}</div></section>`
  };
  M.on('visit-album',id=>{M.go('friend/'+id);M.actions['friend-tab']('album');document.querySelector('.wardrobe')?.scrollIntoView({block:'start'})});
  const title=r=>{
    const [mode,id]=r.id.split('/'),l=lessons.get(r.id);
    if(l)return L(l.title);
    if(r.kind==='chat')return L(C.scenes.find(s=>s.id===r.id)?.title)||L(C.chats.find(s=>s.id===r.id)?.title)||T('Conversation','練習對話');
    if(r.kind==='writing')return T('Diary','日記');
    if(r.kind==='sound')return T('Dictation','聽寫');
    if(r.kind==='game')return r.id==='match'?T('Word pairs','單字配對'):T('Quick quiz','快問快答');
    if(!id)return T('Flashcards','單字卡');
    const chapter=C.chapters.find(c=>c.id===id);
    return (mode==='checkpoint'?T('Assessment','章節測驗'):mode==='reading-work'?T('Reading','閱讀'):T('Revision','複習'))+' · '+L(chapter?.title)
  };
  function records(a){
    return a.length?`<div class="record-list">${a.slice().reverse().map(r=>`<div><time>${h(r.day)}</time><b>${h(title(r))}</b><span>${r.total?r.score+' / '+r.total:r.turns?T(`${r.turns} replies`,`${r.turns} 則回覆`):T('Saved','已記錄')}</span></div>`).join('')}</div>`:`<p>${T('No completed activities here yet.','目前沒有已完成的活動。')}</p>`
  }
  let offset=0,selected=M.day(),section='overview';
  const month=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+offset,1)};
  const mondayIndex=d=>(d.getDay()+6)%7;
  let weekOffset=0;M.on('week-move',v=>{weekOffset+=Number(v);M.render()});
  const week=()=>{
    const base=new Date(M.monday()+'T12:00:00');base.setDate(base.getDate()+weekOffset*7);
    return Array.from({length:7},(_,i)=>{const d=new Date(base);d.setDate(d.getDate()+i);const day=M.day(d);return {day,label:T('Mon Tue Wed Thu Fri Sat Sun','一 二 三 四 五 六 日').split(' ')[i],sec:S.seconds[day]||0}})
  };
  function weekly(){
    const data=week(),max=Math.max(60,...data.map(d=>d.sec));
    return `<section class="panel"><div class="quiz-top">${M.iconBtn('week-move','-1',T('Previous week','上週'),'back')}<b>${weekOffset?data[0].day:T('This week','本週')}</b>${M.iconBtn('week-move','1',T('Next week','下週'),'back','icon-btn reverse-arrow')}</div>${M.period(data.map(v=>v.day))}<div class="duration-chart">${data.map(d=>`<button data-act="stats-day" data-v="${d.day}" class="${d.day===M.day()?'now':''}"><small>${d.sec?time(d.sec):'–'}</small><span><i style="height:${d.sec*100/max}%"></i></span><b>${d.label}</b></button>`).join('')}</div></section>`
  }
  function calendar(){
    const first=month(),length=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
    const name=first.toLocaleDateString(S.lang==='zh'?'zh-Hant':'en',{month:'long',year:'numeric'}),active=new Set(M.activeDays());
    const dates=Array.from({length},(_,i)=>M.day(new Date(first.getFullYear(),first.getMonth(),i+1)));
    const secs=total(dates,d=>S.seconds[d]||0);
    return `<section class="panel learning-calendar"><div class="quiz-top">${M.iconBtn('stats-month','-1',T('Previous month','上個月'),'back')}<h2>${name}</h2>${M.iconBtn('stats-month','1',T('Next month','下個月'),'back','icon-btn reverse-arrow')}</div>
      <p>${time(secs)} · ${T('Study days','學習日數')} ${dates.filter(d=>active.has(d)||S.seconds[d]).length}</p>
      ${M.period(dates)}<div class="calendar-grid">${week().map(d=>`<small>${d.label}</small>`).join('')}${'<span></span>'.repeat(mondayIndex(first))}
      ${dates.map((d,i)=>{const t=S.seconds[d]||0,shade=t>=1200?4:t>=600?3:t>=300?2:t||active.has(d)?1:0;
        return `<button class="heat-${shade}" aria-label="${d} · ${time(t)}" aria-pressed="${selected===d}" data-act="stats-day" data-v="${d}">${i+1}</button>`}).join('')}</div>
      <div class="heat-key"><span>${T('Activity','練習')}</span><i></i><i></i><i></i><i></i><span>${T('20+ minutes','20 分鐘以上')}</span>${btn('stats-day',M.day(),T('Today','今日'),'text-btn')}</div></section>`
  }
  M.on('stats-month',v=>{offset+=Number(v);selected=M.day(month());M.render()});
  M.on('stats-day',day=>{
    selected=day;const d=new Date(day+'T12:00:00'),now=new Date();
    offset=(d.getFullYear()-now.getFullYear())*12+d.getMonth()-now.getMonth();
    M.render();
    M.drawer(h(day),M.period([day],true)+`${records(S.history.filter(r=>r.day===day))}`)
  });
  const accuracy=type=>{
    const a=S.attempts.filter(v=>lessons.get(v.lesson)?.type===type),sounds=type==='listening'?S.history.filter(r=>r.kind==='sound'):[];
    const correct=a.filter(v=>v.ok).length+total(sounds,r=>r.score),count=a.length+total(sounds,r=>r.total);
    return {correct,count,text:count?Math.round(100*correct/count)+'%':'—'}
  };
  function hero(){
    const day=M.day(),seconds=S.seconds[day]||0;
    return `<section class="study-hero"><div class="goal-dial" style="--pct:${Math.min(100,seconds/(S.profile.minutes*60)*100)}%"><span>${art(S.profile.friend,'read')}</span></div>
      <div><b>${T('Studied today','今日學習')}</b><strong>${time(seconds)}</strong><span>${T('Goal','目標')} · ${S.profile.minutes} ${T('min','分鐘')}</span></div>
      <div><b>${T('This week','本週')}</b><strong>${time(total(week(),d=>d.sec))}</strong><span>${T('Since Monday','從週一開始')}</span></div>
      <div><b>${T('Study streak','連續學習')}</b><strong>${M.streak()} ${T(M.streak()===1?'day':'days','天')}</strong><span>${T('Across activities','所有學習活動')}</span></div></section>`
  }
  const stat=(name,value,note,ic,tint)=>`<div class="stat-box tint-${tint}"><span class="tile-icon tint-${tint}">${icon(ic)}</span><div><b>${name}</b><strong>${value}</strong><small>${note}</small></div></div>`;
  function summary(){
    const reading=accuracy('reading'),listening=accuracy('listening');
    return `<section class="stat-boxes">${stat(T('Words learned','已學單字'),words().length,T(`Mastered · ${mastered().length}`,`已掌握 ${mastered().length}`),'flower','mint')}
      ${stat(T('Grammar mastered','已掌握文法'),M.grammarCount(),T('of ','共 ')+patternTotal()+T(' patterns',' 項'),'book','butter')}
      ${stat(T('Reading accuracy','閱讀正確率'),reading.text,reading.correct+' / '+reading.count+' '+T('correct','答對'),'castle','lilac')}
      ${stat(T('Listening accuracy','聽力正確率'),listening.text,listening.correct+' / '+listening.count+' '+T('correct','答對'),'music','pink')}</section>`
  }
  function mistakeExample(id){
    const l=lessons.get(id);
    const missed=S.attempts.filter(r=>!r.ok&&r.lesson===id).map(a=>a.id);
    const top=M.questionPool(l).filter(q=>missed.includes(q.id)).sort((a,b)=>missed.filter(k=>k===b.id).length-missed.filter(k=>k===a.id).length)[0];
    return top?`<small>${bi(top.prompt,false)}</small>`:''
  }
  function nextSteps(){
    const due=w=>M.cardStatus(w).due,sorted=M.deckWords().filter(w=>due(w)).sort((a,b)=>due(a).localeCompare(due(b)));
    const counts=new Map();
    S.attempts.filter(a=>!a.ok&&lessons.has(a.lesson)).forEach(a=>counts.set(a.lesson,(counts.get(a.lesson)||0)+1));
    const misses=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,6);
    const display=sorted.slice(0,6);
    return `<div class="dashboard-grid"><section class="panel"><div class="quiz-top"><h2>${T('Upcoming revision','即將複習')}</h2>${btn('cards-due','',T('Review','複習'),'text-btn','cards')}</div>
      <p>${sorted.filter(w=>due(w)<=M.day()).length} ${T('due now','個待複習')}</p>
      ${display.length?display.map(w=>`<button class="metric-row" data-act="look-term" data-v="${h(w.ko)}"><b>${h(w.ko)}</b><span>${h(due(w))}</span></button>`).join(''):`<p>${T('Review a word card to schedule its next visit.','複習單字卡後就會安排下次複習。')}</p>`}</section>
      <section class="panel"><h2>${T('Common mistakes','常見錯誤')}</h2><p>${T('Missed answers by lesson','按課程統計答錯的題數')}</p>${misses.length?misses.map(([id,n])=>`<button class="metric-row" data-act="go" data-v="lesson/${id}"><b>${bi(lessons.get(id).title)}${mistakeExample(id)}</b><span>${n} ${T('missed','題')}</span></button>`).join(''):`<p>${T('No recorded misses yet.','暫時沒有錯題記錄。')}</p>`}</section></div>`
  }
  function skills(){
    const list=Object.entries(M.skills),scores=S.placement?.skills||{};
    return `<div class="dashboard-grid"><section class="panel"><h2>${T('Skill profile','能力分佈')}</h2><p>${T('Latest placement estimate · 0–6','最近一次程度估計 · 0–6')}</p>
      ${Object.keys(scores).length?list.map(([k,o],i)=>`<div class="skill-measure"><span>${L(o)}</span>${M.progress(scores[k]||0,6,['#a5caa0','#e9a5ac','#a7cde6'][i%3])}<b>${scores[k]??'—'}</b></div>`).join(''):`<p>${T('Take the placement test for a nine-skill estimate.','完成程度測驗後可查看九項能力估計。')}</p>`}
      <div class="actions">${btn('go','ticket',T('Ticket Booth','售票亭'),'btn outline','ticket')}</div></section>
      <section class="panel"><h2>${T('Mastery','掌握進度')}</h2>
      ${[[T('Words learned','已學過的單字'),words().length,M.deckWords().length],[T('Words mastered','已掌握單字'),mastered().length,M.deckWords().length],[T('Grammar patterns','已掌握文法'),M.grammarCount(),patternTotal()],[T('Lessons passed','已通過課程'),C.lessons.filter(l=>M.passed(l.id)).length,C.lessons.length],[T('Chapters complete','已完成章節'),chapters().length,C.chapters.length]].map(([name,n,max])=>`<div class="mastery"><div class="quiz-top"><b>${name}</b><span>${n} / ${max}</span></div>${M.progress(n,max,'#91c7ad')}</div>`).join('')}
      <p>${T('Learned means recalled at least once. Mastery starts at review stage 3. Grammar requires a passed lesson and a correct independent answer.','至少成功回想一次就算學過，複習達第三階段算掌握。文法須通過該課並獨立答對至少一題。')}</p></section></div>
      <section class="panel"><div class="quiz-top"><h2>${T('Chapter progress','章節進度')}</h2>${btn('go','trail',T('All lessons','全部課程'),'text-btn','train')}</div><p>${T('Complete all five lessons or score 70% on the chapter assessment.','完成五課或在章節評量中達七成。')}</p><div class="chapter-metrics">${C.chapters.map(ch=>{
        const count=ch.lessonIds.filter(M.passed).length;
        return btn('go','checkpoint/'+ch.id,`<span>${bi(ch.title)}</span>${M.progress(count,ch.lessonIds.length,'#e8ac73')}<small>${count}/5${M.chapterPassed(ch)?' ✓':''}</small>`,'skill-measure')
      }).join('')}</div></section>`
  }
  function history(){
    const entries=published(),pairs=entries.filter(e=>e.original&&e.original!==e.body);
    const issues=t=>t.split(/(?<=[.!?。])\s*|\n+/).filter(Boolean).reduce((n,line)=>n+M.correct(line,{},true).notes.length,0);
    const before=total(pairs,e=>issues(e.original)),after=total(pairs,e=>issues(e.body));
    return `<div class="dashboard-grid"><section class="panel"><h2>${T('Writing improvement','寫作進步')}</h2>
    <div class="writing-totals">${art('duck','think')}<div><b>${entries.length} ${T('Korean entries','篇韓語日記')}</b><p>${pairs.length} ${T('saved revisions','篇已修改')}</p></div></div>
    ${pairs.length?`<p>${T('Offline patterns flagged in saved revision pairs','離線規則在雙版本日記中找到的問題')}</p><div class="version-pair"><div>${T('Original','原文')} <b>${before}</b></div><div>${T('Revised','修訂後')} <b>${after}</b></div></div><p>${T('Counts cover recognised patterns only. They cannot measure overall writing ability.','這只統計已收錄句型，不能代表整體寫作能力。')}</p>`:`<p>${T('Apply a revision and save the entry to compare the original and revised drafts.','套用修訂並儲存日記後，即可對照原文與修訂稿。')}</p>`}<div class="actions">${btn('go','post',T('My diary','我的日記'),'btn outline','mail')}</div></section>
    <section class="panel"><div class="quiz-top"><h2>${T('Conversation history','對話記錄')}</h2>${M.chip(chats().length,'pink')}</div>
    ${records(chats())}<div class="actions">${btn('go','chat',T('Practise a chat','練習聊天'),'btn outline','cup')}</div></section></div>
    <section class="panel"><h2>${T('Activity history','活動記錄')}</h2>${records(S.history)}</section>`
  }
  M.route('stats',()=>`<main id="main" class="shell dashboard">${M.backbar()}<div class="life-title">${M.pageHead(T('Learning dashboard','學習統計'),T('Your time and progress in RIIZING LAND','你在樂園的學習時間與進度'),'wheel','pink')}${M.questLink()}</div>${hero()}
    <div class="segmented topics">${[['overview','Overview','總覽'],['skills','Skills & chapters','技能與章節'],['history','Writing & history','寫作與記錄'],['achievements','Achievements','成就']].map(([v,en,zh])=>`<button data-act="chart-view" data-v="${v}" aria-pressed="${section===v}">${T(en,zh)}</button>`).join('')}</div>
    ${section==='overview'?summary()+M.timeTotals()+`<div class="dashboard-grid">${weekly()}${calendar()}</div>`+nextSteps():section==='skills'?skills():section==='history'?history():`<section class="panel">${M.player()}${M.badgeRack()}<div class="actions">${btn('go','passport',T('Passport & collections','護照與收藏'),'btn primary','passport')}</div></section>`}
    <details class="panel"><summary>${T('How this is counted','統計方式')}</summary><p>${T('Time counts while a learning screen is visible and you’ve been active in the last 90 seconds. Streaks count days with an answer, completed activity or Korean diary entry. Accuracy uses saved lesson answers, including chapter practice, plus saved dictation results for listening. A dash means no graded sample is available.','只計算學習畫面顯示且過去九十秒內有操作的時間。作答、完成活動或寫韓語日記都計入連續學習。正確率包含已儲存的課程和章節答題，聽力還包含已記錄的聽寫。沒有資料時顯示橫線。')}</p></details>
  </main>`);
  M.on('chart-view',key=>{section=key;M.render()})
})();
