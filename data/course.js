(function(){
  'use strict';
  const C=ML_CONTENT;
  const pair=C.pair=(en,zh)=>({en,zh});
  const ko=s=>({ko:s,en:s,zh:s});
  const tr=(en,zh)=>({en,zh});
  const line=C.line;
  C.levels=[['Hangul Foundation','韓文字母基礎'],['Beginner Korean','初級韓語'],['Elementary Korean','基礎韓語'],['Intermediate Korean','中級韓語'],['Upper Intermediate Korean','中高級韓語'],['Advanced Korean','高級韓語'],['Advanced Fluency and Cultural Understanding','流利運用與文化理解']].map(v=>pair(...v));
  C.topics=Object.fromEntries([
    ['daily','Daily life','日常生活'],['uni','University & exchange','大學與交換生活'],['campus','Campus facilities','校園設施'],['group','Group projects','小組報告'],['friend','Making friends & friendship','交友與友情'],['meet','Meeting people','初次見面'],['social','Social gatherings','聚會'],['transit','Transport','交通'],['shopping','Shopping','購物'],['restaurant','Restaurants','餐廳'],['cafe','Cafés','咖啡店'],['store','Convenience stores','便利商店'],['housing','Housing & dorms','住屋與宿舍'],['fashion','Beauty & fashion','美妝與時尚'],['feelings','Feelings','心情與情緒'],['socialmedia','Social media','社交媒體'],['kakao','KakaoTalk','KakaoTalk'],['instagram','Instagram','Instagram'],['kpop','K-pop','韓國流行音樂'],['live','Idol livestreams','偶像直播'],['fandom','Fandom','粉絲文化'],['concert','Concerts','演唱會'],['merch','Photocards & merchandise','小卡與周邊'],['slang','Internet slang','網絡用語'],['meme','Memes & expressions','迷因與網絡表達'],['work','Workplace','職場溝通'],['email','Professional email','商務郵件'],['jobs','Part-time work','兼職']
  ].map(([id,en,zh])=>[id,pair(en,zh)]));
  C.words=ML_WORDS.map(([word,en,zh,pron,hanja,pos,topic,example,a,b,collocation,similar,note,noteZh,forms])=>({
    ...line(word,en,zh,pron),hanja,pos,topic,example:line(example,a,b),collocation,similar,note:pair(note,noteZh),forms
  }));
  C.patterns=Object.fromEntries(ML_PATTERNS.map(([id,form,en,zh,formula,english,chinese,sentence,a,b,components,variations,issue,issueZh,gap,answers,reason,reasonZh])=>[id,{
    id,form,title:pair(en,zh),formula,rule:pair(english,chinese),example:line(sentence,a,b),parts:components.split('/').map(part=>{const [ko,en,zh]=part.split(':');return {ko,en,zh}}),
    variations,issue:pair(issue,issueZh),gap,answers:answers.split('/'),reason:pair(reason,reasonZh)
  }]));
  C.formats=Object.fromEntries([
    ['diary','Diary','日記'],['story','Short story','短篇故事'],['card','Profile','個人簡介'],['menu','Restaurant menu','餐廳菜單'],['ad','Advertisement','廣告'],['station','Station notice','車站通告'],['kakao','KakaoTalk chat','KakaoTalk 對話'],['caption','Instagram caption','Instagram 圖說'],['text','Text message','手機短訊'],['notice','University notice','大學公告'],['comments','Social comments','社群留言'],['email','Email','電子郵件'],['song','Original lyrics','原創歌詞'],['interview','Interview','訪問'],['article','Entertainment article','娛樂報道'],['news','News-style report','模擬新聞'],['culture','Culture note','文化短文'],['discussion','Online discussion','網上討論'],['essay','Opinion essay','評論文章']
  ].map(([id,en,zh])=>[id,pair(en,zh)]));
  const old={
    hello:['card','Greet a new classmate and introduce yourself.','向新同學問好並介紹自己。'],
    cafe:['menu','Read prices, count drinks and order politely.','看懂價格、數量並有禮點餐。'],
    metro:['station','Follow a travel notice and ask for directions.','讀懂交通通告並練習問路。'],
    campus:['text','Understand a changed plan and give a reason.','理解計劃變更並說明原因。'],
    show:['song','Describe a concert and recognise a conditional phrase.','描述演唱會，辨認條件句。']
  };
  C.chapters.forEach(ch=>{const [format,en,zh]=old[ch.id];ch.format=format;ch.objective=pair(en,zh)});
  const guideTitles={vocabulary:pair('Word cards','主題單字'),conversation:pair('Role-play','實用會話'),listening:pair('Listening','聆聽練習'),reading:pair('Reading','閱讀理解'),grammar:pair('Grammar','文法')};
  function pick(prompt,options,explain,seed=0,index=0){
    const k=(seed+7)%options.length;
    return {kind:'choice',prompt,options:options.slice(k).concat(options.slice(0,k)),answer:(options.length-k)%options.length,explain,lineIndex:index};
  }
  function reorder(v,why){
    const solution=v.ko.split(/\s+/);
    return {kind:'order',prompt:pair('Build the sentence · '+v.en,'重組句子・'+v.zh),solution,tokens:solution.slice(1).concat(solution[0]),options:[],answer:-1,explain:why};
  }
  C.makeChoice=pick;C.makeOrder=reorder;
  function comprehension(l,index=0){
    const phrase=l.lines[index],others=l.lines.filter((v,i)=>i!==index);
    return pick(pair('What does “'+phrase.ko+'” mean?','「'+phrase.ko+'」是什麼意思？'),[phrase,...others.slice(0,2)].map(v=>tr(v.en,v.zh)),pair(phrase.ko+' — '+phrase.en,phrase.ko+' — '+phrase.zh),index+phrase.ko.length,index);
  }
  C.translationQuestion=comprehension;
  for(const [n,record] of ML_CHAPTERS.entries()){
    const [id,lvl,theme,en,zh,format,words,goal,goalZh]=record;
    const ch={id,level:+lvl,theme,title:pair(en,zh),format,objective:pair(goal,goalZh),lessonIds:[]};
    C.chapters.push(ch);
    const vocab=words.split(' ').map(w=>C.words.find(x=>x.ko===w));
    const turns=[line(...record.slice(9,12),record[9],'A'),line(...record.slice(12,15),record[12],'B')];
    const passage=[15,18,21].map(offset=>line(...record.slice(offset,offset+3)));
    const pat=C.patterns[id];
    const focus=+record[27];
    const readQuestion=pick(pair(record[24],record[25]),record[26].split('/').map(ko),pair(record[28],record[29]),n,focus);
    const append=(type,lines,questions,note,subject)=>{
      const title=subject||pair(`${en} · ${guideTitles[type].en}`,`${zh}・${guideTitles[type].zh}`),lid=id+'-'+type;
      const l={id:lid,chapter:id,type,theme,level:ch.level,title,intro:ch.objective,lines:lines.map((v,i)=>({...v,id:lid+'-'+(i+1)})),note,questions:questions.map((v,i)=>({...v,id:lid+'-q'+(i+1)}))};
      C.lessons.push(l);ch.lessonIds.push(lid);
    };
    append('conversation',turns,[comprehension({lines:turns},0),reorder(turns[1],pair(turns[1].en,turns[1].zh)),comprehension({lines:turns},1)],pat.rule);
    append('vocabulary',vocab,vocab.map((v,i)=>pick(pair('Find the word for “'+v.en+'”.','找出表示「'+v.zh+'」的詞語。'),[v,...vocab.filter(w=>w!==v)].map(w=>ko(w.ko)),v.note,n+i,i)),vocab[0].note);
    append('grammar',[pat.example,...turns],[pick(pair('Complete the phrase · '+pat.gap,'完成句子・'+pat.gap),pat.answers.map(ko),pat.reason,n),reorder(pat.example,pat.rule),comprehension({lines:[pat.example,...turns]},0)],pat.rule,pat.title);
    append('reading',passage,[readQuestion,comprehension({lines:passage},(focus+1)%3),reorder(passage[(focus+2)%3],pair(passage[(focus+2)%3].en,passage[(focus+2)%3].zh))],pair('Look for the speaker’s purpose and the details that support it.','找出說話者的目的和支持此理解的細節。'));
    const listening=turns.map((v,i)=>pick(pair(`What does speaker ${v.speaker} say?`,`說話者 ${v.speaker} 說了什麼？`),[v,turns[1-i],passage[i]].map(w=>pair(w.en,w.zh)),pair(v.ko+' — '+v.en,v.ko+' — '+v.zh),n+i,i));
    listening.push(pick(pair('Which line did you hear?','你聽到了哪一句？'),[turns[0],passage[0],passage[1]].map(w=>ko(w.ko)),pair(turns[0].en,turns[0].zh),n+2));
    append('listening',turns,listening,pair('Listen for the final syllables, then repeat the two lines in turn.','注意句尾的音節，再輪流跟讀兩句話。'));
  }
  C.chapters.sort((a,b)=>a.level-b.level);
  // Evidence is attached to the exact line supporting each answer, including legacy chapters.
  const evidence={hello:[1,2,3],cafe:[1,2,3],metro:[1,2,3],campus:[1,2,3],show:[0,1,3]};
  for(const l of C.lessons.filter(l=>l.type==='reading')){
    l.questions.forEach((q,i)=>{q.lineIndex=evidence[l.chapter]?.[i]??q.lineIndex??l.lines.findIndex(v=>v.ko===q.solution?.join(' '))});
  }
  // Original multiple-choice prompts do not follow the order of the word list.
  const tested={hello:[[0],[2],[4]],cafe:[[3],[1,2],[4]],metro:[[2],[5],[3]],campus:[[1],[5],[2]],show:[[1],[2],[5]]};
  for(const l of C.lessons.filter(l=>l.type==='vocabulary'&&tested[l.chapter])){
    l.questions.forEach((q,i)=>{q.wordIndices=tested[l.chapter][i]})
  }
  C.words.forEach(w=>{w.card=C.lessons.filter(l=>l.type==='vocabulary').flatMap(l=>l.lines).find(v=>v.ko===w.ko)?.id||'word-'+w.ko});
  C.tutorTypes=guideTitles;
})();
