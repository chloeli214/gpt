(()=>{
 'use strict';
 const M=ML,{S,T,h,btn,art,L}=M,p=S.pocket??=M.cleanPocket(),ids=M.friends.map(x=>x.id);
 const go=(path,title)=>btn('go',path,title,'btn outline');
 const day=()=>M.day(),month=()=>day().slice(0,7),hour=()=>new Date().getHours();
 const tick=()=>Math.floor(Date.now()/3600000),pick=()=>ids[(tick()+2)%6];
 const palettes=['#ffc8b4','#bce5dc','#d9cdf9','#ffd9e8'];
 const tags=['🍑','🍃','☁️','🌷'],weather=()=>p.sky||[1,2,1,3,1,2,4][Math.floor(tick()/4)%7];
 const nowFriend=ids[Math.floor(Math.random()*ids.length)];
 const own=x=>p.wins.includes(x),win=x=>{if(!own(x)){p.wins.push(x);M.save()}};
 M.phonePage=(title,body)=>'<main id="main" class="shell narrow rl-page">'+M.backbar(T('My phone','我的手機'),'phone')+'<h1>'+title+'</h1>'+body+'</main>';
 const page=M.phonePage;
 M.driveUI();M.bindSync();
 const timeGreeting=()=>hour()<6||hour()>=21?['잘 자, 좋은 꿈 꿔!','Good night, sweet dreams!','晚安，做個好夢！']:hour()<12?['좋은 아침! 잘 잤어?','Morning! Did you sleep well?','早安！睡得好嗎？']:['잠깐 같이 걸을래?','Want to walk for a bit?','要一起散步嗎？'];
 const weekOld=()=>!p.lastBackup||Date.parse(day())-Date.parse(p.lastBackup)>=604800000;
 const weatherIcon=()=>['✨','☀️','🌦️','🍂','❄️'][weather()];
 const path=()=>p.resume.startsWith('lesson/')&&!M.C.lessons.some(l=>'lesson/'+l.id===p.resume)?'ticket':p.resume;
 M.phoneBar=()=>'<div class="rl-bar">'+btn('go','phone','<span>♡</span> '+T('My phone','我的手機')+(M.newMail()?' • '+M.newMail():''),'rl-call')+
   btn('go',path(),T('Continue learning','繼續學習')+' →','rl-next')+btn('go','outings',weatherIcon()+' '+T('Today','今天'),'rl-next')+'</div>';
 M.phonePhase=()=>{
   document.body.classList.toggle('rl-night',p.night);
   if(/^(lesson\/[^/]+|ticket|cards|review|sound|patterns|grammar|briize|reading|studio|journal|guided|chat)$/.test(M.current))p.resume=M.current
 };
 M.afterPhone=route=>{
   if(route==='park'){
     const top=document.querySelector('.rl-bar');
     if(top)top.insertAdjacentHTML('afterend','<div class="ls-welcome">'+(hour()<12||M.isBirthday()?M.sixHello():'')+go('studyroom',T('Study room','自習室'))+go('sixroom',T('We Little RIIZE','夥伴小聚'))+'</div>');
     const map=document.querySelector('.map-plane');
     if(map&&weather()!==1)map.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="rl-weather">'+Array.from({length:34},(_,i)=>'<i style="left:'+i*41%99+'%;top:'+i*23%97+'%;animation-delay:-'+i*.43+'s">'+['','','╱','🍁','❄'][weather()]+'</i>').join('')+'</div>');
   }
   if(route==='park'&&Math.random()<.35&&!own('hello-'+day())){
     const el=document.querySelector('.rl-bar');if(el)el.insertAdjacentHTML('afterend',btn('rl-hello',nowFriend,art(nowFriend,'wave')+' '+h(M.name(nowFriend))+' · 잠깐 이야기할까?','rl-hello'))
   }
   const el=document.querySelector('#rl-count');
   if(route==='phone'&&el)M.inboxCount().then(a=>{if(a&&el.isConnected)el.textContent=T(a[0]+' requests · '+a[1]+' updates today',a[0]+' 個邀請 · 今天 '+a[1]+' 個動態')}).catch(()=>{if(el.isConnected)el.textContent=T('Friends offline','好友功能離線')})
 };
 const cycle=(key,label)=>btn('rl-cycle',key,label,'btn outline');
 const range={paper:4,rim:4,icons:3,charm:5,ribbon:5,sky:5,window:4,frame:3};
 M.on('rl-cycle',key=>{if(Object.hasOwn(range,key))p[key]=(p[key]+1)%range[key];else if(['lamp','night','rest'].includes(key))p[key]=!p[key];M.render()});
 const apps=[
 ['studyroom','📚','Study room','自習室'],['sixroom','🌙','We Little','夥伴小聚'],['sixchat','💭','Group chat','群聊'],
 ['circle','💌','Friends','好友'],['briize','🧡','BRIIZE','粉絲天地'],['outings','🎡','Outings','遊樂日誌'],
 ['messages','💬','Messages','訊息'],['missions','🎯','Missions','任務'],['memories','🎀','Collect','收藏'],
 ['cottage','🏡','Home','小屋'],['photo','📷','Booth','拍貼'],['album','🌸','Album','相簿'],
 ['mistakes','📓','Mistakes','錯題本'],['sound','🎙️','Pronounce','發音'],['dictionary','📖','Words','單字'],
 ['stats','🗓️','Calendar','日曆'],['drive','🔐','Backup','備份'],['settings','⚙️','Settings','設定']
 ];
 M.on('rl-app',x=>x==='settings'?M.actions.preferences():M.go(x));
 M.route('phone',()=>{
   const g=timeGreeting();
   return '<main class="shell narrow rl-page" id="main">'+M.backbar()+
    '<div class="rl-device" style="--case:'+palettes[p.rim]+';--paper:'+palettes[p.paper]+';--radius:'+['30%','50%','12%'][p.icons]+'"><div class="rl-clock"><span>'+day()+'</span><b>RIIZING ♡</b><span>'+weatherIcon()+' '+new Date().toTimeString().slice(0,5)+'</span></div>'+
    '<button class="rl-widget" data-act="go" data-v="messages">'+art(S.profile.friend,hour()>=21?'sleep':'wave')+'<span><b>'+h(M.name(S.profile.friend))+'</b><br>'+g[0]+'<br><small>'+T(g[1],g[2])+'</small></span></button>'+
    '<div class="rl-apps">'+apps.map(([route,ic,en,zh],i)=>btn('rl-app',route,'<span style="background:'+palettes[(i+1)%4]+'">'+ic+'</span>'+T(en,zh),'rl-app')).join('')+'</div>'+
    '<div class="rl-inbox">'+btn('p-float','',T('Ask your companion','詢問夥伴'),'rl-next')+'<b>'+T('On this device','這部裝置')+'</b>'+btn('go','circle','<span id="rl-count">'+T('Friends offline','好友功能離線')+'</span> →','rl-next')+
     btn('mailbox','',M.newMail()+T(' unread letters',' 封未讀信件'),'rl-next')+
     (weekOld()?btn('go','drive',T('Time to back up your pass','記得備份通行證'),'rl-next'):'')+
     btn('go','memories',month()+' · '+T('Monthly cards','每月卡片'),'rl-next')+'</div></div>'+
    '<section class="panel"><h2>'+T('Make it yours','自訂手機')+'</h2><div class="actions">'+cycle('paper',tags[p.paper]+T('Wallpaper','桌布'))+cycle('rim',T('Case','手機殼'))+cycle('icons',T('Icons','圖示'))+cycle('night',T('Evening colours','夜間色彩')+(p.night?' ✓':''))+'</div>'+
    '<div class="actions">'+btn('install','',T('Add to Home Screen','加入主畫面'))+btn('download','',T('Offline pack','下載離線教材'))+btn('preferences','',T('Text size & motion','文字大小及動態'))+'</div></section></main>'
 });
 const locations=[['Café','咖啡店','cafe'],['Ferris wheel','摩天輪','wheel'],['Garden','花園','garden'],['Gift shop','禮品店','shop'],['Arcade','遊戲中心','arcade'],['Theatre','劇場','theatre']];
 const voices=[
 ['오늘도 한 걸음씩!','One step at a time!','每天進步一點！'],['같이 간식 먹을까?','Want a snack together?','一起吃點心嗎？'],
 ['오늘 배운 거 기억나?','Remember what you learnt today?','還記得今天學了甚麼嗎？'],['책 한 권 골라 볼래?','Want to pick a book?','想選一本書嗎？'],
 ['우리 팀 최고야!','Our team is the best!','我們這隊最棒！'],['오늘도 와 줘서 고마워!','Thanks for visiting again!','謝謝你今天又來！']
 ];
 M.phoneRecordings=new Set(voices.map(x=>x[0]));
 const chatLine=(id,row)=>'<article class="rl-chat type-'+ids.indexOf(id)+'">'+art(id,'happy')+'<div><b>'+h(M.name(id))+'</b><p lang="ko">'+row[0]+'</p><small>'+T(row[1],row[2])+'</small></div>'+btn('rl-say',id+'|'+row[0],'♪','btn outline')+'</article>';
 M.on('rl-say',v=>{const [id,text]=v.split('|');M.speak(text,S.prefs.speed,id)});
 M.route('messages',()=>page(T('Companion messages','夥伴訊息'),chatLine(S.profile.friend,M.isBirthday()?['생일 축하해!','Happy birthday!','生日快樂！']:timeGreeting())+
  '<p>'+T('Your goal','你的目標')+' · '+S.profile.minutes+' min '+go(path(),T('Study together','一起學習'))+'</p>'+
  ids.map((id,i)=>chatLine(id,voices[i])+go('friend/'+id,T('Visit','探訪')+' · '+h(M.name(id)))+
   (M.friendship(id)>=2?'<div class="rl-letter">'+T('A friendship memory','友誼故事')+' · '+stories[i][0]+'<br>'+T(stories[i][1],stories[i][2])+'</div>':'')).join('')+btn('mailbox','',T('Open letters','打開信件'))));
 M.on('rl-hello',id=>{
   win('hello-'+day());
   M.drawer(h(M.name(id)),chatLine(id,voices[ids.indexOf(id)])+btn('rl-chatback',id,'응, 좋아! · '+T('Sure!','好呀！'),'btn primary'))
 });
 M.on('rl-chatback',id=>M.drawer(h(M.name(id)),chatLine(id,['같이 놀자!','Let’s hang out!','一起玩吧！'])+go('outings',T('Explore together','一起遊玩'))));
 M.forms.party=data=>{
   const id=data.get('cast'),date=data.get('partydate');if(!ids.includes(id)||!/^\d{4}-\d\d-\d\d$/.test(date))return;
   p.parties[id]=date.slice(5);M.render()
 };
 const party=()=>'<section class="panel"><h2>'+T('Companion birthdays','夥伴生日')+'</h2><p>'+T('Choose a pretend birthday for each character. Only the month and day are saved.','為角色自訂生日。只會記錄月份和日期。')+'</p><form data-form="party" class="paper-form"><select name="cast" aria-label="'+T('Character','角色')+'">'+ids.map(id=>'<option value="'+id+'">'+h(M.name(id))+' '+p.parties[id]+'</option>').join('')+'</select><input aria-label="'+T('Celebration date','慶祝日期')+'" type="date" name="partydate" required><button class="btn outline">'+T('Save birthday','儲存生日')+'</button></form>'+ids.filter(id=>p.parties[id]===day().slice(5)).map(id=>chatLine(id,['생일을 기억해 줘서 고마워!','Thanks for remembering my birthday!','謝謝你記得我的生日！'])+btn('photo-with',id,'🎂 '+T('Birthday photo','生日合照'))).join('')+'</section>';
 const stories=[
 ['처음 만난 날, 같이 길을 잃었지.','We got lost together the day we met.','初次見面時，我們一起迷了路。'],
 ['빵을 반으로 나눠 먹었어.','We shared a bun.','我們分了一個麵包吃。'],
 ['비가 와서 우산을 같이 썼어.','It rained so we shared an umbrella.','下雨了，我們一起撐傘。'],
 ['네가 추천한 책을 다 읽었어.','I finished the book you recommended.','我讀完了你推薦的書。'],
 ['같이 춤추다가 넘어졌어.','We fell over while dancing together.','我們一起跳舞時跌倒了。'],
 ['우리 첫 사진을 아직도 간직하고 있어.','I still keep our first photo.','我依然珍藏我們第一張合照。']
 ];
 const spots=()=>ids.map((id,i)=>[id,locations[(i+tick())%6]]);
 const activity=()=>new Set(S.history.filter(r=>r.xp>0).map(r=>r.day));
 let trip=0;
 M.on('rl-trip',v=>{trip=+v;M.render()});
 M.on('rl-egg',v=>{win('egg-'+v);M.toast(T('Hidden sticker found!','找到隱藏貼紙！'));M.render()});
 M.route('outings',()=>{
   const [id,place]=spots()[trip],key=place[2];
   const forecast=[T('Automatic','自動'),T('Sunny','晴天'),T('Rain','下雨'),T('Leaves','落葉'),T('Snow','下雪')];
   const target={wheel:'ride',arcade:'claw',cafe:'cafe',shop:'shop',garden:'photo',theatre:'briize'}[key];
   return page(T('Around the park','遊園日誌'),'<section class="panel"><div class="actions">'+cycle('sky',weatherIcon()+' '+forecast[p.sky])+btn('phase','',T('Park time','樂園時段'))+'</div><p>'+T('A new stop every hour. Tap a friend to find them.','每小時更換地點，輕按夥伴尋找他們。')+'</p><div class="rl-cast">'+spots().map(([x,l],i)=>btn('rl-trip',i,art(x,'walk')+T(l[0],l[1]),'rl-cast-btn')).join('')+'</div></section>'+
    '<div class="rl-scene"><img src="./assets/town/'+key+'.svg" alt="">'+art(id,'wave')+(own('egg-'+key)?'':btn('rl-egg',key,'✦','rl-egg'))+'</div>'+chatLine(id,voices[trip])+go(target,T('Explore','探索')+' · '+T(place[0],place[1]))+
    '<div class="panel actions">'+go('ride',T('Ferris wheel','摩天輪'))+go('claw',T('Claw machine','夾公仔機'))+go('cafe',T('Order a drink','點飲品'))+
    (activity().size>=3?go('secret',T('Moon garden','月光花園')):T('Study on 3 days to unlock the moon garden.','學習三天解鎖月光花園。'))+'</div>')
 });
 M.route('secret',()=>page(T('Moon garden','月光花園'),activity().size>=3?'<section class="rl-moon">'+art(pick(),'moon-pajamas')+chatLine(pick(),['별을 세어 볼까?','Shall we count the stars?','一起數星星嗎？'])+go('photo',T('Take a picture','拍照'))+'</section>':'🔒'));
 let riding=false;
 M.on('rl-ride',()=>{riding=!riding;M.render()});
 M.route('ride',()=>page(T('Ferris wheel','摩天輪'),'<div class="rl-ride"><div class="'+(riding?'rl-spin':'')+'">'+ids.map((x,i)=>'<span style="--i:'+i+'">'+art(x,'idle')+'</span>').join('')+'</div></div>'+btn('rl-ride','',riding?T('Stop','停下'):T('Ride together','一起乘坐'),'btn primary')+chatLine(pick(),riding?['와, 정말 높다!','Wow, so high!','嘩，真高！']:['같이 탈래?','Want to ride?','一起坐嗎？'])));
 let claw='';
 M.on('rl-grab',i=>{
   if(!activity().has(day())||own('claw-'+day()))return;
   if(String((new Date().getDate()+hour())%3)===i){win('claw-'+day());claw=''}else claw=T('Almost! Try the next slot.','差一點！試試旁邊。');
   M.render()
 });
 M.route('claw',()=>page(T('Claw machine','夾公仔機'),'<div class="panel"><h2>'+T('One sticker per study day','每個學習日一張貼紙')+'</h2>'+
  (own('claw-'+day())?art(pick(),'celebrate')+' ✓':activity().has(day())?'<div class="rl-cast">'+ids.slice(0,3).map((x,i)=>btn('rl-grab',i,'🪝'+art(x,'idle'),'rl-cast-btn')).join('')+'</div>'+claw:go('ticket',T('Earn XP to play','賺取經驗值後可玩')))+go('memories',T('My stickers','我的貼紙'))+'</div>'));
 M.route('memories',()=>{
   const d=new Date(),n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),studied=activity();
   const months=[...new Set([month(),...Array.from(studied,x=>x.slice(0,7))])].sort().reverse();
   return page(T('My collection','我的收藏'),party()+'<section class="panel"><h2>'+month()+' · '+T('Attendance','簽到')+'</h2><div class="rl-grid">'+Array.from({length:n},(_,i)=>{
     const date=month()+'-'+String(i+1).padStart(2,'0');return '<span class="'+(S.plus.visits.includes(date)?'visited':'')+'">'+(studied.has(date)?'♥':i+1)+'</span>'
   }).join('')+'</div><p>'+T('Peach = visit · ♥ = earned XP','桃色代表到訪 · ♥ 代表獲得經驗值')+'</p>'+go('missions',T('Daily gifts','每日禮物'))+go('shop',T('Seasonal shop & surprise boxes','季節商店及驚喜盒'))+'</section>'+
    '<section class="panel"><h2>'+T('Sticker book','貼紙冊')+'</h2>'+locations.map((l,i)=>own('egg-'+l[2])?['🌷','🎠','🌱','🎁','🎮','🎤'][i]:'◇').join(' ')+p.wins.filter(x=>x.startsWith('claw-')).map(()=> ' 🧸').join('')+' '+go('passport',T('Passport','護照'))+'</section>'+
    months.map(m=>{const count=[...studied].filter(x=>x.startsWith(m)).length;return '<section class="panel"><h2>'+m+' · '+T('Study days','學習日')+' '+count+'</h2><div class="rl-cast">'+ids.map((id,i)=>'<div class="rl-card '+(count>i?'':'locked')+'">'+art(id,['winter','spring','summer','autumn'][Math.floor((+m.slice(-2)%12)/3)])+'<b>'+(count>i?h(M.name(id)):'🔒 '+(i+1))+'</b></div>').join('')+'</div></section>'}).join(''))
 });
})();

