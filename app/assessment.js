(function(){
  'use strict';
  const M=ML,{S,C,T,L,h,btn,art,icon,bi}=M,{pair}=C;
  M.skills={
    hangul:pair('Hangul recognition','韓文字母辨識'),vocabulary:pair('Vocabulary','詞彙'),grammar:pair('Grammar','文法'),reading:pair('Reading','閱讀理解'),
    listening:pair('Listening','聆聽理解'),order:pair('Sentence building','句子重組'),social:pair('Conversation','會話應對'),register:pair('Speech levels','敬語與半語'),slang:pair('Texting & slang','短訊與俚語')
  };
  const focus={
    hangul:pair('Read final consonants and connect syllables.','先練習收音和音節連讀。'),vocabulary:pair('Review high-frequency words with example sentences.','用例句複習常用詞。'),
    grammar:pair('Check the stem and final consonant before adding endings.','先判斷詞幹和收音，再加詞尾。'),reading:pair('Locate the line that supports your answer.','找出支持答案的句子。'),
    listening:pair('Dictate one short line before opening the transcript.','先聽寫一句短句，再打開逐字稿。'),order:pair('Build sentences from the topic to the final predicate.','由主題到句末述語逐步組句。'),
    social:pair('Practise requesting and declining politely in the café.','到咖啡屋練習禮貌請求與婉拒。'),register:pair('Compare the same intent across relationships.','比較同一意思在不同人際關係下的說法。'),
    slang:pair('Read the full form and decide who can receive it.','先讀全寫，再判斷對誰可以使用。')
  };
  const ids=Object.keys(M.skills);
  const bank=[];
  function add(skill,level,q){bank.push({...q,skill,level,id:`${skill}-${level}`})}
  const korean=ko=>({ko,en:ko,zh:ko});
  for(const skill of ['hangul','social','register','slang']){
    ML_ASSESSMENT.filter(x=>x[0]===skill).forEach(([,en,zh,opts,a,b],i)=>add(skill,i,C.makeChoice(pair(en,zh),opts.split('/').map(korean),pair(a,b),i+skill.length)))
  }
  const chapters=['letters','hello','metro','campus','mail','shift','forum'];
  const targets=['물','친구','갈아타다','기숙사','첨부','근무','맥락'];

  const contextLines=[
    ['곰이 집에 와요.','Where is Bear going?','小熊去哪裡？','집/학교/역'],
    ['우유 한 팩은 이천 원이에요.','What is the price of one carton?','一盒多少錢？','이천 원/천 원/삼천 원'],
    ['일곱 시에 역 앞에서 봐요.','Where will we meet?','在哪裡見面？','역 앞/역 안/기숙사'],
    ['금요일 오후 다섯 시까지 신청해 주세요.','When is the deadline?','截止時間是哪一天？','금요일/토요일/월요일'],
    ['초안을 첨부했습니다. 시간이 되실 때 확인해 주시면 감사하겠습니다.','What is the sender asking for?','寄件人希望對方做什麼？','초안 검토/일정 취소/자료 삭제'],
    ['판매는 금지하되 교환은 허용했다.','Which activity is permitted?','哪一項獲准？','교환/판매/유료 입장'],
    ['결정은 빨랐지만 의견을 낼 기회가 부족했다.','What does the writer imply?','作者的言外之意是什麼？','속도 외에 참여도 중요하다/빠르면 항상 좋다/결정이 늦어졌다']
  ];
  chapters.forEach((ch,n)=>{
    const w=C.words.find(w=>w.ko===targets[n]),g=C.patterns[ch];
    const options=[pair(w.en,w.zh)];
    const stored=C.words.indexOf(w);
    // Fix distractors per level so a restored assessment presents the same choices.
    for(let j=1;j<3;j++){const alt=C.words[(stored+j*7)%C.words.length];options[j]=pair(alt.en,alt.zh)}
    add('vocabulary',n,C.makeChoice(pair('Choose the meaning of '+w.ko+'.','選出「'+w.ko+'」的意思。'),options,w.note,n+1));
    add('grammar',n,C.makeChoice(pair('Fill the gap · '+g.gap,'填空・'+g.gap),g.answers.map(korean),g.reason,n+2));
    const [passage,en,zh,answers]=contextLines[n];
    add('reading',n,{...C.makeChoice(pair(en,zh),answers.split('/').map(korean),pair(en,zh),n+2),passage});
    const listening=C.lessons.find(l=>l.id===ch+'-listening');
    const fragment=listening.lines[n%listening.lines.length];
    const choices=[fragment,listening.lines[(n+1)%listening.lines.length],C.lessons.find(l=>l.id===ch+'-reading').lines[0]];
    add('listening',n,{...C.makeChoice(pair('Listen and choose the meaning.','聽錄音，選出正確意思。'),choices.map(x=>pair(x.en,x.zh)),fragment,n),audio:fragment.ko});
    const order=C.makeOrder(g.example,g.rule);
    add('order',n,order)
  });
  M.assessmentBank=bank;
  const getSkill=(w,key)=>w.answers.filter(a=>a.skill===key);
  const needsMore=a=>a.length<4&&(a.length<2||a.at(-1).ok||a.some(v=>v.ok)&&a.some(v=>!v.ok)&&a.length<3);
  const estimate=answers=>{
    const passed=answers.filter(a=>a.ok).map(a=>a.level),highest=passed.length?Math.max(...passed):0;
    const failed=answers.filter(a=>!a.ok&&!a.skip&&a.level<=highest).length;
    return Math.max(0,Math.min(6,highest-Math.floor(failed/2)));
  };
  function chooseQuestion(w){
    const remaining=ids.filter(key=>needsMore(getSkill(w,key)));
    if(w.answers.length>=20&&(!remaining.length||w.answers.length>=36))return finish(w);
    const available=remaining.length?remaining:ids.filter(key=>key!=='slang');
    const key=available.sort((a,b)=>getSkill(w,a).length-getSkill(w,b).length)[0],history=getSkill(w,key),last=history.at(-1);
    const target=last?Math.max(0,Math.min(6,last.level+(last.ok?(last.level<=4?2:1):-1))):key==='hangul'?0:1;
    const possible=bank.filter(q=>q.skill===key&&!w.answers.some(a=>a.id===q.id));
    w.current=possible.sort((a,b)=>Math.abs(a.level-target)-Math.abs(b.level-target))[0].id;
    w.order=[];w.step=6;
  }
  function finish(w){
    const skills=Object.fromEntries(ids.map(k=>[k,estimate(getSkill(w,k))]));
    const core=ids.filter(k=>k!=='slang'),mean=core.reduce((v,k)=>v+skills[k],0)/core.length;
    const level=Math.min(Math.round(mean),Math.min(skills.grammar,skills.reading,skills.listening)+2,6);
    S.profile.level=level;
    S.placement={level,correct:w.answers.filter(a=>a.ok).length,total:w.answers.length,skills};
    w.step=7;S.plan=null;M.stopAudio();
  }
  M.beginAssessment=()=>{const w=S.wizard;w.answers=[];chooseQuestion(w);M.save();M.render(true)};
  M.testView=()=>{
    const w=S.wizard;let q=bank.find(a=>a.id===w.current);
    if(!q){w.answers=[];chooseQuestion(w);q=bank.find(a=>a.id===w.current)}
    let buttons;
    if(q.kind==='order'){
      buttons=`<div class="order-tray">${w.order.map((n,i)=>btn('placement-undo',i,h(q.tokens[n]),'word-tile')).join('')}</div><div class="chip-group">${q.tokens.map((token,i)=>`<button type="button" class="word-tile" data-act="placement-word" data-v="${i}" ${w.order.includes(i)?'disabled':''}>${h(token)}</button>`).join('')}</div>
        <button type="button" data-act="placement-answer" data-v="order" class="btn primary" ${w.order.length!==q.tokens.length?'disabled':''}>${T('Submit sentence','提交句子')}</button>`;
    }else buttons=`<div class="option-list">${q.options.map((v,i)=>btn('placement-answer',i,bi(v),'choice-btn')).join('')}</div>`;
    return `<div class="quiz-top">${M.chip(L(M.skills[q.skill]),'sky')}<b>${T('Question','第')} ${w.answers.length+1}${T('',' 題')}</b></div>
      <p>${T('20–36 questions. Difficulty adjusts separately for each skill.','共 20 至 36 題，各項能力分別調整難度。')}</p>
      ${q.passage?`<div class="source hangul" lang="ko">${q.passage}</div>`:''}${q.audio?btn('speak',q.audio,T('Play recording','播放錄音'),'btn outline','speaker'):''}
      <h2 class="quiz-question">${bi(q.prompt)}</h2>${buttons}${btn('placement-answer','skip',T('I don’t know','我不知道'),'text-btn unsure')}`;
  };
  M.on('placement-word',v=>{const w=S.wizard;if(!w.order.includes(+v))w.order.push(+v);M.render()});
  M.on('placement-undo',v=>{S.wizard.order.splice(+v,1);M.render()});
  M.on('placement-answer',v=>{
    const w=S.wizard,q=bank.find(a=>a.id===w?.current);if(!q||w.step!==6)return;
    const ok=q.kind==='order'?v==='order'&&w.order.map(i=>q.tokens[i]).join(' ')===q.solution.join(' '):String(q.answer)===v;
    w.answers.push({id:q.id,skill:q.skill,level:q.level,ok,skip:v==='skip'});M.stopAudio();chooseQuestion(w);M.save();M.render(true)
  });
  M.report=()=>{
    const info=S.placement,skills=info?.skills||{},level=S.profile.level;
    const ranked=ids.filter(k=>Object.hasOwn(skills,k)).sort((a,b)=>skills[a]-skills[b]),low=ranked.slice(0,3),high=ranked.slice(-3).reverse().filter(k=>skills[k]>0);
    const section=M.recommendedChapter();
    return `<div class="report">${art(S.profile.friend,'celebrate','reward-friend')}<div>${M.chip(T('Estimated level ','估計程度 ')+level,'mint')}<h2>${L(C.levels[level])}</h2>${info?`<p>${T(`${info.correct} of ${info.total} answers correct.`,`共 ${info.total} 題，答對 ${info.correct} 題。`)}</p>`:''}</div></div>
      <p class="fine">${T('This is a RIIZING LAND estimate for planning your lessons. It does not confer official TOPIK certification.','這是樂園內部的學習程度估計，僅供安排課程，並非官方 TOPIK 認證。')}</p>
      ${ranked.length?`<div class="skill-chart">${ids.map(k=>`<div><span>${L(M.skills[k])}</span><div class="meter"><i style="width:${skills[k]*100/6}%"></i></div><b>${skills[k]} / 6</b></div>`).join('')}</div>
      <h3>${T('Strengths','較擅長的項目')}</h3><p>${high.length?high.map(k=>L(M.skills[k])).join(' · '):T('We’ll build a baseline with your first two chapters.','先從前兩章開始建立基礎。')}</p>
      <h3>${T('Where to focus','建議加強的項目')}</h3>${low.map(k=>`<p><b>${L(M.skills[k])}</b> · ${bi(focus[k])}</p>`).join('')}`:''}
      <div class="note">${icon('train')}<div><b>${T('Start with','建議從這一章開始')} · ${L(section.title)}</b><p>${bi(section.objective)}</p><p>${S.profile.minutes} ${T('minutes a day','分鐘／天')} · ${M.plan().slice(0,3).map(l=>L(l.title)).join(' · ')}</p></div></div>`;
  };
  M.recommendedChapter=()=>{
    const available=C.chapters.filter(c=>c.level===S.profile.level);
    return available.find(c=>!M.chapterPassed(c)&&S.profile.themes.includes(c.theme))||available.find(c=>!M.chapterPassed(c))||available[0]
  };
})();
