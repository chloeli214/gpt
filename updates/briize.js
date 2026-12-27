(()=>{
 'use strict';
 const M=ML,{S,btn,h,T,L,art}=M,p=S.pocket,page=M.parkPage;
 const go=(r,label)=>btn('go',r,label,'btn outline');
 const words=[
 ['최애','favourite member','最喜歡的成員'],['입덕','becoming a fan','入坑'],['포카','photocard','小卡'],['응원봉','lightstick','應援棒'],
 ['팬미팅','fan meeting','粉絲見面會'],['공연','performance','演出'],['예매','advance booking','預訂'],['좌석','seat','座位'],['공연장','concert venue','演出場地'],
 ['응원법','fan chant guide','應援方法'],['교환','exchange','交換'],['컴백','return with a new release','回歸'],['첫콘','first show in a concert run','首場演唱會'],['막콘','last show in a concert run','尾場演唱會']
 ];
 const phrases=[
 ['표 두 장 주세요.','Two tickets, please.','請給我兩張票。','표/ticket/票|두/two/兩|장/counter for flat objects/張|주세요./please give me/請給我','표 두 장 부탁드립니다.','표 두 장 줘.','표 2장 부탁해요!'],
 ['제 자리가 어디예요?','Where is my seat?','我的座位在哪裡？','제/my (modest)/我的（謙稱）|자리가/seat + subject marker/座位＋主格助詞|어디예요?/where is it?/在哪裡？','제 좌석은 어디입니까?','내 자리 어디야?','내 자리 어디지?'],
 ['입구가 어디예요?','Where is the entrance?','入口在哪裡？','입구가/entrance + subject marker/入口＋主格助詞|어디예요?/where is it?/在哪裡？','입구가 어디입니까?','입구 어디야?','입구 어디야??'],
 ['늘 응원할게요!','I’ll always cheer you on!','我會一直支持你！','늘/always/一直|응원할게요!/promise to support/承諾會應援','항상 응원하겠습니다.','늘 응원할게!','항상 응원할게요 🧡'],
 ['덕분에 힘이 나요.','You give me strength.','多虧你，我有了力量。','덕분에/thanks to you/多虧你|힘이/strength + subject marker/力量＋主格助詞|나요./comes up/產生','덕분에 힘이 납니다.','너 덕분에 힘이 나.','덕분에 힘나요 ㅎㅎ'],
 ['오늘 무대 정말 좋았어요!','I loved today’s performance!','今天的舞台真的很棒！','오늘/today/今天|무대/performance/舞台|정말/really/真的|좋았어요!/was great/很棒','오늘 무대가 정말 좋았습니다.','오늘 무대 진짜 좋았어!','오늘 무대 진짜 좋았어요 ㅠㅠ'],
 ['누가 최애예요?','Who is your favourite?','你的本命是誰？','누가/who as subject/誰（主語）|최애예요?/is your favourite?/是本命？','최애가 누구입니까?','최애 누구야?','최애 누구야 ㅎㅎ'],
 ['포카 교환할래요?','Want to trade photocards?','想交換小卡嗎？','포카/photocard/小卡|교환할래요?/would you like to trade?/想交換嗎？','포토 카드를 교환하시겠습니까?','포카 바꿀래?','포카 교환 가능해요?'],
 ['같이 갈까요?','Shall we go together?','一起去嗎？','같이/together/一起|갈까요?/shall we go?/去嗎？','함께 가시겠습니까?','같이 갈까?','같이 갈래?']
 ];
 M.clubTerms=[...words,...phrases].map(([ko,en,zh])=>({ko,en,zh}));
 const t=x=>T(x[1],x[2]),speak=x=>{
   const id=M.recordedReader?.(x,M.subjectReader()||S.profile.friend,true);
   const voice=id&&S.shelf.voice.fish&&M.followCompanion()&&M.hasRecording(id,x);
   const label=voice?M.name(id):T('Local reading','本機朗讀');
   return btn('speak',x,'♪ '+h(x)+' <small class="rl-reader">'+h(label)+'</small>','btn outline')
 };
 const label=i=>[T('Concert tickets','演唱會門票'),T('Fan meeting','見面會'),T('Fan café','粉絲咖啡室')][Math.floor(i/3)];
 const choice=(i,k)=>btn('rl-answer',k,phrases[k][0],'btn outline');
 let index=-1,answer=-1,queue=[],score=0,daily=false;
 const cycle=(id,label)=>btn('rl-cycle',id,label,'btn outline');
 const lesson=i=>{
   const row=phrases[i];
   return '<section class="panel"><h2>'+label(i)+'</h2><p>'+t(row)+'</p><div class="actions">'+[i,(i+1)%9,(i+5)%9].sort((a,b)=>a-b).map(k=>choice(i,k)).join('')+'</div>'+
   (answer<0?'':'<div class="rl-letter" role="status"><b>'+(answer===i?T('Correct!','答對了！'):T('Your choice means ','你選的是 ')+t(phrases[answer]))+'</b><p>'+speak(row[0])+'</p>'+
   row[3].split('|').map((x,k)=>btn('rl-part',i+'|'+k,x.split('/')[0],'btn outline')).join(' ')+
   '<p>'+T('Tap a word for its meaning.','點一下單詞查看意思。')+'</p>'+rows(row)+btn('rl-next','',T('Next','下一題'),'btn primary')+'</div>')+'</section>'
 };
 const rows=x=>[T('Formal','正式'),T('Polite','禮貌'),T('Casual · close friends','隨意 · 好友'),T('Text','短訊')].map((k,i)=>'<p><b>'+k+'</b> '+[x[4],x[0],x[5],x[6]][i]+'</p>').join('');
 M.on('rl-part',v=>{const [i,k]=v.split('|'),bit=phrases[i][3].split('|')[k].split('/');M.drawer(bit[0],'<p>'+t(bit)+'</p>')});
 M.on('rl-study',v=>{
   daily=v==='daily';score=0;answer=-1;
   const start=Math.floor(Date.parse(M.day())/86400000)%9;
   queue=daily?[...new Set([...p.mistakes,...Array.from({length:9},(_,i)=>(start+i)%9)])].filter(i=>i<9).slice(0,5):Array.from({length:3},(_,i)=>+v*3+i);
   index=queue.shift();M.go('briize')
 });
 M.on('rl-answer',v=>{
   if(index<0||answer>=0)return;
   answer=Number(v);p.mistakes=p.mistakes.filter(i=>i!==index);
   if(index===answer){score++;const win='fan-'+M.day().slice(0,7)+'-'+index;if(!p.wins.includes(win))p.wins.push(win)}
   else p.mistakes.push(index);
   M.render()
 });
 M.on('rl-next',()=>{
   if(index<0||answer<0)return;
   const last=index;
   index=queue.shift()??-1;answer=-1;
   if(index<0)M.reward(M.uid(),'game',daily?'fan-daily':'fan-'+Math.floor(last/3),score,daily?5:3,0);
   M.render(true)
 });
 const colours=['#ffe5ad','#ffa598','#baebff','#dec6ff','#acf6d4'];
 const completed=()=>p.wins.filter(x=>x.startsWith('fan-'+M.day().slice(0,7)+'-')).length;
 const glow=()=>'<div class="rl-glow"><div style="--glow:'+colours[p.ribbon]+'"><span>'+(completed()>=9?'🏆':['♡','🍓','⭐','🌙','🌷'][p.charm])+'</span></div></div>';
 const posts=[['오늘 처음으로 콘서트에 가요!','It’s my first concert today!','今天第一次去演唱會！','재밌게 보고 오세요!','Enjoy the show!','祝你看得開心！'],['다들 응원봉 챙겼어요?','Did everyone pack their lightstick?','大家帶了應援棒嗎？','네! 배터리도 챙겼어요.','Yes! I packed batteries too.','帶了！電池也帶了。']];
 M.forms['fan-reply']=data=>{
   const reply=String(data.get('reply')).trim();
   if(!/[가-힣]/.test(reply))return M.toast(T('Write your reply in Korean.','請用韓文回覆。'));
   M.drawer(T('Private practice','私人練習'),'<div class="rl-letter" lang="ko">'+h(reply)+'</div><p>'+T('Sample reply','回覆例子')+'</p>'+speak(posts[+data.get('post')][3])+btn('close','',T('Done','完成')))
 };
 M.on('rl-reply',v=>{const x=posts[+v];M.drawer(T('Practice reply · fictional','模擬回覆 · 虛構'),speak(x[3])+'<p>'+T(x[4],x[5])+'</p>'+go('chat',T('Continue practising','繼續練習')))});
 M.route('briize',()=>page('BRIIZE ♡ '+T('Fan club','粉絲會'),(index>=0?lesson(index):'<section class="panel"><h2>'+T('Comeback missions','回歸任務')+'</h2>'+
   btn('rl-study','daily',T('5-minute Korean','五分鐘韓語'),'btn primary')+
   '<div class="actions">'+[0,1,2].map(i=>btn('rl-study',i,label(i*3)+' · '+p.wins.filter(x=>x.startsWith('fan-'+M.day().slice(0,7)+'-')&&Math.floor(+x.slice(-1)/3)===i).length+'/3','btn outline')).join('')+'</div></section>')+
   '<section class="panel"><h2>'+T('Lightstick studio','應援棒工作室')+'</h2>'+glow()+'<p>'+T('Answer all 9 comeback questions correctly this month to display the trophy.','本月答對全部九道回歸問題即可展示獎盃。')+'</p><div class="actions">'+cycle('ribbon',T('Colour & ribbon','顏色及絲帶'))+cycle('charm',T('Charm','吊飾'))+go('memories',T('Monthly cards','每月卡片'))+'</div></section>'+
   '<section class="panel"><h2>'+T('Fictional fan café','模擬粉絲咖啡室')+'</h2>'+posts.map((x,i)=>'<div class="rl-letter">'+speak(x[0])+'<p>'+t(x)+'</p>'+'<form data-form="fan-reply" class="paper-form"><input type="hidden" name="post" value="'+i+'"><label class="field">'+T('Your practice reply · private','私人練習回覆')+'<input required name="reply" maxlength="200" lang="ko"></label><button class="btn outline">'+T('Compare','比較')+'</button></form>'+btn('rl-reply',i,T('Sample reply','回覆例子'))+'</div>').join('')+'</section>'+
   '<section class="panel"><h2>'+T('Fandom dictionary','粉絲用語')+'</h2>'+words.map(x=>'<p>'+speak(x[0])+' '+t(x)+'</p>').join('')+'</section>'+
   '<section class="panel"><h2>'+T('Texting translator · phrasebook','短訊翻譯 · 例句')+'</h2>'+phrases.map(x=>'<details><summary>'+t(x)+'</summary>'+rows(x)+'</details>').join('')+go('real',T('Everyday situations','生活情境'))+go('sound',T('Pronunciation coach','發音練習'))+'</section>'));
 M.route('mistakes',()=>{
   const misses=new Map();
   for(const a of S.attempts)if(!a.ok)misses.set(a.id,a);
   const entries=[...misses.values()].reverse().map(a=>{
    const l=M.C.lessons.find(x=>x.id===a.lesson),q=l&&M.questionPool(l).find(x=>x.id===a.id);if(!q)return '';
    const ans=q.accepted?.[0]??L(q.options?.[q.answer]);
    return '<article class="rl-letter"><b>'+h(L(q.prompt))+'</b><p>'+h(ans||'')+' '+h(L(q.explain))+'</p>'+go('lesson/'+l.id,T('Practise again','再練習'))+'</article>'
   }).join('');
   const terms=Object.keys(S.shelf.misses).map(ko=>btn('look-term',ko,h(ko)+' × '+S.shelf.misses[ko],'btn outline')).join('');
   return page(T('Mistake notebook','錯題本'),'<section class="panel">'+go('review',T('Personal review','個人複習'))+btn('cards-due','',T('Due cards','到期卡片'))+
    (entries+terms+p.mistakes.filter(i=>phrases[i]).map(i=>'<p>'+speak(phrases[i][0])+' '+t(phrases[i])+btn('rl-study',Math.floor(i/3),T('Retry','重試'))+'</p>').join('')||'<p>'+T('No missed questions yet.','暫時沒有錯題。')+'</p>')+'</section>')
 });
 let drink=-1;
 const drinks=[['딸기 라테','Strawberry latte','草莓拿鐵'],['유자차','Citron tea','柚子茶'],['아이스 아메리카노','Iced americano','冰美式咖啡']];
 M.on('rl-order',i=>{drink=+i;M.render()});
 M.route('cafe',()=>page(T('Strawberry café','草莓咖啡屋'),'<div class="panel">'+speak('뭐 드릴까요?')+'<div class="actions">'+drinks.map((x,i)=>btn('rl-order',i,t(x))).join('')+'</div>'+
  (drink<0?'':speak(drinks[drink][0]+' 한 잔 주세요.')+'<p>'+T('One '+t(drinks[drink])+', please.','請給我一杯'+t(drinks[drink])+'。')+'</p>'+art(S.profile.friend,'eat')+speak('네, 잠시만 기다려 주세요.'))+'</div>'));
})();
