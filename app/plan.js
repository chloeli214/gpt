(function(){
  'use strict';
  const M=ML,{S,C,L,T,btn,icon,h,bi}=M;
  M.chapterPassed=ch=>(S.assessments[ch.id]||0)>=70||ch.lessonIds.every(M.passed);
  M.chapterOpen=ch=>{
    if(ch.level<=S.profile.level||M.chapterPassed(ch))return true;
    const prior=C.chapters.filter(c=>c.level>=S.profile.level&&c.level<ch.level);
    return prior.every(M.chapterPassed);
  };
  const recentResults=l=>S.attempts.filter(a=>a.lesson===l.id).slice(-12);
  M.difficulty=l=>{
    const recent=recentResults(l),seen=recent.filter(x=>x.independent),missed=recent.filter(x=>!x.ok);
    const accuracy=recent.length?1-missed.length/recent.length:0;
    const weakCard=l.lines.some(line=>S.review[line.id]&&S.review[line.id]<=M.day());
    if(weakCard||missed.length>1||recent.length&&accuracy<.6)return 'support';
    if(l.level<S.profile.level&&recent.length===0||accuracy>=.8&&(seen.some(x=>x.ok)||recent.length>=3))return 'stretch';
    return 'standard'
  };
  M.plan=()=>{
    const p=S.profile,day=M.day(),due=M.reviewDue(),stamp=Math.floor(Date.parse(day+'T12:00Z')/86400000);
    const signature=['extended',p.level,p.minutes,...p.themes,...p.goals].join('|');
    if(S.plan?.day===day&&S.plan.signature===signature&&S.plan.lessons.length)return S.plan.lessons.map(id=>C.lessons.find(l=>l.id===id)).filter(Boolean);
    const skills=S.placement?.skills||{};
    const score=l=>{
      const history=S.history.filter(r=>r.id===l.id),attempt=history.at(-1);
      const last=attempt?Math.floor((Date.parse(day)-Date.parse(attempt.day))/86400000):400;
      const weak=recentResults(l).filter(a=>!a.ok).length,ownLevel=skills[l.type]??p.level;
      const sequence=C.lessons.indexOf(l);
      let points=p.themes.includes(l.theme)?4:0;
      if(S.sessions[l.id]&&S.sessions[l.id].stage!=='complete')points+=20;
      if(p.goals.includes('talk')&&l.type==='conversation')points+=3;
      if(p.goals.includes('understand')&&['reading','listening'].includes(l.type))points+=3;
      if(p.goals.includes('live')&&['study','travel'].includes(l.theme))points+=2;
      if(l.lines.some(x=>due.some(v=>v.id===x.id)))points+=3;
      if(M.questionPool?.(l).some(q=>S.shelf.due[q.id]<=day))points+=23;
      if(last<3)points-=12;
      if(M.passed(l.id))points-=10;
      if(M.chapterPassed(C.chapters.find(c=>c.id===l.chapter)))points-=12;
      points+=(p.level-ownLevel)*1.8+Math.min(5,weak*1.5)-Math.abs(l.level-p.level)*4;
      return points+((sequence*29+stamp*13)%37)/18;
    };
    const pool=C.lessons.filter(l=>M.chapterOpen(C.chapters.find(c=>c.id===l.chapter))).map(l=>({l,score:score(l)})).sort((a,b)=>b.score-a.score);
    const count=Math.max(1,Math.ceil((p.minutes-M.revisionMinutes())/5));
    const list=pool.slice(0,count).map(item=>item.l);
    S.plan={day,lessons:list.map(v=>v.id),signature};M.save();return list;
  };
  M.revisionMinutes=()=>Math.max(0,Math.min(S.profile.minutes-1,Math.round(S.profile.minutes*.22)));
  M.stopMinutes=i=>Math.min(5,Math.max(1,S.profile.minutes-M.revisionMinutes()-5*i))+' '+T('min','分鐘');
  M.revisionSummary=(interactive=false)=>{
    const due=M.deckWords().filter(w=>M.cardStatus(w).due<=M.day()).length,missed=S.attempts.filter(x=>!x.ok&&S.shelf.due[x.id]<=M.day()).slice(-10),min=M.revisionMinutes();
    const last=missed.at(-1),place=last&&C.lessons.find(l=>l.id===last.lesson);
    const action=due?'review':place?'lesson/'+place.id:'review';
    const copy=due?T(`${due} words due for review`,`待複習單字 ${due} 個`):place?T('Revisit a recent mistake','複習最近的錯題'):T('Warm up with word cards','用單字卡暖身');
    return `<div class="note">${icon('cards')}<div><b>${T(`${min} min review · ${S.profile.minutes-min} min learning`,`複習 ${min} 分鐘・學習 ${S.profile.minutes-min} 分鐘`)}</b><p>${copy}</p>${interactive?btn(due?'cards-due':place?'revisit':'go',action,T('Start revision','開始複習'),'text-btn','cards'):''}</div></div>`;
  };
  M.recordAttempt=(lesson,q,ok,independent=false)=>{
    if(ok)delete S.shelf.due[q.id];else{const d=new Date();d.setDate(d.getDate()+S.intervals[0]);S.shelf.due[q.id]=M.day(d)}
    S.attempts.push({id:q.id,lesson:lesson.id,ok,independent,day:M.day()});

    if(lesson.type==='vocabulary'){
      for(const i of q.wordIndices||[q.lineIndex]){
        const word=lesson.lines[i];if(word)M.reviewMark(word.id,ok)
      }
    }
    M.save()
  };
  M.adaptiveQuestions=(l,s)=>{
    if(!s.mode)s.mode=M.difficulty(l);
    const qs=l.questions.slice();
    if(s.mode==='standard')return qs;
    const id=l.id+'-applied';
    if(s.mode==='support'){
      const easy=C.translationQuestion(l,0);
      qs.push({...easy,id});
    }else{
      const example=l.type==='grammar'?C.patterns[l.chapter].example:l.type==='vocabulary'?C.words.find(w=>w.ko===l.lines[0].ko)?.example:l.lines.find(v=>v.ko.includes(' '));
      if(example)qs.push({...C.makeOrder(example,{en:example.en,zh:example.zh}),id});
    }
    return qs
  };
  M.modeStrip=(l,s)=>{
    const mode=s.mode||M.difficulty(l);
    if(mode==='standard')return '';
    return `<div class="note">${icon(mode==='support'?'book':'star')}<span>${mode==='support'?T('Guided practice includes a translation check. You can reopen the study notes.','引導練習加入翻譯題，並可隨時回顧筆記。'):T('Challenge mode adds an independent sentence-building task.','挑戰模式加設獨立組句練習。')}</span></div>`
  };
  M.on('intervals',()=>M.drawer(T('Review spacing','複習間隔'),`<p>${T('After each correct recall, advance one step. A missed word returns today.','每次答對就前進一級，答錯則安排今天重溫。')}</p><form data-form="intervals">${S.intervals.map((v,i)=>`<label class="field">${T('Step','階段')} ${i+1} · ${T('days','天')}<input type="number" name="i${i}" min="1" max="365" required value="${v}"></label>`).join('')}<button class="btn primary">${T('Save intervals','儲存間隔')}</button></form>`));
  M.forms.intervals=data=>{S.intervals=S.intervals.map((_,i)=>Number(data.get('i'+i))).sort((a,b)=>a-b);M.save();M.closeDrawer();M.render()};
})();
