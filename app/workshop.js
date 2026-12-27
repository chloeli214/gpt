(function(){
  const M=ML,{C,S,T,L,btn,bi,h}=M;
  const tasks={lesson:C.pair('Daily mini lesson','每日短課'),vocabulary:C.pair('Vocabulary examples','詞彙例句'),reading:C.pair('Reading passage','閱讀短文'),questions:C.pair('Comprehension question','理解題'),revision:C.pair('Personal revision','個人複習')};
  let job='lesson',item=null,chosen=-1,text='',busy=false;
  const suggested=()=>{
    const lesson=M.plan()[0],n=S.coach.notes[0];
    const previous=S.attempts.filter(a=>!a.ok).slice(-3).map(a=>C.lessons.find(l=>l.id===a.lesson)?.title.en).filter(Boolean);
    if(job==='revision')return n?`${n.original} → ${n.natural}\n${n.pattern}`:previous.join(', ')||lesson.title.en;
    if(job==='vocabulary')return S.saved.at(-1)||M.reviewDue()[0]?.ko||C.words[0].ko;
    if(job==='questions')return C.lessons.find(l=>l.chapter===lesson.chapter&&l.type==='reading').lines.map(v=>v.ko).join(' ');
    return [M.day(),lesson.title.en,...S.profile.themes,...previous].join(' · ')
  };
  function localPractice(){
    const first=M.plan()[0],reading=job==='questions'||job==='reading';
    const title=job==='revision'?T('Rewrite a saved correction','改寫收藏的修正句'):job==='vocabulary'?T('Choose a word for examples and collocations.','選擇單字查看例句和搭配詞。'):bi(C.chapters.find(c=>c.id===first.chapter).objective);
    const action=job==='revision'?(S.coach.notes.length?btn('practice-note',0,h(S.coach.notes[0].original),'btn outline','cards')+M.libraryLink():M.revisionSummary(true)):job==='vocabulary'?btn('go','lexicon',T('Browse examples','查看例句'),'btn primary','cards'):btn('go',reading?'reading-work/'+first.chapter:'lesson/'+first.id,reading?T('Read and answer','閱讀並答題'):bi(first.title),'btn primary','book');
    return `<section class="panel">${M.modeChip(false)}<h3>${title}</h3><div class="actions">${action}</div></section>`
  }
  M.route('workshop',()=>`<main class="shell narrow" id="main">${M.backbar(T('Daily plan','每日學習計劃'),'ticket')}${M.pageHead(T('Practice desk','練習桌'),T('Follow your plan, or practise a single skill.','依照你的進度，或選擇單項練習。'),'cards','mint')}
    <div class="segmented topics">${Object.entries(tasks).map(([id,name])=>`<button data-act="job" data-v="${id}" aria-pressed="${job===id}">${bi(name)}</button>`).join('')}</div>${localPractice()}
    ${M.aiReady?`<section class="panel">${M.modeChip(true)}<form data-form="practiceAI">
    <label class="field">${job==='questions'?T('Korean passage','韓文短文'):job==='vocabulary'?T('Korean expression','韓語表達'):T('Practice material','練習素材')}<textarea name="material" required rows="3" maxlength="2000">${h(text||suggested())}</textarea></label>
    <p>${T('Generating sends this material, your level and language to the configured tutor. AI suggestions can contain mistakes.','產生練習會將這段素材、程度與語言傳給已設定的導師。AI 建議可能有誤。')}</p>
    <div class="actions"><button type="submit" class="btn primary" ${busy?'disabled':''}>${busy?T('Preparing…','準備中…'):T('Generate with AI','用 AI 產生練習')}</button></div></form></section>`:`<p>${T('Using the built-in course. A connected tutor can generate new exercises.','目前使用內建教材。連接導師即可產生新練習。')}</p>`}
    ${item?`<article class="panel" id="generated"><h2>${h(item.title)}</h2><p lang="ko" style="white-space:pre-wrap">${h(item.passage)}</p><details class="source"><summary>${T('Translation','翻譯')}</summary><p>${h(item.translation)}</p></details>
      <h3>${h(item.question)}</h3><div class="option-list">${item.options.map((o,i)=>btn('exercise-answer',i,h(o),'choice-btn')).join('')}</div>
      ${M.reaction(job==='reading'?'deer':job==='vocabulary'?'stone':'duck',chosen<0?null:chosen===item.answer)}${chosen<0?'':`<div class="note"><div><b>${chosen===item.answer?T('Correct','答對了'):T('Answer','參考答案')} · ${h(item.options[item.answer])}</b><p>${h(item.explanation)}</p><p>${h(item.evidence)}</p></div></div>`}</article>`:''}</main>`);
  M.on('job',key=>{job=key;item=null;chosen=-1;text='';M.render()});
  M.on('exercise-answer',i=>{chosen=+i;M.cheer(job==='reading'?'deer':job==='vocabulary'?'stone':'duck',chosen===item.answer);M.render()});
  M.forms.practiceAI=async d=>{
    if(busy)return;const task=job;
    text=d.get('material').trim();if(!text)return;
    busy=true;item=null;chosen=-1;M.render();
    try{const out=await M.askTutor(task,text);if(job===task)item=out}
    catch(e){M.coachError(e)}finally{busy=false;M.render();document.querySelector('#generated')?.scrollIntoView()}
  }
})();
