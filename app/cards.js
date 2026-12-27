(()=>{
 const M=ML,{C,S,T,h,L,btn,art,iconBtn}=M;
 const chapter=id=>C.chapters.find(c=>c.id===id);
 M.groupName=k=>T(...M.groups[k]);
 const built=M.deckRows.map(([group,l,ko,zh,en,pron,lemma,pos,k,z,e,register,n,nz,similar])=>({ko,zh,en,pron,lemma,pos,group,level:+l,example:{ko:k,en:e,zh:z},register,note:{en:n,zh:nz},similar}));
 for(const w of C.words){
   const ch=w.card.split('-')[0];
   built.push({...w,group:M.groupOf(ch),level:M.band(chapter(ch)?.level),lemma:w.ko,pos:({h:'honorific noun',v:'verb',c:'counter',d:'adverb',hverb:'humble verb'})[w.pos]||'noun',register:({h:'honorific',t:'casual',hverb:'formal'})[w.pos]||'neutral'})
 }
 const shelf=()=>S.shelf;
 const builtKeys=new Set(built.map(w=>w.ko));
 M.deckWords=()=>built.concat(shelf().extra.filter(w=>!builtKeys.has(w.ko)));
 M.savedWord=w=>!!shelf().saved[w.ko]||S.saved.includes(w.ko);
 M.saveTerm=w=>{
   if(!w||!M.shortTerm(w.ko))return;
   const known=M.deckWords().find(a=>a.ko===w.ko);
   if(!known){w=M.safeCard(w);if(!w)return;shelf().extra.push(w)}else w=known;
   shelf().saved[w.ko] ||= M.day();
   if(!w.card&&!shelf().track[w.ko])shelf().track[w.ko]={due:M.day(),stage:0};
   if(w.card&&!S.saved.includes(w.ko)){S.saved.push(w.ko);S.review[w.card]||=M.day()}
   M.savedNotice(T('Saved in My Vocabulary','已存到我的詞彙'))
 };
 const status=M.cardStatus=w=>w.card?{stage:S.retention[w.card]??(S.review[w.card]?0:undefined),due:S.review[w.card]}:shelf().track[w.ko]||{};
 const mark=M.rateStudyWord=(w,stage)=>{
   const old=status(w),date=new Date();M.wordEvent(w.ko,stage>0,old.stage);
   if(stage)date.setDate(date.getDate()+S.intervals[stage-1]);
   const due=M.day(date);
   if(w.card){S.retention[w.card]=stage;S.review[w.card]=due;if(stage)S.world.recalls[w.card]=M.day()}
   else shelf().track[w.ko]={stage,due,day:M.day()};
   if(!stage){M.noteMiss(w.ko);M.saveTerm(w)}M.recordBadges();M.save()
 };
 const registers={casual:'非正式',polite:'禮貌語',formal:'正式',neutral:'中性',honorific:'敬語'};
 const fields={noun:'名詞',verb:'動詞',adjective:'形容詞',adverb:'副詞',phrase:'短語',particle:'助詞',ending:'語尾',interjection:'感嘆詞',counter:'量詞'};
 const label=(v,map)=>h(T(v,Object.hasOwn(map,v)?map[v]:v));
 M.termDetails=w=>`<div class="word-slip"><div class="term-meaning"><strong>${h(w.zh)}</strong> · ${h(w.en)}${w.origin==='AI'?' · AI':''}</div>
 <div class="slip-facts">${[[T('Pronunciation','發音'),h(w.pron)],[T('Dictionary form','原形'),h(w.lemma)],[T('Part of speech','詞性'),label(w.pos,fields)],[T('Register','語體'),label(w.register,registers)]].filter(x=>x[1]).map(([t,v])=>`<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>
 ${w.example?.ko?`<div class="slip-example">${M.line(w.example,{translation:false})}<p>${h(w.example.zh)}</p><p>${h(w.example.en)}</p></div>`:''}
 <p>${h(w.grammar||'')} ${h(L(w.note))}</p>${w.similar?`<small>${T('Related','相關用語')} · ${h(w.similar)}</small>`:''}
 ${w.mistake?`<p>${h(w.mistake)}</p>`:''}${w.nuance?`<p>${h(w.nuance)}</p>`:''}</div>`;
 let level=null,topic='all',filter='learn',query='',pos=0,back=false,order=null,active=null;
 let resume=shelf().deck;
 if(resume){
   ({level,topic,filter,query,pos,back,order}=resume);
   if(filter.startsWith('box')&&!shelf().boxes[+filter.slice(3)])filter='learn'
 }
 let subset=resume?.subset||null;
 M.studySaved=keys=>{resume=null;level=0;topic='all';filter='saved';query='';pos=0;back=false;order=null;subset=keys;M.go('cards')};
 M.markMastered=ko=>{const w=M.deckWords().find(w=>w.ko===ko);if(w)mark(w,5)};
 const reset=()=>{subset=null;resume=null;pos=0;back=false;order=null;M.render()};
 const matches=w=>{
   const {stage,due}=status(w);
   return (!level||w.level===level)&&(topic==='all'||w.group===topic)&&
    (!query||[w.ko,w.lemma,w.en,w.zh,w.similar,w.pron].join(' ').toLowerCase().includes(query.toLowerCase()))&&
    (filter==='all'||filter==='learn'&&(!due||due<=M.day())||filter==='saved'&&M.savedWord(w)||filter==='hard'&&stage===0&&(w.card?S.retention[w.card]===0:!!status(w).day)||filter==='mastered'&&stage>=3||filter==='due'&&due&&due<=M.day()||filter.startsWith('box')&&shelf().boxes[+filter.slice(3)]?.words.includes(w.ko))
 };
 function list(){
   const all=M.deckWords().filter(matches).filter(w=>!subset||subset.includes(w.ko));
   if(order){
     const rank=new Map(order.map((ko,i)=>[ko,i]));
     all.sort((a,b)=>(rank.get(a.ko)??rank.size)-(rank.get(b.ko)??rank.size))
   }else if(['learn','due','hard'].includes(filter)){
     const weight=w=>status(w).stage===0?shelf().misses[w.ko]||0:0;
     all.sort((a,b)=>Number(!!status(b).due)-Number(!!status(a).due)||weight(b)-weight(a)||(status(a).due||'').localeCompare(status(b).due||''))
   }
   return all
 }
 const sel=(id,title,value,entries)=>`<label class="field">${title}<select data-change="cards-${id}">${entries.map(([key,label])=>`<option value="${key}" ${value==key?'selected':''}>${h(label)}</option>`).join('')}</select></label>`;
 const levels=()=>[[0,T('All levels','全部程度')],...C.levels.slice(1,6).map((v,i)=>[i+1,L(v)])];
 function study(){
   const stack=list();if(pos>=stack.length||pos<0)pos=0;
   if(resume){
     const i=stack.findIndex(w=>w.ko===resume.term);
     if(i>=0)pos=i;else back=false;
     resume=null
   }
   shelf().deck={subset,level,topic,filter,query,pos,back,order,term:stack[pos]?.ko||''};
   const w=active=stack[pos],buttons=`<div class="actions center">${btn('card-step','-1',T('Previous','上一張'),'btn outline') }${btn('card-flip','',back?T('Front','正面'):T('Flip','翻面'),'btn primary','cards')}${btn('card-step','1',T('Next','下一張'),'btn outline')}</div>`;
   const {stage,due}=w?status(w):{};
   return `<div class="study-count">${stack.length?(pos+1)+' / '+stack.length:T('No more cards here','這一組看完了')} · ${M.deckWords().length} ${T('in library','個詞條')} ${btn('card-shuffle','',T('Shuffle','洗牌'),'text-btn')}</div>
   ${w?`<article class="study-card ${back?'back':''}"><div class="study-count"><span>${M.groupName(w.group)} · ${L(C.levels[w.level])}</span>${iconBtn('speak',w.ko,T('Play word','播放單字'),'speaker','sound-btn')}</div>
   <button class="term-front" data-act="card-flip">${back?'':art('stone','read')}<strong lang="ko">${h(w.ko)}</strong>${back?'':`<small>${T('Tap to flip or swipe to move','輕觸翻面，左右滑動換卡')}</small>`}</button>
   ${back?M.termDetails(w):''}
   <div class="actions center">${btn('card-save','',M.savedWord(w)?T('Saved ✓','已收藏 ✓'):T('Save to My Vocabulary','存到我的詞彙'),'text-btn','heart') }${btn('card-box','',T('Collections','收藏冊'),'text-btn','book')}${btn('card-ask','',T('Ask my mascot','問問夥伴'),'text-btn')}</div>
   ${due?`<small>${stage>=3?T('Mastered','已掌握'):T('Step ','階段 ')+stage} · ${T('Review','複習')} ${due}</small>`:''}
   ${shelf().saved[w.ko]?`<small> · ${T('Saved','收藏於')} ${shelf().saved[w.ko]}</small>`:''}</article>
   ${buttons}
   ${back?`<div class="actions center">${[['hard',T('Difficult','還不熟')],['recall',T('Remembered','記得')],['master',T('Mastered','已掌握')]].map(([v,t])=>btn('card-grade',v,t,'btn outline')).join('')}</div>`:''}`:`<div class="panel">${art('stone','wave','round-face')}<p>${T('Try all words or change a filter. Scheduled words return on their review date.','試試所有單字或更換條件，排程中的單字到期會再出現。')}</p>${btn('card-all','',T('Browse all words','瀏覽全部'),'btn outline')}</div>`}`
 }
 M.route('cards',()=>{
  if(level===null)level=M.band(S.profile.level);
  const filters=[['learn',T('New & due','新詞與到期')],['all',T('All words','所有單字')],['saved',T('My Vocabulary','我的詞彙')],['hard',T('Difficult','還不熟')],['mastered',T('Mastered','已掌握')],['due',T('Due now','待複習')],...shelf().boxes.map((b,i)=>['box'+i,b.title])];
  return `<main id="main" class="shell narrow">${M.backbar()}${M.pageHead(T('A little Korean','韓語單字卡'),T('Pick a level, then a topic. Review at your own pace.','先選程度，再選主題，依自己的步調複習。'),'cards','mint')}
   <div class="card-filters">${sel('level',T('1 · Level','1 · 程度'),level,levels())}${sel('topic',T('2 · Topic','2 · 主題'),topic,[['all',T('All topics','全部主題')],...Object.keys(M.groups).map(k=>[k,M.groupName(k)])])}
   ${sel('filter',T('Card set','篩選'),filter,filters)}<form data-form="find-term"><label class="field">${T('Search library','搜尋詞庫')}<span><input type="search" name="term" value="${h(query)}">${iconBtn('find-button','',T('Search','搜尋'),'book')}</span></label></form></div>
   ${subset?btn('card-all','',T('Filtered review · return to all','篩選複習 · 返回全部'),'text-btn'):''}<div class="sheet-deck">${study()}</div><div class="actions">${btn('go','favourites',T('Favourite expressions','收藏用語'),'btn outline','heart')}${active?btn('expression',active.ko,T('Edit notes','編輯筆記'),'text-btn'):''}</div><div class="actions center">${btn('intervals','',T('Review spacing','複習間隔'),'text-btn','clock')}${btn('go','lexicon',T('Word library','詞彙庫'),'text-btn','cards')}${S.lang&&M.aiReady?btn('grow-deck','',T('Generate another card with AI','用 AI 新增單字卡'),'btn outline'):T('Built-in cards · AI offline','內建單字卡 · AI 離線')}</div></main>`
 });
 M.on('find-button',(_,b)=>b.form.requestSubmit());
 M.forms['find-term']=d=>{query=d.get('term').trim();level=0;topic='all';filter='all';reset()};
 M.on('deck-topic',v=>{subset=null;resume=null;level=M.band(S.profile.level);topic=v;filter='learn';query='';pos=0;back=false;order=null;M.go('cards')});
 M.changes['cards-level']=el=>{level=+el.value;topic='all';query='';reset()};
 M.changes['cards-topic']=el=>{topic=el.value;query='';reset()};
 M.changes['cards-filter']=el=>{filter=el.value;query='';if(filter!=='learn'){topic='all';level=0}reset()};
 M.on('look-term',v=>M.lookupPopup(v,''));
 M.on('cards-due',()=>{subset=null;resume=null;filter='due';level=0;topic='all';query='';pos=0;back=false;order=null;M.go('cards')});
 M.on('card-all',()=>{filter='all';query='';topic='all';level=0;reset()});
 M.on('card-shuffle',()=>{order=M.shuffle(list().map(w=>w.ko));pos=0;back=false;M.render()});
 M.on('card-flip',()=>{back=!back;M.render()});
 M.on('card-step',v=>{pos=(pos+Number(v)+list().length)%Math.max(1,list().length);back=false;M.render()});
 M.on('card-save',()=>{const w=active;M.saveTerm(w);pos=Math.max(0,list().findIndex(v=>v.ko===w.ko));M.render()});
 M.on('card-ask',()=>M.sendTerm(active.ko,active.example.ko,active));
 M.on('card-grade',v=>{
   if(!back||!active)return;
   const old=status(active),stage=v==='hard'?0:v==='master'?5:old.due>M.day()?old.stage:Math.min(5,(old.stage||0)+1);
   if(v!=='recall'||!old.stage||!old.due||old.due<=M.day())mark(active,stage);const after=list();
   if(!stage&&after.length>1&&after.some(v=>v.ko===active.ko)){
     const rest=after.filter(w=>w.ko!==active.ko);
     if(pos>=rest.length)pos=0;
     const gap=Math.max(2,7-Math.min(5,shelf().misses[active.ko]||0));
     rest.splice(Math.min(rest.length,pos+gap),0,active);order=rest.map(w=>w.ko)
   }
   else if(after[pos]?.ko===active.ko)pos++;
   back=false;M.render()
 });
 M.on('card-box',()=>M.drawer(T('My collections','我的收藏冊'),`<h3>${h(active.ko)}</h3><div class="actions">${shelf().boxes.map((b,i)=>btn('box-toggle',i,h(b.title)+(b.words.includes(active.ko)?' ✓':''),'btn outline')).join('')}</div><form data-form="make-box"><label class="field">${T('New collection','新增收藏冊')}<input required name="box" maxlength="50"></label><button class="btn primary">${T('Create & add','建立並加入')}</button></form>`));
 M.on('box-toggle',v=>{const b=shelf().boxes[+v];if(b.words.includes(active.ko))b.words=b.words.filter(k=>k!==active.ko);else{b.words.push(active.ko);M.saveTerm(active)}M.closeDrawer();M.render()});
 M.forms['make-box']=d=>{const title=d.get('box').trim();if(!title)return;
   let i=shelf().boxes.findIndex(b=>b.title===title);if(i<0)i=shelf().boxes.push({title,words:[]})-1;
   if(!shelf().boxes[i].words.includes(active.ko))M.actions['box-toggle'](String(i));else M.closeDrawer()
 };
 M.on('grow-deck',async(_,el)=>{
   el.disabled=true;
   try{
     const group=topic==='all'?'daily':topic,l=level||M.band(S.profile.level);
     const data=await M.askServer({task:'card',group,level:l,exclude:M.deckWords().filter(w=>w.group===group&&w.level===l).map(w=>w.ko).slice(-32)});
     const w=M.safeCard(data.card);if(!w||!w.en||!w.zh||!w.example.ko||M.deckWords().some(v=>v.ko===w.ko))throw Error();
     M.saveTerm({...w,origin:'AI'});if(M.current==='cards'){filter='saved';topic='all';level=0;query=w.ko;reset()}
   }catch{M.toast(T('No distinct verified card returned. Your deck is unchanged.','未取得通過檢查的新卡，詞庫保持不變。'))}finally{el.disabled=false}
 });
 let touch;
 document.addEventListener('touchstart',e=>{touch=e.target.closest('.study-card')?e.touches[0]:null},{passive:true});
 document.addEventListener('touchend',e=>{const end=e.changedTouches[0];if(touch&&Math.abs(end.clientX-touch.clientX)>Math.max(54,Math.abs(end.clientY-touch.clientY)*1.5))M.actions['card-step'](end.clientX<touch.clientX?'1':'-1');touch=null},{passive:true})
})();
