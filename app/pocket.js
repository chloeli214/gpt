(()=>{
 const M=ML,{S,h,T,L,btn,art,iconBtn}=M;
 const data=S.shelf,dock=document.body.appendChild(document.createElement('aside'));
 dock.id='pocket';let friend=S.profile.friend,old=friend,open=false,history=false,busy=false,onlyStars=false,query='',draft='',live=S.shelf.mascotOffline!==true,notice=null,alertTimer;
 let tip='',tipTimer;
 M.tutorTip=msg=>{
   if(!open)return false;
   const show=value=>{
     tip=value;
     const el=dock.querySelector('.p-tip');if(el)el.textContent=value
   };
   clearTimeout(tipTimer);show(msg);tipTimer=setTimeout(()=>show(''),3200);return true
 };
 const thread=()=>data.threads.find(t=>t.id===data.last);
 function next(){data.next=Date.now()+Math.round(900000+Math.random()*900000)}
 if(!data.next)next();
 const ready=()=>(M.aiReady||M.mascotReady)&&navigator.onLine;
 function blocked(){
   const {speaking,mic}=M.sound.state;
   return M.sleeping||open||speaking||mic||document.hidden||!S.prefs.nudges||!S.joined||document.querySelector('dialog[open],.town-bubble,.wide-map,.msg-layout')||
   !['park','trail','levels','stats','passport','cottage','friend','missions','ticket','shop'].includes(M.current.split('/')[0])||document.activeElement?.matches('input,textarea,select')
 }
 function dismiss(){
   if(!notice)return;clearTimeout(alertTimer);data.dismissed=[notice.ko,...data.dismissed].slice(0,5);notice=null;next();M.save()
 }
 M.nudge=()=>{
  if(notice||blocked()||Date.now()<data.next)return;
  for(let i=0;i<10;i++){const line=M.chatter(S.profile.friend);if(!data.dismissed.includes(line.ko)){notice=line;break}}
  next();paint();M.save();alertTimer=setTimeout(()=>{dismiss();paint()},25000)
 };
 setInterval(M.nudge,30000);
 let step=0;
 setInterval(()=>{
   const img=dock.querySelector('.floating-friend img');if(M.sleeping||!img||document.hidden||!M.moving())return;
   const f=S.profile.friend,pose=['blink','wave','blink','happy','think','blink'][step++%6];
   const idle=img.src;img.src='./assets/friends/'+f+'/'+pose+'.svg';
   setTimeout(()=>{if(img.isConnected&&!M.sleeping)img.src=idle},pose==='blink'?220:1800)
 },5800);
 const controls=(log,i)=>`<div class="pocket-tools">
   ${log.read?btn('expression',log.card?.ko||log.read,'☆ '+T('Expression','用語'),'text-btn'):''}
   ${log.read?M.replyLines(log).length?iconBtn('p-replay',i,T('Replay','重播'),'speaker'):btn('p-local',i,M.wordReader(log)?M.h(M.name(M.wordReader(log))):T('Local reading','本機朗讀'),'text-btn','speaker'):''}
   ${btn('p-star',i,log.star?'★':'☆','text-btn')}
   ${log.card?btn('p-save',i,M.savedWord(log.card)?T('Saved ✓','已收藏 ✓'):T('Save to My Vocabulary','存到我的詞彙'),'text-btn','heart'):''}
  </div>`;
 function message(a,i){
   if(a.ask)return `<div class="pocket-ask">${h(a.text)}${a.context?.sentence?`<small>${h(a.context.topic)} · L${a.context.level}\n${h(a.context.sentence)}</small>`:''}</div>`;
   return `<article class="pocket-reply"><div class="pocket-line">${art(a.friend,'face')}<b>${M.name(a.friend)}</b><small>${M.replySource(a)}</small></div>
   <div class="pocket-text">${h(a.text)}</div>
   ${a.more||a.card?`<details><summary>${T('More detail & examples','詳細說明與例句')}</summary>${a.card?M.termDetails(a.card):''}<p class="pocket-text">${h(a.more)}</p></details>`:''}
   ${a.card?.origin==='NIKL'?M.sourceNotice():''}${controls(a,i)}</article>`
 }
 function past(){
   const matches=a=>(!onlyStars||a.star)&&[a.text,a.more,a.context?.sentence,a.card?.ko].join(' ').toLowerCase().includes(query.toLowerCase());
   return data.threads.filter(t=>t.log.some(matches)).map(t=>`<article class="pocket-reply">
   <button data-act="p-open" data-v="${h(t.id)}"><small>${t.date} · ${t.log.length}</small><br>${h(t.log.find(matches).text.slice(0,95))}</button>
   ${btn('p-remove',t.id,T('Delete','刪除'),'text-btn')}</article>`).join('')||T('No matching conversations.','沒有符合的對話。')
 }
 function panel(){
   const log=thread()?.log||[];
   return `<section class="tutor-window" role="region" aria-label="${T('Mascot tutor','夥伴老師')}">
    <div role="status" class="p-tip">${h(tip)}</div>
    <header class="pocket-line"><strong>${M.name(friend)}</strong>${M.radioDialogLink()}${btn('p-new','',T('New','新對話'),'text-btn') }${btn('p-past','',history?T('Back','返回'):T('History','紀錄'),'text-btn','book')}${iconBtn('p-close','',T('Close','關閉'),'close')}</header>
    ${history?`<div class="history-find"><input type="search" placeholder="${T('Search history','搜尋紀錄')}" id="p-search" value="${h(query)}">${btn('p-stars','',onlyStars?'★':'☆','text-btn')}</div><section class="pocket-scroll" id="p-results">${past()}</section><footer>${btn('p-remove','all',T('Clear history','清除全部紀錄'),'text-btn')}</footer>`:`
    <nav class="p-tutors">${M.friends.map(f=>`<button data-act="p-select" data-v="${f.id}" aria-label="${M.name(f.id)}" aria-pressed="${f.id===friend}" title="${M.name(f.id)}">${art(f.id,'face')}</button>`).join('')}</nav>
    <div class="pocket-line p-mode">${ready()?btn('p-mode','',live?T('Auto · built-in first','自動 · 內建優先'):T('Offline only · enable auto','僅離線 · 啟用自動'),'text-btn'):T('Course + dictionary','教材 + 詞典')}${btn('voices','',T('Voices','語音'),'text-btn','speaker')}</div>
    ${live&&ready()?`<small style="display:block;padding:0 12px 5px">${T('Unanswered questions and relevant context go to OpenRouter. Tap Auto for offline only.','查不到時會將問題和相關內容傳給 OpenRouter。按「自動」可切換至離線。')}</small>`:''}
    <div class="pocket-scroll" aria-live="polite">${log.length?log.map(message).join(''):`<div class="p-welcome">${art(friend,'wave')}<b>${T('What would you like to learn?','今天想學什麼？')}</b><p>${T('Ask in English, Chinese or Korean.','可用英文、中文或韓文提問。')}</p>${['금붕어','설레다','보고 싶어 / 그리워','괜찮아 / 괜찮아요','먹었어요','ㄱㅊ'].map(q=>btn('p-example',q,q,'select-chip')).join('')}</div>`}
    ${busy?T('Checking your question…','正在查看問題…'):''}</div>
    <form data-form="p-send"><textarea id="p-input" rows="1" maxlength="900" name="question" placeholder="${T('Ask a Korean question…','詢問韓語問題…')}" required>${h(draft)}</textarea><button class="btn primary" ${busy?'disabled':''}>${T('Send','送出')}</button></form>`}
   </section>`
 }
 let frame;
 function dockClear(){
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
     dock.classList.remove('daily-dock');
     const b=dock.querySelector('.floating-friend');if(!b||notice)return;
     dock.style.removeProperty('--lift');
     const rect=b.getBoundingClientRect();
     if(M.current==='park'&&M.dockByDaily?.(dock,rect))return;
     // Slide up along the right edge when a lesson control is underneath.
     for(let lift=0;lift<=156;lift+=52){
       if(rect.top-lift<82)break;
       const covered=[.22,.78].some(x=>[.22,.78].some(y=>document.elementsFromPoint(rect.left+rect.width*x,rect.top+rect.height*y-lift).some(el=>el.closest('#main button,#main input,#main textarea,#main select,#main summary,#main [data-piece],#main .quiz-top,#main .feedback,#main .reactions,#main .k-line,#main .quiz-question,#main .composer,#main .msg-balloon'))));
       if(!covered){dock.style.setProperty('--lift',lift+'px');break}
     }
   })
 }
 M.recheckDock=dockClear;
 window.addEventListener('scroll',dockClear,{passive:true});window.addEventListener('resize',dockClear);
 function paint(scroll=false){
   dock.classList.remove('daily-dock');
   if(open)document.querySelector('#toast')?.classList.remove('show');
   else {clearTimeout(tipTimer);tip=''}
   const y=dock.querySelector('.pocket-scroll')?.scrollTop;
   if(offerHidden()){dock.replaceChildren();return}
   const id=S.profile.friend;
   dock.innerHTML=open?panel():`${notice?`<div class="friend-notice"><button data-act="p-notice"><b lang="ko">${notice.ko}</b><small>${L(notice)}</small></button><div class="pocket-line">${iconBtn('friend-voice',id+'|'+notice.ko,T('Replay','重播'),'speaker')}${btn('p-dismiss','',T('Dismiss','關閉'),'text-btn')}</div></div>`:''}<button class="floating-friend" data-act="p-float" aria-label="${T('Ask my mascot','問問夥伴')} · ${M.name(id)}">${art(id,M.getPose(id))}<span>···</span></button>`;
   if(!open)dockClear();const box=dock.querySelector('.pocket-scroll');if(box)box.scrollTop=scroll?box.scrollHeight:y||0;
 }
 const offerHidden=()=>M.current==='welcome'||(!open&&M.current==='drive');
 let previousPage='';
 M.floatTutor=()=>{
   if(previousPage!==M.current){if(open){open=false;history=false}previousPage=M.current}
   if(old!==S.profile.friend){friend=old=S.profile.friend;dismiss()}
   if(blocked()&&notice)dismiss();paint()
 };
 function start(){
   const t={id:M.uid(),date:M.day(),log:[]};data.threads.unshift(t);data.last=t.id;return t
 }
 async function ask(q,context){
   if(busy||!q.trim())return;
   const t=thread()||start(),id=friend;
   t.date=M.day();data.threads=[t,...data.threads.filter(a=>a!==t)];
   const prior=t.log.filter(a=>a.context).at(-1)?.context;
   if(!context&&prior&&!/[가-힣ㄱ-ㅎ]/.test(q.replace(/자세히|예문|자연스러워요/g,''))&&/more|detail|example|natural|word by word|例句|詳細|自然|逐字|자세|예문|자연스/i.test(q))context=prior;
   const payload={task:'question',question:q,context,level:context?.level||M.band(S.profile.level),group:context?.group,friend:id,history:t.log.filter((a,i)=>a.ask?t.log[i+1]?.live:a.live).slice(-6).map(a=>({role:a.ask?'user':'assistant',text:a.text.slice(0,400)}))};
   t.log.push({ask:true,friend:id,text:q,context});draft='';busy=true;M.save();paint(true);
   let answer;
   try{
   answer=M.builtInAnswer(q,context,id)||await M.dictionaryAnswer(q,context);
   if(!answer&&live&&ready()){
     try{answer={...await M.askServer(payload),live:true}}catch(e){
       M.toast(e.message==='limit'?T('AI request limit reached. Using built-in practice.','已達 AI 用量上限。'):T('Live tutor unavailable. Using built-in practice.','即時導師暫時無法使用，已切換到內建練習。'))
     }
   }
   if(!answer)answer={text:T('I couldn’t match that in the course or dictionary. Try a single word, or a verb ending in 다. For example, ask “What does 금붕어 mean?”','教材和詞典都找不到。請試試單一詞語或以 다 結尾的原形，例如「금붕어 是什麼意思？」'),live:false};
   if(answer.card)answer.card=M.safeCard(answer.card);
   const ref=context||answer.card&&M.contextFor(answer.card.ko,answer.card.example.ko,answer.card);
   t.log.push({...answer,context:ref,friend:id});const talked=M.activity().talked;if(!talked.includes(id))talked.push(id)
   }catch{
     t.log.push({friend:id,text:T('I couldn’t check that. Please try a shorter word or sentence.','我無法確認這段內容，請試試較短的單字或句子。')})
   }finally{busy=false;M.save();paint(true)}
   if(answer&&id===friend&&open&&!history&&!document.hidden&&t===thread()&&S.prefs.autoVoice&&!M.sound.state.mic&&!M.sound.state.speaking){const lines=M.replyLines({...answer,friend:id});if(lines.length)M.speak(lines,S.prefs.speed,id)}
 }
 // A closed tab may leave a saved question without a reply. Never resend it to a provider.
 for(const t of data.threads){
   const q=t.log.at(-1);
   if(q?.ask)t.log.push({friend:q.friend,text:T('The previous request was interrupted. Your question is saved.','上次請求中斷了，問題已保留。')})
 }
 window.addEventListener('offline',()=>{if(open)paint()});
 window.addEventListener('online',()=>{if(open)paint()});
 M.sendTerm=(word,sentence,w)=>{
   dismiss();open=true;history=false;
   if(busy){draft=word;paint();return}
   ask(word,M.contextFor(word,sentence,w))
 };
 M.on('p-float',()=>{dismiss();open=true;history=false;paint(true)});
 M.on('p-close',()=>{if(M.voiceBus==='mascot')M.stopAudio();open=false;paint();dock.querySelector('button')?.focus({preventScroll:true})});
 M.on('p-notice',()=>{
   const a=notice;if(!a)return;const t=thread()||start();
   t.log.push({friend:S.profile.friend,text:a.ko+'\n'+L(a),read:a.ko});M.actions['p-float']();M.save()
 });
 M.on('p-dismiss',()=>{dismiss();paint()});
 M.on('p-select',id=>{if(M.voiceBus==='mascot')M.stopAudio();friend=id;paint()});
 M.on('p-new',()=>{if(busy)return;data.last='';history=false;draft='';M.save();paint()});
 M.on('p-past',()=>{history=!history;query='';paint(!history)});
 M.on('p-stars',()=>{onlyStars=!onlyStars;paint()});
 M.on('p-open',id=>{data.last=id;history=false;friend=thread()?.log.at(-1)?.friend||friend;M.save();paint(true)});
 M.on('p-remove',id=>M.drawer(T('Delete permanently?','永久刪除嗎？'),`<p>${id==='all'?T('All tutor chats and bookmarks on this profile.','這份護照的全部夥伴對話與收藏。'):T('This conversation and its bookmarks.','此對話與其中的收藏。')}</p><div class="actions">${btn('close','',T('Cancel','取消'),'btn outline')}${btn('p-delete',id,T('Delete','刪除'),'btn primary')}</div>`));
 M.on('p-delete',id=>{data.threads=data.threads.filter(t=>id!=='all'&&t.id!==id);if(!thread())data.last='';M.closeDrawer();M.save();paint()});
 M.on('p-star',v=>{const a=thread().log[+v];a.star=!a.star;M.save();paint()});
 M.on('p-save',v=>{M.saveTerm(thread().log[+v].card);paint()});
 M.on('p-local',v=>{const a=thread().log[+v],id=M.wordReader(a);if(id)M.speak(a.card.ko,S.prefs.speed,id);else M.speak(M.voiceLines(a),S.prefs.speed,a.friend,false,{local:true})});
 M.on('p-replay',v=>{const a=thread().log[+v];M.speak(M.replyLines(a),S.prefs.speed,a.friend)});
 M.on('p-example',q=>ask(q));
 M.on('p-mode',()=>{if(live){live=false;data.mascotOffline=true;M.save();paint();return}M.drawer(T('Enable automatic answers?','使用即時 AI？'),`<p>${T('Questions, lesson context and up to six recent messages go to the configured AI service (OpenRouter in the online park) until you turn this off.','開啟後，問題、課文脈絡與最近六則訊息會傳給設定的服務商。')}</p>${btn('p-live','',T('Enable automatic answers','本次啟用'),'btn primary')}`)});
 M.on('p-live',()=>{live=true;data.mascotOffline=false;M.save();M.closeDrawer();paint()});
 M.forms['p-send']=d=>ask(d.get('question').trim());
 dock.addEventListener('input',e=>{if(e.target.id==='p-search'){query=e.target.value;dock.querySelector('#p-results').innerHTML=past()}else if(e.target.id==='p-input')draft=e.target.value});
 document.addEventListener('keydown',e=>{
   if(!open||document.querySelector('dialog[open]'))return;
   if(e.key==='Escape')M.actions['p-close']();
   if(e.target.id==='p-input'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit()}
 });
})();
