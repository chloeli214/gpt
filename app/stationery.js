(()=>{
 const M=ML,{S,C,T,L,h,art,btn,iconBtn}=M,P=()=>S.plus;
 const norm=s=>String(s).normalize('NFC').trim().replace(/\s+/g,' ');
 const field=(label,name,value='',max=100,multi=false)=>`<label class="field">${label}${multi?`<textarea name="${name}" rows="${name==='ko'?5:2}" maxlength="${max}">${h(value)}</textarea>`:`<input name="${name}" maxlength="${max}" value="${h(value)}">`}</label>`;
 const options=(items,value)=>items.map(([key,name])=>`<option value="${h(key)}" ${value===key?'selected':''}>${h(name)}</option>`).join('');
 const groups=()=>Object.keys(M.groups).map(k=>[k,M.groupName(k)]);
 const select=(name,label,items,value)=>`<label class="field">${label}<select name="${name}">${options(items,value)}</select></label>`;
 const page=(title,sub,body)=>`<main id="main" class="shell narrow paper-page">${M.backbar()}${M.pageHead(title,sub,'book','mint')}${body}</main>`;
 const link=(route,en,zh,ic='book')=>btn('go',route,T(en,zh),'btn outline',ic);
 const words=()=>link('favourites','Favourite expressions','收藏用語','heart');
 const books=()=>link('journal','My notebooks','我的筆記本');
 const saved=()=>M.deckWords().filter(M.savedWord);
 const personal=ko=>P().expressions.find(e=>e.ko===ko);
 const baseDeck=M.deckWords;
 M.deckWords=()=>{
   if(!P().expressions.length)return baseDeck();
   const changes=new Map(P().expressions.map(e=>[e.ko,e]));
   return baseDeck().map(w=>{
     const e=changes.get(w.ko);if(!e)return w;
     return {...w,en:e.en||w.en,zh:e.zh||w.zh,pron:e.pron||w.pron,level:e.level,group:e.topic,register:e.register||w.register,example:e.example&&e.example!==w.example?.ko?{ko:e.example}:w.example,personal:e.note}
   })
 };
 let search='',topic='',collection='',lookupText='',inDrawer=false;
 const stock=baseDeck().filter(w=>!w.origin&&!S.shelf.extra.includes(w)),rows=new Map();
 function index(row){if(M.shortTerm(row?.ko)&&row.en&&row.zh&&!rows.has(row.ko))rows.set(row.ko,row)}
 stock.forEach(index);M.parkWords.forEach(index);
 for(const v of M.formsRows)index({ko:v[0],en:v[5],zh:v[4],form:true});
 for(const v of [...M.corpus.filter(x=>!S.shelf.extra.some(w=>x===w.example)),...M.parkWords.map(w=>w.example),...M.patternLines,...M.parkChats.flatMap(c=>c.slice(3).map(([ko,en,zh])=>({ko,en,zh})))])index({...v,phrase:true});
 for(const ko of ['먹었어요','먹다','설레다','보고 싶어','그리워','괜찮아','괜찮아요','ㄱㅊ','반말','만날 생각에 설레요','에서','에'])index(M.lookup(ko));
 const dictionary=Array.from(rows.values());
 const resolve=ko=>{
   const entry=rows.get(ko);
   if(!entry)return null;
   if(entry.form)return M.lookup(ko);
   if(entry.phrase)return {...entry,level:M.band(S.profile.level),group:M.contextFor(ko).group,pos:'phrase',example:{ko:entry.ko,en:entry.en,zh:entry.zh}};
   return entry
 };
 const tags=()=>`<div class="actions">${words()}${books()}${link('lexicon','Word library','詞彙庫')}</div>`;
 const dictForm=()=>`<form data-form="dict-search" class="paper-search"><input type="search" aria-label="${T('Dictionary search','查詢字典')}" name="find" maxlength="180" placeholder="설레다 · excited · 心動" value="${h(lookupText)}"><button class="btn primary">${T('Find','查詢')}</button></form><div id="dict-rows">${results()}</div>`;
 function results(){
   const q=lookupText.toLowerCase(),a=q?dictionary.filter(w=>[w.ko,w.en,w.zh,w.lemma].join(' ').toLowerCase().includes(q)):['설레다','먹었어요','ㄱㅊ','주세요','반말'].map(ko=>rows.get(ko)).filter(Boolean);
   const split=!a.length&&/[가-힣]/.test(q)&&q.length>2;
   if(split){
     const parts=q.match(/[가-힣]+/g)||[];
     const hits=dictionary.filter(w=>parts.includes(w.ko)||(w.ko.length>=2&&q.includes(w.ko))).sort((a,b)=>b.ko.length-a.ko.length);
     a.push(...hits)
   }
   const exact=a.findIndex(w=>w.ko===q);if(exact>0)a.unshift(...a.splice(exact,1));
   return `<p>${T('Curated course dictionary','精選課程字典')} · ${dictionary.length} · ${split&&a.length?T('Matching parts of your sentence','句子中相符的詞語'):q?a.length+' '+T('matches','筆結果'):T('Try these','試試這些詞')}</p>
    ${a.slice(0,40).map(w=>`<button class="lex-row" data-act="dict-detail" data-v="${h(w.ko)}"><b lang="ko">${h(w.ko)}</b><span>${h(w.zh)} · ${h(w.en)}</span></button>`).join('')||T('No verified entry. Try a shorter phrase.','未找到可靠詞條，請縮短搜尋內容。')}
    ${a.length>40?T('Showing the first 40. Narrow your search.','顯示前四十筆，請縮小搜尋範圍。'):''}`
 }
 M.route('dictionary',()=>page(T('Korean dictionary','韓語字典'),T('Search Korean, English or Traditional Chinese.','支援韓文、英文及繁體中文。'),tags()+`<section class="panel">${dictForm()}</section>`));
 M.on('search-open',()=>{inDrawer=true;M.drawer(T('Korean dictionary','韓語字典'),dictForm()+tags());document.querySelector('#drawer [name=find]').focus()});
 M.forms['dict-search']=d=>{lookupText=norm(d.get('find'));(document.querySelector('#drawer[open] #dict-rows')||document.querySelector('#app #dict-rows')).innerHTML=results()};
 function detail(ko){
   const w=resolve(ko);if(!w)return;
   const forms=M.formsRows.filter(r=>r[2]===(w.lemma||ko)&&r[0]!==ko).slice(0,6);
   const pat=Object.values(C.patterns).find(g=>g.example.ko===ko||g.example.ko===w.example?.ko||g.parts.some(part=>part.ko===ko));
   const links=M.patternLines.map((line,i)=>({line,i})).filter(({line})=>line.ko===ko||ko.length>1&&line.ko.includes(ko)).slice(0,2);
   const usage=M.topics.find(t=>t[3]===ko||ko.length>1&&t[3].includes(ko));
   const related=M.corpus.filter(v=>v.ko.includes(ko)&&v.ko!==ko&&v.ko!==w.example?.ko).slice(0,2);
   M.drawer(h(ko),`<div class="actions">${iconBtn('speak',ko,T('Play','播放'),'speaker','sound-btn')}${btn('dict-save',ko,M.savedWord(w)?T('Saved ✓','已收藏 ✓'):T('Save to My Vocabulary','存到我的詞彙'),'btn primary','heart')}${btn('dict-back','',T('Search again','再次搜尋'),'text-btn')}</div>
    ${M.termDetails(w)}
    ${ko==='설레다'?M.line(C.line('내일 여행 간다고 생각하니까 너무 설레!','I’m so excited just thinking about going on a trip tomorrow!','一想到明天要去旅行就好興奮！')):''}
    ${forms.length?`<h3>${T('Conjugations','活用')}</h3>${forms.map(r=>btn('dict-detail',r[0],h(r[0])+' · '+h(r[8]),'select-chip')).join('')}`:''}
    ${pat?`<p>${h(pat.form)} · ${h(L(pat.rule))}</p>`:''}
    ${links.map(({line,i})=>btn('open-pattern',i,h(line.ko),'text-btn','book')).join('')}
    ${related.map(v=>M.line(v)).join('')}${usage?`<p>${h(T(usage[1],usage[2]))} · ${h(T(usage[6],usage[7]))}</p>`:''}
    <p>${T('Usage','使用情境')} · ${h(M.groupName(w.group||'base'))}</p><small>${T('Only recorded forms and usage notes are shown. A full sentence may have no single dictionary form.','只顯示已收錄的詞形及用法，整句可能沒有單一原形。')}</small>
    <div class="actions">${btn('expression',ko,T('Add notes','加筆記'),'btn outline')}${btn('dict-ask',ko,T('Ask mascot','問夥伴'),'text-btn')}</div>`)
 }
 M.on('open-pattern',i=>{M.go('patterns');M.changes['choose-pattern']({value:i})});
 M.on('dict-detail',(ko,el)=>{inDrawer=!!el?.closest('#drawer')&&M.current!=='dictionary';detail(ko)});
 M.on('dict-back',()=>inDrawer?M.actions['search-open']():M.closeDrawer());
 M.on('dict-save',ko=>{M.saveTerm(resolve(ko));detail(ko)});
 M.on('dict-ask',ko=>{const w=resolve(ko);M.closeDrawer();M.sendTerm(ko,w.example?.ko||'',w)});
 M.on('expression',(v,el)=>{
   const ko=norm(v||el?.dataset?.sentence||'').slice(0,180);
   const w=M.deckWords().find(x=>x.ko===ko)||resolve(ko)||M.lookup(ko)||{},p=personal(ko);
   const valid=M.shortTerm(ko),ex=w.example?.ko||ko;
   M.drawer(T('Expression card','用語卡'),`<form data-form="expression" class="paper-form">
     <label class="field">${T('Korean','韓文')}<textarea name="term" required maxlength="180" rows="2" lang="ko">${h(ko)}</textarea></label>
     <div class="paper-pair">${field('繁體中文','zh',w.zh,600)}${field('English','en',w.en,600)}
       ${field(T('Pronunciation','發音'),'pron',w.pron||'',180)}${field(T('Speech level','語體'),'register',w.register||'')}
       ${select('topic',T('Topic','主題'),groups(),w.group||M.contextFor(ko).group)}
       ${select('level',T('Level','程度'),C.levels.map((l,i)=>[i,L(l)]),w.level??M.band(S.profile.level))}
     </div>${field(T('Example','例句'),'example',ex,600)}
     ${field(T('Personal notes','個人筆記'),'note',p?.note,2000,true)}
     ${field(T('Collection · optional','自訂收藏冊（選填）'),'box','',50)}
     <small>${T('Leave unknown details blank. Tap the speaker on your card to hear Korean.','不確定的欄位可以留白。收藏後可按喇叭聆聽韓文。')}</small>
     <div class="actions"><button class="btn primary">${T('Save card','儲存卡片')}</button>${valid?iconBtn('speak',ko,T('Listen','播放'),'speaker'):''}</div></form>`)
 });
 M.forms.expression=d=>{
   const ko=norm(d.get('term'));if(!M.shortTerm(ko)){M.toast(T('Enter Korean text.','請填寫韓文。'));return}
   const p=P(),old=personal(ko),entry={ko,day:old?.day||S.shelf.saved[ko]||M.day(),level:+d.get('level')};
   for(const k of ['zh','en','pron','note','topic','register','example'])entry[k]=d.get(k).trim();
   if(old)Object.assign(old,entry);else p.expressions.push(entry);
   const name=d.get('box').trim();if(name){
     let box=S.shelf.boxes.find(b=>b.title===name);
     if(!box){box={title:name,words:[]};S.shelf.boxes.push(box)}
     if(!box.words.includes(ko))box.words.push(ko)
   }
   const source=resolve(ko);
   const card={...source,...entry,note:source?.note,group:entry.topic,example:source?.example?.ko===entry.example?source.example:{ko:entry.example||ko},origin:'personal'};
   const extra=S.shelf.extra.find(w=>w.ko===ko);
   if(extra?.origin==='personal')Object.assign(extra,M.safeCard(card));
   M.saveTerm(card);
   M.closeDrawer();if(['cards','favourites','dictionary'].includes(M.current))M.render();else M.floatTutor()
 };
 const filtered=()=>saved().filter(w=>(!topic||w.group===topic)&&(!collection||S.shelf.boxes.some(b=>b.title===collection&&b.words.includes(w.ko)))&&[w.ko,w.zh,w.en,w.pron,w.personal].join(' ').toLowerCase().includes(search.toLowerCase()));
 const favourites=()=>filtered().map(w=>`<article class="panel saved-slip"><div class="quiz-top"><h2 lang="ko">${h(w.ko)}</h2>${iconBtn('speak',w.ko,T('Listen','播放'),'speaker','sound-btn')}</div><small>${h(S.shelf.saved[w.ko]||'—')} · ${M.groupName(w.group)} · L${w.level} ${M.cardStatus(w).stage>=3?'★':''}</small>
   <div>${h(w.zh)} · ${h(w.en)}</div><p>${h(w.personal)}</p>${M.cardStatus(w).stage>=3?M.chip(T('Mastered','已掌握'),'mint'):''}
   <details><summary>${T('Details & example','詳細資料與例句')}</summary>${M.termDetails(w)}</details>
   <div class="actions">${btn('expression',w.ko,T('Edit','編輯'),'text-btn')}${btn('expr-master',w.ko,T('Mastered','已掌握'),'text-btn','star')}${btn('expr-remove',w.ko,T('Remove','移除'),'text-btn')}</div></article>`).join('')||`<p>${T('No matching expressions. Save a word or add a card.','目前沒有相符的用語，試試收藏單字或新增卡片。')}</p>`;
 M.route('favourites',()=>page(T('Favourite expressions','收藏用語'),T('Shared with My Vocabulary and your flashcard collections.','與我的詞彙及單字卡收藏冊同步。'),`<div class="actions">${btn('expression','',T('New expression','新增用語'),'btn primary','heart')}${btn('expr-review','',T('Study these cards','複習這些卡'),'btn outline','cards')}${link('dictionary','Dictionary','字典') }${books()}</div>
   <form class="panel paper-form" data-form="expr-find">${field(T('Search words & notes','搜尋詞語或筆記'),'query',search,180)}
    <div class="paper-pair">${select('topic',T('Topic','主題'),[['',T('All','全部')],...groups()],topic)}${select('box',T('Collection','收藏冊'),[['',T('All','全部')],...S.shelf.boxes.map(b=>[b.title,b.title])],collection)}</div>
    <button class="btn outline">${T('Filter','篩選')}</button></form><div class="saved-grid">${favourites()}</div>`));
 M.forms['expr-find']=d=>{topic=d.get('topic');search=d.get('query').trim();collection=d.get('box');M.render()};
 M.on('expr-review',()=>{const a=filtered();if(a.length)M.studySaved(a.map(w=>w.ko));else M.toast(T('No cards in this set.','沒有符合條件的卡片。'))});
 M.on('expr-master',ko=>{M.markMastered(ko);M.render()});
 M.on('expr-remove',ko=>M.drawer(T('Remove from My Vocabulary?','從我的詞彙移除？'),`<p>${h(ko)} · ${T('Removes the favourite, notes and collection links. Review progress stays.','會移除收藏、筆記和收藏冊連結，保留複習進度。')}</p>${btn('expr-confirm',ko,T('Remove','移除'),'btn primary')}`));
 M.removeExpression=ko=>{
   delete S.shelf.saved[ko];S.saved=S.saved.filter(k=>k!==ko);P().expressions=P().expressions.filter(e=>e.ko!==ko);
   for(const b of S.shelf.boxes)b.words=b.words.filter(x=>x!==ko)
 };
 M.on('expr-confirm',ko=>{M.removeExpression(ko);M.closeDrawer();M.render()});

 const types=[['Vocabulary','詞彙'],['Grammar','文法'],['Expressions','用語'],['Examples','例句'],['Observations','心得'],['Diary','日記'],['Summary','摘要']];
 const categories=()=>[...types.map(([k,v])=>[k,T(k,v)]),...P().categories.map(v=>[v,v])];
 const bookOptions=()=>[['',T('Everyday notes','日常筆記')],...P().books.map(v=>[v,v])];
 let filter='',book='*',category='',editing='',helping=false;
 function noteList(){
   const a=P().notes.filter(n=>(book==='*'||n.book===book)&&(!category||n.category===category)&&Object.values(n).join(' ').toLowerCase().includes(filter.toLowerCase()));
   return a.map(n=>`<article class="panel note-paper"><small>${n.day} · ${h(n.book||T('Everyday notes','日常筆記'))} · ${h(categories().find(([k])=>k===n.category)?.[1])}</small>
     <h2>${h(n.title)}</h2><p lang="ko">${h(n.ko)}</p><p>${h(n.zh)}</p><p>${h(n.en)}</p><small>${h(n.topic)} · ${h(n.tags)}</small>
     <div class="actions">${btn('edit-note',n.id,T('Edit','編輯'),'text-btn')}${btn('expression',n.ko.slice(0,180),T('Make a card','製作卡片'),'text-btn')}${btn('delete-note',n.id,T('Delete','刪除'),'text-btn')}</div></article>`).join('')||`<p>${T('No notes here yet.','這裡還沒有筆記。')}</p>`
 }
 M.route('journal',()=>page(T('My notebooks','我的筆記本'),T('Keep Korean examples, explanations and study reflections together.','把韓文例句、解釋和學習心得整理在一起。'),`<section class="panel note-paper"><div class="parcel-top"><div class="actions">${btn('edit-note','',T('Write a note','寫筆記'),'btn primary','book')}${btn('new-label','books',T('New notebook','新增筆記本'),'btn outline')}${btn('new-label','categories',T('New category','新增分類'),'btn outline')}</div>${art('duck','read')}</div>
    <form class="paper-form" data-form="find-notes">${field(T('Search notes, tags or topics','搜尋筆記、標籤或主題'),'filter',filter,180)}<div class="paper-pair">${select('book',T('Notebook','筆記本'),[['*',T('All books','所有筆記本')],...bookOptions()],book)}${select('category',T('Category','分類'),[['',T('All','全部')],...categories()],category)}</div><button class="btn outline">${T('Search','搜尋')}</button></form></section>
    <div class="actions">${words()}${link('notebook','Corrections','複習庫')}${link('post','Diary','日記')}</div>${noteList()}`));
 M.forms['find-notes']=d=>{filter=d.get('filter');book=d.get('book');category=d.get('category');M.render()};
 M.on('new-label',key=>{
   M.drawer(key==='books'?T('New notebook','新增筆記本'):T('New category','新增分類'),`<form data-form="label-add" class="paper-form"><input type="hidden" name="kind" value="${key}">${field(T('Name','名稱'),'label','',50)}<button class="btn primary">${T('Create','建立')}</button></form>`)
 });
 M.forms['label-add']=d=>{
   const v=d.get('label').trim(),k=d.get('kind');if(!v||v==='*'||!['books','categories'].includes(k))return;
   if(!P()[k].includes(v)&&!(k==='categories'&&types.some(a=>a.includes(v))))P()[k].push(v);
   if(k==='books')book=v;else category=categories().find(([key,value])=>[key,value].includes(v))?.[0]||'';
   M.closeDrawer();M.render()
 };
 M.on('edit-note',id=>{
   const n=P().notes.find(v=>v.id===id)||{};editing=id;
   M.drawer(T('Notebook page','筆記頁'),`<form class="paper-form" data-form="note-edit">
     <div class="paper-pair">${select('book',T('Notebook','筆記本'),bookOptions(),n.book??book)}${select('category',T('Category','分類'),categories(),n.category||category)}</div>
     ${field(T('Title','標題'),'title',n.title,120)}${field(T('Korean','韓文'),'ko',n.ko,6000,true)}
     <div class="paper-pair">${field('繁體中文','zh',n.zh,2000,true)}${field('English','en',n.en,2000,true)}${field(T('Topic','主題'),'topic',n.topic,100)}${field(T('Tags','標籤'),'tags',n.tags,250)}</div>
     <details><summary>${T('Writing help','寫作小幫手')}</summary><p>${M.aiReady?T('Live options send only your Korean text to your configured tutor. Suggestions never replace your writing.','即時功能只送出韓文內容，不會更改原文。'):T('Offline · built-in patterns. Live AI needs a configured local server.','離線 · 內建句型。即時 AI 需要設定本機伺服器。')}</p>
      <div class="actions">${btn('note-help','offline',T('Check offline','離線檢查'),'btn outline')}${M.aiReady?['Grammar','Naturalness','Explain','Examples'].map((k,i)=>btn('note-help',k,T(k,['文法','自然度','解釋','例句'][i]),'btn outline')).join(''):''}</div>
      <div id="note-suggestions" role="status"></div></details>
      <button type="submit" class="btn primary">${T('Save note','儲存筆記')}</button></form>`)
 });
 M.on('note-help',async (k,b)=>{
   const text=b.form.elements.ko.value.trim(),box=b.form.querySelector('#note-suggestions');
   if(helping)return;
   if(!text||text.length>(k==='offline'?2000:700)){box.textContent=T('Choose a short Korean passage.','請輸入一小段韓文。');return}
   helping=true;box.textContent='…';
   try{
     if(k==='offline'){
       const result=M.correct(text,{speech:'polite'},true),w=resolve(text);
       box.textContent=result.notes.map(n=>n.corrected+' · '+T(n.reason,n.zhReason)).join('\n')||(w?w.zh+' · '+w.en+' · '+(w.example?.ko||''):T('No matching rule. This does not verify the sentence.','沒有符合的規則，尚無法確認句子是否正確。'))
     }else{
       const response=await M.askServer({task:'question',friend:'duck',question:({Grammar:'Check the grammar and give a correction with reasons. ',Naturalness:'Suggest a natural rewrite and explain register. ',Explain:'Explain this expression in context. ',Examples:'Give two additional Korean examples with translations. '})[k]+text,level:M.band(S.profile.level)});
       box.textContent=response.text+'\n'+response.more
     }
   }catch{box.textContent=T('Tutor unavailable. Your text is unchanged.','即時導師暫時無法使用，原文已保留。')}finally{helping=false}
 });
 M.forms['note-edit']=d=>{
   const n={...Object.fromEntries(d),day:M.day(),id:editing||M.uid()};
   if(![n.title,n.ko,n.zh,n.en].some(v=>v.trim())){M.toast(T('Write something first.','先寫點內容吧。'));return}
   const p=P();p.notes=[n,...p.notes.filter(v=>v.id!==n.id)];book=n.book;category=filter='';M.closeDrawer();M.render()
 };
 M.on('delete-note',id=>M.drawer(T('Delete this note?','刪除此筆記？'),btn('delete-confirm',id,T('Delete','刪除'),'btn primary')+btn('close','',T('Cancel','取消'),'btn outline')));
 M.on('delete-confirm',id=>{P().notes=P().notes.filter(n=>n.id!==id);M.closeDrawer();M.render()});
})();

document.addEventListener('keydown',e=>{
 if(e.target.matches('.keep-chat')&&[' ','Enter'].includes(e.key)){e.preventDefault();e.target.click()}
});
