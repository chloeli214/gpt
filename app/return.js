(()=>{
 'use strict';
 const M=ML,{S,C,h,T,L,btn,art}=M,P=()=>S.plus;
 const prior=(day,n=-1)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const count=(days,end)=>{const s=new Set(days);let n=0;while(s.has(end)){n++;end=prior(end)}return n};
 const longest=()=>{
   let best=0,current=0,last;
   for(const d of M.activeDays()){current=prior(d)===last?current+1:1;last=d;best=Math.max(best,current)}
   return best
 };
 const type=new Map(C.lessons.map(l=>[l.id,l.type]));
 const blank=()=>({learned:[],reviewed:[],spoken:0,talked:[],chat:0});
 M.activity=()=>P().days[M.day()]??=blank();
 const once=(a,x)=>{if(!a.includes(x))a.push(x)};
 M.isTalking=()=>{
   if(M.current==='guided')return !!(S.sessions.chat?.answers.length&&document.querySelector('[data-act=chat-reply]'));
   const room=S.coach.rooms[S.coach.scene];
   return !!(room&&!room.finished&&room.messages.some(m=>m.from==='me'&&/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(m.text)))
 };
 M.wordEvent=(ko,ok,stage)=>{
   if(!ko)return;
   const a=M.activity();
   if(P().first[ko]||stage>0)once(a.reviewed,ko);
   if(ok&&!P().first[ko]){
     P().first[ko]=stage>0?'prior':M.day();
     if(!stage)once(a.learned,ko)
   }
 };
 M.onCompletion=r=>{
   if(!r.total&&!r.xp&&!r.turns)return;
   if(r.kind==='lesson'&&r.score/r.total<.6)M.sendMail('support',r.companion);
   if(r.xp&&r.kind==='lesson'&&S.sessions[r.id]?.mode==='stretch')M.chance('stretch');
   if(r.xp&&M.streak()>=3)M.chance('streak');
   const n=S.history.filter(x=>x.xp>0).length;
   if(r.xp&&n%10===0){M.sendMail('milestone',r.companion);M.chance('milestone')}
 };
 let checked='';
 M.visitDay=()=>{
   if(M.loadFailed||!S.joined||M.trading)return;
   const day=M.day(),p=P();
   if(checked===day&&p.visits.includes(day))return;
   checked=day;once(p.visits,day);
   p.weeks[M.monday()]??=S.profile.level;
   if(!p.indexed){
     for(const w of M.deckWords())if(M.cardStatus(w).stage>0||S.world.recalls[w.card])p.first[w.ko]||='prior';
     p.indexed=true
   }
   M.deliver();M.unlockExtras()
 };
 const schedule=[10,15,20,25,30,40,60];
 function gift(){
   const day=M.day(),visits=P().visits,streak=count(visits,day),step=(Math.max(1,streak)-1)%7+1;
   const last=P().claims.at(-1),claimed=P().claims.some(a=>a.day===day);
   const shifted=last&&(day<last.day||Date.now()<last.time||Math.abs(last.zone-new Date().getTimezoneOffset())>90&&Date.now()-last.time<20*3600000);
   return {day,streak,step,claimed,shifted,coins:schedule[step-1]}
 }
 M.dailyLink=()=>btn('go','missions',T('Daily gifts','每日禮物')+(gift().claimed?' ✓':' •'),'btn outline','gift');
 M.gifts=()=>{
   const g=gift();
   return `<section class="panel parcel"><div class="parcel-top"><div><h2>${T('A week of little gifts','七日小禮物')}</h2><p>${T('Login streak','連續登入')} · ${g.streak} ${T(g.streak===1?'day':'days','天')}　${g.day}</p></div>${art(S.profile.friend,'celebrate')}</div>
    <div class="gift-week">${schedule.map((n,i)=>{
      const claimed=P().claims.some(c=>c.day===prior(g.day,i+1-g.step));
      return `<div class="${i+1===g.step?'today':''} ${claimed?'taken':''}"><small>${T('Day ','第') }${i+1}${T('','天')}</small>${i===6?'<img src="./assets/furniture/hoshi-clock.svg" alt="">':M.sticker(M.favourites[i].id)}<b>${claimed?'✓ ':''}+${n}</b></div>`
    }).join('')}</div>
    <div class="actions">${g.claimed?M.chip(T('Collected today','今天已領取'),'mint'):g.shifted?T('Clock changed. Try again after your local date catches up and 20 hours have passed.','時區已變更。請等日期恢復且距上次領取滿二十小時。'):btn('daily-claim',g.day,T('Claim today','領取今日禮物')+' · '+M.cost(g.coins),'btn primary')}${btn('gift-history','',T('Gift history','領取紀錄'),'text-btn','clock')}</div>
    <small>${T('Visit on consecutive local days. Day 7 includes new furniture or 20 extra coins if you own it all. Missed days restart the week.','依本機日期連續登入。第七天加送家具，全數擁有則加送二十枚金幣。間斷後由第一天重新開始。')}</small></section>`
 };
 M.on('daily-claim',async day=>{
   M.visitDay();const g=gift();if(!S.joined||day!==g.day||!g.streak||g.claimed||g.shifted)return;
   const item=g.step===7&&M.items.find(i=>i.type==='decor'&&!S.owned.includes(i.id)&&i.id==='hoshi-clock')||g.step===7&&M.items.find(i=>i.type==='decor'&&!S.owned.includes(i.id));
   const coins=g.coins+(g.step===7&&!item?20:0);
   if(!await M.trade('login:'+day,'login','day-'+g.step,coins,()=>{
     if(item)M.awardItem(item.id,false);
     P().claims.push({day,coins,step:g.step,gift:item?.id||'',time:Date.now(),zone:new Date().getTimezoneOffset()})
   }))return;
   M.render();M.sound.cue('coins');M.toast('+'+coins+' '+T('coins','金幣')+(item?' · '+L(item):''))
 });
 M.on('gift-history',()=>M.drawer(T('Gift history','禮物紀錄'),P().claims.slice().reverse().map(c=>`<p>${c.day} · ${M.cost(c.coins)} ${h(L(M.items.find(i=>i.id===c.gift)))}</p>`).join('')||T('Your first gift is waiting.','快來領取第一份禮物。')));
 const sum=(a,f)=>a.reduce((n,r)=>n+f(r),0);
 const stamp=n=>Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m '+n%60+'s';
 M.timeTotals=()=>`<div class="panel ribbon-stats">${art('deer','read')}<div><b>${T('All study time','總學習時間')} · ${stamp(sum(Object.values(S.seconds),n=>n))}</b><p>${T('Study streak','連續學習')} ${M.streak()} · ${T('Best','最長')} ${longest()} ${T('days','天')}</p></div></div>`;
 M.period=(days,details=false)=>{
   const dates=new Set(days),runs=S.history.filter(r=>dates.has(r.day)&&(r.total||r.turns||r.xp)),words=days.flatMap(d=>P().days[d]?.learned||[]);
   const exercises=runs.length+sum(days,d=>P().days[d]?.spoken||0);
   const answers=S.attempts.filter(a=>dates.has(a.day)).length, reviews=sum(days,d=>P().days[d]?.reviewed?.length||0);
   const chat=sum(days,d=>P().days[d]?.chat||0);
   return `<div class="period"><b>${stamp(sum(days,d=>S.seconds[d]||0))} · ${sum(runs,r=>r.xp||0)} XP</b><div>${runs.filter(r=>r.kind==='lesson').length} ${T('lessons','課程')} · ${exercises} ${T('activities','練習')} · ${words.length} ${T('new words','新詞')}</div><small>${answers} ${T('answers','作答')} · ${reviews} ${T('word reviews','複習單字')} · ${T('Chat','對話')} ${stamp(chat)}</small>${details?`<p lang="ko">${words.map(h).join(' · ')}</p>`:''}</div>`
 };
 const unique=(a,key)=>new Set(a.map(r=>r[key])).size;
 M.goalsList=()=>{
   const p=P(),week=M.monday(),dates=Object.keys(p.days).filter(d=>d>=week&&d<=M.day()).map(k=>p.days[k]);
   const runs=S.history.filter(r=>r.day>=week&&r.day<=M.day()&&r.total&&r.score/r.total>=.6);
   const lessons=k=>unique(runs.filter(r=>r.kind==='lesson'&&type.get(r.id)===k),'id');
   const band=p.weeks[week]??S.profile.level,n=band<2?0:band<4?1:2;
   return [
     ['words','Learn new words','學會新詞',sum(dates,d=>d.learned.length),[10,25,50],'cards'],
     ['grammar','Pass grammar lessons','通過文法課',lessons('grammar'),[2,3,5],'grammar'],
     ['read','Pass reading lessons','通過閱讀課',lessons('reading'),[1,2,3],'reading'],
     ['listen','Pass listening lessons','通過聽力課',lessons('listening'),[2,3,5],'trail'],
     ['talk','Chat for minutes','對話分鐘數',Math.floor(sum(dates,d=>d.chat)/60),[5,10,20],'chat'],
     ['review','Review different words','複習不同單字',new Set(dates.flatMap(d=>d.reviewed)).size,[8,15,30],'cards'],
     ['friends','Ask different mascots','向不同夥伴發問',new Set(dates.flatMap(d=>d.talked)).size,[3,5,6],'park']
   ].map(([key,en,zh,v,targets,to],i)=>({id:week+'-'+key,title:T(en,zh),v,target:targets[n],to,prize:6+n*3+i%3*2,tier:n}))
 };
 M.challenges=()=>`<section class="panel"><div class="parcel-top"><div><h2>${T('Weekly trail','每週挑戰')}</h2><p>${M.monday()} · ${T('Your level sets this week’s goals. Resets Monday.','依程度設定本週目標，週一更新。')}</p></div>${art('puppy','jump')}</div>
   ${M.goalsList().map(g=>{
     const done=S.ledger.some(r=>r.id==='weekly:'+g.id);
     return `<div class="task-row"><div><b>${g.title}</b>${M.progress(g.v,g.target,'#a2b6e5')}<small>${[T('Gentle','輕鬆'),T('Regular','一般'),T('Stretch','挑戰')][g.tier]} · ${g.v} / ${g.target} · ${Math.min(100,Math.floor(g.v/g.target*100))}% · ${M.cost(g.prize)}</small></div>${done?M.chip('✓','mint'):g.v>=g.target?btn('weekly',g.id,T('Claim','領取'),'btn primary'):btn('go',g.to,T('Visit','前往'),'btn outline')}</div>`
   }).join('')}</section>${surprises()}`;
 M.on('weekly',async id=>{
   const g=M.goalsList().find(x=>x.id===id);if(!g||g.v<g.target)return;
   if(await M.trade('weekly:'+id,'weekly',id,g.prize,()=>M.chance('weekly'))){M.render();M.sound.cue('coins')}
 });
 M.chance=reason=>{
   const day=M.day(),p=P();if(!S.joined||p.surprises.some(s=>s.day===day))return;
   p.surprises.push({day,reason,won:Math.random()<.2})
 };
 function surprises(){
   const prizes=P().surprises.filter(v=>v.won);
   return `<section class="panel"><h2>${T('Lucky envelopes','幸運信封')}</h2><p>${T('One free draw on your first qualifying moment each day. A challenge lesson, milestone, weekly reward, three-day study streak or friendship level gives a 20% chance of 12 coins. No purchases needed.','每天首次完成挑戰課、里程碑、週任務、連續學習三天或友誼升級，即可免費抽一次。20% 機率獲得十二枚金幣。')}</p>${prizes.slice().reverse().map(p=>`<div class="task-row">${p.day} · ${M.cost(12)} ${S.ledger.some(r=>r.id==='bonus:'+p.day)?'✓':btn('bonus',p.day,T('Open','打開'),'btn primary','mail')}</div>`).join('')}</section>`
 }
 M.on('bonus',async day=>{
   if(P().surprises.some(x=>x.day===day&&x.won)&&await M.trade('bonus:'+day,'bonus',day,12,()=>{})){M.render();M.toast('+12 '+T('coins','金幣'));M.sound.cue('surprise')}
 });
 const medals=()=>{
   const p=P(),vocab=Object.keys(p.first).length,mastered=M.deckWords().filter(w=>M.cardStatus(w).stage>=3).length;
   const runs=S.history.filter(r=>r.total||r.xp||r.turns);
   const lessons=k=>runs.filter(r=>r.kind==='lesson'&&type.get(r.id)===k);
   const entries=[],add=(id,en,zh,friend,value,tiers,to)=>tiers.forEach(max=>entries.push({id:id+'-'+max,name:T(en,zh),friend,value,max,to,prize:max>=50?25:max>=10?15:8}));
   add('words','Words learned','學會單字','stone',vocab,[50,100,500],'cards');
   add('master','Words mastered','掌握單字','stone',mastered,[1000],'cards');
   add('grammar','Grammar lessons completed','完成文法課','duck',lessons('grammar').length,[10],'grammar');
   add('pattern','Patterns mastered','掌握文法','duck',M.grammarCount(),[50],'patterns');
   add('advanced','Advanced chapters with grammar passed (L5+)','完成進階章節並通過文法課（五級以上）','duck',C.lessons.filter(l=>l.type==='grammar'&&l.level>=5&&M.passed(l.id)&&M.chapterPassed(C.chapters.find(ch=>ch.id===l.chapter))).length,[1],'trail');
   add('read','Reading passages completed','完成閱讀篇次','deer',lessons('reading').length,[10,50],'reading');
   add('listen','Listening exercises completed','完成聽力練習','cat',lessons('listening').length+runs.filter(r=>r.kind==='sound').length,[10,50],'sound');
   add('chat','Conversations completed','完成對話','bear',runs.filter(r=>r.kind==='chat'&&(r.total||r.turns>=2)).length+lessons('conversation').length,[10],'chat');
   add('speak','Spoken responses','口說練習','cat',sum(Object.values(p.days),d=>d.spoken),[30],'sound');
   add('days','Consecutive study days','連續學習天數','puppy',longest(),[3,7,30],'ticket');
   add('runs','Study sessions completed','完成學習次數','puppy',runs.length,[100],'ticket');
   for(const f of M.friends)add('bond-'+f.id,M.name(f.id)+' · friendship level',M.name(f.id)+' · 友誼等級',f.id,M.friendship(f.id),[3,5],'friend/'+f.id);
   return entries
 };
 M.unlockExtras=()=>{
   if(!S.joined||!M.sendMail)return;
   const p=P();let found;
   for(const g of medals())if(g.value>=g.max&&!p.earned[g.id]){
     p.earned[g.id]=M.day();found=g
   }
   if(found){M.sendMail('achievement',found.friend);M.chance('milestone')}
 };
 M.collectionBadges=()=>{
   const all=medals(),earned=P().earned;
   return `<div class="quiz-top"><h2>${T('Milestone pins','里程碑徽章')}</h2><b>${all.filter(g=>earned[g.id]).length} / ${all.length}</b></div>
    <p>${T('Level 5 is maximum friendship. Each pin pays once. Reading and listening count finished practice sessions.','友誼最高五級。每枚徽章可領一次獎勵。閱讀與聆聽計算完成的練習次數。')}</p><div class="pin-grid">${all.map(g=>{
      const won=earned[g.id],paid=S.ledger.some(r=>r.id==='badge:'+g.id);
      return `<article class="pin-card ${won?'won':''}"><div class="pin-art tint-${M.friend(g.friend).tint}">${art(g.friend,'face')}<b>${won?'★':g.max}</b></div><b>${h(g.name)}</b>
      ${M.progress(won?g.max:g.value,g.max)}<small>${won?won:Math.min(g.value,g.max)+' / '+g.max} · ${M.cost(g.prize)}</small>
      ${won?paid?M.chip(T('Collected','已領取'),'mint'):btn('pin-claim',g.id,T('Claim','領取'),'btn primary'):btn('go',g.to,T('Practise','練習'),'text-btn')}</article>`
    }).join('')}</div>`
 };
 M.on('pin-claim',async id=>{
   const g=medals().find(a=>a.id===id);if(!g||!P().earned[id])return;
   if(await M.trade('badge:'+id,'badge',id,g.prize,()=>{})){M.render();M.sound.cue('badge')}
 });
 M.passLinks=()=>`<section class="panel mini-menu">${M.dailyLink()}${btn('go','album',T('Photo album','相簿'),'btn outline','camera')}${btn('go','favourites',T('Expressions','收藏用語'),'btn outline','heart')}${btn('go','journal',T('Notebooks','筆記本'),'btn outline','book')}${btn('mailbox','',T('Mailbox','信箱')+' · '+M.newMail(),'btn outline','mail')}</section>`;
 const tools=M.extraNavigation;
 M.extraNavigation=()=>tools()+btn('search-open','',T('Quick dictionary','快速查詞'),'btn outline','book')+btn('mailbox','',T('Mailbox','信箱')+' · '+M.newMail(),'btn outline','mail');
 const baseDays=M.activeDays;
 M.activeDays=()=>[...new Set([...baseDays(),...Object.keys(P().days).filter(day=>{const a=P().days[day];return a.spoken||a.learned.length||a.reviewed.length})])].sort();
})();
