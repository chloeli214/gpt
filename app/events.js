(function(){
  'use strict';
  const M=ML,{C,S,T,L,btn,art,h,icon}=M;
  M.isBirthday=()=>S.world.birthday===M.day().slice(5);
  M.season=()=>S.world.season!=='auto'?S.world.season:M.isBirthday()?'birthday':['winter','spring','summer','autumn','winter'][Math.floor((new Date().getMonth()+1)/3)];
  M.vignette=id=>`<img class="festival-img" src="./assets/events/${id}.svg" alt="">`;
  M.festival=()=>{
    const id=M.season();
    if(id==='off')return '';
    const fire=[0,1].map(i=>`<span class="firework fire-${i}">${Array.from({length:14},(_,n)=>`<i style="--a:${n*360/14}deg"></i>`).join('')}</span>`).join('');
    const leaves=Array.from({length:16},(_,n)=>`<i class="season-flake" style="left:${(n*19+2)%99}%;top:${2+(n*43)%90}%;animation-delay:-${n*2.4}s;animation-duration:${7+n%5}s"></i>`).join('');
    return `<div class="park-festival event-${id}" aria-hidden="true">${M.vignette(id)}${id==='summer'?fire:leaves}${['winter','birthday'].includes(id)?`<div class="fairy-lights">${'<i></i>'.repeat(29)}</div>`:''}</div>`
  };
  M.eventButton=()=>btn('events','',L(M.seasons[M.season()]),'text-btn',({summer:'sun',winter:'snow',autumn:'leaf',spring:'flower',birthday:'heart'})[M.season()]||'flags');
  const celebrating=()=>M.isBirthday()&&S.world.party!==new Date().getFullYear();
  const birthdayCard=()=>`<div class="celebration">${M.vignette('birthday')}<div>${M.line(C.line('생일 축하해! 오늘은 네가 주인공이야.','Happy birthday! Today is all about you.','生日快樂！今天你是主角。'),{audio:false})}
  ${celebrating()?btn('birthday-gift','',T('Open birthday gift','打開生日禮物'),'btn primary','heart'):M.chip(T('Gift collected','已領取禮物'),'mint')}</div></div>`;
  M.on('birthday-gift',async()=>{
    if(!celebrating())return;M.sendMail('birthday');
    const year=new Date().getFullYear();
    if(!await M.trade('birthday:'+year,'birthday',String(year),20,()=>{
      S.world.party=year;M.awardItem('event-birthday')
    }))return;
    M.sound.cue('surprise');M.sound.cue('coins');M.closeDrawer();M.render();
    M.drawer(T('Happy birthday!','生日快樂！'),`${birthdayCard()}<p>${T('20 coins and a birthday decoration for your cottage.','獲得 20 枚金幣與小屋生日裝飾。')}</p><div class="actions">${btn('go','cottage',T('Visit my cottage','前往小屋'),'btn primary','home')}</div>`)
  });
  M.on('events',()=>{
    const w=S.world;
    M.drawer(T('Park events','樂園活動'),`${M.isBirthday()?birthdayCard():''}<form data-form="events"><p>${T('Choose a season or follow the calendar. Classic keeps the original park.','選擇季節或跟隨月份。原版模式保留最初的樂園樣貌。')}</p>
      <div class="season-choices">${Object.entries(M.seasons).map(([k,v])=>`<label><input type="radio" name="season" value="${k}" ${w.season===k?'checked':''}>${['auto','off'].includes(k)?icon(k==='off'?'wheel':'time'):M.vignette(k)}<b>${L(v)}</b></label>`).join('')}</div>
      <h3>${T('Your birthday','你的生日')}</h3><p>${T('Optional. Save just the month and day on this device. A gift awaits once a year on that date.','自由選填。僅在這部裝置儲存月份與日期，每年生日有一份禮物。')}</p>
      <div class="partner-fields">${[12,31].map((n,i)=>`<label class="field">${i?T('Day','日'):T('Month','月')}<select name="${i?'birthDay':'birthMonth'}"><option value="">—</option>${Array.from({length:n},(_,j)=>String(j+1).padStart(2,'0')).map(a=>`<option ${w.birthday.split('-')[i]===a?'selected':''}>${a}</option>`).join('')}</select></label>`).join('')}</div><p class="event-error" role="alert"></p>
      <div class="actions end">${btn('clear-birth','',T('Clear birthday','清除生日'),'text-btn')}<button type="submit" class="btn primary">${T('Save events','儲存活動設定')}</button></div></form>`)
  });
  M.on('clear-birth',()=>{for(const el of document.querySelectorAll('[data-form="events"] select'))el.value=''});
  M.forms.events=d=>{
    const month=d.get('birthMonth'),day=d.get('birthDay');
    if((month||day)&&(!month||!day||new Date(2000,+month-1,+day).getMonth()!==+month-1)){
      document.querySelector('.event-error').textContent=T('Choose a valid month and day.','請選擇正確的日期。');return
    }
    S.world.birthday=month?month+'-'+day:'';S.world.season=d.get('season');if(M.isBirthday())M.sendMail('birthday');
    M.closeDrawer();M.render();if(celebrating())M.drawer(T('A birthday surprise','生日驚喜'),birthdayCard())
  };
  M.parkActions=()=>`<div class="park-actions">${M.isBirthday()?btn('events','',T('Birthday gift','生日禮物'),'btn primary','heart'):''}${M.questLink()}${btn('guide','',T('Quick navigation','快速導覽'),'btn outline quick-top','map')}</div>`;
  M.extraNavigation=()=>`<div class="actions">${M.questLink()}${M.eventButton()}${btn('go','friend/'+S.profile.friend,h(M.name(S.profile.friend)),'text-btn','heart')}</div>`;
  M.eventFooter=()=>`<div class="pass-life"><button data-act="go" data-v="missions">${M.player()}</button><button data-act="go" data-v="friend/${S.profile.friend}">${M.friendMeter(S.profile.friend)}</button></div>`;
})();
