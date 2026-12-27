(function(){
  'use strict';
  const M=ML,{S,C,T,h,L,btn,bi}=M;
  M.levelOf=p=>p.speech==='auto'?(p.relationship==='close'?'casual':['boss','professor','employer'].includes(p.relationship)?'formal':'polite'):p.speech;
  M.askTutor=async()=>{throw Error('unavailable')};
  M.coachError=e=>M.toast(e.message==='limit'?T('Tutor usage limit reached. Offline practice is still available.','已達導師用量上限，仍可離線練習。'):T('Couldn’t get validated feedback. Your text is still here.','無法取得通過驗證的回饋，文字仍已保留。'));
  M.modeChip=online=>M.chip(online?T('Live AI','即時 AI'):T('Offline practice','離線練習'),online?'sky':'mint');
  M.correct=(original,p,diary=false)=>{
    const notes=[];
    let corrected=original;
    for(const [variants,fix,alt,pol,cas,txt,pattern,reason,zhReason,nuance,zhNuance,examples] of C.rules){
      if(!diary&&/보고싶어요|할수|갔어요요|재밌었어여/.test(variants))continue;
      for(const variant of variants.split('|')){
        if(!corrected.includes(variant))continue;
        const swap=s=>{
          const normalized=original.replaceAll(variant,s);
          return normalized.replace(/([!?])\./g,'$1').replace(/([!?])\1+/g,'$1').replace(/([!?])(\s*[ㅎㅠ]+)\./g,'$1$2')
        };
        const casual=swap(cas).replace(/^저는 /,'나는 ').replace(/^제가 /,'내가 ').replace(/^저도 /,'나도 ');
        corrected=corrected.replaceAll(variant,fix);
        notes.push({kind:'grammar',original,corrected:swap(fix),natural:!diary&&M.levelOf(p)==='casual'?casual:swap(alt),polite:swap(pol),casual,texting:swap(txt),reason,zhReason,nuance,zhNuance,pattern,examples})
      }
    }
    if(notes.length||diary)return {notes,corrected};
    const short=original.replace(/[\s.!?~ㅋㅎㅠㅜ…♡]+$/gu,'').trim();
    const row=C.tonesByPhrase.find(row=>row[0].split('|').includes(short));
    if(row){
      const [,alt,polite,casual,texting,pattern,reason,zhReason,nuance,zhNuance,examples]=row;
      const free=M.levelOf(p)==='casual',respect=['boss','professor','employer','senior'].includes(p.relationship);
      let kind='natural';
      if(short.includes('당신'))kind='awkward';
      else if((!free&&['너 뭐해','ㅈㅅ','ㄱㅅ','ㄱㅅㄱㅅ'].includes(short))||(short==='ㅈㅅ'&&p.scenario==='repair'))kind='rude';
      else if(free&&['안녕하십니까','감사합니다','죄송합니다'].includes(short))kind='formal';
      else if(!free&&['밥 먹었어','안녕','고마워','뭐 해','뭐해','미안','미안해','좋아해'].includes(short)||!free&&respect&&short==='고마워용')kind='casual';
      const natural=free?casual:respect?polite:alt;
      notes.push({kind,original,corrected:original,natural,polite,casual,texting:free?texting:natural,pattern,reason,zhReason,nuance,zhNuance,examples})
    }
    return {notes,corrected}
  };
  const registry=new Map();
  const same=(x,n)=>x.original===n.original&&x.natural===n.natural&&x.pattern===n.pattern;
  M.noteCard=(n,stored=false,open=false)=>{
    const saved=S.coach.notes.some(x=>same(x,n));
    const id=M.uid();registry.set(id,n);
    if(registry.size>1000)registry.delete(registry.keys().next().value);
    return `<details class="correction" ${open?'open':''}><summary>${bi(C.labels[n.kind])} <span lang="ko">${h(n.pattern)}</span></summary><dl>${Object.keys(C.correctionFields).map(k=>{
      const zh=k==='reason'?n.zhReason:k==='nuance'?n.zhNuance:null;
      return `<div><dt>${bi(C.correctionFields[k])}</dt><dd>${zh?bi(C.pair(n[k],zh)):h(n[k])}</dd></div>`
    }).join('')}</dl>${stored?'':saved?M.chip(T('Saved to revision','已存到複習庫'),'mint'):btn('keep-note',id,T('Save to revision library','存到個人複習庫'),'btn outline','book')}</details>`
  };
  M.on('keep-note',(id,el)=>{
    const note=registry.get(id);if(!note)return;
    if(S.coach.notes.length>=400)return M.toast(T('Remove a card from the library to make room.','請先從複習庫移除一張卡。'));
    if(!S.coach.notes.some(n=>same(n,note))){
      S.coach.notes.unshift(note);
      if(!M.save()){S.coach.notes.shift();return}
    }
    el.outerHTML=M.chip(T('Saved to revision','已存到複習庫'),'mint')
  });
  M.libraryLink=()=>btn('go','notebook',T('Revision library','個人複習庫')+' · '+S.coach.notes.length,'text-btn','book');
  M.route('notebook',()=>`<main id="main" class="shell narrow">${M.backbar(T('Conversations','練習對話'),'chat')}${M.pageHead(T('Revision library','個人複習庫'),T('Keep useful wording from your chats and diary here.','收藏來自對話與日記的實用表達。'),'book','butter')}
    <div class="actions">${btn('go','workshop',T('Practice desk','練習桌'),'btn outline','cards')}${btn('go','post',T('My diary','我的日記'),'btn outline','mail')}</div>
    ${btn('go','journal',T('My notebooks','我的筆記本'),'btn outline','book')}
    ${S.coach.notes.length?S.coach.notes.map((n,i)=>`<section class="panel"><div class="quiz-top"><b lang="ko">${h(n.original)}</b>${btn('practice-note',i,T('Practise','練習'),'btn primary')}</div>${M.noteCard(n,true)}<div class="actions end">${btn('discard-note',i,T('Remove','移除'),'text-btn')}</div></section>`).join(''):`<p class="panel">${T('Open a correction and choose “Save to revision library” to make a card.','展開修正建議並選「存到個人複習庫」即可製作卡片。')}</p>`}</main>`);
  M.on('discard-note',i=>M.drawer(T('Remove this card?','要移除這張卡片嗎？'),`<p>${h(S.coach.notes[i].original)}</p><div class="actions">${btn('remove-note',i,T('Remove','移除'),'btn primary')}${btn('close','',T('Keep','保留'))}</div>`));
  M.on('remove-note',i=>{S.coach.notes.splice(+i,1);M.closeDrawer();M.render()});
  M.on('practice-note',i=>{
    const n=S.coach.notes[i];
    M.drawer(T('Rewrite this politely','請改成禮貌語'),`<p lang="ko">${h(n.original)}</p><label class="field">${T('Try your own version','試寫自己的版本')}<textarea lang="ko" rows="3"></textarea></label><details class="source"><summary>${T('Compare with one possible answer','對照參考答案')}</summary><b lang="ko">${h(n.polite)}</b><p>${h(S.lang==='zh'&&n.zhNuance||n.nuance)}</p>${M.noteCard(n,true)}</details>`)
  })
})();
