(()=>{
 'use strict';
 const M=ML,{S,T,h,btn,art,L}=M,p=S.pocket??=M.cleanPocket(),ids=M.friends.map(x=>x.id);
 const go=(path,title)=>btn('go',path,title,'btn outline');
 const day=()=>M.day(),month=()=>day().slice(0,7),hour=()=>new Date().getHours();
 const tick=()=>Math.floor(Date.now()/3600000),pick=()=>ids[(tick()+2)%6];
 const weather=()=>p.sky||[1,2,1,3,1,2,4][Math.floor(tick()/4)%7];
 const nowFriend=ids[Math.floor(Math.random()*ids.length)];
 const own=x=>p.wins.includes(x),win=x=>{if(!own(x)){p.wins.push(x);M.save()}};
 M.parkPage=(title,body)=>'<main id="main" class="shell narrow rl-page">'+M.backbar()+'<h1>'+title+'</h1>'+body+'</main>';
 const page=M.parkPage;
 M.driveUI();M.bindSync();
 const timeGreeting=()=>hour()<6||hour()>=21?['벌써 저녁이네. 무리하지 마.','It’s evening already. Take it easy.','已經晚上了，別太勉強。']:hour()<12?['좋은 아침! 잘 잤어?','Morning! Did you sleep well?','早安！睡得好嗎？']:['어? 다시 왔어? 보고 싶었어!','You’re back! I missed you!','你回來了！好想你！'];
 const weatherIcon=()=>['✨','☀️','🌦️','🍂','❄️'][weather()];
 const path=()=>p.resume.startsWith('lesson/')&&!M.C.lessons.some(l=>'lesson/'+l.id===p.resume)?'ticket':p.resume;
 M.parkShortcuts=()=>'<div class="rl-bar">'+btn('go',path(),T('Continue learning','繼續學習')+' →','rl-call')+btn('go','messages',T('Messages','訊息')+(M.newMail()?' · '+M.newMail():''),'rl-next')+btn('go','outings',weatherIcon()+' '+T('Today','今天'),'rl-next')+'</div>';
 M.parkPhase=()=>{
   document.body.classList.toggle('rl-night',p.night);
   if(/^(lesson\/[^/]+|ticket|cards|review|sound|patterns|grammar|briize|reading|studio|journal|guided|chat)$/.test(M.current))p.resume=M.current
 };
 M.afterShortcuts=route=>{
   if(route==='park'){
     const top=document.querySelector('.rl-bar');
     if(top)top.insertAdjacentHTML('afterend','<div class="ls-welcome">'+(hour()<12||M.isBirthday()?M.sixHello():'')+go('studyroom',T('Study room','自習室'))+go('sixroom',T('We Little RIIZE','夥伴小聚'))+'</div>');
     const map=document.querySelector('.map-plane');
     if(map&&weather()!==1)map.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="rl-weather">'+Array.from({length:34},(_,i)=>'<i style="left:'+i*41%99+'%;top:'+i*23%97+'%;animation-delay:-'+i*.43+'s">'+['','','╱','🍁','❄'][weather()]+'</i>').join('')+'</div>');
   }
   if(route==='park'&&Math.random()<.35&&!own('hello-'+day())){
     const el=document.querySelector('.rl-bar');if(el)el.insertAdjacentHTML('afterend',btn('rl-hello',nowFriend,art(nowFriend,'wave')+' '+h(M.name(nowFriend))+' · 잠깐 이야기할까?','rl-hello'))
   }
 };
 const cycle=(key,label)=>btn('rl-cycle',key,label,'btn outline');
 const range={charm:5,ribbon:5,sky:5,window:4,frame:3};
 M.on('rl-cycle',(key,b)=>{if(Object.hasOwn(range,key))p[key]=(p[key]+1)%range[key];else if(['lamp','night','rest'].includes(key))p[key]=!p[key];M.render();if(key==='night'&&b?.closest('#drawer'))M.actions.preferences()});
 const locations=[['Café','咖啡店','cafe'],['Ferris wheel','摩天輪','wheel'],['Garden','花園','garden'],['Gift shop','禮品店','shop'],['Arcade','遊戲中心','arcade'],['Theatre','劇場','theatre']];
 const voices=ids.map(id=>{
   const {ko,en,zh}=M.friend(id).lines[0];
   return [ko,en,zh]
 });
 const chatLine=(id,row)=>'<article class="rl-chat type-'+ids.indexOf(id)+'">'+art(id,'happy')+'<div><b>'+h(M.name(id))+'</b><p lang="ko">'+row[0]+'</p><small>'+T(row[1],row[2])+'</small></div>'+(M.hasRecording(id,row[0])?M.iconBtn('rl-say',id+'|'+row[0],T('Play','播放')+' · '+M.name(id),'speaker','btn outline'):'')+'</article>';
 M.on('rl-say',v=>{const [id,text]=v.split('|');M.speak(text,S.prefs.speed,id)});
 M.route('messages',()=>page(T('Companion messages','夥伴訊息'),chatLine(S.profile.friend,M.isBirthday()?['생일 축하해! 오늘은 네가 좋아하는 걸 잔뜩 하자.','Happy birthday! Let’s do all your favourite things.','生日快樂！今天一起做你喜歡的事吧！']:timeGreeting())+
  '<p>'+T('Your goal','你的目標')+' · '+S.profile.minutes+' min '+go(path(),T('Study together','一起學習'))+'</p>'+
  ids.map((id,i)=>chatLine(id,voices[i])+go('friend/'+id,T('Visit','探訪')+' · '+h(M.name(id)))+
   (M.friendship(id)>=2?'<div class="rl-letter">'+T('A friendship memory','友誼故事')+' · '+stories[i][0]+'<br>'+T(stories[i][1],stories[i][2])+'</div>':'')).join('')+btn('mailbox','',T('Open letters','打開信件'))));
 M.on('rl-hello',id=>{
   win('hello-'+day());
   M.drawer(h(M.name(id)),chatLine(id,voices[ids.indexOf(id)])+btn('rl-chatback',id,'응, 좋아! · '+T('Sure!','好呀！'),'btn primary'))
 });
 M.on('rl-chatback',id=>M.drawer(h(M.name(id)),chatLine(id,['우리 어디서 만날까?','Where shall we meet?','我們在哪裡見？'])+go('outings',T('Explore together','一起遊玩'))));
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
    '<div class="rl-scene"><img src="./assets/town/'+key+'.svg" alt="">'+art(id,'wave')+(own('egg-'+key)?'':btn('rl-egg',key,'✦','rl-egg'))+'</div>'+chatLine(id,voices[ids.indexOf(id)])+go(target,T('Explore','探索')+' · '+T(place[0],place[1]))+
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
   return html.replace(/<main[^>]*>/,opening=>opening+'<div class="rl-bar">'+btn('go',route,T(en,zh),'rl-call')+'</div>')
 };
 const directory=M.extraNavigation;
 M.extraNavigation=()=>directory()+'<div class="actions">'+[
   ['studyroom','Study room','自習室'],['sixroom','We Little RIIZE','夥伴小聚'],['messages','Messages','訊息'],
   ['memories','My collection','我的收藏'],['briize','BRIIZE','粉絲天地'],['outings','Outings','遊園日誌'],
   ['photo','Photo booth','拍貼'],['mistakes','Mistakes','錯題本']
 ].map(([k,en,zh])=>btn('go',k,T(en,zh),'btn outline')).join('')+'</div>';
 const settings=M.settings;
 M.settings=()=>'<div class="actions">'+btn('go','drive',T('Encrypted backup','加密備份'),'btn outline')+btn('rl-cycle','night',T('Evening colours','夜間色彩')+(M.S.pocket.night?' ✓':''),'btn outline')+'</div>'+settings();
})();
