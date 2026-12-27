(function(){
  'use strict';
  const M=ML,{T,L,S,h,art,btn,icon}=M;
  const placed=()=>S.world.placed,lot=M.furnishings;
  let tab='furniture',chosen='',drag=null,editing=false;
  M.exitRoom=()=>{chosen='';drag=null;editing=false;tab='furniture'};
  const tile=id=>{
    const f=lot[id];
    return f.friend?art(f.friend,placed()[id]?.photo?.pose||M.bond(f.friend).album[0].pose):`<img draggable="false" alt="" src="./assets/${id.startsWith('event-')?'events/'+id.slice(6):'furniture/'+f.file}.svg">`
  };
  const wallStyle=()=>Object.entries(M.wallpapers).map(([id,title])=>`<button aria-pressed="${id===S.world.wall}" data-act="wall" data-v="${id}"><span class="wallpaper paper-${id}"></span><b>${L(title)}</b></button>`).join('');
  const residents=()=>[...new Set([S.profile.friend,...S.companions])];
  let model='',look=null;
  const selected=()=>residents().includes(model)?model:S.profile.friend;
  const clothes=()=>M.items.filter(o=>o.type==='outfit');
  function dressing(){
    const id=selected(),pose=look??M.bond(id).outfit,style=clothes().find(o=>o.id===pose);
    return `<section class="hk-fitting">
      <div class="hk-mirror">${art(id,pose||'idle')}<b>${h(M.name(id))} · ${style?L(style):T('Classic','原裝')}</b></div>
      <div class="chip-group">${residents().map(k=>`<button class="select-chip" data-act="hk-model" data-v="${k}" aria-pressed="${k===id}">${art(k,'face')}${h(M.name(k))}</button>`).join('')}</div>
      <div class="actions">${!pose||S.owned.includes(pose)?btn('hk-wear','one',T('Wear','穿上'),'btn primary')+(residents().length>1?btn('hk-wear','all',T('Match everyone','全員同款'),'btn outline'):''):btn('go','shop',T('Visit shop','前往商店')+' · '+style.price,'btn outline','coin')}</div>
      <div class="room-stock">${[{id:'',en:'Classic',zh:'原裝'},...clothes().sort((a,b)=>Number(S.owned.includes(b.id))-Number(S.owned.includes(a.id)))].map(o=>`<button aria-pressed="${pose===o.id}" data-act="hk-look" data-v="${o.id||'classic'}">${art(id,o.id||'idle')}<span>${L(o)}</span>${o.id&&!S.owned.includes(o.id)?`<small>${T('Try on','試穿')} · ${o.price}</small>`:''}</button>`).join('')}</div></section>`
  }
  M.on('hk-model',id=>{model=id;look=null;M.render()});
  M.on('hk-look',id=>{
    const grid=document.querySelector('.hk-fitting .room-stock'),y=grid.scrollTop;
    look=id==='classic'?'':id;M.render();
    document.querySelector('.hk-fitting .room-stock').scrollTop=y;
    document.querySelector('.hk-mirror').scrollIntoView({block:'nearest'})
  });
  M.on('hk-wear',mode=>{
    const pose=look??M.bond(selected()).outfit;
    if(pose&&(!S.owned.includes(pose)||!clothes().some(o=>o.id===pose)))return;
    for(const id of mode==='all'?residents():[selected()]){
      M.bond(id).outfit=pose;if(id===S.profile.friend)S.profile.outfit=pose
    }
    M.render();M.toast(T('Outfits saved!','造型已儲存！'))
  });
  function inventory(){
    if(tab==='wall')return `<div class="pattern-box">${wallStyle()}</div>`;
    if(tab==='wardrobe')return dressing();
    return `<div class="room-stock">${Object.entries(placed()).map(([id,v])=>{
      const f=lot[id];if(!f)return '';
      return `<button type="button" class="stock-piece" aria-pressed="${chosen===id}" data-act="piece-select" data-v="${id}">${tile(id)}<span>${L(f)}</span><small>${v.show?T('Placed','已擺放'):T('Place','擺放')}</small></button>`
    }).join('')}</div>`
  }
  const stack=(id,y)=>id.includes('rug')?1:lot[id].friend?110:['bunting','flowers','lanterns'].includes(id)?5:id==='window'?2:Math.round(y)+5;
  const piece=([id,pos])=>{
    const f=lot[id];
    if(!f||!pos.show)return '';
    const slide=`left:${pos.x}%;top:${pos.y}%;width:${f.width*(S.pocket.sizes[id]||100)/100}%;z-index:${chosen===id?130:stack(id,pos.y)};${M.styleText(id)}`;
    const card=pos.photo||M.bond(f.friend)?.album[0];
    return `<button type="button" aria-label="${h(L(f))}" class="room-piece ${chosen===id?'chosen':''} ${f.friend?'frame-piece':''}" data-piece="${id}" ${editing?'':/bed|lamp|light|desk|window|shoji/.test(id)?'data-act="rl-use" data-v="'+id+'"':'disabled'} style="${slide}">${id==='window'&&S.pocket.window?'<img draggable="false" alt="" src="./assets/town/'+['','garden','cafe','castle'][S.pocket.window]+'.svg">':f.friend?M.collectionCard(f.friend,card):tile(id)}</button>`
  };
  function room(){
    const f=S.profile.friend;
    return `<section class="room-cover"><div class="dollhouse rl-room-${S.pocket.room} rl-view-${S.pocket.window} ${S.pocket.lamp?"rl-lit":""} ${editing?'editing':''}" aria-label="${T('Cottage interior','小屋內部')}">
      <div class="room-wall wallpaper paper-${S.world.wall}"></div><div class="wood-floor"></div><div class="skirting"></div><div class="ceiling-trim"></div><div class="sunbeam"></div>
      ${Object.entries(placed()).map(piece).join('')}
      ${residents().map((id,i,list)=>{
        const n=list.length,step=Math.min(26,86/n);
        return `<button class="room-friend ${!editing&&M.asleep()?"ls-sleep":""} ${n>1?'hk-resident':''}" style="${n>1?`left:${50+(i-(n-1)/2)*step}%;width:${Math.min(16,72/n)}%;top:${i%2?92:82}%;animation-delay:-${i*3}s;${editing||!(M.moving?.()??S.prefs.motion)?'animation:none':''}`:''}" data-act="go" data-v="friend/${id}" aria-label="${h(M.name(id))}">${art(id,!editing&&M.asleep()? 'moon-pajamas':M.getPose(id,editing?'idle':'walk'))}</button>`
      }).join('')}
    </div><div class="room-toolbar"><div class="room-label">${icon(editing?'pin':'heart')} <b>${editing?chosen?L(lot[chosen]):T('Select an item','選擇一件家具'):residents().map(id=>h(M.name(id))).join(' · ')}</b></div>
    ${editing&&chosen?`<div class="room-edit-tools">${M.styleTools(chosen)}${btn('rl-resize',chosen,T('Size','大小')+' '+(S.pocket.sizes[chosen]||100)+'%','text-btn')}${btn('room-hide',chosen,T('Put away','收起'),'text-btn')}${btn('room-reset',chosen,T('Reset position','重設位置'),'text-btn')}</div>`:''}
    ${btn('edit-room','',editing?T('Done','完成'):T('Decorate','佈置'),'btn '+(editing?'primary':'outline'),editing?'check':'home')}</div>
    <div class="actions room-sets">${btn("layouts","",T("Room layouts","房間配置"),"btn outline","home")}${btn("go","album",T("Photo album","相簿"),"btn outline","camera")}</div>${editing?`<p class="editor-hint">${T('Drag a piece or select it and tap a spot. Use arrow keys for fine adjustments. Changes save automatically.','拖動家具，或選取後輕觸位置。方向鍵可微調。更動自動儲存。')}</p>`:''}</section>`
  }
  function move(el,x,y){
    const scene=el.parentElement,rect=scene.getBoundingClientRect(),id=el.dataset.piece;
    const half=lot[id].width*(S.pocket.sizes[id]||100)/200;
    const minY=el.offsetHeight/rect.height*100;
    const position=placed()[id];
    position.x=Math.min(Math.floor(100-half),Math.max(Math.ceil(half),Math.round(x)));
    position.y=Math.min(100,Math.max(Math.ceil(minY),Math.round(y)));
    el.style.left=position.x+'%';el.style.top=position.y+'%';el.style.zIndex=130
  }
  const roomPiece=id=>document.querySelector(`[data-piece="${id}"]`);
  function updateSelected(id){
    const current=roomPiece(chosen);
    if(current){current.classList.remove('chosen');current.style.zIndex=stack(chosen,placed()[chosen].y)}
    chosen=id;const el=roomPiece(id);el.classList.add('chosen');el.style.zIndex=130;
    document.querySelector('.room-label b').textContent=L(lot[id]);
    document.querySelectorAll('.stock-piece').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===id)))
  }
  function bindRoom(){
    const scene=document.querySelector('.dollhouse.editing');if(!scene)return;
    scene.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag)return;
      const el=e.target.closest('[data-piece]'),rect=scene.getBoundingClientRect();
      if(!el){
        if(chosen){
          move(roomPiece(chosen),(e.clientX-rect.left)/rect.width*100,(e.clientY-rect.top)/rect.height*100);
          M.save()
        }
        return
      }
      e.preventDefault();const id=el.dataset.piece;
      updateSelected(id);el.focus({preventScroll:true});
      const p=placed()[id];drag={el,x:e.clientX,y:e.clientY,ox:p.x,oy:p.y,rect,pointer:e.pointerId};scene.setPointerCapture(e.pointerId)
    });
    scene.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.pointer)return;
      const {el,x,y,ox,oy,rect}=drag;
      move(el,ox+100*(e.clientX-x)/rect.width,oy+100*(e.clientY-y)/rect.height)
    });
    const end=e=>{if(!drag||e.pointerId!==drag.pointer)return;drag=null;M.render();roomPiece(chosen)?.focus({preventScroll:true})};
    scene.addEventListener('pointerup',end);scene.addEventListener('pointercancel',end);
    scene.addEventListener('keydown',e=>{
      const id=e.target.dataset.piece;if(!id)return;
      if(['Enter',' '].includes(e.key)){e.preventDefault();M.actions['piece-select'](id);return}
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(!delta)return;
      e.preventDefault();updateSelected(id);const p=placed()[id];move(e.target,p.x+delta[0],p.y+delta[1]);M.save()
    })
  }
  M.afterLife=()=>{if(document.querySelector('.dollhouse'))bindRoom()};
  M.on('piece-select',id=>{
    const p=placed()[id];if(!p)return;
    chosen=id;editing=true;
    if(!p.show&&S.owned.includes(id))M.awardItem(id);
    M.clearSpace(id);p.show=true;M.render();const el=roomPiece(id);el?.focus({preventScroll:true});document.querySelector('.room-cover')?.scrollIntoView({block:'nearest'})
  });
  M.on('room-reset',id=>{const p=placed()[id];p.x=lot[id].x;p.y=lot[id].y;M.render()});
  M.on('room-hide',id=>{placed()[id].show=false;if(S.profile.decor===id)S.profile.decor='';chosen='';M.render()});
  M.on('edit-room',()=>{editing=!editing;chosen='';tab='furniture';M.render()});
  M.on('room-tab',v=>{model=S.profile.friend;look=null;tab=v;chosen='';editing=tab==='furniture';M.render()});
  M.on('wall',id=>{S.world.wall=id;M.render()});
  M.on('profile-edit',()=>{document.querySelector('form[data-form=profile]')?.scrollIntoView({block:'start'})});
  M.route('cottage',()=>`<main class="shell cottage-page" id="main">${M.backbar()}<div class="life-title"><div>${M.pageHead(T('My Cottage','我的小屋'),T('A little room for you and ','你和夥伴的小天地 · ')+residents().map(id=>h(M.name(id))).join(' · '),'home','mint')}</div>
    <div class="actions">${btn('go','circle',T('Park friends','樂園好友'),'btn primary','heart')}${btn('profile-edit','',T('Edit profile','編輯個人檔案'),'btn outline','settings')}${btn('go','shop',T('Shop','商店')+' · '+S.coins,'btn outline','coin')}</div></div>
    ${M.sixNight()}${M.roomMenu()}<div class="cottage-grid">${room()}<aside class="panel furnishing-box"><h2>${T('My collection','我的收藏')}</h2>
    <div class="segmented topics">${[['furniture','Furniture','家具'],['wall','Walls','牆紙'],['wardrobe','Changing room','更衣室']].map(([k,en,zh])=>`<button data-act="room-tab" data-v="${k}" aria-pressed="${tab===k}">${T(en,zh)}</button>`).join('')}</div>
    ${inventory()}<div class="actions">${M.eventButton()}${btn('go','friend/'+S.profile.friend,T('Visit friend','和夥伴玩'),'text-btn','heart')}</div></aside></div>
    <section class="profile-section">${M.profileEditor()}</section></main>`);
  const cost=()=>M.chip(M.cost(S.coins)+' '+T('coins','枚金幣'),'butter');
  function itemCard(i){
    const own=S.owned.includes(i.id),wearing=i.type==='outfit'?S.profile.outfit===i.id:placed()[i.id]?.show;
    const label=own?(wearing?T('Put away','收起'):i.type==='outfit'?T('Wear','穿上'):T('Decorate','擺放')):`${M.cost(i.price)} · ${T('Buy','購買')}`;
    return `<article class="item-card tint-${i.tint}"><div class="item-img">${i.type==='outfit'?art(S.profile.friend,i.id):tile(i.id)}</div><b>${L(i)}</b>${btn("shop-preview",i.id,T("Preview","預覽"),"text-btn")}<button class="btn ${own?'outline':'primary'}" data-act="item" data-v="${i.id}" ${!own&&S.coins<i.price?'disabled':''}>${label}</button></article>`
  }
  const surprise=()=>M.favourites.filter(v=>!S.world.stickers.includes(v.id));
  M.route('shop',()=>`<main class="shell narrow" id="main">${M.backbar()}${M.pageHead(T('Souvenir Shop','紀念品店'),T('Spend park coins earned from learning.','使用學習獲得的樂園金幣。'),'shop','butter')}
    <div class="actions">${cost()}${btn('go','cottage',T('My Cottage','我的小屋'),'btn outline','home')}${M.questLink()}</div>
    ${M.friendShop()}
    ${[[i=>i.type==='decor'&&!i.id.startsWith('event-'),'Cottage decorations','小屋裝飾'],[i=>i.id.startsWith('event-'),'Seasonal decorations','季節裝飾'],[i=>i.type==='outfit','Outfits & accessories','服飾與配件']].map(([filter,en,zh])=>`<h2 class="block-title" id="stock-${en.split(' ')[0]}">${T(en,zh)}</h2><div class="store-grid">${M.items.filter(filter).map(itemCard).join('')}</div>`).join('')}
    <section class="panel surprise"><div>${M.sticker('snack')}${M.sticker('pencil')}</div><div><h2>${T('Surprise sticker','驚喜貼紙')}</h2>
      <p>${T('One random sticker you don’t own, for 6 earned coins. No real money. Every sticker can also be earned through study.','用六枚學習金幣隨機獲得一張未收藏的貼紙。不需真錢，所有貼紙也可以透過學習解鎖。')}</p>
      <div class="actions">${surprise().length?`<button class="btn primary" data-act="surprise" ${S.coins<6?'disabled':''}>${M.cost(6)} · ${T('See options','查看內容')}</button>`:M.chip(T('Collection complete','已全部收集'),'mint')}${btn('go','passport',T('View stickers','查看貼紙'),'text-btn','passport')}</div></div></section></main>`);
  M.on('item',async id=>{
    if(M.trading)return;
    const item=M.items.find(i=>i.id===id);if(!item)return;
    const purchased=S.owned.includes(id),visible=item.type==='outfit'?S.profile.outfit===id:placed()[id]?.show;
    if(purchased)M.awardItem(id,!visible);
    else if(!await M.trade('item:'+id,'item',id,-item.price,()=>M.awardItem(id)))return;
    M.render();if(!purchased)M.toast(T('Added to My Cottage.','已放進我的小屋。'))
  });
  let offer;
  M.on('surprise',()=>M.drawer(T('Surprise sticker','驚喜貼紙'),`<div class="gift-options">${surprise().map(v=>`<div>${M.sticker(v.id)}${L(v)}</div>`).join('')}</div><p>${T('Each remaining sticker has the same chance. Spend 6 coins?','剩餘貼紙機率相同。要使用六枚金幣嗎？')}</p><div class="actions">${btn('open-pack',offer=M.uid(),T('Spend 6 coins','使用六枚金幣'),'btn primary','coin')}${btn('close','',T('Cancel','取消'),'btn outline')}</div>`));
  M.on('open-pack',async token=>{
    if(!offer||offer!==token||!document.querySelector('#drawer[open] [data-act=open-pack]'))return;
    offer=null;
    const select=M.shuffle(surprise())[0];
    if(!select||!await M.trade('sticker:'+token,'sticker',select.id,-6,()=>M.addSticker(select.id)))return;
    M.sound.cue('surprise');M.render();
    M.drawer(L(select),`<div class="sticker-prize">${M.sticker(select.id)}</div><div class="actions center">${btn('go','passport',T('View stickers','查看貼紙'),'btn primary','passport')}</div>`)
  })
})();

