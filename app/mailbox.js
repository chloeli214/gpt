(()=>{
 const M=ML,{S,C,T,L,h,btn,art}=M,P=()=>S.plus;
 const lines=[
  ['오늘도 열심히 공부했네! 내일도 나랑 같이 공부하자 ㅎㅎ','You worked hard today! Let’s study together again tomorrow.','今天也很用功！明天也一起學習吧。'],
  ['오늘 새로운 단어 많이 배웠어? 나한테도 알려 줘!','Did you learn many new words today? Teach me too!','今天學了很多新詞嗎？也教教我吧！'],
  ['오늘은 조금 쉬어 가도 괜찮아. 너무 무리하지 마!','It’s okay to take a break. Don’t push yourself too hard!','今天休息一下也沒關係。不要太勉強自己！'],
  ['오늘은 어떤 노래 들었어? 나도 궁금해!','What did you listen to today? I’m curious!','今天聽了什麼歌？我也很好奇！'],
  ['꾸준히 공부하는 습관이 정말 중요해. 잘하고 있어!','A steady study habit matters. You’re doing well!','持續學習的習慣很重要。你做得很好！'],
  ['오늘도 최고였어! 내일도 같이 놀자!','You were amazing today! Let’s play together tomorrow!','今天也很棒！明天再一起玩吧！'],
  ['생일 축하해! 오늘은 네가 좋아하는 걸 잔뜩 하자.','Happy birthday! Let’s fill today with your favourite things.','生日快樂！今天盡情做你喜歡的事吧！'],
  ['봄바람이 불어. 벚꽃 아래서 책 한 쪽 읽을까?','A spring breeze is blowing. Shall we read under the cherry blossoms?','春風吹來了。要不要在櫻花下讀一頁書？'],
  ['수박 한 조각 먹고 같이 바다 보러 가자!','Let’s share some watermelon and go see the sea!','吃片西瓜，一起去看海吧！'],
  ['단풍이 참 예뻐. 낙엽으로 책갈피를 만들었어.','The autumn colours are lovely. I made a bookmark with a fallen leaf.','楓葉真美。我用落葉做了書籤。'],
  ['따뜻한 차를 준비했어. 우리 창가에 앉을까?','I made warm tea. Shall we sit by the window?','我準備了熱茶。坐窗邊好嗎？'],
  ['어려운 문제도 끝까지 풀었네. 오늘은 한 문장만 다시 읽어 보자.','You finished a tough set. Let’s reread just one sentence today.','難題也堅持做完了。今天只要再讀一句就好。'],
  ['새 배지를 받았구나! 그동안 쌓은 실력이 보이네.','A new badge! I can see your practice paying off.','獲得新徽章了！看得出你一直在進步。'],
  ['또 열 번이나 연습했어! 우리 같이 기념사진 찍자.','Another ten practice sessions! Let’s take a picture to celebrate.','又練習了十次！來拍張紀念照吧。']
 ].map(v=>C.line(...v));
 const titles=[['A little hello','問候'],['Birthday','生日'],['Seasonal postcard','季節明信片'],['Keep going','給你打氣'],['New badge','新徽章'],['Milestone','里程碑']];
 const title=n=>T(...titles[n<6?0:n===6?1:n<11?2:n-8]);
 M.sendMail=(event,friend)=>{
   const p=P(),day=M.day(),season=['spring','summer','autumn','winter'].indexOf(M.season());
   let i={birthday:6,season:season+7,support:11,achievement:12,milestone:13}[event];
   if(i===undefined){const choices=M.friends.map((_,n)=>n).filter(n=>!p.mail.slice(-4).some(v=>v.line===n));i=M.shuffle(choices)[0];friend=M.friends[i].id}
   const id=(i===6?'birthday-'+day.slice(0,4):i>=7&&i<11?'season-'+i+'-'+day.slice(0,4):event+'-'+day);
   if(p.mail.some(v=>v.id===id)||i!==6&&p.mail.some(v=>v.day===day&&v.line!==6&&((v.line<11)===(i<11))))return;
   const last=p.mail.filter(v=>v.line===i).at(-1);
   if(last&&Date.parse(day)-Date.parse(last.day)<604800000)return;
   p.mail.push({day,id,line:i,friend:friend||S.profile.friend,read:false})
 };
 M.deliver=()=>{
   const p=P(),season=M.season(),today=M.day();
   if(M.isBirthday())M.sendMail('birthday');
   const last=p.mail.filter(v=>v.line<11).at(-1);
   if(last&&Date.parse(today)-Date.parse(last.day)<3*86400000)return;
   if(['spring','summer','autumn','winter'].includes(season)&&!p.mail.some(v=>v.id==='season-'+(['spring','summer','autumn','winter'].indexOf(season)+7)+'-'+today.slice(0,4)))M.sendMail('season',M.shuffle(M.friends)[0].id);
   else if(S.history.length)M.sendMail('hello')
 };
 M.newMail=()=>P().mail.filter(v=>!v.read).length;
 M.on('mailbox',()=>{M.go('post');M.actions['post-tab']('letters')});
 let opened='',starred=false;
 M.mailView=()=>`<section class="panel letters-box"><div class="parcel-top"><div><h2>${T('Little post office','小小郵局')}</h2>${btn('mail-filter','',starred?T('Show all','全部'):T('★ Favourites','★ 珍藏'),'btn outline')}</div>${art('deer','read')}</div>
   ${P().mail.slice().reverse().filter(m=>!starred||P().stars.includes(m.id)).map(m=>`<article><div class="mail-head">${art(m.friend,'face')}${btn('open-mail',m.id,`<b>${m.read?'':'● '}${M.name(m.friend)} · ${title(m.line)}</b><br><small>${m.day}</small>`,'text-btn') }${btn('mail-star',m.id,P().stars.includes(m.id)?'★':'☆','btn outline')}</div>
   ${opened===m.id?`<section class="stationery"><div class="mail-illust">${art(m.friend,'wave')}${M.sticker(M.friend(m.friend).favourite.id)}</div><b>${h(S.profile.name)}에게</b>${M.line(lines[m.line],{friend:m.friend})}<p>— ${M.name(m.friend)}</p>${btn('write-reply',m.friend,T('Write a diary reply','寫回信'),'text-btn','mail')}</section>`:''}</article>`).join('')||T('Star a letter to keep it here.','點星號收藏來信。')}</section>`;
 M.on('mail-filter',()=>{starred=!starred;M.render()});
 M.on('open-mail',id=>{const m=P().mail.find(v=>v.id===id);if(!m)return;m.read=true;opened=opened===id?'':id;M.render()});
 M.on('mail-star',id=>{const p=P();p.stars=p.stars.includes(id)?p.stars.filter(x=>x!==id):[...p.stars,id];M.render()});
 const verbs={pet:['Pet','摸摸'],feed:['Snack','點心'],gift:['Gift','送禮'],camera:['Photo','合照'],text:['Message','訊息'],letter:['Letter','信件'],secret:['Secret letter','秘密信件'],read:['Read','閱讀'],study:['Study','學習'],dance:['Dance','跳舞'],duo:['Together','合照'],wish:['Wish','許願'],talk:['Chat','聊天'],wear:['Outfit','換裝']};
 M.interact=(friend,action)=>{
   if(!Object.hasOwn(verbs,action))return;
   const p=P(),day=M.day();
   if(!p.interactions.some(v=>v.friend===friend&&v.day===day&&v.action===action))p.interactions.push({day,friend,action});
   M.save()
 };
 M.friendMoment=(id,action,before)=>{if(M.friendship(id)>before)M.chance('friendship')};
 M.friendProfile=f=>{
   const b=M.bond(f.id),clothes=M.items.filter(i=>i.type==='outfit'&&S.owned.includes(i.id)),j=P().interactions.filter(v=>v.friend===f.id).slice(-5).reverse();
   return `<section class="panel"><div class="parcel-top"><div><h2>${M.name(f.id)} · ${L(f.role)}</h2><p>${L(f.about)}</p></div>${art(f.id,M.getPose(f.id))}</div>
    <p>${T('Wearing','穿搭')} · ${h(L(clothes.find(i=>i.id===b.outfit))||T('Classic','原本造型'))} · ${clothes.length} ${T('unlocked','已解鎖')}</p>
    <div class="actions">${btn('friend-tab','album',T('Change outfit','更換造型'),'btn outline','heart')}${btn('photo-with',f.id,T('Photo studio','合照館'),'btn primary','camera')}${btn('nap','',T('Nap time','小睡一下'),'text-btn')}</div>
    <div class="actions">${[3,5].map(n=>{const pin='bond-'+f.id+'-'+n;return M.chip((P().earned[pin]?'★ ':'☆ ')+T('Friendship ','好感度 ')+n,P().earned[pin]?'butter':'cream')}).join('')}${btn('go','passport',T('My badges','我的徽章'),'text-btn')}</div>
    <details><summary>${T('Recent moments & special lines','近日互動和特別對白')}</summary>${j.map(v=>`<p>${v.day} · ${T(...(Object.hasOwn(verbs,v.action)?verbs[v.action]:verbs.talk))}</p>`).join('')||T('Try a pat or a snack.','摸摸牠或餵點心吧。') }${M.line(lines[M.friends.indexOf(f)],{friend:f.id})}</details></section>`
 };
 const greetings=[
 ['어? 다시 왔어? 보고 싶었어!','You’re back! I missed you!','回來了？好想你！'],['잘 잤어. 새 단어 찾아볼까?','I slept well. Shall we find a new word?','睡得真好。找個新詞吧？'],
 ['잘 왔어! 책을 펴 볼까?','Welcome back! Shall we open our book?','歡迎回來！打開書吧？'],['야옹, 무슨 노래 들을까?','Meow! What shall we listen to?','喵，要聽什麼歌呢？'],
 ['기상 완료! 준비됐어?','Wide awake! Ready?','起床了！準備好了嗎？'],['일어났다! 다시 같이 놀자!','I’m awake! Let’s play together again!','我醒了！再一起玩吧！']
 ];
 M.mailVoiceLines=[...lines.map(l=>l.ko),...greetings.map(g=>g[0])];
 let last=Date.now(),phaseTimer,manual=false;
 const portraits=()=>document.querySelectorAll('.walker img,.floating-friend img,.companion-portrait img,.room-friend img');
 function sleepy(pose){
   for(const img of portraits()){
     const id=img.src.split('/friends/')[1]?.split('/')[0];if(!id)continue;
     img.dataset.awake||=img.src;img.src='./assets/friends/'+id+'/'+pose+'.svg#still'
   }
 }
 function nap(byHand=false){
   if(M.sleeping||M.loadFailed)return;
   manual=byHand;M.sleeping=true;M.endGreeting();
   document.body.classList.add('napping');sleepy('blink');
   phaseTimer=setTimeout(()=>sleepy('sleep'),M.moving()?1100:0);
   const b=document.createElement('button');b.id='wake-friend';b.className='btn';b.dataset.act='wake';b.textContent=T('Zzz · Wake up','Zzz · 起床');document.body.append(b);if(byHand)b.focus({preventScroll:true})
 }
 function wake(){
   last=Date.now();if(!M.sleeping)return;
   clearTimeout(phaseTimer);M.sleeping=false;manual=false;
   document.body.classList.remove('napping');document.querySelector('#wake-friend')?.remove();
   for(const img of portraits())if(img.dataset.awake){img.src=img.dataset.awake;delete img.dataset.awake}
   const who=M.current.startsWith('friend/')?M.current.split('/')[1]:S.profile.friend;
   const [ko,en,zh]=greetings[M.friends.findIndex(f=>f.id===who)];
   if(S.shelf.voice.fish&&M.hasRecording(who,ko)&&S.prefs.autoVoice&&!S.audio.muted&&!M.sound.state.mic&&!M.sound.state.speaking&&['park','friend','cottage'].includes(M.current.split('/')[0]))M.speak(ko,S.prefs.speed,who);
   M.toast(ko+(S.prefs.translations?' · '+T(en,zh):''))
 }
 M.sleepControl=()=>`<div class="actions">${btn('nap','',T('Nap time','小睡一下'),'btn outline')}<label><input type="checkbox" data-change="auto-sleep" ${P().autoSleep?'checked':''}> ${T('Sleep after 5 idle minutes','閒置五分鐘後小睡')}</label></div>`;
 M.changes['auto-sleep']=el=>{P().autoSleep=el.checked;if(!el.checked)wake();M.save()};
 M.on('nap',()=>{M.closeDrawer();nap(true)});M.on('wake',wake);
 const activity=e=>{last=Date.now();if(e.target?.id==='wake-friend'&&['pointerdown','keydown'].includes(e.type)&&(!e.key||[' ','Enter'].includes(e.key)))return;if(M.sleeping&&(!manual||e.type==='pointerdown'||e.type==='keydown'))wake()};
 for(const k of ['pointermove','pointerdown','keydown','touchstart','scroll'])document.addEventListener(k,activity,{passive:true});
 M.checkNap=()=>{
   if(!M.current||document.hidden||M.current==='welcome'||M.sleeping||M.loadFailed)return;
   if(!P().visits.includes(M.day())&&S.joined&&!M.trading){
     M.visitDay();M.save();
     if(['missions','stats','passport'].includes(M.current)&&!document.querySelector('dialog[open]'))M.render()
   }
   if(P().autoSleep&&Date.now()-last>=300000&&!document.querySelector('dialog[open],.tutor-window')&&!M.sound.state.mic&&!M.sound.state.speaking)nap()
 };
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){M.checkNap();if(M.sleeping)wake()}});
 setInterval(M.checkNap,15000);
 M.afterExtras=route=>{if(M.sleeping)sleepy('sleep');M.bindStudio?.(route)};
})();
