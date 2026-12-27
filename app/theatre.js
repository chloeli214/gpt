(function(){
  'use strict';
  const M=ML,{C,S,L,T,h,bi,btn,icon,iconBtn}=M;
  const theatre=body=>`<main class="shell narrow" id="main">${M.backbar(T('Music Theatre','音樂劇場'),'place/theatre')}${body}</main>`;
  const tracks=C.lessons.filter(l=>l.type==='listening').sort((a,b)=>a.level-b.level);
  let track=0,number=0,dictation='',checked=false,recognition,heard='',recording=false,shadow=false;
  const sample=()=>tracks[track].lines[number];
  const norm=input=>String(input).normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
  const Recogniser=window.SpeechRecognition||window.webkitSpeechRecognition;
  M.speechLink=l=>`<div class="actions">${btn('drill',l.id,T('Dictation & shadowing','聽寫與跟讀'),'btn outline','sound')}${btn('go','studio',T('K-pop & drama','韓流影劇'),'btn outline','music')}</div>`;
  function reset(){dictation=heard='';checked=shadow=false;M.stopAudio();M.stopMic();M.render()}
  M.stopMic=()=>{if(recognition){const r=recognition;recognition=null;r.onend=r.onresult=r.onerror=null;try{r.abort()}catch{}}recording=false;M.sound.listen(false)};
  M.on('drill',id=>{track=Math.max(0,tracks.findIndex(l=>l.id===id));number=0;reset();M.go('sound')});
  M.on('rate',v=>M.speak(v,.75));M.on('native-speed',v=>M.speak(v,1.1));
  M.on('normal',v=>M.speak(v,1));
  M.on('shadow',()=>{shadow=!shadow;M.render();if(shadow)M.speak(sample().ko,S.prefs.speed)});
  M.changes.track=el=>{track=+el.value;number=0;reset()};
  M.on('track-line',v=>{number=+v;reset()});
  M.forms.dictate=data=>{dictation=String(data.get('attempt'));if(!checked&&norm(dictation)){const ok=norm(dictation)===norm(sample().ko);M.cheer('cat',ok);M.reward(M.uid(),'sound','dictation-'+tracks[track].id,Number(ok),1,2)}checked=true;M.render()};
  M.on('microphone',()=>{
    if(recording){try{recognition.stop()}catch{M.stopMic();M.render()}return}
    if(!Recogniser)return;
    M.stopAudio();const r=recognition=new Recogniser();r.lang='ko-KR';r.interimResults=false;r.maxAlternatives=1;
    let counted=false;
    r.onresult=e=>{heard=e.results[0][0].transcript;
      if(!counted&&/[가-힣]/.test(heard)){counted=true;M.activity().spoken++;M.recordBadges();M.save()}
    };
    r.onerror=()=>{M.stopMic();heard=T('Voice input could not start. Check microphone permission and your connection.','無法辨識，請檢查麥克風權限及連線。');if(M.current==='sound')M.render()};
    r.onend=()=>{recording=false;M.sound.listen(false);recognition=null;if(M.current==='sound')M.render()};
    try{heard='';M.sound.listen(true);recording=true;r.start();M.render()}catch{M.stopMic();M.toast(T('Voice input is unavailable.','無法使用語音輸入。'))}
  });
  let soundRound=null;
  M.on('minimal',v=>{const options=C.minimal[+v];soundRound={options,answer:M.shuffle(options)[0],picked:''};M.render();M.speak(soundRound.answer)});
  M.on('minimal-answer',v=>{soundRound.picked=v;M.cheer('cat',v===soundRound.answer);M.render()});
  document.addEventListener('input',e=>{if(e.target.name==='attempt'){dictation=e.target.value;checked=false}});
  const listenButtons=ko=>`<div class="actions">${btn('normal',ko,T('Normal','正常速度'),'btn outline','speaker')}${btn('rate',ko,T('Slow','慢速'),'btn outline','time')}${btn('native-speed',ko,T('Native pace','自然語速'),'btn outline','speaker')}${btn('stop-audio','',T('Stop','停止'),'text-btn')}</div>`;
  M.route('sound',()=>{
    const v=sample(),l=tracks[track];
    return theatre(`${M.pageHead(T('Pronunciation studio','發音練習室'),T('Listen, write, then repeat with the speaker.','先聽、再寫，然後跟著錄音練習。'),'sound','lilac')}
      <section class="panel"><label class="field">${T('Recording','錄音')}<select data-change="track">${tracks.map((x,i)=>`<option value="${i}" ${track===i?'selected':''}>${x.level} · ${L(x.title)}</option>`).join('')}</select></label>
      <div class="segmented">${l.lines.map((x,i)=>`<button data-act="track-line" data-v="${i}" aria-pressed="${number===i}">${T('Line','第')} ${i+1}${T('','句')}</button>`).join('')}</div>${listenButtons(v.ko)}
      ${M.reaction('cat',checked?norm(dictation)===norm(v.ko):null)}<form data-form="dictate"><label class="field">${T('Write what you hear','寫下聽到的句子')}<input required lang="ko" autocomplete="off" name="attempt" value="${h(dictation)}"></label>
      <div class="actions"><button class="btn primary">${T('Check dictation','核對聽寫')}</button>${btn('shadow','',shadow?T('Hide script','隱藏原文'):T('Shadow this line','跟讀這一句'),'btn outline','sound')}</div></form>
      ${checked?`<div class="note">${icon('book')}${norm(dictation)===norm(v.ko)?T('The words match. Spacing and punctuation are ignored.','文字相符，已略過空格與標點。'):T('Compare your words with the line below, then replay it slowly.','對照以下原文，再慢速重聽。')}</div>`:''}
      ${checked||shadow?M.line(v):''}<h3>${T('Listen and repeat','聽一聽，說一遍')}</h3>
      <p>${T('Voice input transcribes the words it hears. It does not measure pronunciation quality. Your browser may process speech online.','語音辨識只把聽到的話轉成文字，不能評分發音。瀏覽器可能連線處理語音。')}</p>
      ${Recogniser?btn('microphone','',recording?T('Stop listening','停止聆聽'):T('Use microphone','使用麥克風'),'btn outline','sound'):`<p>${T('Voice input is unavailable here. Use the replay controls to practise aloud.','此瀏覽器無法使用語音輸入，可重播並大聲跟讀。')}</p>`}
      ${heard?`<div role="status" class="note">${h(heard)}</div>`:''}</section>
      <section class="panel"><h2>${T('Hear the difference','辨認相近音')}</h2><p>${T('Pick a sound set. Listen, then choose what you heard.','選擇一組聲音，聽錄音後指出聽到的詞。')}</p><div class="chip-group">${C.minimal.map((group,i)=>btn('minimal',i,group.join(' · '),'btn outline')).join('')}</div>
      ${soundRound?`${M.reaction('cat',soundRound.picked?soundRound.picked===soundRound.answer:null)}${listenButtons(soundRound.answer)}<div class="chip-group">${soundRound.options.map(v=>btn('minimal-answer',v,v,'word-tile')).join('')}</div>${soundRound.picked?`<div class="note">${soundRound.picked===soundRound.answer?T('Correct!','答對了！'):T('Listen again.','再聽一次。')} ${soundRound.answer}</div>`:''}`:''}</section>
      <h2>${T('Seven sound rules','七項發音規則')}</h2>${C.soundRules.map(rule=>`<details class="panel compact"><summary>${rule.title} · ${rule.ko} [${rule.pron}]</summary><p>${bi(rule.note)}</p>${listenButtons(rule.ko)}</details>`).join('')}
      <p class="fine"><a href="https://korean.go.kr/common/download.do?c_file_name=d09de483-e1b3-4575-adb8-f026a56d2fe2_0.pdf&amp;file_path=reportData" target="_blank" rel="noopener">${T('Pronunciation reference · National Institute of Korean Language','發音參考・韓國國立國語院')}</a></p>`);
  });
  const names=[['Idol livestream','偶像直播'],['Fan message','粉絲留言'],['Drama dialogue','韓劇對白'],['Pop refrain','流行曲副歌'],['Interview','訪問']];
  let selected=0,activity='',tiles=[],answer='',submitted=false,importDraft='';
  const originals=C.media.length;
  const excerpt=()=>selected<originals?C.media[selected]:S.excerpts[selected-originals];
  const key=()=>`s${selected-originals}`;
  const wordsIn=ko=>C.words.filter(w=>ko.includes(w.ko.replace(/다$/,'')));
  function parseExcerpt(){
    const val=excerpt();if(typeof val!=='string')return val;
    const known=C.media.find(v=>norm(v.ko)===norm(val));
    if(known)return known;
    const match=C.lessons.flatMap(l=>l.lines).find(v=>norm(v.ko)===norm(val));
    const knownPattern=Object.values(C.patterns).find(g=>norm(g.example.ko)===norm(val));
    const endings=[[/려고\s*해/,'plans'],[/도\s*돼/,'photo'],[/주세요/,'cafe'],[/아야|어야|해야/,'dorm'],[/거든요/,'live'],[/더라도/,'forum'],[/기는\s*하지만/,'essay'],[/으면/,'show'],[/예요|이에요/,'hello'],[/아서|어서|해서/,'campus'],[/게요/,'looks']];
    const pattern=knownPattern||C.patterns[endings.find(([rule])=>rule.test(val))?.[1]];
    const part=wordsIn(val)[0],notes=S.studio[key()]||{},meaning=notes.meaning||L(match)||L(knownPattern?.example);
    const target=notes.word&&val.includes(notes.word)?notes.word:(part&&val.includes(part.ko)?part.ko:'')||val.split(/\s+/).find(v=>v.length>1)?.replace(/[.,?!。]/g,'')||val;
    const gloss=notes.gloss||L(part);
    return {ko:val,custom:true,en:meaning,zh:meaning,pron:notes.pron||match?.pron||'',roman:match?.roman||'',words:wordsIn(val).map(w=>w.ko).join(' / ')||val.split(/\s+/).join(' / '),target,meaning:C.pair(gloss,gloss),literal:C.pair(notes.literal,notes.literal),grammar:notes.grammar?C.pair(notes.grammar,notes.grammar):pattern?.rule,emotion:C.pair(notes.tone,notes.tone),alt:notes.alt}
  }
  function clearExercise(){activity=answer='';tiles=[];submitted=false;M.stopAudio()}
  M.changes.media=el=>{selected=+el.value;clearExercise();M.render()};
  M.changes.importText=async el=>{const file=el.files?.[0];if(!file||file.size>120000||!file.name.toLowerCase().endsWith('.txt'))return M.toast(T('Choose a UTF-8 .txt file under 120 KB.','請選擇小於 120 KB 的 UTF-8 純文字檔。'));
    importDraft=(await file.text()).slice(0,6000);M.render();document.querySelector('#import-text')?.focus()};
  document.addEventListener('input',e=>{if(e.target.id==='import-text')importDraft=e.target.value});
  M.forms.excerpt=data=>{
    const lines=String(data.get('lines')||'').split(/\n+|(?<=[.!?。])\s+/).map(s=>s.trim()).filter(s=>/[가-힣]/.test(s)&&s.length<=500);
    if(!lines.length)return M.toast(T('Use a Korean sentence with up to 500 characters.','請輸入 500 字以內的韓語句子。'));
    const fresh=[...new Set(lines.filter(v=>!S.excerpts.includes(v)))];
    if(fresh.length+S.excerpts.length>100)return M.toast(T('Your excerpt library holds 100 lines.','摘錄庫上限為 100 句。'));
    S.excerpts.push(...fresh);selected=originals+S.excerpts.indexOf(lines[0]);importDraft='';clearExercise();M.render(true);
  };
  M.forms.annotations=data=>{const v=Object.fromEntries(data.entries());if(v.word&&!excerpt().includes(v.word))return M.toast(T('Choose a word from the selected line.','請選擇句中出現的詞語。'));S.studio[key()]=v;clearExercise();M.render();M.toast(T('Study notes saved.','學習筆記已儲存。'))};
  const labels=[['meaning','Natural translation','自然翻譯'],['literal','Literal translation','字面翻譯'],['word','Target word in this line','句中重點詞'],['gloss','Word meaning','詞義'],['grammar','Grammar breakdown','文法拆解'],['tone','Emotion & cultural context','情感和文化背景'],['pron','Pronunciation','發音'],['alt','Everyday alternative','日常說法']];
  const notesForm=()=>`${M.aiReady?btn('analyze-line','',T('Analyse this line with AI','用 AI 分析這一句'),'btn outline','book'):M.chip(T('Offline · course matches & your notes','離線・教材比對與個人筆記'),'mint')}<details class="source" ${!S.studio[key()]?'open':''}><summary>${T('Add or edit study notes','加入或編輯學習筆記')}</summary><p>${T('Offline analysis matches the local course. Add your own notes for unfamiliar lines, including a translation for the comprehension exercise.','離線模式會比對內建教材。陌生句子可自行填寫筆記，加入翻譯後即可練習理解題。')}</p><form data-form="annotations">${labels.map(([k,en,zh])=>`<label class="field">${T(en,zh)}<input name="${k}" maxlength="500" value="${h(S.studio[key()]?.[k])}"></label>`).join('')}<button class="btn primary">${T('Save notes','儲存筆記')}</button></form></details>`;
  const chunks=ko=>ko.includes(' ')?ko.split(/\s+/):[...ko];
  let options=[],scrambled=[];
  M.on('media-game',v=>{
    clearExercise();activity=v;const item=parseExcerpt();const tokens=chunks(item.ko);
    scrambled=M.shuffle(tokens);if(scrambled.join('')===tokens.join(''))scrambled.reverse();
    if(v==='meaning'||v==='match'){
      const field=v==='meaning'?item:item.meaning;
      const others=M.shuffle(C.media.filter(w=>w.ko!==item.ko)).map(w=>v==='meaning'?w:w.meaning);
      options=M.shuffle([field,...others.filter(o=>L(o)!==L(field)).slice(0,2)])
    }
    if(v==='gap')M.speak(item.ko);M.render();document.querySelector('#media-game')?.scrollIntoView({block:'nearest'})
  });
  M.on('media-tile',v=>{if(!tiles.includes(+v))tiles.push(+v);M.render()});
  M.on('media-return',v=>{tiles.splice(+v,1);M.render()});
  M.on('media-select',v=>{answer=+v;submitted=cueRequested=true;M.render()});
  M.forms['media-answer']=data=>{answer=String(data.get('answer')||'');submitted=cueRequested=true;M.render()};
  let cueRequested=false;
  const exercise=item=>{
    if(!activity)return '';
    const expected=activity==='gap'?item.target:activity==='order'?item.ko:activity==='meaning'?L(item):L(item.meaning);
    const value=activity==='order'?tiles.map(i=>scrambled[i]).join(' '):activity==='gap'?answer:L(options[answer]);
    const ok=norm(value)===norm(expected);if(cueRequested){cueRequested=false;M.cheer('cat',ok)}
    let panel;
    if(activity==='order')panel=`<div class="order-tray">${tiles.map((i,j)=>btn('media-return',j,h(scrambled[i]),'word-tile')).join('')}</div><div class="chip-group">${scrambled.map((t,i)=>`<button type="button" data-act="media-tile" data-v="${i}" class="word-tile" ${tiles.includes(i)?'disabled':''}>${h(t)}</button>`).join('')}</div>`;
    else if(activity==='gap')panel=`<p lang="ko">${h(item.ko.replace(item.target,'___'))}</p><label class="field">${T('Missing word','缺少的詞語')}<input name="answer" required value="${h(answer)}" lang="ko"></label>`;
    else panel=`<p lang="ko">${h(activity==='meaning'?item.ko:item.target)}</p><div class="option-list">${options.map((o,i)=>btn('media-select',i,h(L(o)),'choice-btn')).join('')}</div>`;
    return `<div id="media-game" class="panel">${M.reaction('cat',submitted?ok:null)}${btn('speak',item.ko,T('Listen','聆聽'),'text-btn','speaker')}<form data-form="media-answer">${panel}${['gap','order'].includes(activity)?`<button class="btn primary">${T('Check','檢查')}</button>`:''}</form>${submitted?`<div class="note">${ok?T('Correct!','答對了！'):T('Compare your answer','對照答案')} · ${h(expected)}</div>`:''}${btn('finish-media','',T('Back to analysis','回到拆解'),'text-btn','back')}</div>`
  };
  M.on('finish-media',()=>{clearExercise();M.render()});
  M.route('studio',()=>{
    const data=parseExcerpt(),items=[...C.media,...S.excerpts];
    const row=(en,zh,value)=>value?`<div><dt>${T(en,zh)}</dt><dd>${h(value)}</dd></div>`:'';
    return theatre(`${M.pageHead(T('K-pop & drama','韓流影劇'),T('Original scenes, song lines and your own excerpts.','原創劇情、歌詞與自己的摘錄。'),'music','pink')}
      <details class="panel compact" ${importDraft?'open':''}><summary>${T('Paste Korean or import a text file','貼上韓文或匯入文字檔')}</summary><form data-form="excerpt"><label class="field">${T('One line per excerpt','每行一則摘錄')}<textarea name="lines" id="import-text" lang="ko" maxlength="6000" required>${h(importDraft)}</textarea></label><div class="actions"><label class="btn outline">${T('Import .txt','匯入 .txt')}<input type="file" class="visually-hidden" accept=".txt,text/plain" data-change="importText"></label><button class="btn primary">${T('Add to library','加入資料庫')}</button></div></form></details>
      <label class="field">${T('Selected line','選擇句子')}<select data-change="media">${items.map((v,i)=>`<option value="${i}" ${i===selected?'selected':''}>${i<originals?T(...names[i])+' · '+v.ko:h(v.slice(0,48))}</option>`).join('')}</select></label>
      ${activity?exercise(data):`<section class="panel">${M.line(data)}${listenButtons(data.ko)}
      <div class="chip-group">${wordsIn(data.ko).map(w=>btn('word',w.ko,w.ko,'select-chip')).join('')}</div>
      <dl class="facts">${row('Words','詞語',data.words)}${row('Literal translation','直譯',L(data.literal))}${row('Target word','重點詞',L(data.meaning)?data.target+' · '+L(data.meaning):'')}${row('Grammar','文法',L(data.grammar))}${row('Tone & context','語氣與背景',L(data.emotion))}${row('Everyday alternative','日常說法',data.alt)}${row('Pronunciation','發音',data.pron)}</dl>
      ${data.custom?notesForm():''}<h3>${T('Practice with this line','用這句話練習')}</h3><div class="chip-group">${btn('media-game','gap',T('Listening gap','聽力填空'),'btn outline')}${chunks(data.ko).length>1?btn('media-game','order',T('Sentence order','重組句子'),'btn outline'):''}${L(data.meaning)?btn('media-game','match',T('Word match','詞彙配對'),'btn outline'):''}${L(data)?btn('media-game','meaning',T('Comprehension','理解練習'),'btn outline'):''}</div></section>`}`);
  });
})();
