(function(){
  'use strict';
  const M=ML,{S,C,T,h,icon,btn,art,L,iconBtn}=M;
  let filter='all',showLabels=true,zoom=1,wide=false;
  const friendByPlace=id=>M.friends.find(f=>f.place===id);
  const map=()=>M.town(wide,zoom,showLabels);
  function pass(){
    const {profile:p}=S, f=M.friend(p.friend),g=M.plan(), minutes=Math.floor((S.seconds[M.day()]||0)/60), done=g.filter(x=>S.history.some(y=>y.day===M.day()&&y.id===x.id)).length;
    const next=g.find(x=>!S.history.some(y=>y.day===M.day()&&y.id===x.id))||g[0];
    const action=S.joined&&next?'lesson/'+next.id:'welcome';
    return `<aside class="park-aside"><article class="pass-box">
      <div class="pass-top">${icon('ticket')}<h2>${T('Your park pass','我的樂園通行證')}</h2><span class="ticket-perf"></span></div>
      <div class="pass-graphic"><span class="stitch one"></span><span class="stitch two"></span><span class="pass-star star-a">✦</span><span class="pass-star star-b">✧</span><span class="pass-star star-c">✧</span>
      <div class="pass-portrait">${art(f.id,M.getPose(f.id,S.joined?'idle':'wave'))}</div><span class="pass-ribbon">${h(S.joined?p.name:T('New explorer','樂園新朋友'))}</span></div>
      <div class="pass-body"><div class="goal-line"><b>${T('Daily goal','每日目標')}</b><span>${minutes} / ${p.minutes} ${T('min','分鐘')}</span></div><div class="meter" role="progressbar" aria-label="${T('Daily study goal','每日學習目標')}" aria-valuenow="${Math.min(minutes,p.minutes)}" aria-valuemin="0" aria-valuemax="${p.minutes}"><i style="width:${Math.min(100,100*minutes/p.minutes)}%"></i></div>
      <p>${S.joined?T(`${done} of ${g.length} planned stops visited today.`,`今日已完成 ${done}／${g.length} 個學習站。`):T('Pick a companion and find your first Korean lesson.','選一位夥伴，找到適合自己的第一課。')}</p>
      ${btn('go',action,S.joined?T('Continue learning','繼續學習'):S.wizard?T('Continue my park pass','繼續辦理通行證'):T('Get my park pass','領取我的通行證'),'btn primary',S.joined?'book':'ticket')}</div>
      <div class="pass-stub"><span>${icon('coin')}${S.coins} ${T('coins','枚金幣')}</span><span>${icon('star')}${M.streak()} ${T('day streak','天連續學習')}</span></div>
      ${M.eventFooter()}</article><div class="park-daily">${M.homeWords()}${M.meetingView()}</div></aside>`;
  }
  function friends(){
    return `<section class="friends-section"><div class="section-top"><div><h2>${T('Meet your park friends','認識你的樂園夥伴')}</h2><p>${T('Six companions, each with a little Korean to share.','六位夥伴，各自帶你練習不同的韓語技能。')}</p></div></div>
    <div class="friend-grid">${M.friends.map(f=>`<button class="friend-card tint-${f.tint}" data-act="go" data-v="friend/${f.id}"><span class="friend-portrait">${art(f.id,M.getPose(f.id,'idle'))}</span><b>${h(M.name(f.id))}</b><small>${L(f.role)}</small></button>`).join('')}</div></section>`;
  }
  function guideCards(group='all'){
    return `<div class="guide-grid">${M.places.filter(p=>group==='all'||p.group===group).map(p=>`<button class="place-tile" data-act="go" data-v="place/${p.id}"><span class="tile-icon tint-${p.tint}">${icon(p.icon)}</span><span class="tile-copy"><b>${L(p)}</b><small>${L(p.detail)}</small></span></button>`).join('')}</div>`
  }
  M.route('park',()=>`<main id="main" class="shell home">${M.parkShortcuts()}${map()}<div class="park-lower">${pass()}</div>${friends()}
    <section class="directory-section"><div class="section-top"><h2>${T('Attraction guide','景點指南')}</h2><div class="segmented">${[['all',T('All','全部')],['learn',T('Learning','學習')],['life',T('Park life','樂園生活')]].map(([key,label])=>`<button data-act="filter" data-v="${key}" aria-pressed="${filter===key}">${label}</button>`).join('')}</div></div>${guideCards(filter)}</section></main>`);
  M.on('filter',v=>{filter=v;M.render()});
  M.on('guide',()=>M.drawer(T('Park directory','樂園設施指南'),M.extraNavigation()+M.toolsNav()+guideCards()));
  M.on('labels',()=>{showLabels=!showLabels;const plane=document.querySelector('.map-plane');plane?.classList.toggle('pins-only',!showLabels);document.querySelector('.label-toggle')?.setAttribute('aria-pressed',showLabels)});
  M.on('zoom',v=>{const previous=zoom;zoom=Math.min(2.2,Math.max(1,Math.round((zoom+(v==='in'?.3:-.3))*10)/10));const el=document.querySelector('.map-scroll'),plane=document.querySelector('.map-plane');if(el&&plane){const x=(el.scrollLeft+el.clientWidth/2)/plane.offsetWidth,y=(el.scrollTop+el.clientHeight/2)/plane.offsetHeight;plane.style.setProperty('--zoom',zoom);el.classList.toggle('zoomed',zoom>1);el.scrollLeft=x*plane.offsetWidth-el.clientWidth/2;el.scrollTop=y*plane.offsetHeight-el.clientHeight/2}if(previous===zoom)M.toast(zoom===1?T('Full map in view','已顯示全圖'):T('Maximum zoom','已放至最大'))});
  M.on('map-wide',()=>{wide=!wide;M.render();document.querySelector('.map-card [data-act="map-wide"]')?.focus()});
  M.on('phase',()=>M.drawer(T('Park time','園內時段'),`<div class="option-list">${Object.entries(M.phases).map(([id,lab])=>btn('set-phase',id,L(lab)+(S.prefs.phase===id?' ✓':''),'btn outline',id==='night'?'moon':'sun')).join('')}</div>`));
  M.on('set-phase',v=>{if(Object.hasOwn(M.phases,v))S.prefs.phase=v;M.save();M.closeDrawer();M.render()});
  M.afterMap=()=>{
    const el=document.querySelector('.map-scroll');if(!el)return;
    let origin=null,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;origin={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};moved=false});
    el.addEventListener('pointermove',e=>{if(!origin||!e.buttons)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;if(Math.abs(dx)+Math.abs(dy)>6&&(el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight)){moved=true;el.setPointerCapture(e.pointerId);el.scrollLeft=origin.left-dx;el.scrollTop=origin.top-dy}});
    el.addEventListener('pointerup',()=>{origin=null});el.addEventListener('click',e=>{if(moved){e.stopImmediatePropagation();e.preventDefault();moved=false}},true);
  };
  const hub=id=>{
    const p=M.place(id),f=friendByPlace(id),list=C.lessons.filter(x=>x.type===f.type);
    const extras=id==='cafe'?btn('go','chat',T('Conversation partner','韓語聊天夥伴'),'btn primary','cup'):
      id==='garden'?btn('go','review',T('Review flashcards','複習單字卡')+` · ${M.reviewDue().length}`,'btn primary','cards'):'';
    return `<main id="main" class="shell narrow">${M.backbar()}<section class="hub-hero tint-${p.tint}"><div>${M.chip(h(M.name(f.id)),f.tint)}<h1>${L(p)}</h1><p>${L(p.detail)}</p>${extras}</div>${art(f.id,id==='castle'?'read':id==='academy'?'think':'wave')}</section>${M.toolsNav(({cafe:['real'],garden:['cards','lexicon'],castle:['reading'],academy:['grammar'],theatre:['sound','studio']})[id])}<h2 class="block-title">${T('Choose a lesson','選一堂課')}</h2>${M.lessonList(list.sort((a,b)=>Math.abs(a.level-S.profile.level)-Math.abs(b.level-S.profile.level)))}</main>`;
  };
  M.route('place',id=>{
    if(['cafe','garden','castle','theatre','academy'].includes(id))return hub(id);
    const alias={ticket:'ticket',arcade:'arcade',wheel:'stats',train:'trail',shop:'shop',cottage:'cottage',post:'post',stamps:'passport'};
    return M.routes[alias[id]||'park']();
  });
})();
