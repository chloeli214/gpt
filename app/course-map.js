(()=>{
 const M=ML,{C,S,T,h,btn,L,bi}=M;
 const name=k=>T(...M.groups[k]),chNum=c=>String(C.chapters.indexOf(c)+1).padStart(2,'0');
 const skills=()=>({conversation:T('SPEAKING + LISTENING','口說＋聆聽'),reading:T('READING','閱讀'),grammar:T('WRITING · Grammar','寫作 · 文法'),listening:T('LISTENING','聆聽'),vocabulary:T('READING + WRITING · Vocabulary','閱讀＋寫作 · 單字')});
 const chapters=k=>C.chapters.filter(c=>M.groupOf(c.id)===k);
 const stats=cs=>{const ids=cs.flatMap(c=>c.lessonIds),done=ids.filter(M.passed).length;return `<small>${done} / ${ids.length} ${T('lessons passed','課通過')}</small><div class="meter"><i style="width:${100*done/ids.length}%"></i></div>`};
 let active;
 M.on('group',k=>{active=k;M.render();document.querySelector('#category')?.scrollIntoView({block:'start'})});
 M.route('trail',()=>{
   const rec=M.recommendedChapter(),k=active||M.groupOf(rec.id);
   return `<main class="shell narrow" id="main">${M.backbar()}${M.pageHead(T('Learning trail','學習路線'),T('Choose a topic or continue at your suggested level.','選一個主題，或從適合你的程度開始。'),'train','mint')}
   <div class="actions">${btn('go','studyroom',T('Study room','自習室'),'btn primary')}${btn('go','levels',T('Browse by level','依程度瀏覽'),'btn outline','train')}${btn('go','ticket',T('Today’s plan','今日計畫'),'btn outline','ticket')}${btn('group',M.groupOf(rec.id),T('Suggested','推薦')+' · '+L(rec.title),'text-btn')}</div>
   <div class="trail-groups">${Object.entries(M.groups).map(([group,a])=>`<button aria-pressed="${k===group}" data-act="group" data-v="${group}"><img alt="" src="./assets/town/${a[3]}.svg#still"><b>${name(group)}</b>${stats(chapters(group))}</button>`).join('')}</div>
   <section id="category"><div class="section-top"><h2>${name(k)}</h2>${btn('deck-topic',k,T('Topic cards','主題詞卡'),'btn outline','cards')}</div>
   ${chapters(k).map(c=>`<details class="panel chapter" ${rec.id===c.id||chapters(k).length===1?'open':''}><summary><span class="station-number">${chNum(c)}</span><div><small>${L(C.levels[c.level])}</small><h2>${L(c.title)}</h2></div><b>${M.chapterPassed(c)?T('Passed','通過'):c.lessonIds.filter(M.passed).length+' / 5'}</b></summary><p>${bi(c.objective)}</p>
   ${M.lessonList(c.lessonIds.map(id=>C.lessons.find(l=>l.id===id)))}
   <div class="actions">${btn('go','checkpoint/'+c.id,T('Chapter assessment','章節測驗'),'btn primary','ticket')}${btn('go','revision/'+c.id,T('Review & translate','複習與翻譯'),'btn outline','cards')}</div></details>`).join('')}
   <h3>${T('Everyday examples','實用例句')}</h3><div class="topic-examples">${M.topics.filter(x=>x[0]===k).map(([,a,b,ko,en,zh,x,y])=>`<details class="panel compact"><summary>${T(a,b)}</summary>${M.line({ko,en,zh})}<p>${T(x,y)}</p></details>`).join('')}</div></section>
   <h3>${T('More practice','更多練習')}</h3>${M.toolsNav()}</main>`
 });
 M.brief=l=>{
   const c=C.chapters.find(c=>c.id===l.chapter),g=C.patterns[c.id],v=C.lessons.find(x=>x.chapter===c.id&&x.type==='vocabulary');
   return `<section class="course-note"><small>${name(M.groupOf(c.id))} · ${T('Chapter','章節')} ${chNum(c)} · ${L(c.title)}</small><h1>${L(l.title)}</h1><div class="chip-group">${M.chip(skills()[l.type],'mint')}${M.chip(L(C.levels[c.level]),'lilac')}${M.chip(T('~5 min','約 5 分鐘'),'butter')}</div>
   <p><b>${T('Your goal','目標')} · </b>${bi(c.objective)} ${l.intro.en!==c.objective.en?bi(l.intro):''}</p>
   <p><b>${T('Key words','重點單字')} · </b>${v.lines.map(a=>h(a.ko)).join(' · ')}</p><p><b>${T('Grammar','文法')} · </b>${h(g.form)} · ${bi(g.title)}</p></section>`
 };
 M.lessonRecap=(l,s)=>{
   const qs=M.adaptiveQuestions(l,s),log=s.results||{};
   return `<section class="recap">${[true,false].map(ok=>{
    const lines=qs.filter(q=>log[q.id]===ok);
    return lines.length?`<h3>${ok?T('What you got right','本次答對的重點'):T('Next review','下次複習')}</h3><ul>${[...new Set(lines.map(q=>L(q.explain)))].map(a=>`<li>${h(a)}</li>`).join('')}</ul>`:''
   }).join('')}</section>`
 }
})();
