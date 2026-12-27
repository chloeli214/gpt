(()=>{
 const M=ML,{C,S,h,T,L,btn,art}=M;
 const corpus=[...C.lessons.flatMap(l=>l.lines),...M.deckWords().map(x=>x.example),...Object.values(C.patterns).map(x=>x.example),...M.topics.map(([, , ,ko,en,zh])=>({ko,en,zh}))];
 const entries=`먹었어요|머거써요|먹다|verb|吃了|ate|먹다 (to eat) · 먹 + 었 + 어요 · past tense, polite ending|먹다（吃）· 먹 + 었 + 어요 · 過去式、禮貌語尾|polite|아침을 먹었어요.|I ate breakfast.|我吃了早餐。|먹어요 · 먹었어
먹다|먹따|먹다|verb|吃|eat|The stem 먹- takes 어요.|詞幹 먹- 接 어요。|neutral|같이 밥 먹어요.|Let’s eat together.|一起吃飯吧。|먹어요 · 먹었어요
설레다|설레다|설레다|verb|心動、期待得心跳加快|to feel excited with anticipation|설레 + 어요 contracts to 설레요. Use 설레다 as the dictionary spelling.|설레 + 어요 縮成 설레요。原形寫作 설레다。|neutral|내일 여행을 가서 설레요.|I’m excited about tomorrow’s trip.|想到明天要旅行就好期待。|기대되다 · 두근거리다
보고 싶어|보고 시퍼|보다|phrase|想見你、想念你|I miss you or want to see you|보 + 고 싶어 expresses a desire to see someone. The subject and object can be omitted.|보 + 고 싶어 表示想見對方，主詞和受詞可省略。|casual|나도 네가 보고 싶어.|I miss you too.|我也想你。|보고 싶어요 · 그리워
그리워|그리워|그립다|adjective|想念、懷念|I miss or long for|그립다 loses ㅂ before 어 and becomes 그리워. It can evoke a place or time as well as a person.|그립다 遇 어 時去掉 ㅂ，變成 그리워，可懷念人、地方或時光。|casual|그때가 그리워.|I miss those days.|我懷念那段時光。|그리워요 · 보고 싶어
괜찮아|괜차나|괜찮다|adjective|沒關係、還好嗎|it’s okay or are you okay?|With friends, rising intonation can turn reassurance into a question.|對朋友說時，語調上揚可從安慰變成詢問。|casual|난 괜찮아.|I’m fine.|我沒事。|괜찮아요
괜찮아요|괜차나요|괜찮다|adjective|沒關係、您還好嗎|it’s okay or are you okay?|The polite 요 makes this a safer choice with new acquaintances.|加上禮貌語尾 요，適合初次見面的人。|polite|지금 괜찮아요?|Is now a good time?|現在方便嗎？|괜찮아
ㄱㅊ|괜차나|괜찮다|abbreviation|還好、沒關係|okay, fine|Initials of 괜찮-. Read it as a full word when speaking. Short replies may sound dismissive.|取自 괜찮- 的首輔音，口頭用完整說法。短回覆可能顯得冷淡。|casual|늦어도 돼? 응 ㄱㅊ|Can I be late? Yeah, that’s fine.|可以晚點到嗎？嗯，沒關係。|괜찮아 · 괜찮아요
반말|반말|반말|noun|半語|non-polite speech|With an older acquaintance, start politely. Wait for mutual agreement, even if they speak casually to you.|對較年長的人先用敬語。即使對方用半語，也要先取得共識。|neutral|우리 말 놓을까요?|Shall we switch to casual speech?|我們要不要說半語？|존댓말
만날 생각에 설레요|만날 생가게 설레요|설레다|phrase|很期待見面|I’m excited to see you|만나다 + ㄹ 생각에 sets up what is causing the excitement. This can sound warm or romantic.|만나다 + ㄹ 생각에 表示心動的原因，語氣溫暖，也可能有曖昧感。|polite|내일 만날 생각에 설레요.|I’m excited to see you tomorrow.|想到明天見面就很期待。|만날 생각에 설레 · 내일 뵙기를 기대합니다
에서|에서|에서|particle|在、從|at, in or from|Use 에서 for the scene of an action or a point of departure. 에 marks a destination or the location of existence.|에서 指動作地點或起點。에 標示目的地或存在位置。|neutral|학교에서 공부해요.|I study at school.|我在學校讀書。|학교에 가요 · 학교에 있어요
에|에|에|particle|往、在、於|to, at or on|A destination with 가다, a location with 있다, or a time. For the site of an activity, try 에서.|與 가다 表目的地，與 있다 表位置，也可標示時間。動作地點通常用 에서。|neutral|학교에 가요.|I go to school.|我去學校。|학교에서 공부해요`.split('\n').map(x=>x.split('|'));
 M.corpus=corpus.concat(entries.map(x=>({ko:x[9],en:x[10],zh:x[11]})));
 const particle={에서:['action location or origin','動作地點或起點'],으로:['direction or means','方向或方式'],까지:['until','直到'],부터:['from','從'],에:['location, time or destination','位置、時間或目的地'],은:['topic','主題'],는:['topic','主題'],이:['subject','主詞'],가:['subject','主詞'],을:['object','受詞'],를:['object','受詞'],도:['also','也'],만:['only','只有'],하고:['and, with','和、跟']};
 M.contextFor=(word,sentence='',w)=>{
  const route=(M.current||'').split('/')[1],l=C.lessons.find(x=>x.id===route),ch=C.chapters.find(x=>x.id===(l?.chapter||route));
  const group=w?.group||M.groupOf(ch?.id);
  return {word,sentence,topic:l?L(l.title):ch?L(ch.title):M.groupName(group),group,level:M.band(w?.level||ch?.level||S.profile.level)}
 };
 M.lookup=(word,context=M.contextFor(word))=>{
   const all=M.deckWords(),row=entries.find(x=>x[0]===word)||M.formsRows.find(x=>x[0]===word);
   if(row){
    const [ko,pron,lemma,pos,zh,en,a,b,register,x,y,z,similar]=row;
    const example=x?{ko:x,en:y,zh:z}:M.corpus.find(t=>t.ko===context.sentence&&t.ko.includes(ko))||M.corpus.find(t=>t.ko!==word&&t.ko.includes(word))||{ko:context.sentence||word};
    return {ko,pron,lemma,pos,zh,en,note:{en:a,zh:b},register,example,similar:similar||lemma,level:context.level,group:context.group}
   }
   const exact=all.find(w=>w.ko===word);if(exact)return exact;
   for(const [end,note] of Object.entries(particle))if(word.endsWith(end)){
     const stem=word.slice(0,-end.length),w=all.find(x=>x.ko===stem&&/noun|counter/.test(x.pos));if(!w)continue;
     return {...w,card:null,ko:word,pron:'',grammar:T('Possible split','可能的切分')+' · '+stem+' + '+end+' ('+T(...note)+') · '+T('Meaning shown for the base noun.','詞義為名詞本身。')}
   }
   const line=M.corpus.find(t=>t.ko===word);
   if(line)return {ko:word,zh:line.zh,en:line.en,example:line,pron:line.pron,pos:'phrase',group:context.group,level:context.level,note:{en:'Translation of the full line.',zh:'整句翻譯。'}};
   return null
 };
 let selected;
 M.lookupPopup=(word,sentence)=>{
   const context=M.contextFor(word,sentence),w=M.lookup(word,context);
   selected={context,w};
   M.drawer(h(word),`<div class="word-pop">${art('stone','think')}${M.iconBtn('speak',word,T('Play','播放'),'speaker','sound-btn')}</div>
    ${w?M.termDetails(w):`<p>${T('I can’t identify this form reliably offline. Check the whole sentence or ask a tutor.','離線詞庫無法確定這個詞形。請查看整句或詢問夥伴。')}</p>`}
    ${sentence?`<p class="context" lang="ko">${h(sentence)}</p>`:''}<div class="actions">
    ${btn('slip-save','',w&&M.savedWord(w)?T('Saved ✓','已收藏 ✓'):T('Save to My Vocabulary','存到我的詞彙'),'btn primary','heart')}
    ${sentence&&sentence!==word?btn('expression',sentence,T('Save whole line','收藏整句'),'btn outline','heart'):''}${btn('slip-ask','word',T('Ask my mascot','問問夥伴'),'btn outline') }${sentence&&sentence!==word?btn('slip-ask','line',T('Explain whole sentence','解說整句'),'text-btn'):''}</div>`)
 };
 M.on('slip-save',()=>{const {word,sentence,level,group}=selected.context;
   M.saveTerm(selected.w||{ko:word,group,level,en:'Meaning unverified',zh:'詞義待確認',origin:'unknown',example:{ko:sentence},note:{en:'Saved for further study. The offline dictionary does not recognise this form.',zh:'已收藏待查，離線詞庫無法確定詞形。'}});M.closeDrawer()});
 M.on('slip-ask',v=>{const {context:c}=selected;M.closeDrawer();M.sendTerm(v==='line'?c.sentence:c.word,c.sentence)});
 M.on('inline-term',(_,el)=>M.lookupPopup(el.textContent,el.dataset.sentence));
 M.on('peek-words',(_,el)=>{document.body.classList.toggle('peek');el.setAttribute('aria-pressed',document.body.classList.contains('peek'))});
 const choices='.choice-btn,.word-tile,.match-word,.part,[data-act=word],[data-act=chat-reply],[data-act=order],[data-act=run-grade]';
 const tokens=/[가-힣ㄱ-ㅎㅏ-ㅣ]+/g;
 M.readAlong=(root,route)=>{
  if(!['studyroom','wordlens','retrylab','sixroom','sixchat','textschool','tales','shadowlab','messages','briize','trail','levels','lesson','review','cards','reading-work','notebook','revision','checkpoint','match','quiz','post','chat','guided','grammar','lexicon','reading','real','sound','studio','workshop'].includes(route)&&M.current!=='place/post')return;
  const main=root.querySelector('main');if(!main)return;
  if([...main.querySelectorAll(choices)].some(x=>x.textContent.match(tokens)))main.querySelector('.backbar')?.insertAdjacentHTML('beforeend',`<button class="select-chip" aria-pressed="${document.body.classList.contains('peek')}" data-act="peek-words">${T('Look up answer words','查詢選項詞語')}</button>`);
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode()){
    const t=walker.currentNode,p=t.parentElement;
    if(!t.data.match(tokens)||p.closest('input,textarea,select,script,style,.coach-pal,.pron,summary,.page-title,.backbar,.speaker-dot,.word-pop,.term-front,.station-number,button:not(:is('+choices+'))')||M.friends.some(f=>t.data.trim()===f.en))continue;
    nodes.push(t)
  }
  for(const t of nodes){
    const frag=document.createDocumentFragment(),parent=t.parentElement,choice=parent.closest(choices);
    const sentence=t.data.trim().slice(0,800);
    let start=0;
    for(const match of t.data.matchAll(tokens)){
      const text=match[0],el=document.createElement(choice?'span':'button');
      frag.append(t.data.slice(start,match.index));el.lang='ko';el.className='term-link';el.textContent=text;el.dataset.sentence=sentence;
      if(!choice){el.type='button';el.dataset.act='inline-term'}
      frag.append(el);start=match.index+text.length
    }
    frag.append(t.data.slice(start));t.replaceWith(frag)
  }
 };
 document.addEventListener('click',e=>{
  if(!document.body.classList.contains('peek'))return;
  const span=e.target.closest('span.term-link')||e.target.closest(choices)?.querySelector('span.term-link');if(!span)return;
  e.preventDefault();e.stopImmediatePropagation();M.lookupPopup(span.textContent,span.dataset.sentence)
 },true)
})();
