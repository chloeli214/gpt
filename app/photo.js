(()=>{
 'use strict';
 const M=ML,{S,T,h,L,btn,art}=M,p=()=>S.plus,studio=()=>p().studio;
 const names=[['My Cottage','我的小屋'],['Amusement park','遊樂園'],['Strawberry Café','草莓咖啡屋'],['Flower garden','花園'],['Christmas town','聖誕小鎮'],['University campus','大學校園'],['Beach','海邊'],['Night sky','星空']];
 const poses=[['Stand','站立'],['Wave','揮手'],['Read','閱讀'],['Jump','跳躍'],['Celebrate','慶祝'],['Snack','吃點心'],['Walk','走路']];
 const moods=[['Classic','經典'],['Happy','開心'],['Thinking','思考'],['Puzzled','疑惑'],['Sleepy','想睡'],['Cheering','加油']];
 const stickers=[['Heart','愛心'],['Star','星星'],['Blossom','櫻花'],['Sparkle','閃亮'],['Bow','蝴蝶結'],['Moon','月亮'],['Cloud','雲朵'],['Berry','草莓']];
 const many=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('');
 const seal=i=>`<g stroke="#fff" stroke-width="4" stroke-linejoin="round" fill="#ffe580">${[
  '<path fill="#ff839f" d="M0 25Q-38-3-23-18Q-9-27 0-13Q12-29 24-16Q36-3 0 25Z"/>',
  '<path d="M0-29 9-10 30-7 14 8 18 28 0 18-18 28-14 7-29-7-9-10Z"/>',
  many(5,j=>`<ellipse transform="rotate(${72*j})" cy="-16" rx="11" ry="14" fill="#ffb4c3"/>`)+'<circle r="10"/>',
  '<path d="M0-32Q4-5 26 0Q4 4 0 32Q-4 4-26 0Q-4-5 0-32Z"/>',
  '<path d="M0 0Q-32-34-30 0T0 0Q32-34 30 0T0 0" fill="#f57e86"/><circle r="9"/>',
  '<path d="M16-27A30 30 0 1 0 23 18Q-11 13 16-27Z"/>',
  '<path d="M-21 12A12 12 0 0 1-19-12A20 20 0 0 1 19-12A12 12 0 0 1 21 12Z" fill="#b4ddfa"/>',
  '<path d="M0 29Q-54-19 0-19Q54-19 0 29" fill="#ed7485"/><path d="M0-14-21-24-5-24 0-33 6-24 21-24Z" fill="#95cf8c"/><path d="M-9-4v1M9-4v1M0 9v1"/>'
 ][i]}</g>`;
 function backdrop(key){
   const snow=key==='christmas',night=key==='night',sand=key==='beach';
   const house=(id,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${M.houses[id]}</g>`;
   const ground=snow?'#f8fdff':sand?'#ffe7b0':night?'#a0a1db':'#c6e8ac';
   const sky=snow?'#867eae':night?'#595b94':sand?'#9ae2f2':'#bfe5f6';
   return `<rect width="1000" height="660" fill="${sky}"/>
   <g transform="translate(840 125) scale(2.6)">${night||snow?seal(5):'<circle r="28" fill="#ffe393"/>'}</g>
   ${night||snow?many(60,i=>`<circle cx="${i*327%1000}" cy="${20+i*121%357}" r="${i%4+2}" fill="#fff"/>`):many(4,i=>`<g transform="translate(${100+i*257} ${100+i%3*47}) scale(2.6)" fill="#fffef6"><rect x="-31" width="62" height="16" rx="8"/><circle cx="-9" r="16"/><circle cx="11" r="10"/></g>`)}
   ${sand?'<rect y="270" width="1000" height="250" fill="#67cddd"/><path fill="#fff" d="M110 200v100H37zM118 197v103h26z"/><path d="M32 307h120l-15 22H57z" fill="#ea8285"/><path d="M767 500l60-260" stroke="#aa7656" stroke-width="12"/><path d="M665 261q150-160 300 50Z" fill="#ff8a99"/><path d="M741 274q96-162 145 24Z" fill="#fff8e1"/>':`<path d="M0 350Q150 140 400 338Q620 180 790 310Q900 243 1000 252V660H0Z" fill="${snow||night?'#9bb8c7':'#89cbad'}"/>`}
   <path d="M-5 417Q231 365 485 410T1005 397V670H-5Z" stroke="${sand?'white':ground}" stroke-width="15" fill="${ground}"/>
   ${key==='park'?house('wheel',-26,18,2.25)+house('castle',525,112,1.8):
     snow?house('shop',5,120,1.7)+house('castle',290,70,1.95)+house('cottage',650,160,1.5):
     night?many(11,i=>`<g transform="translate(${i*289%1000} ${90+i*29}) scale(.55)">${seal(3)}</g>`):
     sand?'':house({campus:'academy',garden:'garden',cafe:'cafe',cottage:'cottage'}[key],226,-3,2.48)}
   ${many(28,i=>`<g transform="translate(${(47+137*i)%1000} ${420+181*i%235}) scale(${.32+i%4*.08})">${snow||night?seal(3):sand?seal(1):seal(key==='cafe'&&i%3===0?7:2)}</g>`)}
   ${key==='garden'?many(16,i=>`<g transform="translate(${16+i*63} ${371+23*(i%3)}) scale(1.1)">${seal(2)}</g>`):''}`
 }
 function mascot(v){
   const a=M.plates[v.id],pose=v.pose;
   let body=a.body[v.outfit||pose].replace('@@',a.face[v.face]);
   if(v.outfit){
     body+=a.prop[pose]||'';
     const rotate=(part,deg)=>{body=body.replace(new RegExp('class="'+part+'" style="transform-origin:([0-9.]+)px ([0-9.]+)px"'),`class="${part}" transform="rotate(${deg} $1 $2)"`)};
     if(pose==='wave'||pose==='celebrate')rotate('left',60);
     if(pose==='celebrate')rotate('right',-60);
     if(pose==='walk'){rotate('footA',18);rotate('footB',-14)}
   }
   if(v.face!=='idle'&&pose==='idle')body+=a.prop[v.face]||'';
   return `<g stroke-linecap="round" stroke-linejoin="round" transform="translate(0 ${pose==='jump'?-20:0})">${body.replaceAll('id="panel"','id="panel-'+v.id+'"').replaceAll('url(#panel)','url(#panel-'+v.id+')')}</g>`
 }
 function coordinates(v,n){
   const k=[0,1.63,1.49,1.32,1.12,.94,.8][n];
   return `translate(${98*k+v.x*(1000-196*k)/100} ${145*k+v.y*(654-k*254)/100}) scale(${k})`
 }
 function drawing(c){
   const n=c.cast.length,caption=c.caption.trim();
   return `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="990" viewBox="0 0 1000 660">
     ${backdrop(c.scene)}
     ${[...c.cast].sort((a,b)=>a.y-b.y).map(v=>`<g transform="${coordinates(v,n)}"><ellipse cy="93" rx="68" ry="10" fill="#84604b" opacity=".16"/><g transform="translate(-100 -130)">${mascot(v)}</g></g>`).join('')}
     ${c.stickers.map(s=>`<g transform="translate(${37+9.26*s.x} ${37+5.86*s.y})">${seal(s.icon)}</g>`).join('')}
     ${caption?`<rect x="26" y="23" rx="30" height="63" width="948" fill="#fffdf4" opacity=".94"/><text x="500" y="66" text-anchor="middle" fill="#774938" font-family="sans-serif" font-weight="bold" font-size="${Math.min(36,Math.floor(890/Array.from(caption).length))}">${h(caption)}</text>`:''}
   </svg>`
 }
 const src=c=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawing(c).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu,'�'));
 const image=c=>`<img class="photo-proof" alt="${h(c.caption||T(...names[M.scenesArt.indexOf(c.scene)]))}" src="${h(src(c))}" draggable="false">`;
 const cast=id=>({id,pose:'idle',face:'idle',outfit:M.bond(id).outfit||'',x:50,y:80});
 const start=id=>({cast:[cast(id)],caption:'',scene:'park',stickers:[]});
 let selected='',stamp=-1;
 const active=()=>studio().cast.find(v=>v.id===selected)||studio().cast[0];
 const marker=()=>stamp>=0?studio().stickers[stamp]:active();
 const options=(data,key)=>data.map(([id,label])=>`<option value="${h(id)}" ${id===key?'selected':''}>${h(label)}</option>`).join('');
 const chooser=(field,title,data,key)=>`<label class="field">${title}<select data-change="pic-${field}">${options(data,key)}</select></label>`;
 const listed=(keys,labels)=>keys.map((k,i)=>[k,T(...labels[i])]);
 const save=()=>btn('store-shot','',T('Save to album','存到相簿'),'btn primary','camera');
 const download=id=>btn('get-shot',id,T('Download PNG','下載 PNG'),'btn outline');
 const album=()=>btn('go','album',T('Photo album','相簿'),'text-btn');
 M.route('photo',()=>{
   p().studio??=start(S.profile.friend);
   const c=studio(),v=active(),m=marker();
   return `<main id="main" class="shell picture-page">${M.backbar()}${M.pageHead(T('Photo studio','合照館'),T('Tap a friend to add or select. Drag on the postcard or use the sliders.','點選夥伴加入或編輯。可在明信片上拖曳，或用滑桿移動。'),'camera','pink')}
   <div class="studio-grid"><section class="panel studio-paper"><div id="picture">${image(c)}</div>
   <label class="field">${T('Caption','標題')}<input id="print-title" value="${h(c.caption)}" maxlength="64" placeholder="오늘도 같이 놀자!"></label>
   <div class="actions">${save()}${download('')}${album()}</div></section>
   <section class="panel paper-form">
    ${chooser('scene',T('Location','地點'),listed(M.scenesArt,names),c.scene)}
    <div class="print-friends">${M.friends.map(f=>`<button data-act="cast" data-v="${f.id}" aria-label="${M.name(f.id)}" aria-pressed="${v.id===f.id&&stamp<0}" class="${c.cast.some(x=>x.id===f.id)?'present':''}">${art(f.id,'face')}</button>`).join('')}</div>
    <div class="quiz-top"><b>${M.name(v.id)}</b>${c.cast.length>1?btn('drop-cast',v.id,T('Remove','移除'),'text-btn'):''}</div>
    <div class="paper-pair">${chooser('pose',T('Pose','姿勢'),listed(M.poses,poses),v.pose)}${chooser('face',T('Expression','表情'),listed(M.moods,moods),v.face)}</div>
    ${chooser('outfit',T('My wardrobe','我的衣櫃'),[['',T('Classic','原造型')],...M.items.filter(o=>o.type==='outfit'&&S.owned.includes(o.id)).map(o=>[o.id,L(o)])],v.outfit)}
    <div class="print-stickers">${stickers.map((t,i)=>`<button data-act="seal" data-v="${i}" aria-label="${T(...t)}" ${c.stickers.length>=18?'disabled':''}><svg viewBox="-38 -38 76 76">${seal(i)}</svg></button>`).join('')}</div>
    ${c.stickers.length?`<div class="actions">${btn('next-seal','',T('Select next sticker','選下一張貼紙'),'text-btn')}${stamp<0?'':btn('drop-seal','',T('Remove sticker','移除貼紙'),'text-btn')}</div>`:''}
    <b>${stamp<0?M.name(v.id):T(...stickers[m.icon])+' · '+(stamp+1)}</b>
    <div class="paper-pair">${['x','y'].map((a,i)=>`<label class="field">${i?T('Up / down','上下'):T('Left / right','左右')}<input type="range" data-axis="${a}" min="0" max="100" value="${m[a]}"></label>`).join('')}</div>
   </section></div></main>`
 });
 const reset=()=>{stamp=-1;selected=''};
 M.on('fresh-photo',()=>{p().studio=start(S.profile.friend);reset();M.go('photo')});
 M.on('photo-with',id=>{
   const c=p().studio??=start(id);if(!c.cast.some(v=>v.id===id)){c.cast.push(cast(id));spread()}
   selected=id;stamp=-1;M.go('photo')
 });
 function spread(){const c=studio().cast;c.forEach((v,i)=>{v.x=c.length===1?50:Math.round(5+i*90/(c.length-1));v.y=i%2?88:75})}
 M.on('cast',id=>{if(!studio().cast.some(v=>v.id===id)){studio().cast.push(cast(id));spread()}selected=id;stamp=-1;M.render()});
 M.on('drop-cast',id=>{if(studio().cast.length<2)return;studio().cast=studio().cast.filter(v=>v.id!==id);reset();spread();M.render()});
 M.on('seal',i=>{const a=studio().stickers;if(a.length>=18)return;stamp=a.length;a.push({icon:+i,x:8+stamp%8*12,y:17+Math.floor(stamp/8)*16});M.render()});
 M.on('drop-seal',()=>{if(stamp>=0)studio().stickers.splice(stamp,1);stamp=-1;M.render()});
 M.on('next-seal',()=>{stamp=(stamp+1)%studio().stickers.length;M.render()});
 for(const field of ['pose','face','outfit','scene'])M.changes['pic-'+field]=el=>{
   if(field==='scene')studio().scene=el.value;
   else{stamp=-1;active()[field]=el.value}
   M.render()
 };
 M.bindStudio=route=>{
   if(route!=='photo')return;
   const board=document.querySelector('#picture'),c=studio(),img=board.querySelector('img');
   const update=()=>{img.src=src(c)};
   document.querySelector('#print-title').oninput=e=>{c.caption=e.target.value;update();M.save()};
   document.querySelectorAll('[data-axis]').forEach(el=>el.oninput=()=>{marker()[el.dataset.axis]=+el.value;update();M.save()});
   let drag,raf;
   board.onpointerdown=e=>{
     if(drag||e.button!==0)return;
     const rect=board.getBoundingClientRect(),x=(e.clientX-rect.left)*1000/rect.width,y=(e.clientY-rect.top)*660/rect.height;
     stamp=c.stickers.findLastIndex(v=>Math.hypot(x-37-9.26*v.x,y-37-5.86*v.y)<46);
     let dx=926,dy=586;
     if(stamp<0){
       const k=[0,1.63,1.49,1.32,1.12,.94,.8][c.cast.length];dx=1000-196*k;dy=654-k*254;
       const d=v=>Math.hypot((x-(98*k+v.x*dx/100))*.01,(y-(145*k+v.y*dy/100))*.007);
       selected=c.cast.slice().sort((a,b)=>d(a)-d(b))[0].id
     }
     const v=marker();drag={pid:e.pointerId,sx:e.clientX,sy:e.clientY,x:v.x,y:v.y,dx:rect.width*dx/1000,dy:rect.height*dy/660};
     board.setPointerCapture(e.pointerId)
   };
   const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
   board.onpointermove=e=>{
     if(drag?.pid!==e.pointerId)return;const v=marker();
     v.x=clamp(drag.x+100*(e.clientX-drag.sx)/drag.dx);v.y=clamp(drag.y+100*(e.clientY-drag.sy)/drag.dy);
     cancelAnimationFrame(raf);raf=requestAnimationFrame(update)
   };
   board.onpointerup=board.onpointercancel=e=>{if(drag?.pid===e.pointerId){drag=null;cancelAnimationFrame(raf);M.render()}}
 };
 const byId=id=>p().photos.find(v=>v.id===id);
 const key=c=>JSON.stringify([c.cast,c.caption,c.stickers,c.scene]);
 M.on('store-shot',()=>{
   const c=studio();
   if(!p().photos.some(v=>key(v)===key(c))){
     p().photos.unshift({...structuredClone(c),id:M.uid(),day:M.day()});
     c.cast.forEach(v=>M.interact(v.id,'camera'))
   }
   M.go('album')
 });
 M.on('edit-shot',id=>{const {day,id:key,...c}=byId(id);p().studio=structuredClone(c);reset();M.go('photo')});
 M.on('drop-shot',id=>{p().photos=p().photos.filter(v=>v.id!==id);M.render()});
 M.on('get-shot',async id=>{
   const c=id?byId(id):studio();if(!c)return;
   try{
     const img=new Image();img.src=src(c);await img.decode();
     const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=990;
     canvas.getContext('2d').drawImage(img,0,0);
     const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='RIIZING-LAND-'+(c.day||M.day())+'.png';
     document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }catch{M.toast(T('Could not export the picture. Your draft is still here.','未能輸出，草稿仍在。'))}
 });
 M.route('album',()=>`<main id="main" class="shell narrow paper-page">${M.backbar()}${M.pageHead(T('My photo album','我的相簿'),T('Private to this pass. Edit a copy to keep the original.','本機護照私人珍藏。編輯副本可保留原圖。'),'camera','mint')}
   <div class="actions">${btn('go','photo',T('Open photo studio','進入合照館'),'btn primary','camera')}${p().studio?`<details><summary>${T('New postcard','新明信片')}</summary><p>${T('This replaces your current draft. Your saved postcards stay in the album.','這會取代目前草稿。相簿裡的相片會保留。')}</p>${btn('fresh-photo','',T('Start fresh','重新開始'),'btn outline')}</details>`:''}${btn('go','cottage',T('My Cottage','我的小屋'),'btn outline','home')}</div>
   <div class="saved-grid">${p().photos.map(c=>`<article class="panel saved-slip">${image(c)}<b>${h(c.caption||T(...names[M.scenesArt.indexOf(c.scene)]))}</b> · ${c.day}
    <div class="actions">${download(c.id)}${btn('edit-shot',c.id,T('Edit copy','編輯副本'),'text-btn')}
    <details><summary>${T('Delete','刪除')}</summary>${btn('drop-shot',c.id,T('Confirm deletion','確認刪除'),'btn outline')}</details></div></article>`).join('')||`<div class="panel parcel-top"><p>${T('Bring a friend to the studio to make your first postcard.','帶夥伴到合照館拍第一張明信片吧。')}</p>${art(S.profile.friend,'wave')}</div>`}</div></main>`)
})();
