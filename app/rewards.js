(function(){
  'use strict';
  const M=ML,{T,L,S,C,h,btn,icon,art}=M;
  const fpLevels=[0,5,15,30,55];
  M.bond=id=>S.world.friends[id];
  M.friendship=id=>fpLevels.filter(n=>M.bond(id).fp>=n).length;
  M.cost=n=>`${icon('coin')} ${n}`;
  M.progress=(value,max,color='#eda1a9')=>`<span class="meter life-meter" role="meter" aria-label="${value} / ${max}" aria-valuenow="${Math.min(value,max)}" aria-valuemin="0" aria-valuemax="${max}"><i style="width:${Math.min(100,100*value/max)}%;background:${color}"></i></span>`;
  M.friendMeter=id=>{
    const {fp}=M.bond(id),level=M.friendship(id);
    return `<div class="bond-meter"><div>${icon('heart')} <b>${T('Friendship','好感度')} ${level}</b> <span>${fp}${level<5?' / '+fpLevels[level]:''} ${T('pts','點')}</span></div>${M.progress(fp,fpLevels[level]||55)}</div>`
  };
  M.xp=()=>S.history.reduce((n,r)=>n+(r.xp||0),0);
  M.playerLevel=()=>1+Math.floor(M.xp()/100);
  M.player=()=>`<div class="player-progress"><div class="quiz-top"><b>${icon('star')} ${T('Park level','樂園等級')} ${M.playerLevel()}</b><span>${M.xp()} XP</span></div>${M.progress(M.xp()%100,100,'#e9af4b')}<small>${T(`${100-M.xp()%100} XP to the next park level`,`再 ${100-M.xp()%100} XP 升級`)} · ${S.placement?T('Korean level','韓語程度')+' '+S.placement.level:T('Placement pending','尚待測驗')}</small></div>`;
  M.hasFriend=id=>S.companions.includes(id);
  M.choosing=()=>!S.companions.length&&M.current==='welcome'&&S.wizard?.step===3;
  M.changeCompanion=id=>{
    if(!M.friends.some(f=>f.id===id)||!M.hasFriend(id)&&!M.choosing())return false;
    S.profile.friend=id;S.profile.outfit=M.bond(id).outfit;return true
  };
  M.getPose=(id,base='idle')=>M.bond(id)?.outfit&&['walk','idle'].includes(base)?M.bond(id).outfit:base;
  M.moving=()=>S.prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  M.awardItem=(id,show=true)=>{
    const item=M.items.find(v=>v.id===id);if(!item)return;
    if(!S.owned.includes(id))S.owned.push(id);
    if(item.type==='outfit'){
      M.bond(S.profile.friend).outfit=S.profile.outfit=show?id:''
    }else{
      const fixed=M.furnishings[id],room=S.world.placed;
      room[id]||={x:fixed.x,y:fixed.y};room[id].show=show;if(show)M.clearSpace(id);
      if(show&&['loveseat','sofa','lilac-sofa'].includes(id))for(const key of ['loveseat','sofa','lilac-sofa'])if(room[key]&&key!==id)room[key].show=false;
      if(show&&id.startsWith('event-'))for(const key in room)if(key!==id&&key.startsWith('event-'))room[key].show=false;
      if(show)S.profile.decor=id;else if(S.profile.decor===id)S.profile.decor=''
    }
  };
  M.addSticker=key=>{if(!S.world.stickers.includes(key)){S.world.stickers.push(key);return true}return false};
  M.point=(id,action,amount)=>{
    const f=M.bond(id);if(f.last[action]===M.day())return 0;
    const before=M.friendship(id);
    f.last[action]=M.day();f.fp+=amount;M.friendMoment?.(id,action,before);if(M.friendship(id)>before)M.sound.cue('friendship');M.recordBadges();return amount
  };
  M.monday=(d=new Date())=>{const a=new Date(d);a.setDate(a.getDate()-(a.getDay()+6)%7);return M.day(a)};
  M.quests=()=>{
    const day=M.day(),week=M.monday(),active=S.history.filter(r=>r.xp>0&&r.day>=week&&r.day<=day);
    const today=active.filter(r=>r.day===day),lessons=active.filter(r=>r.kind==='lesson');
    return [
      [day+'-learn',T('Finish a scored lesson','完成一堂有得分的課'),today.some(r=>r.kind==='lesson')?1:0,1,5,'ticket'],
      [day+'-express',T('Write a diary entry or finish a chat','寫日記或完成對話'),today.some(r=>['chat','writing'].includes(r.kind))?1:0,1,4,'chat'],
      [day+'-mix',T('Try two kinds of practice','完成兩種練習'),new Set(today.map(r=>r.kind)).size,2,5,'arcade'],
      [week+'-days',T('Study on three days','學習三天'),new Set(active.map(r=>r.day)).size,3,15,'ticket'],
      [week+'-trail',T('Complete five different lessons','完成五堂不同課程'),new Set(lessons.map(r=>r.id)).size,5,20,'trail']
    ].map(([id,title,done,max,coins,to],i)=>({id,title,done:Math.min(done,max),max,coins,to,weekly:i>2,claimed:S.world.claims.includes(id)}))
  };
  M.questLink=()=>{
    const ready=M.quests().filter(q=>q.done===q.max&&!q.claimed).length;
    return btn('go','missions',T('Missions','任務')+(ready?' · '+ready:''),'btn outline','flags')
  };
  M.on('quest-claim',async id=>{
    const q=M.quests().find(v=>v.id===id);if(!q||q.claimed||q.done<q.max)return;
    if(!await M.trade('mission:'+id,'mission',id,q.coins,()=>S.world.claims.push(id)))return;
    if(q.weekly)M.chance('weekly');M.sound.cue('coins');M.render();
    M.toast(T(`Mission complete! +${q.coins} coins`,`完成任務！獲得 ${q.coins} 枚金幣`))
  });
  M.route('missions',()=>{
    const tasks=weekly=>M.quests().filter(q=>q.weekly===weekly).map(q=>`<div class="task-row"><div><b>${q.title}</b>${M.progress(q.done,q.max,weekly?'#a3b4e4':'#8bc6a3')}<small>${q.done} / ${q.max} · ${M.cost(q.coins)}</small></div>${q.claimed?M.chip(T('Collected','已領取'),'mint'):q.done===q.max?btn('quest-claim',q.id,T('Collect','領取'),'btn primary'):btn('go',q.to,T('Practise','練習'),'btn outline')}</div>`).join('');
    return `<main class="shell narrow" id="main">${M.backbar()}${M.pageHead(T('Park missions','樂園任務'),T('Collect rewards as you learn. Park levels are purely decorative.','完成學習任務獲得獎勵，樂園等級只用於裝飾。'),'flags','pink')}
    ${M.gifts()}<section class="panel mission-pass"><div>${M.player()}${M.friendMeter(S.profile.friend)}</div>${art(S.profile.friend,'celebrate')}</section>
    <div class="actions">${M.chip(M.cost(S.coins),'butter')}${btn('receipts',0,T('Coin history','金幣紀錄'),'btn outline','coin')}${btn('go','shop',T('Souvenir Shop','紀念品店'),'btn outline','shop')}${btn('go','passport',T('Collections','收藏冊'),'btn outline','passport')}</div>
    <section class="panel"><h2>${T('Daily missions','每日任務')}</h2>${tasks(false)}</section><section class="panel"><h2>${T('Weekly challenges','每週挑戰')}</h2><p>${T('New each Monday','每星期一更新')}</p>${tasks(true)}</section>${M.challenges()}
    <details class="panel"><summary>${T('How rewards work','獎勵規則')}</summary><p>${T('Earn XP once per activity each day. Score at least one correct answer, finish a matching board, complete a dialogue branch or send two live Korean replies, or save a new diary entry with at least 10 Hangul syllables. Guided chats count when complete. A review deck needs one remembered word.','每項活動每天可得一次 XP。至少答對一題、完成配對、完成對話分支或傳送兩句即時韓語回覆，或新寫一篇至少十個韓文字的日記。引導式對話要完成全程，複習卡至少要記得一個詞。')}</p><p>${T('Lessons give 4 coins per correct answer. Quiz answers give 2. Each qualifying completion gives your current friend 2 points. Changing companions never changes eligibility. You can practise again for feedback.','課程每答對一題得四枚金幣，遊戲測驗每題兩枚。每次符合條件的活動令同行夥伴增加兩點好感。更換同行夥伴不會重設獎勵，重練仍有回饋。')}</p></details></main>`
  });
  // Older passports retained scores but no payout history. Keep their coin balance intact.
  const oldKeys=new Set();
  for(const r of S.history){
    const key=r.day+'|'+r.kind+'|'+r.id;
    if(r.xp==null)r.xp=r.score&&!oldKeys.has(key)?Math.min(20,4+r.score*2):0;
    if(r.xp)oldKeys.add(key)
  }
  M.reward=(uid,kind,id,score,total,coins,details={})=>{
    if(S.history.some(r=>r.uid===uid))return 0;
    const day=M.day(),companion=S.profile.friend;
    const qualified=details.eligible??(score>0);
    const key=`activity:${day}:${kind}:${id}`;
    const paid=qualified&&!S.history.some(r=>r.day===day&&r.id===id&&r.kind===kind&&r.xp>0)&&M.book(key,kind,id,coins);
    const earned=paid?coins:0,xp=paid?Math.min(20,4+2*(score||1)):0;
    const r={uid,day,kind,id,score,total,xp,earned,companion,turns:details.turns||0};
    S.history.push(r);
    const bond=M.bond(companion),before=M.friendship(companion);
    if(paid){bond.fp+=2;M.friendMoment(companion,'study',before)}
    const first=paid&&M.addSticker(M.friend(companion).favourite.id);
    M.onCompletion(r);M.recordBadges();M.save();
    M.local.flush().then(()=>{
      if(kind==='lesson')M.sound.cue('lesson');
      if(earned)M.sound.cue('coins');
      if(paid){
        if(M.friendship(companion)>before)M.sound.cue('friendship');
        M.toast(T(`+${xp} XP · +${earned} coins · ${M.name(companion)} +2${first?' · New sticker!':''}`,`+${xp} XP · +${earned} 金幣 · ${M.name(companion)} 好感 +2${first?' · 新貼紙！':''}`))
      }else if(qualified)M.toast(T('Practice saved. Today’s reward is already collected.','已記錄練習。今天這項獎勵已領取。'));
      else M.toast(T('Practice saved. See Missions for reward goals.','已記錄練習。可在任務查看獎勵條件。'));
    }).catch(()=>{}); // Keep the unsaved lesson available for retry or export.
    return earned
  };
  M.rewardSummary=(uid,earned)=>{
    const r=S.history.find(v=>v.uid===uid);
    if(!r)return '';
    earned=r.earned;
    const friend=M.friend(r.companion||S.profile.friend),line=friend.lines[r.total&&r.score/r.total<.6?3:2];
    return `<div class="actions center">${M.chip(M.cost(earned||0),'butter')}${r.xp?M.chip('+'+r.xp+' XP','mint'):M.chip(T('Practice recorded','已記錄練習'),'sky')}${M.questLink()}</div><div class="friend-response">${art(friend.id,'face')}<div lang="ko">${h(line.ko)}${M.iconBtn('friend-voice',friend.id+'|'+line.ko,T('Listen','聆聽'),'speaker','sound-btn')}${S.prefs.translations?`<p>${M.bi(line)}</p>`:''}</div></div>`
  };
  M.streak=()=>{
    const days=new Set(M.activeDays());let count=0,d=new Date();
    if(!days.has(M.day(d)))d.setDate(d.getDate()-1);
    while(days.has(M.day(d))){count++;d.setDate(d.getDate()-1)}return count
  };
  M.activeDays=()=>[...new Set([...S.history.filter(r=>r.kind!=='chat'||r.total||r.turns||!r.companion).map(r=>r.day),...S.attempts.map(r=>r.day),...S.diary.filter(e=>/[가-힣]/.test(e.body)).map(e=>e.day)])].sort()
})();
