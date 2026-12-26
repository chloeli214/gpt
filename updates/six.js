(()=>{
 'use strict';
 const M=ML,{S,T,h,art}=M,p=S.pocket,{b,go,box,row,line,samples}=M.loungeUI;
 const ids=samples.map(x=>x[0]),name=id=>h(M.name(id)),now=()=>new Date().getHours();
 let selected=S.profile.friend,call=-1,branch=0;
 const people=()=>row(ids.map(id=>b('six-pick',id,name(id),id===selected)).join(''));
 M.on('six-pick',id=>{M.stopAudio();call=-1;selected=id;M.render()});
 const greeting=()=>M.isBirthday()?['생일 축하해!','Happy birthday!','生日快樂！']:now()<6||now()>=21?['오늘도 수고했어. 잘 자!','You worked hard. Sleep well!','今天辛苦了，晚安！']:now()<12?['좋은 아침! 잘 잤어?','Good morning! Sleep well?','早安！睡得好嗎？']:['오늘도 만나서 반가워!','Good to see you today!','今天也很高興見到你！'];
 const notes=[
 ['딸기 향이 나네. 같이 먹자!','Smells like strawberries. Let’s eat!','有草莓香，一起吃吧！'],
 ['단어 하나하나가 다 보물이야.','Every word is a treasure.','每個單字都是寶物。'],
 ['오늘 읽은 문장에 책갈피를 꽂아 두자.','Let’s bookmark today’s sentence.','把今天的句子夾上書籤吧。'],
 ['오늘은 리듬을 잘 탔네!','You got the rhythm today!','今天很有節奏感！'],
 ['한 걸음 더 나아갔어. 멋진데!','One more step forward. Nice!','又前進一步，很棒呢！'],
 ['끝까지 해냈네! 하이파이브!','You made it! High five!','你做到了！擊掌！']
 ];
 const gentle=[
 ['따뜻한 차 한 잔 마시고 다시 해 보자.','Let’s have warm tea and try again.','喝杯熱茶再試吧。'],
 ['잊어도 괜찮아. 다시 만나면 더 반가울 거야.','It’s okay to forget. It’ll be nice to meet again.','忘記也沒關係，再遇見會更開心。'],
 ['어려운 문장은 천천히 나눠 읽어 봐.','Try reading difficult sentences in chunks.','難句可以分段慢慢讀。'],
 ['잘 안 들리면 한 번 더 들어 보자.','If it’s unclear, listen again.','聽不清就再聽一次。'],
 ['실수한 곳에 작은 별을 그려 두자.','Mark the mistake with a little star.','在錯處畫一顆小星星。'],
 ['이번엔 천천히 해 보자. 기다릴게!','Take your time. I’ll wait!','慢慢來，我等你！']
 ];
 const memories=[
 ['비 오는 날, 창가에 네 자리를 맡아 뒀어.','I saved you the window seat on a rainy day.','下雨天我幫你留了窗邊的座位。','우리가 나눈 케이크 맛을 기억해.','I remember the cake we shared.','我記得一起吃的蛋糕。'],
 ['바닷가에서 작은 조개를 찾았어.','I found a little shell on the beach.','我在海邊找到小貝殼。','그 안에 우리 둘만의 단어를 숨겼어.','I hid our secret word inside.','裡面藏了我們的暗語。'],
 ['책 사이에 단풍잎을 끼워 뒀어.','I pressed a maple leaf in a book.','我把楓葉夾在書裡。','그날의 숲 냄새가 아직도 나.','It still smells like the forest that day.','還有那天森林的香氣。'],
 ['처음으로 네 발소리를 녹음했어.','I recorded your footsteps for the first time.','我第一次錄下你的腳步聲。','빗소리랑 섞으니 노래가 됐어.','Mixed with rain, they became a song.','加上雨聲就成了一首歌。'],
 ['우리의 첫 편지를 접어 배를 만들었어.','I folded our first letter into a boat.','我把第一封信摺成小船。','그 배가 너한테 돌아왔어.','The boat found its way back to you.','小船又回到你身邊。'],
 ['공이 담장 너머로 날아갔어.','The ball flew over the fence.','球飛過了圍牆。','찾으러 갔다가 비밀 정원을 발견했지!','We found a secret garden looking for it!','找球時竟發現秘密花園！']
 ];
 const greet=()=>{
   const g=greeting(),id=S.profile.friend;
   return '<div class="ls-hello">'+art(id,now()>=21?'sleep':'wave')+'<div><b>'+name(id)+' ♡ '+h(S.profile.name||M.local?.name||'')+'</b><br>'+g[0]+'<br><small>'+T(g[1],g[2])+' · '+T('Goal','目標')+' '+S.profile.minutes+' min</small></div></div>'
 };
 M.sixHello=()=>greet();
 const group=[
 ['오늘 어디 갈까?','Where shall we go?','今天去哪？'],
 ['바다 어때? 조개 찾고 싶어.','The sea? I want to find shells.','海邊如何？我想找貝殼。'],
 ['난 조용한 숲도 좋아.','I like a quiet forest too.','我也喜歡安靜的森林。'],
 ['어디든 소리 녹음할래 ㅎㅎ','I’ll record the sounds anywhere haha.','去哪我都想錄音，哈哈。'],
 ['날씨부터 확인하자.','Let’s check the weather first.','先看看天氣吧。'],
 ['빨리 정하자!','Let’s pick quickly!','快決定吧！']
 ];
 const reply=[
 ['바다에 가자!','Let’s go to the sea!','去海邊吧！','파도 소리 들으면서 조개 찾자!','Let’s hunt for shells by the waves!','一起聽海浪找貝殼吧！'],
 ['숲에서 쉬자.','Let’s relax in the woods.','去森林休息吧。','나무 그늘에 책도 가져갈게.','I’ll bring a book for the shade.','我會帶書去樹蔭下看。'],
 ['오늘은 집에 있을래.','I want to stay home today.','我今天想留在家。','그럼 우리 집에서 보드게임 할까?','Then how about a board game at my place?','那來我家玩桌遊嗎？']
 ];
 reply.push(
  ['두 시에 만나자.','Let’s meet at two.','兩點見。','좋아, 두 시로 적어 둘게.','Okay, I’ll write down two.','好，我會記下兩點。'],
  ['점심 먹고 갈까?','Shall we go after lunch?','午餐後再去好嗎？','응! 내가 샌드위치 만들게.','Sure! I’ll make sandwiches.','好！我來做三明治。'],
  ['음악도 준비할까?','Shall we bring music too?','要準備音樂嗎？','좋아! 같이 들을 곡을 고르자.','Yes! Let’s choose something to listen to.','好！一起選歌吧。']
 );
 const bubble=(id,x)=>'<div class="ls-bubble">'+(id?art(id,'face'):'♡')+'<div><b>'+(id?name(id):T('Me','我'))+'</b>'+line(x)+'</div></div>';
 const context=()=>p.six.chat.at(-1);
 M.on('six-chat',v=>{p.six.chat=[...p.six.chat,+v].slice(-6);M.render();document.querySelector('#six-replies')?.scrollIntoView({block:'nearest'})});
 M.on('six-forget',()=>{p.six.chat=[];p.six.calls={};M.render()});
 M.route('sixchat',()=>M.phonePage(T('Six together','六人聊天室'),'<div class="ls">'+go('sixroom',T('Companions','夥伴'))+box(T('Guided group chat · our day off','引導式群聊 · 休假日'),
 group.map((x,i)=>bubble(ids[i],x)).join('')+p.six.chat.map(i=>bubble('',reply[i].slice(0,3))+bubble(['stone','deer','puppy','duck','bear','cat'][i],reply[i].slice(3))).join('')+
 '<div id="six-replies">'+row(reply.map((x,i)=>(context()<3)===(i>=3)?b('six-chat',i,x[0]):'').join(''))+'</div>'+go('sixroom',T('See their diaries','看夥伴日記')))+'</div>'));
 const say=()=>{const i=ids.indexOf(selected);return call===0?samples[i].slice(1):(branch?gentle:notes)[i]};
 M.on('six-call',v=>{
   if(v==='end'){M.stopAudio();call=-1;M.render();return}
   if(v!=='play'){
     if(v==='start')call=0;
     else{branch=+v;call=1;p.six.calls[selected]={date:M.day(),branch}}
     M.render()
   }
   M.speak(say()[0],S.prefs.speed,selected)
 });
 const phone=()=>box(T('Simulated voice call','模擬語音通話'),people()+art(selected,call===1?'happy':'wave','ls-art')+
   (call<0?b('six-call','start','☎ '+name(selected),true):line(say())+row(b('six-call','play',T('Replay','重播'))+b('six-call','end',T('End call','結束通話')))+
   (call===0?row(b('six-call',0,'좋아! 같이 하자.')+b('six-call',1,'잠깐만, 좀 어려워.')):go('shadowlab',T('Practise aloud','跟讀練習')))));
 const diary=()=>{
   const i=ids.indexOf(selected),last=p.six.calls[selected],date=M.day(),count=S.history.filter(x=>x.kind==='lesson'&&x.day===date).length;
   const topic=context(),passed=new Set(S.history.filter(r=>r.kind==='lesson'&&M.passed(r.id)).map(r=>r.id)).size;
   const milestone=[100,50,25,10,5,1].find(n=>passed>=n);
   return box(name(selected)+' · '+T('Diary','日記')+' ♡ '+date,
    line(count?['오늘 수업을 '+count+'번 마쳤어. 뿌듯해!',count+' lessons completed today. So proud!', '今天完成了 '+count+' 次課堂，真自豪！']:['오늘은 뭘 같이 배울까?','What shall we learn today?','今天一起學甚麼呢？'])+
    (milestone?line(['벌써 수업을 '+milestone+'개나 통과했어!','You’ve passed '+milestone+' lessons already!','已經通過 '+milestone+' 堂課了！']):'')+
    (last?'<small>'+last.date+' · '+T('Our last call','上次通話')+'</small>'+line((last.branch?gentle:notes)[i]):'')+
    (topic!==undefined?'<small>'+T('I remember your message','我記得你說過')+'</small>'+line(reply[topic].slice(0,3)):'')+
    '<p>'+T('Remembered on this pass · six latest replies and last call per companion.','此通行證記住最近六則回覆和每位夥伴最後一次通話。')+'</p>'+b('six-forget','',T('Clear conversation memories','清除對話回憶')))
 };
 const story=()=>{
   const i=ids.indexOf(selected),x=memories[i];
   return box(T('Friendship story','友誼故事'),M.friendMeter(selected)+[2,3].map((lv,k)=>M.friendship(selected)>=lv?art(selected,k?'celebrate':'happy','ls-art')+line(x.slice(k*3,k*3+3)):'<p>🔒 '+T('Friendship level ','好感度等級 ')+lv+'</p>').join('')+go('friend/'+selected,T('Spend time together','一起玩')))
 };
 M.asleep=()=>p.six.night&&(now()>=21||now()<7);
 M.on('six-night',()=>{p.six.night=!p.six.night;M.render()});
 M.sixNight=()=>row(b('six-night','',T('Sleepover','睡衣派對')+' · 21:00–07:00 · '+(p.six.night?T('On','開'):T('Off','關')),p.six.night)+go('sixroom',T('Companions','夥伴')));
 M.route('sixroom',()=>M.phonePage(T('We Little RIIZE','夥伴小聚'),'<div class="ls">'+greet()+row(go('sixchat',T('Group chat','群聊'))+go('messages',T('Letters & messages','信件與訊息'))+go('studyroom',T('Study room','自習室')))+phone()+diary()+story()+
 box(T('Sleepover','睡衣派對'),'<div class="ls-night">'+ids.map(id=>art(id,M.asleep()?'sleep':'moon-pajamas')).join('')+'</div>'+M.sixNight()+go('cottage',T('Visit cottage','前往小屋')))+
 box(T('Birthday party','生日派對'),(M.isBirthday()?M.vignette('birthday')+ids.map((id,i)=>bubble(id,[['생일 축하해!','Happy birthday!','生日快樂！'],['소원을 빌어 봐!','Make a wish!','許個願！'],['오늘은 네가 주인공이야!','Today is your day!','今天你是主角！']][i%3])).join(''):'')+
 b('events','',M.isBirthday()?T('Birthday gift & events','生日禮物與活動'):T('Set a birthday','設定生日')) )+'</div>'));
})();