(()=>{
 const M=ML,{S,T,btn}=M,p=S.pocket;
 M.showPrint=canvas=>{
   const url=canvas.toDataURL('image/png');
   M.drawer(T('Photo print','照片'),'<img style="width:100%;border-radius:16px" alt="RIIZING LAND" src="'+url+'"><a class="btn primary" download="RIIZING-'+M.day()+'.png" href="'+url+'">'+T('Save PNG','儲存 PNG')+'</a>')
 };
 M.on('rl-pair',v=>{
   const [a,b,level]=v.split('|').map(Number);
   const pair=[a,b].map((n,i)=>M.art(M.friends[n].id,i?'happy':'wave'));
   M.drawer(T('Bestie photo booth','好友拍貼'),'<div class="rl-pair frame-'+p.frame+'">'+pair.map(x=>'<span>'+x+(level>1?'🎀':'♡')+'</span>').join('')+'</div><div class="actions">'+btn('rl-frame',v,T('Next frame','下一個相框'))+btn('rl-print',level,T('Make a print','製作相片'),'btn primary')+'</div>')
 });
 M.on('rl-frame',v=>{p.frame=(p.frame+1)%3;M.save();M.actions['rl-pair'](v)});
 M.on('rl-print',async level=>{
   const el=document.querySelector('.rl-pair');if(!el)return;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=1080;canvas.height=840;
   ctx.fillStyle=getComputedStyle(el).backgroundColor;ctx.fillRect(0,0,1080,840);ctx.fillStyle='#fffaf1';ctx.fillRect(36,36,1008,640);
   for(const [i,img] of [...el.querySelectorAll('img')].entries()){
     await img.decode();ctx.drawImage(img,50+i*490,83,480,480);ctx.fillStyle='#aa5666';ctx.textAlign='center';ctx.font='58px sans-serif';ctx.fillText(+level>1?'🎀':'♡',294+i*490,630)
   }
   ctx.font='bold 46px sans-serif';ctx.fillStyle='#593d44';ctx.fillText('RIIZING LAND   ♡   '+M.day(),540,774);M.showPrint(canvas)
 });
})();

