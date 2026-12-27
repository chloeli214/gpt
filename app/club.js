(()=>{
  const M=ML,{S,T,btn,art,icon}=M;
  M.lockLine=id=>`<span class="club-tag">${M.choosing()?T('First one free','首位免費'):M.hasFriend(id)?(id===S.profile.friend?T('Companion','同行中'):T('Unlocked','已解鎖')):!S.companions.length?T('Choose free','免費選擇'):T('Locked','未解鎖')+' · '+M.cost(150)}</span>`;
  M.friendShop=()=>`<div class="chip-group">${[['Outfits',T('Outfits','服裝')],['Cottage',T('Furniture','家具')],['Seasonal',T('Events','季節')]].map(([v,t])=>btn('stock-jump',v,t,'select-chip')).join('')}</div>
  <section class="club-list panel"><h2>${T('Walking companions','同行夥伴')}</h2><p>${T('Your first friend is free. Unlock another for 150 coins. You can study with all six tutors anytime.','首位同行夥伴免費。每位新夥伴需 150 枚金幣。六位老師隨時都能免費陪你學習。')}</p>${M.companions()}</section>`;
  M.on('stock-jump',v=>document.getElementById('stock-'+v)?.scrollIntoView({block:'start'}));
  let pending=null;
  M.selectFriend=id=>{
    if(!M.friends.some(f=>f.id===id))return;
    if(M.hasFriend(id)||M.choosing()){M.changeCompanion(id);M.render();return}
    const cost=S.companions.length?150:0;
    pending={id,cost};
    M.drawer(M.name(id),`<div class="companion-offer">${art(id,'wave')}<p>${T('Choose as your walking companion?','要選為同行夥伴嗎？')}</p>
    <b>${M.cost(cost)} · ${T('Your balance','餘額')} ${S.coins}</b>
    ${S.coins<cost?`<p>${T('You need '+(cost-S.coins)+' more coins.','還需要 '+(cost-S.coins)+' 枚金幣。')}</p>`:''}</div>
    <div class="actions center">${btn('close','',T('Cancel','取消'),'btn outline')}${S.coins>=cost?btn('unlock',id,cost?T('Unlock for 150 coins','花 150 枚金幣解鎖'):T('Choose free','免費選擇'),'btn primary'):M.questLink()}</div>`)
  };
  M.on('unlock',async id=>{
    if(pending?.id!==id||M.hasFriend(id)||!document.querySelector('#drawer[open] [data-act=unlock]'))return;
    const {cost}=pending;pending=null;
    if(cost!==(S.companions.length?150:0)||S.coins<cost)return;
    if(!await M.trade('companion:'+id,'companion',id,-cost,()=>{
      S.companions.push(id);M.changeCompanion(id)
    }))return;
    M.closeDrawer();
    M.render();M.sound.cue(id);M.toast(T('Walking with ','同行夥伴：')+M.name(id))
  });
  M.clearSpace=id=>{
    const pieces=S.world.placed;
    for(const group of [['window','shoji'],['rug','daisy-rug','tatami-rug'],['bed','cloud-bed'],['shelf','bunny-shelf'],['lamp','melon-lamp','paper-lamp'],['desk','mint-desk'],['bunny-chair','blue-chair']]){
      if(group.includes(id))for(const key of group)if(key!==id&&pieces[key]&&Math.abs(pieces[id].x-pieces[key].x)<8&&Math.abs(pieces[id].y-pieces[key].y)<10)pieces[key].show=false
    }
  };
})();
