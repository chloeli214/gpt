(function(){
  'use strict';
  const M=ML,{C,S,T,L,h,bi,btn}=M;
  const journal=()=>S.coach;
  let promptOffset=0,selected=M.day(),review=null,loading=false;
  const prompt=()=>C.prompts[(Math.floor(Date.parse(M.day())/86400000)+promptOffset)%C.prompts.length];
  const photos=(list,edit=false)=>`<div class="journal-photos">${(list||[]).map((v,i)=>`<div><img src="${h(v)}" loading="lazy" alt="${T('Diary photo','日記照片')} ${i+1}">${edit?btn('remove-photo',i,T('Remove','移除'),'text-btn'):''}</div>`).join('')}</div>`;
  const compare=(a,b)=>`<div class="version-pair"><div><b>${T('Original','原文')}</b><p lang="ko">${h(a)}</p></div><div><b>${T('Revision','修訂稿')}</b><p lang="ko">${h(b)}</p></div></div>`;
  const entries=list=>list.slice().reverse().map(e=>`<article class="panel diary"><div class="quiz-top"><b>${h(e.day)}</b>${btn('edit-entry',e.id,T('Edit','編輯'),'text-btn','book')}</div><p lang="ko">${h(e.body)}</p>${photos(e.photos)}${e.original&&e.original!==e.body?`<details><summary>${T('Compare versions','對照原文')}</summary>${compare(e.original,e.body)}</details>`:''}</article>`).join('')||`<p>${T('No entries yet.','尚未有日記。')}</p>`;
  function calendar(){
    const date=new Date(selected+'T12:00:00'),year=date.getFullYear(),month=date.getMonth(),start=new Date(year,month,1).getDay(),len=new Date(year,month+1,0).getDate();
    const title=date.toLocaleDateString(S.lang==='zh'?'zh-Hant':'en',{month:'long',year:'numeric'});
    const dates=new Set(S.diary.map(e=>e.day));
    return `<section class="panel"><div class="quiz-top">${M.iconBtn('month','-1',T('Previous month','上個月'),'back')}<h2>${title}</h2>${M.iconBtn('month',1,T('Next month','下個月'),'back','icon-btn reverse-arrow')}</div><div class="calendar-grid">
      ${T('Sun Mon Tue Wed Thu Fri Sat','日 一 二 三 四 五 六').split(' ').map(w=>`<small>${w}</small>`).join('')}${'<span></span>'.repeat(start)}
      ${Array.from({length:len},(_,i)=>{const day=M.day(new Date(year,month,i+1));return `<button type="button" aria-label="${day}${dates.has(day)?T(' with entry',' 已寫日記'):''}" class="${dates.has(day)?'written':''}" aria-pressed="${selected===day}" data-act="read-day" data-v="${day}">${i+1}</button>`}).join('')}
      </div><div class="quiz-top"><p>${T('Dots mark days with entries.','圓點表示有日記。')}</p>${btn('read-day',M.day(),T('Today','今天'),'text-btn')}</div></section><h2>${h(selected)}</h2>${entries(S.diary.filter(e=>e.day===selected))}`
  }
  M.on('read-day',d=>{selected=d;M.render()});
  M.on('month',n=>{const d=new Date(selected+'T12:00:00');const month=d.getMonth()+Number(n);selected=M.day(new Date(d.getFullYear(),month,Math.min(d.getDate(),new Date(d.getFullYear(),month+1,0).getDate())));M.render()});
  M.journal=tab=>{
    if(tab==='calendar')return calendar();
    const j=journal(),item=S.diary.find(e=>e.id===j.editing),p=prompt();
    const posted=review&&review.original===S.draft&&review.editing===j.editing;
    return `<section class="panel journal-page"><div class="quiz-top"><h2>${T('Daily prompt','每日寫作題目')}</h2>${btn('prompt','',T('Another prompt','換個題目'),'text-btn','cards')}</div><p>${bi(p.prompt)}</p>
    <details class="source"><summary>${T('Read an example','閱讀例句')}</summary>${M.line(p.example)}</details>
    <form data-form="entry"><label class="field">${item?h(item.day):M.formatDate(M.day())} · ${T('Private on this device','僅儲存在這部裝置上')}<textarea lang="ko" name="journal" maxlength="2000" required rows="6" placeholder="오늘은…">${h(S.draft)}</textarea></label>
    ${photos(j.photos,true)}<div class="actions journal-save">${j.photos.length>=2?'':`<label class="btn outline">${M.icon('plus')}${T('Add photo','加入相片')}<input class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" data-change="photo"></label>`}
    ${item?btn('cancel-edit','',T('Cancel','取消'),'btn outline'):''}${btn('save-draft','',T('Save draft','儲存草稿'),'text-btn','book')}<button class="btn primary" type="submit">${item?T('Save changes','儲存修改'):T('Save entry','儲存日記')}</button></div></form>
    <fieldset class="feedback-picks"><legend>${T('What would you like to work on?','想得到哪些回饋？')}</legend>
    ${Object.entries(C.feedbackTypes).map(([k,label])=>`<label><input type="checkbox" data-change="dimension" value="${k}" ${j.dimensions.includes(k)?'checked':''}>${bi(label)}</label>`).join('')}</fieldset>
    <div class="actions">${loading?T('Checking your writing…','正在檢查…'):btn('review-writing','offline',T('Offline feedback','離線回饋'),'btn outline','book')+(M.aiReady?btn('ask-writing','',T('Ask live AI','詢問即時 AI'),'btn outline','star'):'')}${M.libraryLink()}</div>
    <p>${T('Drafts save automatically. Offline feedback uses selected patterns and prompts. Your photos stay here.','自動儲存草稿。離線回饋使用已收錄的句型與提示。相片只留在本機。')}</p></section>
    ${posted?renderReview(review):''}<h2 class="block-title">${T('Diary entries','日記簿')}</h2>${entries(S.diary)}`
  };
  M.on('prompt',()=>{promptOffset++;M.render()});
  M.on('save-draft',()=>{M.savedNotice(T('Draft saved on this device.','草稿已儲存到本機。'))});
  M.changes.photo=async el=>{
    const file=el.files?.[0];if(!file)return;
    const j=journal(),start=j.editing;
    let url;
    try{
      if(file.size>16000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error();
      url=URL.createObjectURL(file);
      const image=new Image();image.src=url;await image.decode();
      const canvas=document.createElement('canvas'),scale=Math.min(1,700/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const photo=canvas.toDataURL('image/jpeg',.68);
      if(!C.cleanPhotos([photo]).length)throw Error();
      if(j!==journal()||j.editing!==start||j.photos.length>=2)return;
      j.photos.push(photo);
      if(!M.save())j.photos.pop();
      M.render()
    }catch{M.toast(T('Choose a smaller JPEG, PNG or WebP image.','請選擇較小的 JPEG、PNG 或 WebP 相片。'))}
    finally{if(url)URL.revokeObjectURL(url);el.value=''}
  };
  M.on('remove-photo',i=>{journal().photos.splice(i,1);M.render()});
  M.leaveEdit=()=>{
    const j=journal();if(!j.editing)return;
    S.draft=j.backup;Object.assign(j,{photos:j.backupPhotos,original:j.backupOriginal,editing:'',backup:'',backupOriginal:'',backupPhotos:[]});review=null
  };
  M.on('cancel-edit',()=>{M.leaveEdit();M.render()});
  M.on('edit-entry',id=>{
    const j=journal(),item=S.diary.find(e=>e.id===id);if(!item)return;
    if(j.editing&&j.editing!==id)return M.toast(T('Save or cancel the current edit first.','請先儲存或取消目前的編輯。'));
    if(!j.editing){
      Object.assign(j,{backup:S.draft,backupPhotos:j.photos,backupOriginal:j.original,editing:id,photos:[...(item.photos||[])],original:item.original||''});
      S.draft=item.body;review=null
    }
    M.showJournal()
  });
  M.forms.entry=d=>{
    const body=String(d.get('journal')).trim(),j=journal();
    if(!body)return M.toast(T('Write a sentence first.','請先寫一句話。'));
    const existing=S.diary.find(e=>e.id===j.editing);
    const next={id:existing?.id||M.uid(),day:existing?.day||M.day(),body,photos:j.photos,original:j.original,prompt:existing?.prompt||prompt().id};
    const before={diary:S.diary,coach:{...j},draft:S.draft};
    S.diary=existing?S.diary.map(e=>e===existing?next:e):[...S.diary,next];
    if(j.editing)M.leaveEdit();else{S.draft='';j.photos=[];j.original=''}
    if(!M.save()){Object.assign(S,before);return}
    review=null;selected=next.day;M.render();if(!existing&&(body.match(/[가-힣]/g)||[]).length>=10)M.reward(next.id,'writing','diary',0,0,4,{eligible:true});else M.savedNotice(T('Diary saved.','日記已儲存。'))
  };
  M.changes.dimension=el=>{
    const j=journal();
    j.dimensions=Object.keys(C.feedbackTypes).filter(k=>k===el.value?el.checked:j.dimensions.includes(k));review=null;M.render()
  };
  function offline(text,dimensions){
    const sentences=text.split(/(?<=[.!?。])\s*|\n+/).filter(Boolean);
    let corrected=text;
    const corrections=[];
    if(dimensions.includes('grammar')){
      for(const sentence of sentences){
        const result=M.correct(sentence,{},true);
        corrected=corrected.replace(sentence,result.corrected);
        corrections.push(...result.notes)
      }
    }
    const word=C.words.find(w=>text.includes(w.ko)),ending=/요[.!?]?\s*$/m.test(text);
    const tips={
      grammar:corrections.length?T('Check the highlighted patterns below.','請查看下方的句型建議。'):T('No match in the offline error list. Check tense and particles separately.','離線錯誤清單未找到符合項目。可再分別檢查時態和助詞。'),
      vocabulary:word?`${word.ko} · ${L(word)} — ${word.example.ko}`:T('Try a time expression such as 아침에 or 수업이 끝난 후에.','試用 아침에、수업이 끝난 후에 等時間詞。'),
      natural:/저는|나는/.test(text)?T('Try omitting the subject when it is already clear. 저는 집에 갔어요 → 집에 갔어요.','主語明確時可省略。例如 저는 집에 갔어요 → 집에 갔어요。'):T('For a personal impression try 생각보다 좋았어요 (it was better than I expected).','表達感想時可用 생각보다 좋았어요（比想像中好）。'),
      structure:sentences.some(v=>v.length>60)?T('Read your longest sentence aloud. Try splitting it where the time or subject changes.','把最長的一句讀出來，在時間或主語改變時試著斷句。'):T('To connect two actions, try 집에 가서 쉬었어요 (I went home and rested).','用 집에 가서 쉬었어요（回家後休息了）練習連接兩個動作。'),
      formality:ending?T('Your 요 ending can sound like you are telling someone about your day. Compare 갔어요 with diary-style 갔다.','요 結尾像在跟人分享今天的事。對照 갔어요 與日記體 갔다。'):T('A private diary can use plain endings such as 오늘은 즐거웠다. Keep the voice consistent.','私人日記可用「오늘은 즐거웠다」等平語體，注意語氣一致。'),
      coherence:sentences.length>1?T('Read the first and last sentences together. Use 그런데 for a turn or 그래서 for a result where it fits.','把首尾句一起讀。轉折可用 그런데，結果可用 그래서。'):T('Add a second sentence explaining what happened next. Try 그다음에…','補一句說明接著發生的事。試試 그다음에…。'),
      emotion:/행복|기뻐|기뻤|슬펐|서운|신났|피곤/.test(text)?T('You named a feeling. What caused it? Try adding a reason with -아/어서.','已經寫到感受了。可加入 -아/어서 說明原因。'):T('Name a feeling if it fits. 뿌듯했어요 means you felt a sense of pride or satisfaction.','如果適合，可加上感受。例如 뿌듯했어요 表示自豪或滿足。')
    };
    return {corrected,corrections,feedback:Object.fromEntries(dimensions.map(k=>[k,tips[k]]))}
  }
  function renderReview(r){
    return `<section class="panel feedback-report" id="feedback-report">${M.modeChip(r.live)}<h2>${T('Compare your writing','對照你的文章')}</h2>${compare(r.original,r.corrected)}
    ${r.corrections.map(n=>M.noteCard(n)).join('')}${Object.entries(r.feedback).map(([k,v])=>`<h3>${bi(C.feedbackTypes[k])}</h3><p>${h(v)}</p>`).join('')}
    ${r.original!==r.corrected?`<div class="actions">${btn('use-revision','',T('Apply revision to draft','將修訂套用到草稿'),'btn primary')}</div>`:''}</section>`
  }
  M.on('ask-writing',()=>M.drawer(T('Send this draft for review?','送出這份草稿給導師？'),`<p>${T('Only this text, selected feedback areas, level and language go to your configured AI service.','只會傳送這份文字、所選回饋項目、程度與介面語言至已設定的 AI 服務。')}</p><div class="actions">${btn('review-writing','ai',T('Send text','送出文字'),'btn primary')}${btn('close','',T('Cancel','取消'))}</div>`));
  M.on('review-writing',async mode=>{
    M.closeDrawer();
    const original=S.draft,{editing,dimensions}=journal(),live=mode==='ai';
    if(loading)return;
    if(!/[가-힣]/.test(original)||!dimensions.length)return M.toast(T('Write in Korean and choose a feedback area.','請輸入韓文並勾選回饋項目。'));
    loading=true;review=null;M.render();
    try{
      const result=live?await M.askTutor('writing',original,{dimensions}):offline(original,dimensions);
      if(original===S.draft&&editing===journal().editing)review={...result,live,original,editing}
    }catch(e){M.coachError(e)}finally{loading=false;M.render();document.querySelector('#feedback-report')?.scrollIntoView({block:'start'})}
  });
  document.addEventListener('input',e=>{if(e.target.name==='journal'){review=null;document.querySelector('#feedback-report')?.remove()}});
  M.on('use-revision',()=>{
    if(!review||review.original!==S.draft)return;
    journal().original||=S.draft;S.draft=review.corrected;review=null;M.showJournal()
  })
})();
