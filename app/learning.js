(function(){
  'use strict';
  const M=ML,{C,S,T,L,h,bi,art,btn,icon,iconBtn}=M;
  const lesson=id=>C.lessons.find(x=>x.id===id),chapter=id=>C.chapters.find(x=>x.id===id);
  const tutor=l=>M.friends.find(f=>f.type===l.type);
  const page=body=>`<main class="shell narrow" id="main">${body}</main>`;
  const persist=(scroll=false)=>{M.save();M.render(scroll)};
  const activeId=()=>M.current.split('/')[1];
  const listOfLines=(l,translate=true)=>`<div class="lines">${l.lines.map(v=>`<div class="script-row ${v.speaker==='B'?'reply':''}">${v.speaker?`<span class="speaker-dot">${v.speaker}</span>`:''}${M.line(v,{translation:translate})}</div>`).join('')}</div>`;
  M.lessonList=list=>`<div class="lessons">${list.map(l=>{
    const f=tutor(l),status=M.passed(l.id)?T('Passed','已通過'):M.done(l.id)?T('Try again','再練習'):S.sessions[l.id]?T('Resume','繼續'):T('5 min','5 分鐘');
    return `<button class="lesson-row" data-act="go" data-v="lesson/${l.id}"><span class="tile-icon tint-${f.tint}">${icon(M.place(f.place).icon)}</span><span class="lesson-meta"><small>${L(chapter(l.chapter).title)} · ${L(f.role)}</small><b>${L(l.title)}</b></span><span class="end-mark">${M.passed(l.id)?icon('check'):''}${status}</span></button>`;
  }).join('')}</div>`;
  function startState(stage='learn'){return {uid:M.uid(),stage,index:0,score:0,selection:null,order:[],flipped:false,card:0,transcript:false,earned:0}}
  function getSession(id){return S.sessions[id]||(S.sessions[id]=startState())}
  function flashcard(state,words){
    const current=words[state.card];
    if(!current&&!words.length)return `<p>${T('No words are due. Your review dates are saved.','今天的複習完成了，已記錄下次日期。')}</p>${btn('go','cards',T('Explore more words','學習更多單字'),'btn outline','cards')}`;
    if(!current)return `<p>${T('Deck complete. Your review dates are saved.','已讀完這組單字卡，複習日期已儲存。')}</p>${btn('deck-again','',T('Go through again','再複習一遍'),'btn outline','cards')}`;
    return `<div class="deck"><p class="eyebrow">${T('Card','單字卡')} ${state.card+1} / ${words.length}</p><div class="flashcard ${state.flipped?'revealed':''}">${M.line(current,{translation:false})}${state.flipped?`<div class="meaning">${bi(current)}</div>${btn('word',current.ko,T('Word details','單字詳解'),'text-btn','book')}`:''}</div>
      ${!state.flipped?btn('flip','',T('Reveal meaning','看意思'),'btn outline','cards'):`<div class="actions center">${btn('mark','again',T('Review today','今天再練'),'btn outline')}${btn('mark','know',T('I know it','記住了'),'btn primary','check')}</div>`}</div>`;
  }
  const lessonTools=l=>`<div class="actions"><button type="button" data-act="play-all" data-v="${l.id}" class="btn outline">${icon('speaker')}${T('Listen to all','播放全文')}</button>${btn('stop-audio','',T('Stop','停止'),'text-btn')}${btn('preferences','',T('Learning settings','學習設定'),'text-btn','settings')}</div>`;
  function study(l,s){
    let block=listOfLines(l);
    if(l.type==='vocabulary')block=flashcard(s,l.lines)+M.toolsNav(['lexicon']);
    if(l.type==='reading')block=M.readingText(l);
    if(l.type==='conversation')block+=M.toolsNav(['real']);
    if(l.type==='listening')block=`<div class="listening-art">${art('cat','think')}${icon('sound')}${icon('music')}</div><p>${T('Listen once, then repeat each line aloud. Compare your pronunciation with the recording.','先聽一遍，再逐句跟讀，對照錄音練習發音。')}</p>${btn('transcript','',s.transcript?T('Hide transcript','收起逐字稿'):T('Show transcript','顯示逐字稿'),'btn outline','book')}${s.transcript?listOfLines(l):''}`;
    return `${M.modeStrip(l,s)}${l.type==='grammar'?M.patternPanel(l.chapter):''}<div class="panel study">${lessonTools(l)}${block}${l.type==='listening'?M.speechLink(l):''}<div class="note">${icon('star')}<div>${bi(l.note)}</div></div><div class="actions end">${btn('practice',l.id,T('Start practice','開始練習'),'btn primary','cards')}</div></div>`;
  }
  function questionView(q,s,l,count){
    const answered=s.selection!==null,correct=answered&&s.selection.correct;
    const listening=l?.type==='listening',read=l?.type==='reading'||l?.type==='conversation';
    const source=l?.type==='reading'?M.readingText(l,true,answered?q.lineIndex:-1):listening?`<div class="actions">${btn('play-all',l.id,T('Replay conversation','重播對話'),'btn outline','speaker')}${btn('transcript','',T('Transcript','逐字稿'),'text-btn','book')}</div>${s.transcript?listOfLines(l,false):''}`:read?`<details class="source" ${l.type==='reading'?'open':''}><summary>${T('Read the passage','閱讀原文')}</summary>${listOfLines(l,false)}</details>`:'';
    let choices;
    if(q.kind==='short')choices=M.shortInput(q,s);else if(q.kind==='order'){
      choices=`<p>${T('Tap the words in order. Tap a chosen word to return it.','依次選擇詞語。點一下已選的詞語就能放回。')}</p>
       <div class="order-tray" aria-live="polite">${s.order.map((n,i)=>`<button data-act="unorder" data-v="${i}" class="word-tile" ${answered?'disabled':''} lang="ko">${h(q.tokens[n])}</button>`).join('')}</div>
       <div class="chip-group">${q.tokens.map((word,i)=>`<button class="word-tile" data-act="order" data-v="${i}" lang="ko" ${s.order.includes(i)||answered?'disabled':''}>${h(word)}</button>`).join('')}</div>
       ${!answered?`<button data-act="submit-order" class="btn primary" ${s.order.length!==q.tokens.length?'disabled':''}>${T('Check sentence','檢查句子')}</button>`:''}`;
    }else{
      choices=`<div class="option-list">${q.options.map((o,i)=>`<button type="button" data-act="answer" data-v="${i}" class="choice-btn ${answered&&i===q.answer?'right':answered&&s.selection.value===i?'wrong':''}" ${answered?'disabled':''}><span class="option-letter">${String.fromCharCode(65+i)}</span><span ${o.ko?'lang="ko"':''}>${bi(o)}</span>${answered&&i===q.answer?icon('check'):''}</button>`).join('')}</div>`;
    }
    const feedback=answered?`<div class="feedback ${correct?'right':'wrong'}" role="status">${M.reaction(M.tutorId(l),correct)}<div><b>${correct?T('Exactly right!','答對了！'):T('Let’s review this one','一起看看這一題')}</b>${!correct?`<p>${T('Answer','正確答案')} · ${q.kind==='short'?h(q.accepted[0]):q.kind==='order'?h(q.solution.join(' ')):bi(q.options[q.answer])}</p>`:''}<p>${bi(q.explain)}</p></div></div><div class="actions end">${btn('next-question','',s.index+1===count?T('See results','查看結果'):T('Next question','下一題'),'btn primary')}</div>`:'';
    return `<div class="panel question-panel">${answered?'':M.reaction(M.tutorId(l))}<div class="quiz-top"><b>${T('Practice','練習')} ${s.index+1} / ${count}</b>${M.chip(`${s.score} ${T('correct','題答對')}`,'mint')}</div><div class="meter"><i style="width:${100*(s.index+Number(answered))/count}%"></i></div>${q.scene?`<p class="slip-example" lang="ko">${h(q.scene)}</p>`:source}<h2 class="quiz-question">${bi(q.prompt)}</h2>${choices}${feedback}</div>`;
  }
  function result(l,s,count){
    const pass=s.score/count>=.6,f=l?tutor(l).id:'puppy';
    return `<div class="panel result-card">${art(f,pass?'celebrate':'encourage','reward-friend')}<h2>${pass?T('Nicely done!','做得好！'):T('Keep practising','再練習一下吧')}</h2><p class="big-score">${s.score} / ${count}</p>
      <p>${l&&pass?T('You’ve earned a lesson stamp.','你獲得了一枚課程印章。'):l?T('Answer at least 60% correctly to pass this lesson.','答對至少六成即可通過這一課。'):T('Your score is saved in the Ferris Wheel.','成績已記錄在摩天輪。')}</p>${l?M.lessonRecap(l,s):''}${M.rewardSummary(s.uid,s.earned)}
      <div class="actions center">${btn('retry',l?.id||'quiz',T('Try again','再試一次'),'btn outline')}${btn('go',l?'trail':'arcade',l?T('Learning trail','課程路線'):T('Carnival Arcade','嘉年華遊戲屋'),'btn primary',l?'train':'game')}</div></div>`;
  }
  M.route('lesson',id=>{
    const l=lesson(id);if(!l)return M.routes.trail();
    const s=getSession(id),f=tutor(l),p=M.place(f.place);
    const queries=M.adaptiveQuestions(l,s);
    const body=s.stage==='learn'?study(l,s):s.stage==='quiz'?questionView(queries[s.index],s,l,queries.length):result(l,s,queries.length);
    return page(`${M.backbar(L(p),'place/'+p.id)}${s.stage==='learn'?M.brief(l):`<details class="quiz-info"><summary>${L(l.title)} · ${T('Lesson goals','學習目標')}</summary>${M.brief(l)}</details>`}${s.together&&s.stage!=='complete'?M.studyBuddy(l):''}${body}${s.stage==='quiz'?btn('study-again',id,T('Study material','回顧教材'),'text-btn','book'):''}`);
  });
  M.on('play-all',id=>M.speak(lesson(id).lines.map(x=>x.ko)));
  M.on('stop-audio',M.stopAudio);
  M.on('transcript',()=>{const s=getSession(activeId());s.transcript=!s.transcript;persist()});
  M.on('practice',id=>{const s=getSession(id);s.stage='quiz';s.transcript=false;M.stopAudio();persist(true)});
  M.on('study-again',id=>{getSession(id).stage='learn';persist(true)});
  M.on('retry',id=>{if(id==='quiz')newQuiz();else S.sessions[id]=startState();persist(true)});
  const arcadePool=C.lessons.filter(l=>['vocabulary','grammar'].includes(l.type)).flatMap(l=>l.questions.filter(q=>q.kind==='choice'));
  const arcadeLessons=new Map(C.lessons.flatMap(l=>l.questions.map(q=>[q.id,l])));
  function newQuiz(){
    const recent=new Set(S.attempts.slice(-24).map(a=>a.id));
    const priority=q=>recent.has(q.id)?0:S.shelf.due[q.id]<=M.day()?3:S.shelf.due[q.id]?1:2;
    const ids=M.shuffle(arcadePool).sort((a,b)=>priority(b)-priority(a)).slice(0,5).map(q=>q.id);
    S.sessions.quiz={...startState('quiz'),ids}
  }
  function context(){
    const isGame=M.current==='quiz',l=isGame?null:lesson(activeId()),s=isGame?S.sessions.quiz:getSession(l.id);
    const queries=isGame?s.ids.map(id=>arcadePool.find(q=>q.id===id)):M.adaptiveQuestions(l,s);
    return {s,l,queries,q:queries[s.index]};
  }
  function grade(value){
    const {s,q,l}=context();if(!q||s.selection!==null)return;
    const correct=q.kind==='short'?q.accepted.some(x=>M.normalizeAnswer(x)===M.normalizeAnswer(value)):q.kind==='order'?s.order.map(i=>q.tokens[i]).join(' ')===q.solution.join(' '):value===q.answer;
    M.cheer(M.tutorId(l),correct);s.selection={value,correct};(s.results||={})[q.id]=correct;if(correct)s.score++;M.recordAttempt(l||arcadeLessons.get(q.id),q,correct,!!(q.kind!=='choice'||q.hard));persist();
    document.querySelector('.feedback')?.scrollIntoView({block:'nearest',behavior:S.prefs.motion?'smooth':'instant'});
  }
  M.forms['write-answer']=d=>{const a=d.get('answer');if(M.normalizeAnswer(a))grade(a)};
  M.on('answer',v=>grade(Number(v)));M.on('submit-order',()=>grade(-1));
  M.on('order',v=>{const {s}=context();if(!s.order.includes(+v)&&!s.selection)s.order.push(+v);persist()});
  M.on('unorder',v=>{const {s}=context();if(!s.selection)s.order.splice(+v,1);persist()});
  M.on('next-question',()=>{
    const {s,l,queries}=context();if(!s.selection)return;
    s.index++;s.selection=null;s.order=[];s.transcript=false;M.stopAudio();
    if(s.index>=queries.length){s.stage='complete';s.earned=M.reward(s.uid,l?'lesson':'game',l?.id||'quiz',s.score,queries.length,s.score*(l?4:2))}
    persist(true)
  });
  function deckState(){
    if(M.current==='review'){
      if(!S.sessions.review||S.sessions.review.day!==M.day()){
        const due=M.reviewDue(),pool=due.length?due:M.wordLines().filter(w=>!S.review[w.id]);
        S.sessions.review={...startState(),day:M.day(),wordIds:(due.length?pool:M.shuffle(pool)).slice(0,10).map(w=>w.id)};
      }
      const s=S.sessions.review;return [s,s.wordIds.map(id=>M.wordLines().find(x=>x.id===id))];
    }
    return [getSession(activeId()),lesson(activeId()).lines];
  }
  M.on('flip',()=>{deckState()[0].flipped=true;persist()});
  M.on('mark',v=>{const [s,words]=deckState();if(!s.flipped||!words[s.card])return;const known=v==='know';M.reviewMark(words[s.card].id,known);if(known)s.scoreCards=(s.scoreCards||0)+1;s.flipped=false;s.card++;
    if(M.current==='review'&&s.card===words.length)M.reward(s.uid,'review','review',s.scoreCards||0,words.length,0);persist()});
  M.on('deck-again',()=>{if(M.current==='review')delete S.sessions.review;else{const s=getSession(activeId());s.card=0;s.scoreCards=0;s.flipped=false}persist()});
  M.route('review',()=>{const [s,words]=deckState();return page(`${M.backbar(T('Vocabulary Garden','詞彙花園'),'place/garden')}${M.pageHead(T('Flashcard review','單字卡複習'),T('Known words advance through your review intervals. Missed words return today.','已掌握的單字進入下一個複習間隔，答錯的詞今天再練。'),'cards','mint')}<div class="actions">${btn('intervals','',T('Review spacing','複習間隔'),'btn outline','clock')}${btn('go','lexicon',T('Word library','詞彙庫'),'btn outline','cards')}</div><section class="panel">${flashcard(s,words)}</section>`)});
  M.route('arcade',()=>page(`${M.backbar()}<section class="hub-hero tint-peach"><div><h1>${T('Carnival Arcade','嘉年華遊戲屋')}</h1><p>${T('Win coins with '+M.name('puppy')+' and spend them at the Souvenir Shop.',`和${M.name('puppy')}一起贏金幣，到紀念品店換禮物。`).replaceAll('<','&lt;')}</p></div>${art('puppy','jump')}</section>
      <div class="cards-two"><article class="panel"><h2>${T('Quick quiz','快問快答')}</h2><p>${T('Five questions about everyday vocabulary and grammar.','五道日常單字與文法題。')}</p>${btn('game','quiz',S.sessions.quiz?.stage==='quiz'?T('Resume quiz','繼續測驗'):T('Play quiz','開始測驗'),'btn primary','game')}</article><article class="panel"><h2>${T('Word pairs','單字配對')}</h2><p>${T('Match four Korean words to their meanings.','把四個韓語詞彙配上正確的意思。')}</p>${btn('game','match',S.sessions.match&&!S.sessions.match.done?T('Resume game','繼續遊戲'):T('Play matching','開始配對'),'btn primary','cards')}</article></div>`));
  M.route('quiz',()=>{if(!S.sessions.quiz)newQuiz();const {s,q,queries}=context();return page(M.backbar(T('Carnival Arcade','嘉年華遊戲屋'),'arcade')+M.pageHead(T('Quick quiz','快問快答'),T('Earn two coins per correct answer on your first scoring run each day.','每日首次有得分時，每題答對可獲兩枚金幣。'),'game','pink')+(s.stage==='complete'?result(null,s,queries.length):questionView(q,s,null,queries.length)))});
  function newMatch(){
    const chosen=M.shuffle(M.wordLines()).slice(0,4).map(x=>x.id);
    S.sessions.match={uid:M.uid(),left:chosen,right:M.shuffle(chosen),selection:{},pairs:[],attempts:0,done:false,message:''};
  }
  M.on('game',id=>{if(id==='quiz'&&S.sessions.quiz?.stage!=='quiz')newQuiz();if(id==='match'&&(!S.sessions.match||S.sessions.match.done))newMatch();M.go(id)});
  M.route('match',()=>{
    if(!S.sessions.match)newMatch();
    const s=S.sessions.match;
    const column=side=>`<div class="match-col">${s[side].map(id=>{const line=M.wordLines().find(w=>w.id===id),ok=s.pairs.includes(id);return `<button class="match-word ${ok?'matched':''}" data-act="pair" data-v="${side}/${id}" aria-pressed="${s.selection[side]===id}" ${ok?'disabled':''}>${side==='left'?`<span lang="ko">${line.ko}</span>`:bi(line)}${ok?icon('check'):''}</button>`}).join('')}</div>`;
    return page(`${M.backbar(T('Carnival Arcade','嘉年華遊戲屋'),'arcade')}${M.pageHead(T('Word pairs','單字配對'),T('Choose one word on each side.','左右各選一個詞語。'),'cards','mint')}<section class="panel"><div class="quiz-top"><b>${s.pairs.length} / 4 ${T('pairs','組')}</b><span>${s.attempts} ${T('tries','次嘗試')}</span></div>${M.reaction('puppy',s.message?s.message==='yes':null)}<div class="pairs">${column('left')}${column('right')}</div><p aria-live="polite">${s.done?T('All matched!','配對成功！'):s.message==='yes'?T('That’s a match!','配對正確！'):s.message==='no'?T('Try another pair.','再試試其他配對。'):''}</p>${s.done?M.rewardSummary(s.uid,s.earned)+btn('game','match',T('Play again','再玩一次'),'btn primary','game'):''}</section>`);
  });
  M.on('pair',v=>{const s=S.sessions.match,[side,id]=v.split('/');if(s.done||s.pairs.includes(id))return;s.selection[side]=id;s.message='';
    const {left,right}=s.selection;if(left&&right){s.attempts++;s.message=left===right?'yes':'no';M.cheer('puppy',left===right);if(left===right){s.pairs.push(id);M.speak(M.wordLines().find(w=>w.id===id).ko)}s.selection={};
      if(s.pairs.length===4){s.done=true;s.earned=M.reward(s.uid,'game','match',4,s.attempts,8)}}persist()});
  const chatSession=()=>S.sessions.chat||(S.sessions.chat={...startState('chat'),topic:C.chats[0].id,answers:[]});
  M.route('guided',()=>{
    const s=chatSession(),topic=C.chats.find(x=>x.id===s.topic),turn=topic.turns[s.answers.length];
    const logs=s.answers.map((v,i)=>`<div class="bubble">${M.line(topic.turns[i].cue)}</div><div class="bubble mine">${M.line(topic.turns[i].options[v])}</div>`).join('');
    return page(`${M.backbar(T('Strawberry Café','草莓咖啡屋'),'place/cafe')}${M.pageHead(T('Café role-play','咖啡屋情境對話'),T('Choose a reply and build a conversation.','選一句合適的回應，把對話繼續下去。'),'cup','pink')}<div class="segmented topics">${C.chats.map(t=>`<button data-act="chat-topic" data-v="${t.id}" aria-pressed="${s.topic===t.id}">${L(t.title)}</button>`).join('')}</div>
      <article class="panel">${M.reaction('bear',s.feedback?s.correct:null)}${logs}${turn?`<div class="bubble">${M.line(turn.cue)}</div><div class="option-list">${turn.options.map((v,i)=>btn('chat-reply',i,h(v.ko),'choice-btn ko-choice')).join('')}</div>`:`<div class="report">${art('bear','happy','round-face')}<b>${T('Conversation complete!','對話完成！')}</b></div>${M.rewardSummary(s.uid,s.earned)}${btn('chat-topic',s.topic,T('Try it again','再練習一次'),'btn primary')}`}
      ${s.feedback?`<div class="note">${icon(s.correct?'check':'star')}<div>${s.correct?T('Well said!','說得好！'):T('Try another reply.','換個回應再試一次。')} ${bi(s.feedback)}</div></div>`:''}</article>`);
  });
  M.on('chat-topic',v=>{delete S.sessions.chat;chatSession().topic=v;persist()});
  M.on('chat-reply',v=>{const s=chatSession(),topic=C.chats.find(t=>t.id===s.topic),turn=topic.turns[s.answers.length];if(!turn)return;
    s.correct=+v===turn.answer;M.cheer('bear',s.correct);s.feedback=turn.explain;if(s.correct){s.answers.push(+v);M.speak(turn.options[v].ko)}
    if(s.answers.length===topic.turns.length)s.earned=M.reward(s.uid,'chat',s.topic,s.answers.length,s.answers.length,6);
    persist();document.querySelector('.note')?.scrollIntoView({block:'nearest'})});
})();