(()=>{
 const M=ML,{T,btn,h,S}=M;
 const place=M.routes.place;
 M.routes.place=id=>{
   const html=place(id);
   const offer={
     wheel:['ride','Ride the Ferris wheel','乘搭摩天輪'],
     arcade:['claw','Try the claw machine','玩夾公仔機'],
     cafe:['cafe','Order a drink','點飲品'],
     theatre:['briize','Visit the BRIIZE fan club','去粉絲會'],
     garden:['outings','Explore with a companion','跟夥伴探索'],
     post:['messages','Read companion messages','查看夥伴訊息']
   }[id];
   if(!offer)return html;
   const [route,en,zh]=offer;
   return html.replace(/<main[^>]*>/,opening=>opening+'<div class="rl-bar">'+btn('go',route,T(en,zh),'rl-call')+btn('go','phone',T('My phone','我的手機'),'rl-next')+'</div>')
 };
 const settings=M.settings;
 M.settings=()=>'<div class="actions">'+btn('go','drive',T('Encrypted backup','加密備份'),'btn outline')+btn('go','phone',T('My phone','我的手機'),'btn outline')+'</div>'+settings();
})();

;
(()=>{
 'use strict';
 const M=ML,{S,btn,h,T,L,art}=M,p=S.pocket,page=M.phonePage;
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
 for(const row of [...words,...phrases])M.phoneRecordings.add(row[0]);
 const t=x=>T(x[1],x[2]),speak=x=>btn('speak',x,'♪ '+x,'btn outline');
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

;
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

;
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

;
(function(){
  'use strict';
  const M=ML,{S,T,h,icon,btn,iconBtn}=M;
  const app=document.querySelector('#app'),dialog=document.querySelector('#drawer');
  if(M.loadFailed){
    M.current='recovery';
    app.innerHTML=`<main class="shell narrow"><section class="panel"><h1>${T('Pass could not be read','無法讀取護照')}</h1><p>${T('Saving is paused to protect your data. Keep a private copy before trying again.','為保護資料，已暫停儲存。重試前請先保留私人備份。')}</p><button class="btn primary">${T('Export original data','匯出原始資料')}</button></section></main>`;
    app.querySelector('button').onclick=()=>M.exportPass(M.local.raw);return
  }
  M.on('retry-save',async()=>{M.local.retry();try{await M.local.flush();M.toast(T('Saved','已儲存'))}catch{}});
  let activeAt=Date.now();
  const validPath=v=>{
    const [route,argument,extra]=String(v||'').split('/');
    if(!Object.hasOwn(M.routes,route)||extra)return false;
    if(route==='friend')return M.friends.some(f=>f.id===argument);
    if(route==='place')return M.places.some(p=>p.id===argument);
    if(route==='lesson')return M.C.lessons.some(l=>l.id===argument);
    if(['reading-work','revision','checkpoint'].includes(route))return M.C.chapters.some(ch=>ch.id===argument);
    return !argument;
  };
  const initial=S.joined?'park':'welcome';
  M.current=validPath(location.hash.slice(1))?location.hash.slice(1):validPath(S.last)&&(S.joined||S.wizard||S.history.length)?S.last:initial;
  if(!S.joined&&S.wizard?.step===2&&!S.history.length)M.current='welcome';
  if(S.joined&&M.current==='welcome'&&!S.wizard)M.current=S.last==='ticket'?'ticket':'park';
  if(!S.joined&&!S.wizard&&!location.hash&&!S.history.length)M.current='welcome';
  function header(){
    const tabs=[['park','map',T('Park map','樂園地圖')],['trail','train',T('Lessons','課程')],['ticket','ticket',T('Daily plan','今日計劃')],['passport','passport',T('Passport','集章護照')]];
    const active=({'place/train':'trail','place/ticket':'ticket','place/stamps':'passport'})[M.current]||M.current;
    return `<header class="app-header"><div class="shell head-inner">
      <button class="brand" data-act="go" data-v="park"><img width="44" height="44" src="./assets/icon.svg" alt=""><span>RIIZING LAND<small lang="ko">라이징 랜드</small></span></button>
      <nav aria-label="${T('Main navigation','主要導覽')}">${tabs.map(([route,key,label])=>`<button data-act="go" data-v="${route}" ${route===active?'aria-current="page"':''}>${icon(key)}<span>${label}</span></button>`).join('')}</nav>
      <div class="header-tools">${M.radioLaunch()}${iconBtn('search-open','',T('Korean dictionary','韓語字典'),'book','icon-btn wide-dict')}${iconBtn('guide','',T('Park directory','設施指南'),'list','icon-btn mobile-directory')}${btn('lang',S.lang==='en'?'zh':'en',S.lang==='en'?'繁中':'EN','lang-btn','globe')}${iconBtn('preferences','',T('Settings','設定'),'settings')}<button class="user-pic" data-act="go" data-v="cottage" aria-label="${T('My Cottage','我的小屋')}">${M.avatar('avatar')}</button></div></div></header>`;
  }
  M.render=(top=false)=>{
    M.phonePhase();M.refreshGreeting();
    M.visitDay();
    const [route,arg]=M.current.split('/'),setup=route==='welcome';
    const prevScroll=document.querySelector('.map-scroll'),scrollX=prevScroll?.scrollLeft,scrollY=prevScroll?.scrollTop;
    document.documentElement.lang=S.lang==='en'?'en':'zh-Hant';
    document.documentElement.style.setProperty('--ko-size',S.prefs.size+'px');
    document.body.classList.toggle('still',!S.prefs.motion);document.body.classList.toggle('is-setup',setup);
    const render=M.routes[route]||M.routes.park;
    app.innerHTML=(setup?'':header())+M.musicBar()+render(arg);
    if(!S.prefs.motion){const layer=app.querySelector('mallang-scenery');if(layer){layer.setAttribute('paused','');layer.sync?.()}}
    if(!setup){
      const target=app.querySelector('main .backbar,main .rl-bar');
      if(target)target.insertAdjacentHTML('beforeend',M.lensButton())
    }
    M.afterPhone(route);M.afterLife?.(route,arg);M.readAlong?.(app,route);M.floatTutor?.();M.sound.sync();M.afterExtras(route);M.warmVoices?.();
    if(route==='park'){
      M.afterMap();const map=app.querySelector('.map-scroll');if(map){map.scrollLeft=scrollX??(map.scrollWidth-map.clientWidth)/2;map.scrollTop=scrollY??0}
    }
    if(top){window.scrollTo(0,0);const main=app.querySelector('main');if(main){main.tabIndex=-1;main.focus({preventScroll:true})}}
    M.save()
  };
  function openRoute(path){
    M.closeDrawer();M.endGreeting?.();M.exitLife?.();M.stopAudio();M.stopMic();M.friendPose=null;
    document.body.classList.remove('peek');M.current=validPath(path)?path:'park';S.last=M.current;M.render(true)
  }
  M.go=path=>{
    if(path==='welcome'&&S.joined&&!S.wizard)path='ticket';
    if(location.hash!=='#'+path)history.pushState(null,'','#'+path);
    openRoute(path)
  };
  M.on('go',M.go);
  M.on('lang',v=>{S.lang=v==='zh'?'zh':'en';M.render()});
  window.addEventListener('popstate',()=>{let path=location.hash.slice(1)||initial;if(path==='welcome'&&S.joined&&!S.wizard)path='park';openRoute(path)});
  window.addEventListener('keydown',e=>{
    if(document.getElementById('radio-room')?.open)return;
    if(e.key==='Escape'&&!dialog.open&&document.querySelector('.wide-map'))M.actions['map-wide']();
    if(dialog.open||e.metaKey||e.altKey||e.ctrlKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(/^[1-4]$/.test(e.key))document.querySelectorAll('.option-list .choice-btn:not(:disabled)')[+e.key-1]?.click()
  });
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-act]');if(!el||el.disabled||M.local.replacing||M.trading)return;
    activeAt=Date.now();const action=el.dataset.act;const fn=M.actions[action];if(!fn)return;
    M.sound.click(action,el.dataset.v||'');
    fn(el.dataset.v??'',el)
  });
  document.addEventListener('submit',e=>{const name=e.target.dataset.form;if(!name)return;e.preventDefault();if(!['media-answer','dictate'].includes(name))M.sound.cue('click');M.forms[name]?.(new FormData(e.target))});
  document.addEventListener('change',e=>{const el=e.target;if(el.dataset.change)M.changes[el.dataset.change]?.(el)});
  document.addEventListener('input',e=>{
    const {name,value}=e.target;if(!name)return;activeAt=Date.now();
    if(name==='journal'){S.draft=value;M.save()}
    if(name==='name'){S.profile.name=value.slice(0,32);M.save()}

    if(name==='minutes'&&e.target.validity.valid){S.profile.minutes=Number(value);S.plan=null;M.save()}
  });
  document.addEventListener('keydown',()=>{activeAt=Date.now()});
  document.addEventListener('visibilitychange',()=>{activeAt=Date.now();if(document.hidden){M.stopAudio();M.stopMic();M.save()}});
  window.addEventListener('pagehide',M.save);
  setInterval(()=>{if(document.hidden||M.sleeping||Date.now()-activeAt>90000)return;
    if((['post','place/post'].includes(M.current)&&document.querySelector('[name=journal]'))||['briize','lesson','cards','dictionary','journal','favourites','patterns','review','match','quiz','chat','guided','workshop','notebook','reading-work','revision','checkpoint','sound','studio','lexicon','grammar','real','reading'].includes(M.current.split('/')[0])||(M.current==='welcome'&&S.wizard?.step===6)){
      const day=M.day();if(['chat','guided'].includes(M.current)&&M.isTalking())M.activity().chat++;
      S.seconds[day]=(S.seconds[day]||0)+1;if(S.seconds[day]%10===0)M.save()
    }
  },1000);
  let phase=M.phase();
  setInterval(()=>{if(M.current!=='park'||document.hidden||document.querySelector('.town-bubble'))return;
    if(M.sleeping)return;
    if(phase!==M.phase()){phase=M.phase();M.render()}
    if(!S.prefs.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const pair=M.shuffle([['stone','puppy'],['cat','deer'],['bear','duck']])[0];
    for(const id of pair){const elem=document.querySelector('.w-'+id);if(!elem)continue;
      const img=elem.querySelector('img');elem.classList.add('greeting');img.src=`./assets/friends/${id}/wave.svg`;
      setTimeout(()=>{if(!elem.isConnected)return;elem.classList.remove('greeting');if(img.dataset.talking||M.sleeping)return;img.src=`./assets/friends/${id}/${M.getPose(id,'walk')}.svg`},3000)}
  },16500);
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();M.installEvent=e});
  if(M.canCache()){
    M.swRegistration=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>null);
    M.checkPack()
  }

 S.last=M.current;M.render();
  if(S.audio.enabled&&!S.audio.paused&&!S.audio.muted&&S.audio.music&&!M.loadFailed)M.sound.userGesture();
})();
