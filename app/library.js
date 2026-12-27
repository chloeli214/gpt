(function(){
  'use strict';
  const M=ML,{C,S,h,T,L,bi,icon,btn,art}=M;
  const page=body=>`<main id="main" class="shell narrow">${M.backbar(T('Little Train','小火車'),'trail')}${body}</main>`;
  const tools=[
    ['dictionary','book','Dictionary','搜尋字典','sky'],['favourites','heart','Favourite expressions','收藏用語','pink'],['journal','book','Notebooks','筆記本','butter'],
    ['cards','cards','A little Korean','韓語單字卡','peach'],['lexicon','cards','Word library','詞彙庫','mint'],['real','cup','Real Korean','韓國人真的會這樣說','pink'],['grammar','book','Grammar lab','文法教室','sky'],['reading','castle','Reading room','閱讀室','lilac'],['sound','sound','Pronunciation','發音練習','butter'],['studio','music','K-pop & drama','韓流影劇','peach']
  ];
  M.toolsNav=(keys=tools.map(x=>x[0]))=>`<div class="study-links">${tools.filter(([k])=>keys.includes(k)).map(([k,ic,en,zh,tint])=>`<button class="tint-${tint}" data-act="go" data-v="${k}">${icon(ic)}<span>${T(en,zh)}</span></button>`).join('')}</div>`;
  M.route('levels',()=>page(`${M.pageHead(T('Little Train','小火車'),T('Choose a level or test out of a chapter with a 70% score.','選擇程度，或在章節測驗取得七成分數直接過關。'),'train','sky')}
    ${M.toolsNav()}<div class="trail-intro"><b>${T('Your suggested stop','建議起點')} · ${L(M.recommendedChapter().title)}</b>${btn('go','ticket',T('Daily plan','每日計劃'),'text-btn','ticket')}</div>
    ${C.levels.map((level,i)=>`<section class="level-block"><div class="level-bar"><span>${T('Level','程度')} ${i}</span><h2>${L(level)}</h2></div>${C.chapters.filter(c=>c.level===i).map(c=>{
      const pass=c.lessonIds.filter(M.passed).length,open=M.chapterOpen(c),checked=S.assessments[c.id],complete=M.chapterPassed(c);
      return `<details class="panel chapter" ${M.recommendedChapter().id===c.id?'open':''}><summary><div class="station-number">${icon(complete?'check':open?'train':'ticket')}</div><div><small>${L(C.formats[c.format])}</small><h2>${L(c.title)}</h2></div><b>${complete?T('Passed','通過'):`${pass} / 5`}</b></summary><p>${bi(c.objective)}</p>
        ${open?M.lessonList(c.lessonIds.map(id=>C.lessons.find(l=>l.id===id))):`<p>${T('Pass the previous level or take this chapter’s assessment to start here.','完成前一級，或直接通過本章測驗從這裡開始。')}</p>`}
        <div class="actions">${btn('go','checkpoint/'+c.id,T('Chapter assessment','章節測驗')+(checked!==undefined?` · ${checked}%`:''),'btn primary','ticket')}${btn('go','revision/'+c.id,T('Review & translate','複習與翻譯'),'btn outline','cards')}</div></details>`
    }).join('')}</section>`).join('')}`.replace(M.backbar(T('Little Train','小火車'),'trail'),'')).replace(M.backbar(T('Little Train','小火車'),'trail'),M.backbar()));
  const detail=(name,value)=>`<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const pos={n:['Noun','名詞'],h:['Honorific noun','敬稱名詞'],v:['Verb','動詞'],hverb:['Humble verb','謙稱動詞'],d:['Adverb','副詞'],a:['Noun / adverbial use','名詞／副詞用法'],c:['Counter / noun','量詞／名詞'],w:['Noun','名詞'],t:['Colloquial noun','口語名詞']};
  let query='',topic='all',onlySaved=false;
  const filteredWords=()=>C.words.filter(w=>(!onlySaved||S.saved.includes(w.ko))&&(topic==='all'||topic===w.topic)&&[w.ko,w.zh,w.en,w.hanja,w.roman].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  function wordGrid(){
    const words=filteredWords();
    return `<p class="fine">${words.length} ${T('entries','個詞條')}</p><div class="word-grid">${words.map(w=>`<button class="word-row" data-act="word" data-v="${w.ko}"><span lang="ko">${w.ko}</span>${S.prefs.translations?`<small>${bi(w)}</small>`:''}${S.saved.includes(w.ko)?icon('heart'):''}</button>`).join('')}</div>${words.length?'':`<p>${T('Try a different category or search term.','試試更換分類或搜尋詞。')}</p>`}`;
  }
  M.route('lexicon',()=>page(`${M.pageHead(T('Word library','詞彙庫'),T('Look up Korean, English, Traditional Chinese or Hanja.','可搜尋韓語、英文、繁體中文或漢字。'),'cards','mint')}
    <div class="search-tools"><input id="word-search" type="search" aria-label="${T('Search words','搜尋詞語')}" placeholder="${T('Search words','搜尋詞語')}" value="${h(query)}"><select data-change="topic" aria-label="${T('Topic','主題')}"><option value="all">${T('All topics','所有主題')}</option>${Object.entries(C.topics).map(([id,lab])=>`<option value="${id}" ${id===topic?'selected':''}>${L(lab)}</option>`).join('')}</select></div>
    <div class="actions">${btn('saved-filter','',onlySaved?T('Show all','顯示全部'):T('Saved words','已收藏')+` · ${S.saved.length}`,'btn outline','heart')}${btn('go','review',T('Review','複習'),'btn outline','cards')}${btn('intervals','',T('Review spacing','複習間隔'),'text-btn','clock')}</div><section id="words">${wordGrid()}</section>`));
  document.addEventListener('input',e=>{if(e.target.id==='word-search'){query=e.target.value;document.querySelector('#words').innerHTML=wordGrid()}});
  M.changes.topic=el=>{topic=el.value;M.render()};
  M.on('saved-filter',()=>{onlySaved=!onlySaved;M.render()});
  M.showWord=word=>{
    const w=C.words.find(v=>v.ko===word);if(!w)return;
    const chat=w.pos==='t',honor=w.pos==='h'||w.pos==='hverb',official=w.pos==='w';
    const common=['daily','meet','social','friend','restaurant','transit','cafe','store','shopping','campus','uni','feelings'].includes(w.topic);
    const register=honor?T('Respectful','敬語'):chat?T('Informal shorthand','非正式口語'):official?T('Neutral or formal','中性至正式'):T('Neutral. The ending sets politeness.','中性，禮貌程度由句尾決定。');
    const relation=honor?T('An elder, teacher or respected listener','長輩、老師或需要尊敬的對象'):chat?T('Friends and peers who understand the context','理解語境的朋友與同輩'):official?T('Classmates, staff, clients and supervisors','同學、職員、客戶和主管'):T('Across relationships with a suitable ending','可配合合適詞尾用於不同關係');
    const frequency=common?T('Common in everyday situations','日常情境常見'):T('Common within this topic','此主題中常見');
    const usage=official?T('Notices, email and formal conversation','告示、電郵與正式交談'):chat?T('Conversation and personal messages','閒談與私人訊息'):T('Speech and writing','口語與書面皆可');
    const forms=w.forms||(['n','h','w','t','a'].includes(w.pos)?w.ko+((w.ko.charCodeAt(w.ko.length-1)-44032)%28?'이에요':'예요')+' · '+w.ko+'입니다':T('No verb conjugation','無動詞詞形變化'));
    M.drawer(w.ko,`<div class="word-detail">${M.line(w)}<div class="actions">${btn('save-word',w.ko,S.saved.includes(w.ko)?T('Remove from saved','取消收藏'):T('Save for review','收藏並複習'),'btn outline','heart')}</div>
      <dl class="facts">${detail(T('Dictionary form','辭典原形'),w.ko)}${detail(T('Part of speech','詞性'),T(...pos[w.pos]))}${detail(T('Pronunciation','自然發音'),'['+w.pron+'] '+w.roman)}${detail(T('Topic','主題'),L(C.topics[w.topic]))}${detail(T('Register','語體'),register)}${detail(T('Relationship','適用關係'),relation)}${detail(T('Use frequency','使用頻率'),frequency)}${detail(T('Medium','使用場合'),usage)}
      ${w.hanja?detail(T('Hanja link','漢字詞源'),`<b>${w.hanja}</b> · ${bi(w)}<br>${T('Compare the Chinese characters with the Korean syllables.','把漢字和韓語音節逐字對照。')} ${[...w.hanja].map((ch,i)=>`${ch} → ${w.ko[i]||''}`).join(' · ')}`):''}
      ${detail(T('Common pairing','常見搭配'),w.collocation+M.iconBtn('speak',w.collocation,T('Play','播放'),'speaker','sound-btn'))}${detail(T('Related wording','相近說法'),w.similar)}${detail(T('Useful forms','常用變化'),forms)}</dl>
      <h3>${T('In a sentence','自然例句')}</h3>${M.line(w.example)}<div class="note">${icon('star')}<div><b>${T('Usage & pitfalls','語感與常見錯誤')}</b><p>${bi(w.note)}</p></div></div></div>`);
  };
  M.on('word',M.showWord);
  M.on('save-word',v=>{
    if(S.saved.includes(v)){M.removeExpression(v)}
    else{S.saved.push(v);S.shelf.saved[v]=M.day();const card=C.words.find(w=>w.ko===v)?.card;if(card)S.review[card]||=M.day()}
    M.save();if(M.current==='lexicon')M.render();M.showWord(v)
  });
  const partId=(g,i)=>g.id+'-'+i;
  M.breakdown=g=>`<div class="sentence-parts">${g.parts.map((part,i)=>btn('component',partId(g,i),part.ko,'part tone-'+(i%4))).join('')}</div>`;
  M.on('component',v=>{
    const [id,i]=v.split('-'),g=C.patterns[id],part=g.parts[+i];
    M.drawer(part.ko,`<p>${bi(part)}</p><p lang="ko" class="hangul">${g.example.ko}</p><div class="note">${icon('book')}<div>${bi(g.rule)}</div></div>${btn('save-component',v,S.bookmarks.includes(v)?T('Remove bookmark','移除書籤'):T('Save this part','收藏這個部分'),'btn primary','heart')}`)
  });
  M.on('save-component',v=>{S.bookmarks=S.bookmarks.includes(v)?S.bookmarks.filter(id=>id!==v):[...S.bookmarks,v];M.save();M.actions.component(v);if(M.current==='grammar')M.render()});
  let initial=0,vowel=0,final=0;
  const blocks=[['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],[...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'],['–',...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']];
  M.changes.jamo=el=>{if(el.name==='0')initial=+el.value;else if(el.name==='1')vowel=+el.value;else final=+el.value;M.render()};
  function syllableLab(){
    const letter=String.fromCharCode(44032+initial*588+vowel*28+final);
    return `<section class="panel"><h2>${T('Build a Hangul block','拼出韓文音節')}</h2>
      <p>${T('Combine an initial and a vowel. Add a final consonant below. For a vowel sound alone, use silent ㅇ at the beginning.','先組合初聲和母音，在下方加上收音。單獨發母音時，開頭用不發音的 ㅇ。')}</p>
      <div class="chip-group">${blocks.map((row,i)=>`<label class="field">${[T('Initial','初聲'),T('Vowel','母音'),T('Final','收音')][i]}<select name="${i}" data-change="jamo">${row.map((v,n)=>`<option value="${n}" ${[initial,vowel,final][i]===n?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}<strong class="big-score" lang="ko">${letter}</strong>${M.iconBtn('speak',letter,T('Listen','聆聽'),'speaker','sound-btn')}</div>
      <p>${T('Try ㄱ + ㅏ → 가, then add ㅇ → 강. Compare ㅂ + ㅏ + ㅂ → 밥.','試試 ㄱ 加 ㅏ 拼出 가，再加 ㅇ 變成 강。比較 ㅂ、ㅏ、ㅂ 拼成的 밥。')}</p></section>`
  }
  M.patternPanel=id=>{
    const g=C.patterns[id];return `${['letters','sounds'].includes(id)?syllableLab():''}<section class="panel pattern"><div class="quiz-top"><h2>${g.form}</h2>${M.chip(L(g.title),'sky')}</div><p>${bi(g.rule)}</p><div class="formula">${g.formula}</div>${M.line(g.example)}
      <p class="fine">${T('Select a coloured piece to see its role and save it.','點選色塊，查看句子成分並收藏。')}</p>${M.breakdown(g)}
      <h3>${T('Tense & speech level examples','時態與語體例句')}</h3><p lang="ko">${g.variations}</p><h3>${T('Exceptions & common errors','例外與常見錯誤')}</h3><p>${bi(g.issue)}</p><h3>${T('Compare the forms','比較用法')}</h3><p>${bi(g.reason)}</p>${btn('go','grammar',T('Compare grammar patterns','查看文法比較'),'text-btn','book')}</section>`;
  };
  M.route('grammar',()=>page(`${M.pageHead(T('Grammar lab','文法教室'),T('Compare similar patterns, then take apart a sentence.','比較相似文法，再逐步拆解句子。'),'book','sky')}${btn('go','patterns',T('More pattern practice','更多句型練習'),'btn outline','book')}${M.patternPanel('plans').replace(btn('go','grammar',T('Compare grammar patterns','查看文法比較'),'text-btn','book'),'')}
    ${S.bookmarks.length?`<section class="panel"><h2>${T('Saved components','收藏的句子成分')}</h2><div class="chip-group">${S.bookmarks.map(v=>{const [id,i]=v.split('-');return btn('component',v,C.patterns[id].parts[i].ko,'part tone-1')}).join('')}</div></section>`:''}
    <h2>${T('Eight close comparisons','八組相似語法')}</h2>${C.comparisons.map(v=>`<details class="panel compact"><summary>${v.a}　/　${v.b}</summary>${[v.x,v.y].map(s=>`<div class="k-top"><span lang="ko" class="hangul">${s}</span>${M.iconBtn('speak',s,T('Play','播放'),'speaker','sound-btn')}</div>`).join('')}<p>${bi(v.why)}</p></details>`).join('')}
    <h2>${T('All grammar lessons','所有文法課')}</h2>${M.lessonList(C.chapters.map(c=>C.lessons.find(l=>l.id===c.id+'-grammar')))}`));
  M.route('real',()=>page(`${M.pageHead(T('Real Korean','韓國人真的會這樣說'),T('Choose language that fits the relationship, setting and listener.','依照關係、場合和聽者感受選擇說法。'),'cup','pink')}<div class="note">${icon('heart')}${T('Same age? Ask before switching to 반말. “우리 말 놓아도 될까요?”','即使同齡，也要先問對方是否願意改用半語。「우리 말 놓아도 될까요?」')}</div>
    ${C.real.map((item,i)=>`<details class="panel compact" ${i<3?'open':''}><summary>${L(item.title)}</summary>${M.line(item.line)}<p>${bi(item.note)}</p></details>`).join('')}
    <h2>${T('Texting, fan talk & slang','短訊、粉絲用語與俚語')}</h2><p>${T('Tone depends on the people and the conversation. These are usage examples without a popularity ranking.','語氣取決於彼此關係和上下文。以下為用法示例，不作流行排行。')}</p>
    ${C.slang.map(item=>`<details class="panel compact"><summary>${item.short}　·　${L(item.meaning)}</summary><dl class="facts">${detail(T('Full form','完整說法'),item.long)}${detail(T('Literal sense','字面意思'),bi(item.literal))}${detail(T('In context','實際含義'),bi(item.meaning))}${detail(T('Example exchange','對話示例'),item.dialogue)}</dl><p>${bi(item.context)}</p></details>`).join('')}
    <p class="fine">${T('Texting references','短訊參考資料')} · <a href="https://gosc.yonsei.ac.kr/cn/programs/gosc.do?articleNo=160366&amp;attachNo=146103&amp;mode=download#page=49" target="_blank" rel="noopener">${T('Yonsei University language notes','延世大學語言筆記')}</a></p>`));
})();
