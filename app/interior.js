(()=>{
 const M=ML,{S,h,T,L,btn,art}=M,layouts=()=>S.plus.layouts;
 const angles=[0,-10,10,0],colors=[0,45,110,195,300];
 M.styleText=id=>{
   const {color,turn}=S.plus.styles[id]||{color:0,turn:0};
   return `--tint-angle:${colors[color]}deg;--piece-angle:${angles[turn]}deg;--facing:${turn===3?-1:1}`
 };
 M.styleTools=id=>btn('turn-piece',id,T('Rotate','旋轉'),'text-btn')+
   (M.furnishings[id].friend?'':btn('dye-piece',id,T('Recolour','換色'),'text-btn'));
 for(const [action,key,n] of [['turn-piece','turn',4],['dye-piece','color',5]])M.on(action,id=>{
   if(!S.world.placed[id])return;
   const style=S.plus.styles[id]??={color:0,turn:0};style[key]=(style[key]+1)%n;M.render()
 });
 const buttons=id=>`<div class="actions">${btn('apply-room',id,T('Use layout','套用配置'),'btn outline')}<details><summary>${T('Delete','刪除')}</summary>${btn('drop-room',id,T('Confirm deletion','確認刪除'),'text-btn')}</details></div>`;
 function menu(){
   M.drawer(T('Room layouts','房間配置'),`<form class="paper-form" data-form="new-room"><label class="field">${T('Name this arrangement','為目前配置命名')}<input name="title" maxlength="45" required></label>
   <button class="btn primary">${T('Save this layout','儲存此配置')}</button></form>
   <p>${T('Layouts remember the walls, colours and furniture positions. Save your current arrangement before switching.','配置會記住牆紙、顏色與家具位置。切換前可先儲存目前配置。')}</p>
   ${layouts().map(l=>`<div class="saved-slip"><b>${h(l.name)} · ${L(M.wallpapers[l.wall])}</b>${buttons(l.id)}</div>`).join('')}
   <details><summary>${T('Reset the room','重設小屋')}</summary><p>${T('Restore the original furniture arrangement. You keep all your purchases and saved layouts.','還原初始家具擺設。已購物品和配置都會保留。')}</p>${btn('apply-room','reset',T('Restore defaults','確認重設'),'btn outline')}</details>`)
 }
 M.on('layouts',menu);
 M.forms['new-room']=data=>{
   const name=data.get('title').trim();
   if(!name||layouts().some(l=>l.name.toLowerCase()===name.toLowerCase())){M.toast(T('Choose another name.','請換一個名稱。'));return}
   const placed=Object.fromEntries(Object.entries(S.world.placed).map(([k,{x,y,show}])=>[k,{x,y,show:!!show}]));
   layouts().push({name,id:M.uid(),wall:S.world.wall,sizes:{...S.pocket.sizes},styles:structuredClone(S.plus.styles),placed});
   M.save();menu()
 };
 M.on('drop-room',id=>{S.plus.layouts=layouts().filter(l=>l.id!==id);M.save();menu()});
 M.on('apply-room',id=>{
   const l=layouts().find(v=>v.id===id);if(!l&&id!=='reset')return;
   S.pocket.sizes=M.cleanSizes(l?.sizes);S.world.wall=l?.wall||'cream';S.plus.styles=structuredClone(l?.styles||{});S.profile.decor='';
   for(const [k,p] of Object.entries(S.world.placed)){
     const f=M.furnishings[k],a=l?.placed[k];p.x=a?.x??f.x;p.y=a?.y??f.y;p.show=a?!!a.show:!l&&!f.price&&!f.friend
   }
   M.exitRoom();M.closeDrawer();M.render()
 });
 M.on('shop-preview',id=>{
   const f=M.items.find(i=>i.id===id);if(!f)return;
   const dress=f.type==='outfit',x=dress?50:f.x,y=dress?92:f.y,w=dress?34:f.width;
   const path=id.startsWith('event-')?'events/'+id.slice(6):'furniture/'+f.file;
   M.drawer(L(f),`<div class="dollhouse try-room"><div class="room-wall wallpaper paper-${S.world.wall}"></div><div class="wood-floor"></div><div class="skirting"></div>
    <div class="room-piece" style="left:${x}%;top:${y}%;width:${w}%;z-index:5">${dress?art(S.profile.friend,id):`<img alt="" src="./assets/${path}.svg">`}</div>
    ${dress?'':`<div class="room-piece" style="left:${x<50?80:20}%;top:89%;width:20%;z-index:4">${art(S.profile.friend,'happy')}</div>`}</div>
    <div class="actions">${S.owned.includes(id)?T('Owned','已擁有'):M.cost(f.price)}${btn('close','',T('Back to shop','返回商店'),'btn outline')}</div>`)
 })
})();
