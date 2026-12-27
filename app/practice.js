(function(){
  'use strict';
  const M=ML,{S,C,T,L,h,bi,btn,icon}=M;
  const current=()=>M.current.split('/')[1];
  const byId=id=>C.lessons.find(l=>l.id===id);
  const page=html=>`<main class="shell narrow" id="main">${M.backbar(T('Little Train','小火車'),'trail')}${html}</main>`;
  const getCh=id=>C.chapters.find(ch=>ch.id===id);
  const studyData=(id,type)=>byId(id+'-'+type);
  const wordsFor=l=>C.words.filter(w=>l.lines.some(v=>v.ko.includes(w.ko.replace(/다$/,''))));
  const re=/[\uac00-\ud7af]+|[^\uac00-\ud7af]+/g;
  const linkedWords=text=>h(text);
  const readingFeatures={
    letters:['도','An additional item','再加一項'],sounds:['을/를','Object of an action','動作的受詞'],hello:['에서 왔어요','Place of origin','來自哪裡'],store:['만','Only, a limit','限定只有'],cafe:['에','Price per item or quantity','表示每項或每份的價格'],metro:['을 수 없어요','Something is unavailable','無法做某事'],plans:['어때요?','How about…?','提議如何'],photo:['아/어서','An explanation or reason','說明原因'],campus:['아/어서','The reason for the change','改變的理由'],dorm:['까지','Up to a deadline','期限至某時'],looks:['만','The only option left','唯一剩餘的選擇'],mail:['주시면','If you would kindly…','若您願意'],show:['으면','A possible condition','可能的條件'],live:['거든요','Background explanation','補充背景'],fans:['하되','Permission with limits','允許但有限制'],shift:['ㄹ지','An unresolved question','尚待解答的疑問'],culture:['다고 해서','A challenged inference','未必成立的推論'],forum:['더라도','Even if','即使'],essay:['기는 하지만','A concession','先讓步再轉折']
  };
  const analysis={
    letters:['The writer has started writing Korean.','作者開始練習寫韓文。','오늘 가를 썼어요.','가'],
    sounds:['Bear eats and drinks at home.','小熊在家吃飯喝水。','곰이 집에서 밥을 먹고 물을 마셔요.','물'],
    hello:['Sora introduces her background and current life.','素羅介紹背景和近況。','소라는 홍콩에서 왔고 지금은 서울에 살아요.','서울'],
    store:['Today’s offer applies to two cartons.','今天的特價適用於兩盒。','오늘만 우유 두 팩이 삼천 원이에요.','삼천'],
    cafe:['The board lists drinks and prices.','菜單介紹飲品與價格。','유자차는 사천 원이고 딸기 우유는 오천 원이에요.','유자차'],
    metro:['Passengers must use a different exit.','乘客要改用另一個出口。','공원에 가려면 삼 번 출구로 나가세요.','삼 번'],
    plans:['Two people agree on a later meeting time.','兩人同意把見面時間延後。','두 사람은 일곱 시에 역 앞에서 만나요.','일곱'],
    photo:['The writer shares one photograph they like.','作者分享一張喜歡的照片。','친구가 찍은 사진이 마음에 들어요.','친구'],
    campus:['The group changes venue because of rain.','聚會因雨更改地點。','비가 와서 도서관에서 만나요.','도서관'],
    dorm:['A notice gives a deadline and application instructions.','公告列出申請期限和程序。','금요일까지 학생증 사본을 첨부해서 신청해야 해요.','금요일'],
    looks:['A shopper postpones a purchase.','顧客決定暫時不買。','작은 가방은 파란색만 남아서 다음에 사기로 했어요.','파란색'],
    mail:['The sender requests a review of a revised draft.','寄件人請對方審閱修改後的初稿。','통계를 추가한 초안의 확인을 부탁드렸어요.','통계'],
    show:['A train ride prompts a wish to meet again.','乘車時想起再次見面的願望。','노래가 전해지면 내일 함께 걷고 싶어요.','내일'],
    live:['Fan letters help the performer relax.','粉絲來信讓表演者放鬆。','가수는 긴장을 풀기 위해 편지를 읽어요.','편지'],
    fans:['An exchange space discourages competition over prices.','交換區用來減少價格競爭。','가격 경쟁을 줄이려고 교환만 허용했어요.','교환'],
    shift:['A bookstore is testing a new scheduling system.','一家書店正試行新的排班制度。','서점은 자율 근무표의 효율을 석 달 뒤에 평가할 계획이에요.','석 달'],
    culture:['Permission matters more than age alone.','比起年齡，更重要的是彼此同意。','동갑이어도 서로 편한 말투를 먼저 물어봐요.','동갑'],
    forum:['The speakers reconsider how a joke might affect someone.','討論者重新考慮玩笑對他人的影響。','밈을 공유하기 전에 맥락을 확인하자는 의견이에요.','맥락'],
    essay:['Collaboration should give more people a voice.','合作應讓更多人有機會發言。','회의 전후에 서면 의견도 받을 필요가 있어요.','서면']
  };
  let levelFilter='all',formatFilter='all';
  M.route('reading',()=>{
    const selected=C.chapters.filter(c=>(levelFilter==='all'||c.level===Number(levelFilter))&&(formatFilter==='all'||c.format===formatFilter));
    const select=(name,options,active)=>`<select data-change="${name}" aria-label="${name==='reading-level'?T('Level','程度'):T('Format','文體')}">${options.map(([id,label])=>`<option value="${id}" ${String(id)===active?'selected':''}>${label}</option>`).join('')}</select>`;
    return page(`${M.pageHead(T('Reading room','閱讀室'),T('Browse by level or reading format.','依程度或文體找文章。'),'castle','lilac')}<div class="search-tools">
      ${select('reading-level',[['all',T('All levels','所有程度')],...C.levels.map((v,i)=>[i,`${i} · ${L(v)}`])],levelFilter)}
      ${select('reading-format',[['all',T('All formats','全部文體')],...Object.entries(C.formats).map(([id,label])=>[id,L(label)])],formatFilter)}</div>
      ${selected.length?M.lessonList(selected.map(c=>studyData(c.id,'reading'))):`<p>${T('This format belongs to another level.','此文體屬於其他程度。')}</p>${btn('all-readings','',T('Show all readings','顯示全部文章'),'btn outline')}`}`);
  });
  M.changes['reading-level']=el=>{levelFilter=el.value;M.render()};
  M.changes['reading-format']=el=>{formatFilter=el.value;M.render()};
  M.on('all-readings',()=>{levelFilter=formatFilter='all';M.render()});
  M.readingText=(l,quiz=false,evidence=-1)=>{
    const ch=getCh(l.chapter),available=wordsFor(l),session=S.sessions[l.id]||{},shown=session.shown||[];
    const [form,en,zh]=readingFeatures[l.chapter];
    const minutes=Math.max(1,Math.ceil(l.lines.map(v=>v.ko).join('').length/80));
    return `<article class="reader"><div class="chip-group">${M.chip(T('Level ','程度 ')+ch.level,'sky')}${M.chip(L(C.formats[ch.format]),'lilac')}${M.chip(`~${minutes} ${T('min','分鐘')}`,'butter')}</div>
      ${l.lines.map((v,i)=>`<div class="reader-line ${evidence===i?'evidence':''}">${evidence===i?`<b class="fine">${T('Supporting line','答案依據')}</b>`:''}
        <div class="k-top"><span class="hangul" lang="ko">${linkedWords(v.ko,available)}</span>${M.iconBtn('speak',v.ko,T('Play this sentence','播放這句'),'speaker','sound-btn')}</div>
        ${S.prefs.roman?`<small class="roman">${h(v.roman)}</small>`:''}${S.prefs.pron?`<small class="pron">[${h(v.pron)}]</small>`:''}
        ${!quiz?`${btn('reveal-line',i,shown.includes(i)?T('Hide translation','隱藏翻譯'):T('Translate this sentence','顯示這句翻譯'),'text-btn translate')}${shown.includes(i)?`<p>${bi(v)}</p>`:''}`:''}</div>`).join('')}
      ${quiz?'':`<h3>${T('Key expressions','重點詞語')}</h3><div class="chip-group">${(available.length?available:studyData(l.chapter,'vocabulary').lines).slice(0,7).map(w=>btn('word',w.ko,w.ko,'select-chip')).join('')}</div>
      <div class="note">${icon('book')}<div><b>${form}</b><p>${bi({en,zh})}</p>${btn('go','lesson/'+ch.id+'-grammar',T('Chapter grammar','本章文法'),'text-btn')}</div></div>${btn('go','reading-work/'+ch.id,T('Reading exercises & writing','閱讀練習與寫作'),'btn outline','book')}`}
    </article>`;
  };
  M.on('reveal-line',v=>{const s=S.sessions[current()];s.shown=s.shown||[];s.shown=s.shown.includes(+v)?s.shown.filter(i=>i!==+v):[...s.shown,+v];M.render()});
  const quizType=(en,zh)=>C.pair(en,zh);
  function readingSet(ch){
    const l=studyData(ch.id,'reading'),at=C.chapters.indexOf(ch),d=analysis[ch.id],key=d[3],ev=Math.max(0,l.lines.findIndex(v=>v.ko.includes(key)));
    const other=n=>analysis[C.chapters[(at+n)%C.chapters.length].id];
    const q=(title,correct,a,b,why,index)=>C.makeChoice(title,[correct,a,b],why,at+index,index);
    const keyLine=l.lines[ev],gap=keyLine.ko.replace(key,'___');
    const makePair=o=>C.pair(o[0],o[1]),term=token=>C.pair(token,token);
    const [pattern,en,zh]=readingFeatures[ch.id];
    const shuffled=l.lines.map(v=>v.ko).reverse();
    const yes=at%2===0,claim=yes?d:other(3);
    const questions=[
      q(quizType('Which statement captures the main idea?','哪一句最能概括主旨？'),makePair(d),makePair(other(1)),makePair(other(3)),C.pair(d[0]+' '+keyLine.en,d[1]+' '+keyLine.zh),ev),
      {...l.questions[0]},
      {...C.makeChoice(C.pair('True or false · '+claim[0],'判斷正誤・'+claim[1]),[yes,!yes].map(a=>a?C.pair('True','正確'):C.pair('False','錯誤')),makePair(d),at,ev)},
      q(quizType('Fill the gap · '+gap,'填空・'+gap),term(key),term(other(2)[3]),term(other(6)[3]),C.pair(keyLine.ko+' — '+keyLine.en,keyLine.ko+' — '+keyLine.zh),ev),
      q(quizType('What does '+pattern+' express here?','這裡的 '+pattern+' 表達什麼？'),C.pair(en,zh),C.pair('A currency conversion','貨幣換算'),C.pair('A speaker’s job title','說話者的職銜'),C.pair(en,zh),Math.max(0,l.lines.findIndex(v=>v.ko.includes(pattern.split('/')[0])))),
      {kind:'order',prompt:quizType('Restore the order of the passage.','按原文順序排列句子。'),tokens:shuffled,solution:l.lines.map(v=>v.ko),explain:makePair(d),lineIndex:0}
    ];
    const special={
      looks:['What can you infer about the customer?','顧客可能有什麼想法？','They would prefer a different option.','顧客可能想要別的款式。','The decision to wait follows the limited colour choice.','得知只剩一種顏色後，顧客決定再等。'],
      live:['How does the singer feel after reading?','歌手讀信後有什麼感受？','Less nervous','放鬆了一些','긴장이 풀리다 means tension eases.','긴장이 풀리다 是緊張得到舒緩。'],
      forum:['How does the first speaker react in the end?','第一位發言者最後的態度如何？','Receptive to reconsidering','願意重新考慮','듣고 보니 acknowledges that the reply changed their view.','듣고 보니 表示聽後改變了看法。'],
      letters:['How does the writer feel?','作者心情如何？','Pleased','愉快','좋아요 tells us the writer feels good.','좋아요 表明心情很好。']
    }[ch.id];
    if(special)questions.push(q(quizType(special[0],special[1]),C.pair(special[2],special[3]),C.pair('Angry at a friend','在生朋友的氣'),C.pair('Anxious about money','擔心金錢'),C.pair(special[4],special[5]),2));
    return questions.map((v,i)=>({...v,id:ch.id+'-extra-'+i,lesson:l.id}));
  }
  M.comprehension=readingSet;
  function chapterSet(ch,mode){
    if(mode==='reading-work')return readingSet(ch);
    const ls=ch.lessonIds.map(byId),grammar=studyData(ch.id,'grammar'),g=C.patterns[ch.id];
    const items=ls.map((l,i)=>({...l.questions[i%Math.min(2,l.questions.length)],lesson:l.id}));
    const dialogue=studyData(ch.id,'conversation');
    const independent=C.makeOrder(g.example,g.rule);
    items.push({...independent,lesson:grammar.id,id:ch.id+'-order'});
    const translate=C.translationQuestion(dialogue,0);
    items.push({...translate,lesson:dialogue.id,id:ch.id+'-translate'});
    for(const [i,item] of items.entries())if(item.kind==='order'&&i!==5){const l=byId(item.lesson);items[i]={...l.questions[0],lesson:l.id}}
    return mode==='revision'?items.slice(-3).concat(items.slice(0,2)):items;
  }
  function writing(ch,s){
    const note=S.readingNotes[ch.id]||{},text=analysis[ch.id],l=studyData(ch.id,'reading');
    return `<form class="panel" data-form="reader-writing"><h2>${T('Write in Korean','用韓語作答')}</h2>
      <label class="field">${bi(l.questions[0].prompt)}<textarea name="short" required maxlength="500" rows="2" lang="ko">${h(note.short||'')}</textarea></label>
      <label class="field">${T('Summarise the passage in one or two sentences.','用一至兩句話概括文章。')}<textarea name="summary" required maxlength="1200" lang="ko" rows="4">${h(note.summary||'')}</textarea></label>
      <button class="btn primary">${T('Save & compare','儲存並對照')}</button>${s.written?`<div class="note"><div><b>${T('Compare your answer','對照參考答案')}</b><p>${bi(l.questions[0].options[l.questions[0].answer])}</p><p lang="ko">${text[2]}</p><p>${T('Check whether your summary keeps the main idea and the key detail. Other wordings are possible.','檢查摘要是否保留主旨和重要細節，也可以用不同說法。')}</p></div></div>`:''}</form>`;
  }
  document.addEventListener('input',e=>{if(!e.target.closest('[data-form="reader-writing"]'))return;const id=current();S.readingNotes[id]||={};S.readingNotes[id][e.target.name]=e.target.value;S.sessions[M.current].written=false;M.save()});
  M.forms['reader-writing']=()=>{S.sessions[M.current].written=true;M.render()};
  const getRun=()=>S.sessions[M.current]||(S.sessions[M.current]={uid:M.uid(),index:0,score:0,answers:[],order:[],written:false});
  function atRun(){const [mode,id]=M.current.split('/'),ch=getCh(id),s=getRun(),questions=chapterSet(ch,mode);return {ch,s,questions,q:questions[s.index],mode}}
  function renderRun(){
    const {ch,s,questions,q,mode}=atRun(),reading=mode==='reading-work';
    const title=reading?T('Reading workshop','閱讀練習'):mode==='revision'?T('Review & translate','複習與翻譯'):T('Chapter assessment','章節測驗');
    const intro=M.pageHead(title,L(ch.title),reading?'book':'ticket','sky');
    if(!q)return page(intro+`<section class="panel"><h2>${s.score} / ${questions.length} · ${Math.round(s.score/questions.length*100)}%</h2><p>${mode==='checkpoint'?(s.score/questions.length>=.7?T('Chapter passed. You can continue to the next stop.','通過章節測驗，可以前往下一站。'):T('Review the explanations and try again for 70%.','複習解說後再挑戰七成。')):T('Practice complete.','練習完成。')}</p>${M.rewardSummary(s.uid,s.earned)}${btn('run-reset','',T('Try again','再試一次'),'btn outline')}</section>`+(reading?M.readingText(studyData(ch.id,'reading'),true)+writing(ch,s):''));
    const l=byId(q.lesson),answered=s.answers[s.index],evidence=answered?q.lineIndex??-1:-1;
    const resource=l.type==='reading'?M.readingText(l,true,evidence):l.type==='listening'?btn('play-all',l.id,T('Play recording','播放錄音'),'btn outline','speaker'):l.type==='conversation'&&mode==='revision'?`<div class="source">${l.lines.map(v=>h(v.ko)).join('<br>')}</div>`:'';
    let controls=q.kind==='order'?`<div class="order-tray">${s.order.map((n,i)=>btn('run-undo',i,h(q.tokens[n]),'word-tile')).join('')}</div><div class="chip-group">${q.tokens.map((word,i)=>`<button class="word-tile" data-act="run-add" data-v="${i}" ${s.order.includes(i)||answered?'disabled':''}>${h(word)}</button>`).join('')}</div><button class="btn primary" data-act="run-grade" data-v="order" ${answered||s.order.length<q.tokens.length?'disabled':''}>${T('Check order','檢查順序')}</button>`:`<div class="option-list">${q.options.map((o,i)=>`<button class="choice-btn ${answered&&i===q.answer?'right':answered&&answered.pick===i?'wrong':''}" data-act="run-grade" data-v="${i}" ${answered?'disabled':''}>${bi(o)}</button>`).join('')}</div>`;
    return page(intro+`<section class="panel"><div class="quiz-top"><b>${s.index+1} / ${questions.length}</b>${M.chip(L(C.tutorTypes[l.type]),'mint')}</div>${M.reaction(M.tutorId(l),answered?.ok)}${resource}<h2 class="quiz-question">${bi(q.prompt)}</h2>${controls}${answered?`<div class="feedback ${answered.ok?'right':'wrong'}"><div><b>${answered.ok?T('Correct','答對了'):T('Review','再看看')}</b><p>${q.kind==='order'?h(q.solution.join(' ')):bi(q.options[q.answer])}</p><p>${bi(q.explain)}</p></div></div>${btn('run-next','',T('Continue','繼續'),'btn primary')}`:''}</section>`);
  }
  for(const mode of ['reading-work','revision','checkpoint'])M.route(mode,renderRun);
  M.on('run-add',v=>{const s=getRun();if(!s.order.includes(+v))s.order.push(+v);M.render()});
  M.on('run-undo',v=>{const s=getRun();if(!s.answers[s.index])s.order.splice(+v,1);M.render()});
  M.on('run-grade',v=>{
    const {q,s}=atRun();if(s.answers[s.index])return;
    const ok=q.kind==='order'?s.order.map(i=>q.tokens[i]).join(' ')===q.solution.join(' '):q.answer===+v;
    M.cheer(M.tutorId(byId(q.lesson)),ok);s.answers.push({ok,pick:q.kind==='order'?-1:+v});if(ok)s.score++;
    M.recordAttempt(byId(q.lesson),q,ok,true);M.render();document.querySelector('.feedback')?.scrollIntoView({block:'nearest'})
  });
  M.on('run-next',()=>{
    const {s,ch,questions,mode}=atRun();if(!s.answers[s.index])return;s.index++;s.order=[];M.stopAudio();
    if(s.index===questions.length){
      if(mode==='checkpoint')S.assessments[ch.id]=Math.max(S.assessments[ch.id]||0,Math.round(s.score*100/questions.length));
      s.earned=M.reward(s.uid,'review',M.current,s.score,questions.length,s.score)
    }
    M.render(true)
  });
  M.on('run-reset',()=>{delete S.sessions[M.current];M.render(true)});
})();