(()=>{
 'use strict';
 const M=ML,{T,S,btn,h,art}=M,p=S.pocket??=M.cleanPocket(),w=S.world;
 const rooms=()=>[T('Bedroom','睡房'),T('Study','書房'),T('Garden','花園')];
 M.roomMenu=()=>'<div class="rl-rooms"><div class="actions">'+rooms().map((label,i)=>btn('rl-room',i,label,p.room===i?'btn primary':'btn outline')).join('')+
   btn('rl-cycle','window',T('Window view','窗景'),'btn outline')+btn('rl-snap','',T('Save picture','儲存圖片'),'btn outline')+'</div></div>';
 M.on('rl-room',v=>{
  const i=Number(v);if(!rooms()[i]||i===p.room)return;
  p.rooms[p.room]={wall:w.wall,placed:Object.fromEntries(Object.entries(w.placed).map(([k,{x,y,show}])=>[k,{x,y,show}])),styles:structuredClone(S.plus.styles),sizes:{...p.sizes}};
  p.room=i;const r=p.rooms[i];w.wall=r?.wall||['cream','sky','mint'][i];
  p.sizes={...r?.sizes};S.plus.styles=structuredClone(r?.styles||{});
  for(const [k,pos] of Object.entries(w.placed)){
   const f=M.furnishings[k],a=r?.placed[k];
   Object.assign(pos,{x:a?.x??f.x,y:a?.y??f.y,show:a?!!a.show:!r&&!f.price&&!f.friend&&(i===2?['rug','plant'].includes(k):i===1?k!=='bed':true)})
  }
  M.exitRoom();M.render()
 });
 M.on('rl-resize',id=>{
  const b=document.querySelector('.room-piece.chosen');if(!b||b.dataset.piece!==id)return;
  p.sizes[id]=({75:100,100:125,125:75})[p.sizes[id]||100];M.render();
  const el=document.querySelector('.room-piece.chosen'),box=el.closest('.dollhouse');
  const half=50*el.offsetWidth/box.offsetWidth,pt=w.placed[id];
  pt.x=Math.min(Math.floor(100-half),Math.max(Math.ceil(half),Math.round(pt.x)));pt.y=Math.min(100,Math.max(Math.round(pt.y),Math.ceil(100*el.offsetHeight/box.offsetHeight)));M.render()
 });
 M.on('rl-use',id=>{
  if(/bed/.test(id))M.actions.nap();
  else if(/lamp|light/.test(id))M.actions['rl-cycle']('lamp');
  else if(/desk/.test(id))M.go('briize');
  else if(/window|shoji/.test(id))M.actions['rl-cycle']('window')
 });
 M.on('rl-snap',async()=>{
  const room=document.querySelector('.cottage-page .dollhouse');if(!room)return;
  const r=room.getBoundingClientRect(),canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  canvas.width=1280;canvas.height=Math.round(1280*r.height/r.width);c.scale(1280/r.width,1280/r.width);
  const garden=p.room===2;
  c.fillStyle=garden?'#bee6fb':({rose:'#ffdae6',cream:'#fff0d2',mint:'#cbf4de',sky:'#d8edfb'})[w.wall];c.fillRect(0,0,r.width,r.height);
  c.fillStyle=garden?'#b4dc94':'#eebc95';c.fillRect(0,r.height*.54,r.width,r.height);
  try{
   const pieces=[...room.querySelectorAll('.room-piece,.room-friend')].sort((a,b)=>(+a.style.zIndex||95)-(+b.style.zIndex||95));
   for(const piece of pieces){
     const img=piece.querySelector('img');if(!img)continue;
     await img.decode();const b=img.getBoundingClientRect();c.save();c.filter=getComputedStyle(img).filter;
     c.drawImage(img,b.x-r.x,b.y-r.y,b.width,b.height);c.restore()
   }
   M.showPrint(canvas)
  }catch{M.toast(T('Wait for the furniture to load and try again.','請等待家具載入後重試。'))}
 });
})();
