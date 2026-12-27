(function(){
  'use strict';
  const M=ML,{T,L,h,S,C,art,btn,icon,bi}=M;
  let note=null,mood='',selected='',bonus='',pageTab='visit';
  const friend=()=>M.friend(M.current.split('/')[1]);
  const playerLine=()=>C.line('살살 쓰다듬어 줘서 고마워.','Thanks for the gentle pat.','謝謝你溫柔地摸摸我。');
  M.sticker=id=>`<img class="sticker-img" src="./assets/events/sticker-${id}.svg" alt="">`;
  const makeCard=(id,photo)=>`<span class="photo-print frame-${photo.frame}"><span class="print-subject">${art(id,photo.pose)}${photo.other?art(photo.other,'wave'):''}</span><b>${h(M.name(id))}</b><small>${h(photo.day)}</small></span>`;
  M.collectionCard=makeCard;
  M.exitLife=()=>{note=null;mood='';bonus='';selected='';pageTab='visit';M.exitRoom?.()};
  function socialReply(f){
    if(note)return note;
    const history=S.history.slice().reverse().find(r=>r.companion===f.id&&r.day===M.day());
    if(M.isBirthday()&&S.world.season!=='off')return C.line('생일 축하해! 오늘은 네가 좋아하는 걸 잔뜩 하자.','Happy birthday! Let’s do all your favourite things.','生日快樂！今天一起做你喜歡的事吧！');
    return f.lines[history?(history.total&&history.score/history.total<.6?3:2):0]
  }
  const acts=()=>[
    ['pet','Pet','摸摸','heart'],['feed','Feed','餵食','berry'],['gift','Give a gift','送禮','shop'],['camera','Take a photo','拍照','camera'],
    ['read','Read together','一起閱讀','book'],['study','Study together','一起學習','cards'],['text','Message','訊息','cup'],['letter','Letter','信件','mail']
  ];
  function companionBody(f){
    const b=M.bond(f.id),tier=M.friendship(f.id);
    return `<section class="panel companion-panel"><div class="quiz-top"><h2>${T('Spend time together','和夥伴相處')}</h2>${btn('go','cottage',T('My cottage','我的小屋'),'text-btn','home')}</div>
    <div class="interaction-list">${acts().map(([id,en,zh,ic])=>btn('social',id,T(en,zh),'btn outline',ic)).join('')}</div>
    <p class="fine">${T('The first pat, snack and gift each day earn friendship points. Study with this companion for 2 more points per rewarded activity.','每天首次摸摸、餵食和送禮可得好感度。帶這位夥伴學習，每次獲得學習獎勵還能加兩點。')}</p>
    <div class="favourite">${M.sticker(f.favourite.id)}<div><b>${T('Favourite gift','最愛禮物')} · ${L(f.favourite)}</b><p>${bi(f.about)}</p></div></div>
    <div class="unlock-grid">${[[2,'letter','Secret letter','秘密信件','mail'],[3,'dance','Victory dance','慶祝舞','star'],[4,'duo','Photo with a friend','好友合照','camera'],[5,'wish','Best friends’ promise','摯友約定','heart']].map(([lv,act,en,zh,ic])=>`<button class="unlock" ${tier>=lv?'':'disabled'} data-act="social" data-v="${act==='letter'?'secret':act}">${icon(ic)}<b>${T(en,zh)}</b><small>${tier>=lv?T('Unlocked','已解鎖'):T(`Friendship ${lv}`,`好感等級 ${lv}`)}</small></button>`).join('')}</div></section>
    <section class="panel"><h2>${T('Expressions','表情動作')}</h2><div class="chip-group">${[['wave','Wave','揮手'],['walk','Walk','散步'],['jump','Jump','跳一跳'],['celebrate','Celebrate','慶祝'],['think','Think','思考'],['read','Read','看書'],['sleep','Nap','小睡'],['eat','Snack','吃點心'],['confused','Puzzled','疑惑'],['encourage','Cheer','打氣'],['happy','Smile','微笑'],['blink','Blink','眨眼']].map(([v,en,zh])=>btn('pose',v,T(en,zh),'btn outline')).join('')}</div></section>`
  }
  function collection(f){
    const b=M.bond(f.id),closet=M.items.filter(v=>v.type==='outfit');
    return `<section class="panel"><div class="quiz-top"><h2>${T('Wardrobe','衣櫃')}</h2>${btn('go','shop',T('Shop','商店'),'text-btn','shop')}</div><div class="wardrobe">${closet.map(o=>{
      const owned=S.owned.includes(o.id);return `<button class="wearable" ${owned?'':'disabled'} aria-pressed="${o.id===b.outfit}" data-act="wear" data-v="${o.id}">${art(f.id,o.id)}<b>${L(o)}</b><small>${owned?(b.outfit===o.id?T('Take off','脫下'):T('Wear','穿上')):T('In the shop','到商店選購')}</small></button>`
    }).join('')}</div></section>
    <section class="panel"><div class="quiz-top"><h2>${T('Photocards','小卡')} · ${b.album.length}</h2>${btn('social','camera',T('Take a photo','拍照'),'btn outline','camera')}</div>
    <p>${T('Keep your snapshots here. Hang a favourite in your cottage.','收藏你的紀念小卡。把最愛的一張掛在小屋吧。')}</p>
    <div class="photo-album">${b.album.map((photo,i)=>btn('open-photo',i,makeCard(f.id,photo),'photo-link')).join('')}</div></section>
    <div class="actions">${btn('go','passport',T('All collections','全部收藏'),'btn outline','passport')}${btn('social','letter',T('Read letter','讀信'),'btn outline','mail')}</div>`
  }
  M.route('friend',id=>{
    const f=M.friend(id),b=M.bond(id),active=S.profile.friend===id;
    if(selected&&selected!==id)M.exitLife();selected=id;
    const line=socialReply(f);
    return `<main id="main" class="shell narrow">${M.backbar()}<section class="panel companion-hero tint-${f.tint}">
      <button class="companion-portrait" data-act="social" data-v="pet" aria-label="${T('Pet','摸摸')} ${h(M.name(id))}">${art(id,mood||M.getPose(id))}${bonus?`<span class="social-bonus">${icon('heart')}${bonus}</span>`:''}</button>
      <div>${M.chip(L(f.role))}<h1>${h(M.name(id))}</h1><div class="friend-says" aria-live="polite">${M.line(line,{audio:false})}${line.spoken?M.line(line.spoken,{audio:false}):''}${M.iconBtn('friend-voice',id+'|'+(line.spoken||line).ko,T('Replay','重播'),'speaker','sound-btn')}</div>${M.friendMeter(id)}
      <div class="actions">${active?M.chip(icon('heart')+T('My companion','我的夥伴'),'mint'):btn('choose-friend',id,M.hasFriend(id)?T('Choose companion','選為夥伴'):M.lockLine(id),'btn primary','heart')}${btn('go','place/'+f.place,L(M.place(f.place)),'text-btn',M.place(f.place).icon)}</div></div></section>
      <div class="segmented topics">${[['visit','Visit','相處'],['album','Collection','收藏冊']].map(([k,en,zh])=>`<button data-act="friend-tab" data-v="${k}" aria-pressed="${pageTab===k}">${T(en,zh)}</button>`).join('')}</div>
      ${pageTab==='visit'?companionBody(f)+M.friendProfile(f):collection(f)}
      <div class="park-buddies">${M.friends.map(v=>`<button data-act="go" data-v="friend/${v.id}" aria-label="${h(M.name(v.id))}" aria-pressed="${v.id===id}">${art(v.id,'face')}</button>`).join('')}</div></main>`
  });
  M.on('friend-tab',v=>{pageTab=v;M.render()});
  M.on('choose-friend',id=>M.selectFriend(id));
  M.on('wear',id=>{if(!S.owned.includes(id))return;const f=friend(),b=M.bond(f.id);M.interact(f.id,'wear');b.outfit=b.outfit===id?'':id;if(S.profile.friend===f.id)S.profile.outfit=b.outfit;mood='';bonus='';M.render()});
  M.on('pose',v=>{mood=v;bonus='';M.render();document.querySelector('.companion-hero')?.scrollIntoView({block:'nearest'})});
  function react(pose,line,points=0){
    mood=pose;note=line;bonus=points?'+'+points:'';M.closeDrawer();M.render();
    document.querySelector('.companion-hero')?.scrollIntoView({block:'nearest'})
  }
  M.stationery=(id,secret=false)=>{
    const f=M.friend(id),letter=C.letters.find(l=>l.friend===id);
    return `<div class="art-letter tint-${f.tint}"><div class="mail-illust">${art(id,'read')}${M.sticker(f.favourite.id)}</div><b>${h(S.profile.name||T('My friend','我的朋友'))}에게</b>${M.line(secret?f.lines[4]:letter.body,{friend:id})}<b>♡ ${h(M.name(id))}</b></div>`
  };
  M.secretMail=()=>M.friends.filter(f=>M.friendship(f.id)>=2).map(f=>`<button class="letter-top panel" data-act="bonus-letter" data-v="${f.id}">${art(f.id,'face','round-face')}<b>${T('Secret letter','秘密信件')} · ${h(M.name(f.id))}</b><span>${M.bond(f.id).post?T('Read','已讀'):T('New','新信')}</span></button>`).join('');
  M.on('bonus-letter',id=>{if(M.friendship(id)<2)return;M.bond(id).post=true;M.render();M.drawer(T('Secret letter','秘密信件'),M.stationery(id,true))});
  const snack=C.line('간식 고마워! 잘 먹을게!','Thanks for the snack! I’ll enjoy it!','謝謝你的點心！我會好好享用！');
  const present=C.line('선물 고마워! 정말 마음에 들어!','Thank you for the gift! I love it!','謝謝你的禮物！我好喜歡！');
  const special=C.line('내가 제일 좋아하는 거야! 고마워!','It’s my favourite! Thank you!','這是我最喜歡的！謝謝你！');
  const thanks=[playerLine(),snack,present,special];
  M.thanksLines=thanks.map(l=>l.ko);
  function thank(pose,line,points){
    const id=friend().id;
    // Retain the written thank-you. Show the exact spoken response next to its replay control.
    const spoken=M.hasRecording(id,line.ko)?line:({
      bear:C.line('고마워.','Thank you.','謝謝。'),
      stone:C.line('고마워요','Thank you.','謝謝你。'),
      cat:C.line('오늘도 와 줘서 고마워요.','Thanks for visiting again today.','謝謝你今天又來。')
    })[id]||C.line('오늘도 최고였어! 내일도 같이 놀자!','You were great today! Let’s play again tomorrow!','今天也好棒！明天再一起玩吧！');
    react(pose,spoken===line?line:{...line,spoken},points);
    if(!S.audio.muted&&S.audio.mascot&&M.characterLevel(id)&&!M.sound.state.mic)M.speak(spoken.ko,S.prefs.speed,id)
  }
  M.on('social',key=>{
    const f=friend(),id=f.id,b=M.bond(id),tier=M.friendship(id);M.interact(id,key);
    if(key==='pet')return thank('happy',playerLine(),M.point(id,'pet',1));
    if(key==='feed')return thank('eat',snack,M.point(id,'feed',1));
    if(key==='gift')return M.drawer(T('Pick a gift','挑一份禮物'),`<p>${T('Free to give. Their favourite earns 3 friendship points, other gifts earn 1. Only the first gift each day counts.','贈送免費。最愛的禮物加三點好感，其他禮物加一點。每天只有第一份計分。')}</p><div class="gift-options">${M.favourites.map(v=>btn('give',v.id,M.sticker(v.id)+L(v)+(v===f.favourite?icon('heart'):''),'gift-button')).join('')}</div>`);
    if(key==='text')return M.drawer(h(M.name(id)),`<div class="friend-response">${art(id,'face')}<div>${M.line(socialReply(f),{friend:id})}</div></div><div class="bubble mine">${M.line(C.line('오늘 뭐 할까?','What shall we do today?','今天做什麼好呢？'),{audio:false})}</div><div class="bubble">${M.line(C.line('오늘의 미션이 남아 있어. 같이 할까?','There’s a mission left today. Shall we do it together?','今天還有任務，要一起做嗎？'),{friend:id})}</div>${btn('social','study',T('Study together','一起學習'),'btn primary','book')}`);
    if(key==='letter'){
      const letter=C.letters.find(l=>l.friend===id);if(!S.letters.includes(letter.id))S.letters.push(letter.id);M.save();
      return M.drawer(T('A letter from ','來自 ')+h(M.name(id)),M.stationery(id)+`<div class="actions">${btn('go','post',T('Write in my diary','寫日記'),'btn outline','mail')}</div>`)
    }
    if(key==='secret')return M.actions['bonus-letter'](id);
    if(key==='dance'&&tier>=3)return react('celebrate',C.line('하나, 둘, 셋! 같이 춤추자!','One, two, three! Dance with me!','一、二、三！一起跳舞吧！'),M.point(id,'dance',1));
    if(key==='wish'&&tier>=5)return react('wave',C.line('앞으로도 네 편이 될게. 우리 약속이야!','I’ll keep cheering for you. That’s a promise!','我會一直支持你。我們說好了！'));
    if(key==='duo'&&tier>=4){
      const other=M.moments.find(v=>v.slice(0,2).includes(id)).slice(0,2).find(x=>x!==id);
      return snap(id,other)
    }
    if(key==='camera')return snap(id);
    if(key==='study'||key==='read'){
      const ch=M.recommendedChapter(),l=key==='read'?C.lessons.find(v=>v.id===ch.id+'-reading'):M.plan().find(v=>v.type===f.type)||M.plan()[0];
      M.drawer(key==='read'?T('Read together','一起閱讀'):T('Study together','一起學習'),`<div class="friend-response">${art(id,key==='read'?'read':'think')}<div><b>${h(M.name(id))}</b><p>${bi(l.title)}</p></div></div>${M.line(l.lines[0])}<p>${T('All tutors are free. Your companion stays the same.','所有老師都可免費請教，不會更換你的同行夥伴。')}</p><div class="actions">${btn('start-together',l.id,T('Begin together','一起開始'),'btn primary','book')}</div>`)
    }
  });
  M.on('start-together',lesson=>{const id=friend().id;M.go('lesson/'+lesson);M.S.sessions[lesson].together=id;M.render()});
  M.on('give',item=>{
    const f=friend(),loved=item===f.favourite.id;
    thank(loved?'jump':'wave',loved?special:present,M.point(f.id,'gift',loved?3:1))
  });
  M.studyBuddy=l=>{
    const f=M.friend(S.sessions[l.id]?.together===true?S.profile.friend:S.sessions[l.id]?.together);
    const line=l.type==='reading'?C.line('한 문장씩 같이 읽어 보자.','Let’s read together, one sentence at a time.','我們一起一句一句讀吧。'):C.line('내가 옆에서 응원할게!','I’ll cheer you on!','我會在旁邊為你加油！');
    return `<div class="friend-response">${art(f.id,l.type==='reading'?'read':'encourage')}<div><b>${h(M.name(f.id))}</b>${M.line(line,{friend:f.id})}</div></div>`
  };
  function snap(id,other=''){
    const b=M.bond(id),photo={day:M.day(),pose:mood||b.outfit||'happy',frame:M.season(),other};
    const found=b.album.findIndex(p=>p.day===photo.day&&p.pose===photo.pose&&p.frame===photo.frame&&(p.other||'')===other);
    if(found<0){b.album.unshift(photo);const centres=[[31,32],[66,22],[80,25],[91,21],[7,14],[18,14]],occupied=new Set(Object.values(S.world.placed).filter(v=>v.show).map(v=>v.x));
      const [x,y]=centres.find(p=>!occupied.has(p[0]))||centres[0];
      S.world.placed['card-'+id]||={x,y,show:false};M.recordBadges();M.save()}
    M.render();M.actions['open-photo'](Math.max(found,0))
  }
  M.on('open-photo',i=>{
    const id=friend().id,photo=M.bond(id).album[i];if(!photo)return;
    M.drawer(T('Your photocard','你的收藏小卡'),`<div class="big-print">${makeCard(id,photo)}</div><p>${T('Saved in this friend’s collection.','已儲存在這位夥伴的收藏冊。')}</p><div class="actions center">${btn('hang-card',i,T('Hang in cottage','掛在小屋'),'btn primary','home')}${btn('show-album','',T('View collection','查看收藏'),'btn outline','cards')}</div>`)
  });
  M.on('show-album',()=>{M.closeDrawer();pageTab='album';M.render()});
  M.on('hang-card',i=>{
    const id=friend().id,a=M.bond(id).album,photo=a[i];if(!photo)return;
    const place=S.world.placed['card-'+id];Object.assign(place,{show:true,photo:{...photo}});M.go('cottage')
  });
})();
