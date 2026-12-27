(function(){
  'use strict';
  const M=ML,{S,C,T,L,h,bi,btn,art,iconBtn}=M;
  const cur=()=>C.scenes.find(s=>s.id===S.coach.scene),room=()=>S.coach.rooms[S.coach.scene];
  let pending=false,live=false;
  const face=s=>`<span class="msg-face face-${s.face}">${art(s.face,'face')}</span>`;
  const sceneButtons=()=>C.scenes.map(s=>`<button class="thread" aria-pressed="${s===cur()}" data-act="scene" data-v="${s.id}">${face(s)}<span><b>${h(S.coach.rooms[s.id].profile.name)}</b><small>${bi(s.title)}</small></span></button>`).join('');
  function script(s,p){
    const i=C.scenes.indexOf(s),level=M.levelOf(p);
    const [a,b,r1,r2,c1,c2,x,y,u,v]=ML_CASUAL[i];
    const [formal,...rest]=ML_FORMAL[i];
    const casual=level==='casual';
    let opening=casual?s.casual:level==='formal'?formal:s.opening;
    if(p.topic)opening+=casual?` ‘${p.topic}’ 얘기도 하자!`:level==='formal'?` ‘${p.topic}’에 대해서도 이야기해 보겠습니다.`:` ‘${p.topic}’ 이야기도 해 봐요.`;
    if(['calm','direct'].includes(p.personality))opening=opening.replace(/ ㅎㅎ| ㅠㅠ/g,'').replace(/!/g,'.');
    if(p.personality==='playful'&&casual&&!/[ㅎㅠㅋ]/.test(opening)&&!['feelings','repair'].includes(s.id))opening+=' ㅎㅎ';
    const responses=casual?[r1,r2]:level==='formal'?rest.slice(0,2):s.responses;
    const closing=casual?[c1,c2]:level==='formal'?rest.slice(2):s.closing;
    const choices=casual?[[a,b],[x,y],[u,v]]:s.choices;
    return {opening,choices,responses,closing,level}
  }
  const recent=()=>{const el=document.querySelector('.msg-log');if(el)el.scrollTop=el.scrollHeight;
    const thread=document.querySelector('aside .thread[aria-pressed=true]'),list=thread?.parentElement;
    if(list&&list.offsetHeight)list.scrollTop=Math.max(0,thread.offsetTop-list.offsetTop-list.clientHeight/3)
  };
  function refresh(){M.render();recent()}
  const select=(k,label,options,v)=>`<label class="field">${label}<select name="${k}">${Object.entries(options).map(([id,o])=>`<option value="${id}" ${v===id?'selected':''}>${L(o)}</option>`).join('')}</select></label>`;
  M.on('partner',()=>{
    const p=room().profile;
    M.drawer(T('Your conversation partner','設定聊天夥伴'),`<form data-form="partner"><div class="partner-fields">
      <label class="field">${T('Name','名字')}<input required name="partnerName" value="${h(p.name)}" maxlength="30"></label><label class="field">${T('Age','年齡')}<input type="number" name="age" required min="18" max="99" value="${p.age}"></label>
      ${select('personality',T('Personality','性格'),C.tones,p.personality)}${select('relationship',T('Relationship','關係'),C.relationships,p.relationship)}
      ${select('occupation',T('Occupation','職業'),C.occupations,p.occupation)}${select('speech',T('Speech level','說話語體'),C.speech,p.speech)}
      ${select('difficulty',T('Difficulty','難度'),C.depth,p.difficulty)}${select('mode',T('Correction timing','修正時機'),C.modes,S.coach.mode)}</div>
      <label class="field">${T('Conversation topic','話題')}<input name="topic" maxlength="90" placeholder="${L(cur().title)}" value="${h(p.topic)}"></label>
      <p>${T('Use casual speech by mutual agreement. In offline practice, the topic sets the opening and the scenario controls the branches. Free conversation uses the live tutor.','雙方同意才使用半語。離線時自訂話題會出現在開場，後續按情境分支進行。自由交談需連接即時導師。')}</p>
      <div class="actions end"><button class="btn primary" type="submit">${T('Save settings','儲存設定')}</button></div></form>`)
  });
  M.forms.partner=d=>{
    const r=room(),p=r.profile;
    p.name=d.get('partnerName').trim()||cur().name;p.age=+d.get('age');
    for(const key of ['personality','relationship','occupation','speech','difficulty','topic'])p[key]=d.get(key).trim();
    S.coach.mode=d.get('mode');M.closeDrawer();refresh()
  };
  M.on('all-scenes',()=>M.drawer(T('Choose a conversation','選擇練習情境'),`<div class="thread-list">${sceneButtons()}</div>`));
  M.on('scene',id=>{M.closeDrawer();S.coach.scene=id;live=false;refresh()});
  M.on('switch-mode',()=>{
    if(live){live=false;refresh();return}
    M.drawer(T('Start live conversation?','開啟即時對話？'),`<p>${T('Your fictional partner profile, level and recent chat messages will go to your configured AI service. The opening and suggested replies are always from the course.','虛構夥伴設定、程度及最近的對話將傳送至已設定的 AI 服務。開場及建議回覆均為內建教材。')}</p><div class="actions">${btn('connect-chat','',T('Use live AI','使用即時 AI'),'btn primary')}${btn('close','',T('Stay offline','繼續離線'))}</div>`)
  });
  M.on('connect-chat',()=>{M.closeDrawer();live=true;refresh()});
  const significant=n=>['grammar','rude','casual'].includes(n.kind);
  function message(m,r,s){
    const mine=m.from==='me',show=mine&&(S.coach.mode==='instant'||(S.coach.mode==='important'&&m.note&&significant(m.note))||(S.coach.mode==='end'&&r.finished));
    const note=show?(m.note?M.noteCard(m.note):`<small class="msg-rating">${m.known?T('Course reply','教材例句'):m.source==='ai'?T('No change suggested by AI','AI 未建議修改'):bi(C.labels.unrated)}</small>`):'';
    return `<div class="msg-row ${mine?'from-me':''}">${mine?'':face(s)}<div class="msg-body"><div class="msg-balloon" lang="ko"><span>${h(m.text)}</span>${btn('expression',m.text,'☆','text-btn')}${mine?'':iconBtn('speak',m.text,T('Listen','播放'),'speaker','sound-btn')}</div>${m.source==='ai'?`<small>${T('Live AI','即時 AI')}</small>`:''}</div></div>${note}`
  }
  M.route('chat',()=>{
    const s=cur(),r=room(),p=r.profile,lines=script(s,p);
    if(!r.messages.length)r.messages=[{from:'them',text:lines.opening}];
    if(r.messages.length===1)r.messages[0].text=lines.opening;
    const options=lines.choices[r.branch+1],end=r.stage===2&&!live;
    const tips=`<div class="msg-answers">${options.map((a,i)=>btn('quick-send',i,h(a),'suggestion')).join('')}</div>`;
    requestAnimationFrame(recent);
    return `<main id="main" class="shell messages">${M.backbar(T('Strawberry Café','草莓咖啡屋'),'place/cafe')}
      <section class="panel msg-layout"><aside><h1>${T('Chats','對話')} <small>17</small></h1><div class="thread-list">${sceneButtons()}</div></aside>
      <article class="chat-pane"><div class="msg-top">${face(s)}<div><h2>${h(p.name)} <small>· ${p.age}</small></h2><p>${bi(C.relationships[p.relationship])} · ${bi(C.occupations[p.occupation])} · ${L(C.speech[lines.level])}</p></div>${btn('partner','',T('Customise','自訂'),'btn outline','settings')}</div>
      <div class="msg-info">${btn('all-scenes','',bi(s.title),'text-btn','list')}${M.modeChip(live)}${M.aiReady&&!r.finished?btn('switch-mode','',live?T('Go offline','改用離線'):T('Use live AI','使用即時 AI'),'text-btn'):''}</div>
      <div class="msg-log" role="log"><div class="chat-goal">${p.topic?h(p.topic)+' · ':''}${bi(s.goal)}</div>
      ${r.messages.map(m=>message(m,r,s)).join('')}${pending?`<p>${T('Waiting for feedback…','等待回饋中…')}</p>`:''}</div>
      <div class="composer">
      ${r.finished?`<div class="quiz-top"><b>${T('Conversation finished','對話已結束')}</b>${btn('new-chat','',T('Start again','重新開始'),'btn primary')}</div><p>${T('Open a note above to compare expressions and save it. Starting again replaces this chat.','點開上方回饋即可對照並收藏。重新開始會取代這段對話。')}</p>`:`
      ${live||end||pending?'':p.difficulty==='easy'?tips:`<details class="speak-hint"><summary>${T('Show suggested replies','顯示建議回覆')}</summary>${p.difficulty==='hard'?`<p>${T('Try giving a reason or asking a follow-up first.','先試著說明原因，或再問一個問題。')}</p>`:''}${tips}</details>`}
      ${end?`<p>${T('You reached the end of this branch. Finish to review your conversation.','本段對話完成了，請結束並複習。')}</p>`:`<form data-form="message"><input name="replyText" aria-label="${T('Message','輸入訊息')}" lang="ko" maxlength="450" placeholder="${T('Message in Korean…','用韓語傳訊息…')}" value="${h(r.draft)}" required ${pending?'disabled':''} autocomplete="off"><button type="submit" class="btn primary" ${pending?'disabled':''}>${T('Send','傳送')}</button></form>`}
      <div class="msg-tools">${btn('partner','',L(C.modes[S.coach.mode]),'text-btn','book')}${r.messages.length>1&&!pending?btn('finish-chat','',T('Finish conversation','結束對話'),end?'btn primary':'text-btn'):''}</div>`}
      </div></article></section>
      <div class="actions">${M.libraryLink()}${btn('go','guided',T('Guided café lessons','咖啡屋引導課程'),'text-btn','cup')}${btn('go','workshop',T('Practice desk','練習桌'),'text-btn','cards')}</div>
      <p>${live?T('AI replies can contain mistakes. The opening comes from the course.','AI 回覆可能出錯，開場來自教材。'):T('Offline conversations follow written branches. Use a suggestion or type your own reply. Only recognised patterns receive feedback.','離線對話使用預先編寫的分支。可點選建議或自己輸入，僅對已收錄的句型提供回饋。')}</p></main>`
  });
  document.addEventListener('input',e=>{if(e.target.name==='replyText'){room().draft=e.target.value;M.save()}});
  const intents={
    friend:[/처음|첫|처음이/,/가끔|자주|매일/],class:[/보내|다 했/,/못|놓/],senior:[/신청했|했어/,/못|아직/],club:[/가입|들고/,/시간|언제/],weekend:[/괜찮|좋아|한가|시간 있/,/바[쁘빠]|안 돼|없어/],food:[/비빔밥|하나/,/맵|매운/],outfit:[/어울|예뻐|멋/,/어디|샀/],idol:[/밴드|팬|좋아/,/노래|찾아/],concert:[/저[기쪽]|여기/,/찾|모르/],fan:[/교환|카드/,/구경|아니/],professor:[/기한|마감|언제/,/문헌|형식/],team:[/조사|자료/,/발표/],job:[/모두|주말|둘 다/,/만 |오후/],boss:[/완성|초안/,/필요|아직/],small:[/산책|좋|맞아/,/더[워운]|덥/],feelings:[/시험|긴장/,/피곤|쉬고/],repair:[/서운|화나|상했/,/오해|이해/]
  };
  async function send(text,choice=-1){
    const s=cur(),r=room(),p=r.profile,lines=script(s,p),ai=live;
    if(!text||r.finished||pending||(!ai&&r.stage===2))return;
    if(r.messages.length>115){M.actions['finish-chat']();return}
    let note,reply;
    if(ai){
      r.draft=text;pending=true;refresh();
      const partner={...p,speech:lines.level,scenario:s.title.en,mode:S.coach.mode};
      try{
        const result=await M.askTutor('chat',text,{partner,history:r.messages.slice(-7).map(({from,text})=>({from,text:text.slice(0,600)}))});
        reply=result.reply;note=result.corrections[0]
      }catch(e){pending=false;refresh();M.coachError(e);return}
      pending=false
    }else{
      const options=lines.choices[r.branch+1];
      if(choice<0)choice=options.indexOf(text);
      if(choice<0)note=M.correct(text,{...p,scenario:s.id}).notes[0];
      const branch=choice>=0?choice:intents[s.id].findIndex(re=>re.test(text));
      if(r.stage===1){
        const delayed=/다음|나중|잠시 뒤|조금 (더|있)|확인하고 연락|일정 보고/.test(text);
        reply=delayed?({casual:'응, 그럼 나중에 다시 얘기하자!',polite:'네, 그럼 나중에 다시 이야기해요.',formal:'알겠습니다. 다음에 다시 이야기하겠습니다.'})[lines.level]:lines.closing[r.branch];
        r.stage=2
      }else if(branch>=0){r.branch=branch;r.stage=1;reply=lines.responses[branch]}
      else{
        const greeting=/^안녕/.test(text);
        reply=({casual:greeting?'안녕 ㅎㅎ ': '조금 더 얘기해 줄래? ',formal:greeting?'안녕하세요. ':'조금 더 말씀해 주시겠습니까? ',polite:greeting?'안녕하세요! ':'조금 더 이야기해 주실래요? '})[lines.level]+lines.opening.replace(/^안녕\S* /,'');
      }
      if(p.personality==='playful'&&lines.level==='casual'&&r.stage===1&&!['repair','feelings'].includes(s.id))reply+=' ㅎㅎ';
      if(p.personality==='direct'&&r.stage===1&&reply.includes('. '))reply=reply.split('. ').at(-1);
      if(p.personality==='calm')reply=reply.replaceAll('!','.')
    }
    const source=ai?'ai':'offline';
    r.draft='';r.messages.push({from:'me',text,note,known:choice>=0,source},{from:'them',text:reply,source});
    refresh()
  }
  M.forms.message=d=>send(d.get('replyText').trim());
  M.on('quick-send',i=>send(script(cur(),room().profile).choices[room().branch+1][+i],+i));
  M.on('finish-chat',()=>{const r=room();if(r.finished||pending)return;r.finished=true;const replies=r.messages.filter(m=>m.from==='me'&&/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(m.text));
    const eligible=replies.length>=2&&(r.stage===2||replies.filter(m=>m.source==='ai'&&/[가-힣]/.test(m.text)).length>=2);
    M.reward(M.uid(),'chat',cur().id,0,0,4,{turns:replies.length,eligible});refresh()});
  M.on('new-chat',()=>{Object.assign(room(),{messages:[],draft:'',stage:0,branch:-1,finished:false});refresh()})
})();
