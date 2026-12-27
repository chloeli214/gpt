(()=>{
 const M=ML,{S,T,h,btn}=M,p=()=>S.plus;
 const mix=id=>p().playlists.find(v=>v.id===id);
 const all=Object.keys(M.albums);
 let editing='';
 const toggle=(a,v)=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
 const name=id=>T(M.albums[id][1],M.albums[id][2]);
 M.played=id=>{if(p().recent[0]!==id){p().recent=[id,...p().recent.filter(t=>t!==id)].slice(0,12);M.save()}};
 function update(){
   for(const k of Object.keys(M.playlists))if(k==='liked'||k.startsWith('mix-'))delete M.playlists[k];
   Object.assign(M.playlists,M.personalLists(p()));
   const a=S.audio;
   if(!M.playlists[a.playlist]?.[2].includes(a.track))a.playlist='all';
   a.order=[];M.sound.order();M.save();M.actions['radio-library']()
 }
 M.on('heart-track',id=>{if(!all.includes(id))return;p().music=toggle(p().music,id);update()});
 M.on('edit-mix',id=>{editing=id;M.actions['radio-library']()});
 M.on('remove-mix',id=>{p().playlists=p().playlists.filter(l=>l.id!==id);editing='';update()});
 M.on('use-mix',key=>{M.sound.configure('playlist',key);M.actions['radio-library']()});
 M.forms.mix=d=>{
   const label=d.get('title').trim(),tracks=d.getAll('tracks').filter(k=>all.includes(k));if(!label||!tracks.length)return;
   if(p().playlists.some(v=>v.id!==editing&&v.name.toLowerCase()===label.toLowerCase())){
     const field=document.querySelector('[data-form=mix] input[name=title]');field.setCustomValidity(T('That name is already taken.','這個名稱已使用。'));field.reportValidity();field.oninput=()=>field.setCustomValidity('');return
   }
   const list=mix(editing)||{id:M.uid()};
   if(!mix(editing))p().playlists.push(list);
   list.name=label;list.tracks=tracks;editing='';update()
 };
 M.mixControls=()=>{
   const a=p(),t=M.sound.track(),current=mix(editing);
   return `<details class="music-shelf" ${editing?'open':''}><summary>${T('My playlists & recently played','我的歌單與最近播放')}</summary>
     <div class="actions">${a.music.length?btn('use-mix','liked','♥ '+T('Favourites','我的最愛'),'btn outline'):T('Tap a heart beside a track to save it.','按曲目旁的愛心即可收藏。')}</div>
     ${a.playlists.map(l=>`<div class="mix-name">${btn('use-mix','mix-'+l.id,h(l.name),'text-btn','music')}${btn('edit-mix',l.id,T('Edit','編輯'),'text-btn')}</div>`).join('')}
     <form data-form="mix" class="paper-form"><label class="field">${current?T('Edit playlist','編輯歌單'):T('Create a playlist','建立歌單')}<input name="title" maxlength="45" required value="${h(current?.name||'')}"></label>
      <div class="mix-choices">${all.map(id=>`<label><input name="tracks" type="checkbox" value="${id}" ${(current?.tracks||[t]).includes(id)?'checked':''}> ${name(id)}</label>`).join('')}</div>
      <div class="actions"><button class="btn primary">${T('Save playlist','儲存歌單')}</button>${current?btn('edit-mix','',T('Cancel','取消'),'text-btn')+'<details><summary>'+T('Delete','刪除')+'</summary>'+btn('remove-mix',current.id,T('Confirm deletion','確認刪除'),'btn outline')+'</details>':''}</div>
     </form><h3>${T('Recently played','最近播放')}</h3>
     ${a.recent.map(id=>btn('radio-play',id,name(id),'select-chip')).join('')||T('Play your first song.','播放第一首歌曲吧。')}</details>`
 };
 document.addEventListener('change',e=>{if(e.target.name==='tracks'){const f=e.target.form;f.querySelector('button[type=submit],button:not([type])').disabled=!f.querySelector('[name=tracks]:checked')}})
})();
