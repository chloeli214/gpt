(()=>{
 'use strict';
 const M=ML,{S,T,L,h,art,btn}=M,p=S.pocket;
 const b=(act,v,label,on=false)=>btn(act,v,label,on?'btn primary':'btn outline'),go=(v,label)=>b('go',v,label);
 const box=(title,html)=>'<section class="panel ls-box"><h2>'+title+'</h2>'+html+'</section>';
 const row=html=>'<div class="actions">'+html+'</div>';
 const page=(title,html)=>'<main class="shell narrow rl-page ls" id="main">'+M.backbar(T('Study room','自習室'),'studyroom')+'<h1>'+title+'</h1>'+html+'</main>';
 const menu=(route,id,title,desc)=>btn('go',route,art(id,'face')+'<span><b>'+title+'</b><small>'+desc+'</small></span>›','ls-tile');
 const lang=x=>T(x[1],x[2]);
 const line=x=>'<p lang="ko">'+h(x[0])+'</p><details><summary>'+T('Translation','翻譯')+'</summary>'+h(lang(x))+'</details>';
 M.loungeUI={b,go,box,row,page,menu,line};
 const due=()=>M.deckWords().filter(w=>M.cardStatus(w).due<=M.day()).sort((a,b)=>(S.shelf.misses[b.ko]||0)-(S.shelf.misses[a.ko]||0)||M.cardStatus(a).due.localeCompare(M.cardStatus(b).due));
 const wrong=()=>[...new Map(S.attempts.filter(a=>!a.ok).map(a=>[a.id,a])).values()].reverse();
 M.route('studyroom',()=>{
   const plan=M.plan(),done=l=>S.history.some(x=>x.id===l.id&&x.day===M.day());
   return M.phonePage(T('Study room','自習室'),'<div class="ls">'+
    box(T('Today’s route','今日路線')+' · '+S.profile.minutes+' '+T('min','分鐘'),
    row([5,10,20,30].map(n=>b('minutes',n,n+' '+T('min','分鐘'),n===S.profile.minutes)).join('')+go('ticket',T('Placement & goals','程度與目標')))+M.revisionSummary(true)+
    plan.map((l,i)=>menu('lesson/'+l.id,M.friends.find(f=>f.type===l.type).id,h(L(l.title)),(done(l)?'✓ ':M.stopMinutes(i)+' · ')+(M.difficulty(l)==='support'?T('Extra support','加強練習'):L(M.themes[l.theme])))).join(''))+
    '<div class="ls-grid">'+[
     ['retrylab','duck',T('Mistake lab','錯題練習'),T('Retry & optional AI examples','重溫與自選 AI 例句')],
     ['recall','stone',T('Smart review','記憶複習'),due().length+T(' due today',' 項待複習')],
     ['shadowlab','cat',T('Shadowing studio','跟讀錄音室'),T('Record & compare','錄音與對照')],
     ['textschool','bear',T('Texting school','短訊學堂'),T('Tone & shorthand','語氣與縮寫')],
     ['tales','deer',T('Story paths','故事分岔路'),T('Choose your ending','選擇結局')],
     ['mockexam','puppy',T('TOPIK practice','TOPIK 練習'),T('Timed mini tests','限時小測')],
     ['wordlens','stone',T('Tap to translate','點按翻譯'),T('Words, grammar & audio','單字、文法與發音')],
     ['sixroom','bear',T('We Little RIIZE','夥伴小聚'),T('Calls & memories','通話與回憶')]
    ].map(x=>menu(...x)).join('')+'</div></div>')
 });
 let shown=false,current,again;
 M.route('recall',()=>{
   const list=due();current=list.find(w=>w.ko!==again)||list[0];
   return page(T('Smart review','記憶複習'),box(list.length+T(' due · frequent misses first',' 項待複習 · 常錯優先'),
     '<p>'+T('Recall intervals in days','複習間隔（天）')+' · '+S.intervals.join(' → ')+'</p>'+
     (current?'<h2 lang="ko">'+h(current.ko)+'</h2>'+(!shown?b('ls-reveal','',T('Show meaning','顯示意思'),true):
       M.termDetails(current)+row(b('ls-grade','again',T('Again today','今天再試'))+b('ls-grade','yes',T('Remembered','記得了'),true))):go('cards',T('No cards due · explore words','已完成複習 · 探索新詞')))))
 });
 M.on('ls-reveal',()=>{shown=true;M.render()});
 M.on('ls-grade',v=>{
   if(!current||!shown)return;
   const w=current;again=v==='yes'?null:w.ko;shown=false;current=null;
   M.rateStudyWord(w,v==='yes'?Math.min(5,(M.cardStatus(w).stage||0)+1):0);M.render()
 });
 let drill=null;
 function mistakes(){
   const items=[];
   for(const a of wrong()){
     const l=M.C.lessons.find(x=>x.id===a.lesson),q=l&&M.questionPool(l).find(x=>x.id===a.id);
     if(!q)continue;
     const sol=q.accepted?.[0]??q.options?.[q.answer];
     if(sol)items.push([L(q.prompt),typeof sol==='string'?sol:L(sol),L(q.explain)])
   }
   for(const ko of Object.keys(S.shelf.misses)){
     const w=M.lookup(ko);
     if(w)items.push([T(w.en,w.zh),ko,w.example?.ko||''])
   }
   return items
 }
 const normal=s=>s.trim().replace(/[.!?。 ]/g,'');
 M.forms['ls-check']=d=>{if(drill){drill.answer=String(d.get('response')).trim();M.render()}};
 M.on('ls-drill',v=>{drill={q:mistakes()[+v]};M.render()});
 M.on('ls-ai',async(_,el)=>{
   if(S.shelf.mascotOffline){M.toast(T('Enable live AI in the mascot first.','請先在夥伴設定中啟用即時 AI。'));return}
   const item=drill,word=item.q[1];el.disabled=true;el.textContent=T('Asking…','提問中…');
   try{
     const a=await M.askServer({task:'question',level:M.band(S.profile.level),friend:S.profile.friend,question:'Give one short Korean example sentence containing exactly “'+word+'” in the read field. Explain its meaning and usage.'});
     if(!a.read.includes(word)||a.read.length>160)throw Error();
     item.answer='';item.failed=false;item.example=[a.read.split(word).join(' □ '),a.text,a.more]
   }catch{item.failed=true}
   if(M.current==='retrylab'&&drill===item)M.render()
 });
 M.route('retrylab',()=>{
   const list=mistakes(),d=drill;
   const form='<form class="field" data-form="ls-check"><input name="response" required maxlength="180" autocomplete="off" placeholder="'+T('Your answer','你的答案')+'"><button class="btn primary">'+T('Check','檢查')+'</button></form>';
   return page(T('Mistake lab','錯題練習'),row(go('mistakes',T('Full notebook','全部錯題'))+go('review',T('Personal review','個人複習')))+
     (d?box(h(d.example?.[0]||d.q[0]),form+(d.answer?'<p role="status">'+(normal(d.answer)===normal(d.q[1])?T('Matches!','答對了！'):T('Model answer','參考答案'))+' · '+h(d.q[1])+'</p><p>'+h(d.q[2])+'</p>':'')+
     (d.example?'<details><summary>'+T('AI hint · may contain errors','AI 提示 · 可能有誤')+'</summary>'+h(d.example.slice(1).join(' '))+'</details>':
     /^[가-힣 ]{1,30}$/.test(d.q[1])&&d.answer?b('ls-ai','',T('Send this answer to AI for a new blank','傳送參考答案給 AI 產生填空題')):'')+
     (d.failed?'<p>'+T('AI unavailable. Keep practising offline.','無法使用 AI，可繼續離線練習。')+'</p>':'')):'')+
     box(T('Saved misses','已記錄錯誤'),list.length?row(list.map(([q],i)=>b('ls-drill',i,h(q))).join('')):T('Missed lesson questions and difficult cards will appear here.','答錯的課堂問題及困難單字會在這裡出現。')))
 });
 M.route('wordlens',()=>page(T('Tap to translate','點按翻譯'),box(T('Try a word below','點按下方詞語'),
 '<p lang="ko">내일 여행을 가서 설레요.</p><p lang="ko">오늘은 괜찮아요?</p><p>'+T('Tap Korean in reading text or turn on the lens and tap a word in a button. Turn it off to use buttons normally.','點按韓文內文，或開啟放大鏡點按按鈕內的韓語。關閉後即可正常使用按鈕。')+'</p>'+go('dictionary',T('Dictionary','字典')))));
 const originalLookup=M.lookup;
 const gloss=new Map([
   ['비가','비','rain','雨','가 · subject','가 · 主語'],
   ['갈까요','가다','shall we go?','去好嗎？','-ㄹ까요 · suggestion','-ㄹ까요 · 建議'],
   ['창가에','창가','by the window','窗邊','에 · location','에 · 位置'],
   ['남았어요','남다','was left','剩下了','-았어요 · past','-았어요 · 過去式'],
   ['책','책','book','書','noun','名詞'],
   ['편지가','편지','a letter','信','가 · subject','가 · 主語'],
   ['무지개가','무지개','a rainbow','彩虹','가 · subject','가 · 主語'],
   ['시작돼요','시작되다','starts','開始','되어요 → 돼요','되어요 → 돼요'],
   ['내일','내일','tomorrow','明天','time expression','時間詞'],
   ['여행을','여행','a trip','旅行','을 · object','을 · 受詞'],
   ['가서','가다','go and / because I go','去之後、因為去','-아서 · sequence or cause','-아서 · 順序或原因'],
   ['호떡을','호떡','sweet pancake','糖餅','을 · object','을 · 受詞'],
   ['찾았어요','찾다','found','找到了','-았어요 · past','-았어요 · 過去式']
 ].map(([ko,...a])=>[ko,a]));
 M.lookup=(ko,context=M.contextFor(ko))=>{
   const hit=originalLookup(ko,context);
   if(hit||!gloss.has(ko))return hit;
   const [lemma,en,zh,a,b]=gloss.get(ko);
   return {ko,lemma,en,zh,note:{en:a,zh:b},level:context.level,group:context.group,example:{ko:context.sentence||ko}}
 };
 let lens=false;
 M.on('ls-lens',(_,el)=>{lens=!lens;el.setAttribute('aria-pressed',lens);document.body.classList.toggle('ls-lens',lens)});
 document.addEventListener('click',e=>{
   if(!lens||!e.target.closest('main')||e.target.closest('input,select,textarea,.term-link'))return;
   const pos=document.caretPositionFromPoint?.(e.clientX,e.clientY),r=pos||document.caretRangeFromPoint?.(e.clientX,e.clientY);
   const n=pos?.offsetNode||r?.startContainer,i=pos?.offset??r?.startOffset;
   if(n?.nodeType!==3||!e.target.contains(n))return;
   for(const hit of n.data.matchAll(/[가-힣ㄱ-ㅎㅏ-ㅣ]+/g))if(hit.index<=i&&hit.index+hit[0].length>=i){
     e.preventDefault();e.stopImmediatePropagation();M.lookupPopup(hit[0],n.data.slice(0,800));return
   }
 },true);
 M.lensButton=()=>b('ls-lens','',T('Word lens','單字鏡')).replace('<button ','<button aria-pressed="'+lens+'" ');

 const texts=[
 ['친구: 지금 어디야?', '나 거의 다 왔어 ㅎㅎ|도착할 예정입니다',0,'A close friend asks where you are. ㅎㅎ softens a casual update.','好友問你在哪裡。ㅎㅎ 讓回答更輕鬆。'],
 ['교수님: 내일 두 시에 오세요.', 'ㅇㅋ|네, 내일 뵙겠습니다.',1,'Reply to a professor politely. ㅇㅋ means OK among friends.','回覆教授時用敬語。ㅇㅋ 是朋友間的 OK。'],
 ['친구: 나 시험 망쳤어 ㅠㅠ','속상하겠다 ㅠㅠ|ㅋㅋ 진짜?',0,'ㅠㅠ looks like tears. Laughter here could sound hurtful.','ㅠㅠ 像眼淚。此時笑可能傷人。'],
 ['친구: 오늘 저녁에 떡볶이 ㄱㄱ?', '같이 갈까?|집에 가라는 말이야?',0,'ㄱㄱ means let’s go. Your friend is suggesting dinner.','ㄱㄱ 是「走吧」，朋友邀你一起吃晚餐。'],
 ['친구: 나 먼저 갈게. ㄱㅊ?', '고마워?|응, 괜찮아!',1,'ㄱㅊ is short for 괜찮아. Here it asks if leaving first is okay.','ㄱㅊ 是 괜찮아 的縮寫，這裡是問先走可以嗎。'],
 ['친구: 나 드디어 합격했어!', '헐 축하해!!|고생하셨습니다.',0,'헐 expresses surprise here. The second reply feels distant between close friends.','헐 在此表示驚喜。第二句在好友之間較生疏。']
 ];
 let tx=0,pick=-1;
 M.route('textschool',()=>{
   const x=texts[tx];
   return page(T('Texting school','短訊學堂'),box((tx+1)+' / '+texts.length,'<p lang="ko">'+x[0]+'</p>'+row(x[1].split('|').map((s,k)=>b('ls-txt',k,s,pick===k)).join(''))+
   (pick<0?'':'<p role="status">'+(pick===x[2]?T('Good fit! ','很自然！ '):T('Try a different tone. ','試試另一種語氣。 '))+T(x[3],x[4])+'</p>'+b('ls-txt','next',T('Next','下一題')))))
 });
 M.on('ls-txt',v=>{if(v==='next'){tx=(tx+1)%texts.length;pick=-1}else pick=+v;M.render()});
 const tales=[
 [['비가 와요. 어디로 갈까요?','It’s raining. Where shall we go?','下雨了，去哪裡呢？','카페에 가요|도서관에 가요'],
 ['창가에 자리가 하나 남았어요.','One window seat is left.','窗邊還有一個座位。','친구에게 양보해요|밖에서 비를 봐요'],
 ['책 안에 편지가 있어요.','There’s a letter in the book.','書中有一封信。','사서에게 드려요|그대로 둬요'],
 ['친구가 고맙다며 코코아를 사 줬어요.','Your friend bought you cocoa to say thanks.','朋友請你喝可可道謝。'],
 ['무지개가 떴어요!','A rainbow appeared!','彩虹出現了！'],
 ['편지가 주인에게 돌아갔어요.','The letter found its owner.','信回到主人手中。'],
 ['다음 독자도 작은 비밀을 발견하겠죠.','Maybe the next reader will find the secret too.','下一位讀者也會發現這個小秘密吧。']],
 [['축제 날이에요. 어디부터 갈까요?','It’s festival day. Where first?','今天是慶典日，先去哪？','무대로 가요|시장에 가요'],
 ['공연이 곧 시작돼요.','The show is about to start.','表演快開始了。','앞에 서요|친구를 기다려요'],
 ['맛있는 냄새가 나요.','Something smells delicious.','好香啊。','호떡을 사요|가게를 찾아봐요'],
 ['첫 곡을 바로 앞에서 들었어요.','You heard the first song up close.','你在前排聽到第一首歌。'],
 ['친구와 함께 마지막 곡을 불렀어요.','You sang the last song together.','你和朋友一起唱了最後一首歌。'],
 ['따뜻한 호떡을 반으로 나눠 먹었어요.','You shared a warm sweet pancake.','你們分吃了熱糖餅。'],
 ['골목 끝에서 작은 빵집을 찾았어요.','You found a little bakery at the end of the alley.','你在巷尾找到小麵包店。']]
 ];
 let book=0,node=0;
 M.on('ls-book',v=>{book=+v;node=0;M.render()});
 M.on('ls-turn',v=>{node=node*2+1+Number(v);if(node>=3&&!p.wins.includes('tale-'+book+'-'+node))p.wins.push('tale-'+book+'-'+node);M.render()});
 M.route('tales',()=>{
   const x=tales[book][node];
   return page(T('Story paths','故事分岔路'),row(b('ls-book',0,T('Rainy day','下雨天'),!book)+b('ls-book',1,T('Festival','慶典'),!!book))+
   box(p.wins.filter(k=>k.startsWith('tale-'+book+'-')).length+' / 4 '+T('endings','結局'),art(book?'puppy':'deer',node>=3?'celebrate':'think','ls-art')+line(x)+row(x[3]?x[3].split('|').map((a,i)=>b('ls-turn',i,a)).join(''):b('ls-book',book,T('Another path','另一條路')))))
 });
 const tests=[
 [['저는 학생(   ).','예요|이에요|해요|있어요',1,'After a final consonant use 이에요.','有收音時接 이에요。'],
 ['아침에 빵을 (   ).','먹어요|입어요|읽어요|타요',0,'먹다 means to eat.','먹다 是吃。'],
 ['오늘은 월요일입니다. 내일은 무슨 요일입니까?','금요일|수요일|화요일|토요일',2,'Tuesday follows Monday.','星期一之後是星期二。'],
 ['도서관 · 월요일 휴관 / 화~일 9시~18시. 언제 갈 수 있습니까?','월요일 낮|화요일 밤 9시|일요일 밤 8시|토요일 오전 10시',3,'Saturday at ten is within opening hours.','週六上午十點在開館時間內。'],
 ['집에서 학교(   ) 걸어서 가요.','까지|보다|도|하고',0,'까지 indicates the end point.','까지 表示終點。']],
 [['비가 많이 (   ) 소풍을 취소했어요.','오지만|와서|오려고|오면서',1,'The rain is the reason for cancelling.','下雨是取消的原因。'],
 ['시간이 (   ) 전화해 주세요.','있으면|있거나|있는데도|있다가',0,'으면 introduces a condition.','으면 表示條件。'],
 ['민수 씨는 운동을 시작한 지 두 달이 됐어요. 언제 시작했어요?','오늘|내일|두 달 전|두 달 후',2,'The period since starting is two months.','從開始至今過了兩個月。'],
 ['직접 먹어 (   ) 생각보다 맵지 않았어요.','보도록|보니까|보려고|보거나',1,'보니까 introduces a discovery after trying.','보니까 表示嘗試後的發現。'],
 ['공사로 인해 이번 주에는 정문 대신 후문을 이용해 주세요. 어디로 들어가야 합니까?','정문|공사장|옥상|후문',3,'대신 marks the replacement of the front entrance.','대신 表示改用後門代替正門。']]
 ];
 let exam,timer;
 const left=()=>Math.max(0,Math.ceil((exam.end-Date.now())/1000));
 function finish(){
   clearInterval(timer);exam.done=true;
   exam.score=tests[exam.id].filter((q,i)=>q[2]===exam.answers[i]).length;
   const mark='mock-'+exam.id+'-'+exam.score;
   if(!p.wins.includes(mark))p.wins.push(mark);
   M.save()
 }
 M.on('ls-test',v=>{
   clearInterval(timer);exam={id:+v,end:Date.now()+120000,answers:[]};
   timer=setInterval(()=>{if(!left()){finish();if(M.current==='mockexam')M.render()}else{const el=document.querySelector('#ls-clock');if(el)el.textContent=left()+' s'}},300);M.render()
 });
 M.on('ls-answer',v=>{if(!exam||exam.done)return;if(left())exam.answers.push(+v);if(!left()||exam.answers.length===tests[exam.id].length)finish();M.render()});
 M.route('mockexam',()=>{
   const intro='<p>'+T('Original reading drills · 5 questions in 2 minutes. The estimate covers this set only, not an official TOPIK score. Leaving the page keeps the timer running.','原創閱讀練習 · 兩分鐘五題。估計僅適用於本組，並非官方 TOPIK 成績。離開頁面仍會計時。')+'</p>';
   let html='';
   if(exam&&!exam.done&&!left())finish();
   if(!exam||exam.done)html=row(b('ls-test',0,T('Beginner','初級'))+b('ls-test',1,T('Intermediate','中級')));
   if(exam){
     const list=tests[exam.id],i=exam.answers.length;
     if(!exam.done)html=box((i+1)+' / 5 · <span id="ls-clock">'+left()+' s</span>','<p lang="ko">'+list[i][0]+'</p>'+row(list[i][1].split('|').map((x,j)=>b('ls-answer',j,x)).join('')));
     else html+=box(exam.score+' / 5 · '+(exam.score>=4?(exam.id?T('Intermediate reading','中級閱讀'):T('Beginner reading','初級閱讀')):T('Review this level','建議複習本級')),list.map(([q,a,k,en,zh],i)=>'<p>'+(exam.answers[i]===k?'✓':'✗')+' '+q+' → <b>'+a.split('|')[k]+'</b><br>'+T(en,zh)+'</p>').join(''))
   }
   return page(T('TOPIK practice','TOPIK 練習'),intro+html)
 });

 const samples=[
 ['bear','오늘도 네 자리 비워 뒀어!','I saved your seat again today!','今天也幫你留了座位！'],
 ['stone','오늘은 어떤 단어를 모을까?','Which words shall we collect today?','今天收集哪些單字呢？'],
 ['deer','나무 그늘에서 책 한 쪽만 읽을까?','Shall we read a page in the shade?','在樹蔭下讀一頁好嗎？'],
 ['cat','이어폰 한쪽 빌려줄까?','Want to borrow an earbud?','要借你一邊耳機嗎？'],
 ['duck','오늘의 문장, 준비됐어?','Ready for today’s sentence?','準備好今天的句子了嗎？'],
 ['puppy','나랑 한 판 할래?','Want to play a round with me?','要和我玩一局嗎？']
 ];
 M.loungeUI.samples=samples;
 let sample=0,media,localURL,session=0,recordTimer;
 const clearClip=()=>{if(localURL)URL.revokeObjectURL(localURL);localURL=null};
 function stop(){
   clearTimeout(recordTimer);
   if(media){const r=media;media=null;if(r.state!=='inactive')r.stop();r.stream.getTracks().forEach(t=>t.stop());M.sound.listen(false)}
 }
 const oldStop=M.stopMic;
 M.stopMic=()=>{session++;stop();clearClip();oldStop();
   document.querySelector('#ls-play')?.remove();document.querySelector('[data-act=ls-discard]')?.remove();if(M.current==='shadowlab')document.querySelector('#ls-rec')?.replaceChildren(T('Record','錄音'))};
 M.on('ls-sample',v=>{M.stopAudio();M.stopMic();sample=+v;M.render()});
 M.on('ls-record',async()=>{
   if(media){stop();return}
   M.stopAudio();M.stopMic();const token=session;
   let stream;
   try{
     stream=await navigator.mediaDevices.getUserMedia({audio:true});
     if(token!==session||M.current!=='shadowlab'){stream.getTracks().forEach(t=>t.stop());return}
     const r=new MediaRecorder(stream),chunks=[];
     r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
     r.onstop=()=>{
       if(token!==session)return;
       stop();
       if(chunks.length)localURL=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));
       M.render()
     };
     r.start();media=r;M.sound.listen(true);recordTimer=setTimeout(stop,15000);M.render()
   }catch{stream?.getTracks().forEach(t=>t.stop());stop();M.toast(T('Allow microphone access or practise aloud.','請允許麥克風權限或直接跟讀。'))}
 });
 M.on('ls-discard',()=>{M.stopMic();M.render()});
 M.on('ls-model',v=>{
   document.querySelector('#ls-play')?.pause();
   const [id,t]=samples[sample];M.speak(t,+v,id)
 });
 M.route('shadowlab',()=>{
   const [id,...x]=samples[sample];
   return page(T('Shadowing studio','跟讀錄音室'),row(samples.map(([key],i)=>b('ls-sample',i,h(M.name(key)),i===sample)).join(''))+
    box(h(M.name(id)),art(id,'happy','ls-art')+line(x)+
    (media?'':row(b('ls-model',1,T('Listen','聆聽'))+b('ls-model',.75,T('Slow','慢速'))))+
    '<p>'+T('Record up to 15 seconds on this device. Leaving clears the take. Compare the final sound and rhythm by ear.','本機錄音最多 15 秒，離開即清除。請仔細比較尾音和節奏。')+'</p>'+
    (window.MediaRecorder&&navigator.mediaDevices?.getUserMedia?'<button id="ls-rec" class="btn primary" data-act="ls-record">'+(media?T('Stop recording','停止錄音'):T('Record','錄音'))+'</button>':T('Recording unavailable here. Repeat aloud.','無法錄音，請大聲跟讀。'))+
    (localURL?'<audio id="ls-play" controls src="'+localURL+'"></audio>'+b('ls-discard','',T('Discard','刪除')):'')+row(go('sound',T('Speech recognition & dictation','語音辨識與聽寫')))))
 });
 document.addEventListener('play',e=>{if(e.target.id==='ls-play')M.stopAudio()},true);
})();
