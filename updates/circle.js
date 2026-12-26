(()=>{
  'use strict';
  const M=ML,{T,h,S,btn}=M;
  const stickers=['🌸','🍓','🧸','⭐'];
  const questions=[
    ['안녕하세요.',['Hello','你好'],['Good night','晚安'],['Thank you','謝謝'],0],
    ['사과',['Bread','麵包'],['Apple','蘋果'],['Milk','牛奶'],1],
    ['내일 만나요.',['See you today','今天見'],['See you later today','今天稍後見'],['See you tomorrow','明天見'],2],
    ['도서관',['Library','圖書館'],['Station','車站'],['School','學校'],0],
    ['같이 갈까요?',['Shall we eat?','一起吃嗎？'],['Shall we go together?','一起去嗎？'],['Shall we rest?','休息一下嗎？'],1],
    ['비가 와요.',['It is windy','正在颳風'],['It is snowing','正在下雪'],['It is raining','正在下雨'],2],
    ['주말',['Weekend','週末'],['Morning','早上'],['Winter','冬天'],0]
  ];
  const badgeNames={bear:['Good company','好夥伴'],stone:['Word keeper','單字收藏家'],deer:['Page turner','閱讀之星'],
    cat:['Sound check','聽力達人'],duck:['Sentence builder','造句達人'],puppy:['Photo club','攝影社']};
  let view=null,busy=false,loaded=false,error=0,notice='',generation=0;
  const control=(action,value,text,style='outline')=>btn('circle-'+action,value,text,'btn '+style);
  const code=id=>'<b class="circle-code">'+h(id)+'</b>';
  const actions=html=>'<div class="actions">'+html+'</div>';
  const snapshot=field=>{
    if(field==='badges')return Object.keys(badgeNames).filter(k=>S.world.badges.includes(k));
    if(field==='streak')return M.streak();
    const pieces=[];
    for(const [id,p] of Object.entries(S.world.placed)){
      const f=M.furnishings[id];
      if(f&&!f.friend&&p.show)pieces.push({id,x:Math.round(p.x),y:Math.round(p.y)})
    }
    return {wall:S.world.wall,pieces}
  };
  let displayed=null,canForget=false;
  function reset(){
    displayed=null;canForget=false;
    generation++;view=null;loaded=false;busy=false;error=0;notice=''
  }
  const exit=M.exitLife;
  M.exitLife=(...args)=>{reset();exit?.(...args)};
  const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  const randomId=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
  const algorithm={name:'ECDSA',namedCurve:'P-256'};
  async function generate(){
    const pair=await crypto.subtle.generateKey(algorithm,true,['sign','verify']);
    return {pub:hex(await crypto.subtle.exportKey('raw',pair.publicKey)),
      secret:hex(await crypto.subtle.exportKey('pkcs8',pair.privateKey))}
  }
  async function sign(key,data){
    const bytes=Uint8Array.from(key.secret.match(/../g),s=>parseInt(s,16));
    const pk=await crypto.subtle.importKey('pkcs8',bytes,algorithm,false,['sign']);
    return hex(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pk,data))
  }
  async function signed(key,b,next){
    const body=JSON.stringify(b),nonce=randomId(),stamp=String(Date.now());
    const data=new TextEncoder().encode(['circle-v2',location.origin,'POST /friends-api',key.pub,stamp,nonce,body].join('\n'));
    const headers={'Content-Type':'application/json','X-Circle-Key':key.pub,'X-Circle-Time':stamp,
      'X-Circle-Nonce':nonce,'X-Circle-Proof':await sign(key,data)};
    if(next)headers['X-Circle-Next']=await sign(next,data);
    const r=await fetch('/friends-api',{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
       headers,body,signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw {status:r.status};
    return await r.json()
  }
  M.inboxCount=async()=>{
    const vault=await M.local.circleKey(),s=vault.state;
    if(!s?.me||s.pending||s.joining||s.leaving)return null;
    const x=await signed(s.key,{action:'list'});
    if(!await vault.current()||x.me!==s.me)return null;
    return [x.incoming.length,x.friends.reduce((a,f)=>a+(f.challenge?.answer===null?1:0)+(f.notes||[]).filter(n=>!n.mine&&n.day===x.day).length+f.stickers.filter(n=>n.day===x.day).length,0)]
  };
  function changed(){
    reset();loaded=true;error=412;
    if(M.current==='circle')M.render()
  }
  window.addEventListener('storage',async e=>{
    if(e.key!=='riizing.circle.changed'||M.current!=='circle'||!displayed)return;
    const before=displayed;
    try{
      if(!await before.current()&&before===displayed)changed()
    }catch{if(before===displayed)changed()}
  });
  async function perform(action,fields,seq,vault){
    let state=vault.state;
    if(!state){
      if(action!=='join')return null;
      state={key:await generate(),joining:true};
      await vault.save(state)
    }
    if(seq!==generation)return null;
    if(state.joining){
      const result=await signed(state.key,{action:'join'});
      await vault.save({key:state.key,me:result.me});
      return result
    }
    if(action==='rotate'&&!state.pending){
      state={...state,pending:await generate()};
      await vault.save(state)
    }
    if(state.pending){
      // The first rotation may still be in flight. Always finish that exact
      // handoff. A working old key is never evidence that it cannot commit.
      const pending=state.pending;
      let result;
      try{result=await signed(state.key,{action:'rotate',next:pending.pub},pending)}
      catch(e){
        if(e.status!==401&&e.status!==409)throw e;
        result=await signed(pending,{action:'list'})
      }
      if(!state.me||result.me!==state.me)throw Error('different account');
      await vault.save({key:pending,me:result.me});
      return result
    }
    if(action==='leave'||state.leaving){
      if(!state.leaving)await vault.save({...state,leaving:true});
      const result=await signed(state.key,{action:'leave'});
      if(!result.left)throw Error('unconfirmed');
      await vault.save(null);
      return null
    }
    const b={action,...fields};
    if(!['list','visit','join'].includes(action)){
      b.rev=view.rev;b.op=randomId();
      if(b.peer&&action!=='request')b.instance=view.instances[b.peer]??null
    }
    let result;
    try{result=await signed(state.key,b)}
    catch(e){
      if(seq!==generation||!b.op||(e.status&&e.status!==503))throw e;
      result=await signed(state.key,b)
    }
    if(state.me&&state.me!==result.me)throw Error('different account');
    if(!state.me)await vault.save({...state,me:result.me});
    return result
  }
  async function call(action,fields={}){
    if(busy||M.current!=='circle')return;
    const seq=generation,bound=displayed,owner=view?.me;
    busy=true;error=0;notice='';canForget=false;
    // Keep the full-height screen while waiting. Replacing it with a one-line
    // spinner forces the browser to clamp the scroll position to zero.
    const main=document.querySelector('.circle-page');
    const returning=!!view?.visit&&action==='list';
    if(loaded&&main){
      main.inert=true;
      main.setAttribute('aria-busy','true')
    }
    let vault;
    try{
      vault=await M.local.circleKey();
      if(seq!==generation)return;
      // Only a refresh may adopt another identity. Even if storage events
      // are delayed or disabled, a click never signs with a replacement key.
      if(action!=='list'&&(!bound||vault.epoch!==bound.epoch||
        (action==='join'?!!vault.state:!owner||owner!==vault.state?.me))){
        changed();return
      }
      const next=await perform(action,fields,seq,vault);
      if(seq!==generation)return;
      if(!await vault.current()){if(seq===generation)changed();return}
      if(seq!==generation)return;
      displayed=vault;view=next;
      if(!['list','visit','answer'].includes(action))notice=action;
    }catch(e){
      if(seq!==generation)return;
      if(vault&&!await vault.current().catch(()=>false)){if(seq===generation)changed();return}
      if(seq!==generation)return;
      error=e.status||503;view=null;displayed=vault;
      // A committed join can lose its reply before we learn the code.
      // Only the server's signed-key retirement check can release that key.
      if(error===401&&(vault?.state?.me||vault?.state?.joining)){
        const {key,pending}=vault.state;
        try{
          const status=await signed(key,{action:'retirement',next:pending?.pub??null},pending);
          if(seq!==generation)return;
          if(!await vault.current()){if(seq===generation)changed();return}
          if(seq!==generation)return;
          if(status.retired===true){canForget=true;error=410}
        }catch{
          // Unknown state, active key, clock error or network failure. Keep both.
        }
      }
    }finally{
      if(seq===generation){
        loaded=true;busy=false;
        if(M.current==='circle'){
          const y=window.scrollY;
          M.render();
          if(!error&&view&&action!=='visit'&&!returning){
            window.scrollTo({top:y,behavior:'instant'});
            if(notice&&y>240)M.toast(T('Saved ✓','已儲存 ✓'))
          }else window.scrollTo({top:0,behavior:'instant'})
        }
      }
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(M.current!=='circle')return;
    reset();
    if(!document.hidden)M.render();
    else document.querySelector('.circle-page')?.replaceChildren()
  });
  M.forms['circle-add']=d=>call('request',{peer:String(d.get('friend-code')).trim().toUpperCase()});
  for(const action of ['list','join','accept','decline','cancel','remove','block','unblock','challenge','visit']){
    M.on('circle-'+action,peer=>{
      if(['remove','block'].includes(action)&&!confirm((action==='block'?T('Block this person?','封鎖這位使用者？'):T('Remove this friend?','移除此好友？'))+
        T(' Your connection, stickers and challenges will be cleared.',' 將清除好友關係、貼紙及挑戰。')))return;
      call(action,peer?{peer}:{})
    })
  }
  M.on('circle-rotate',()=>call('rotate'));
  M.on('circle-leave',()=>{
    if(confirm(T('Leave Park friends? This deletes your code, sharing, links, blocks and mail for both sides. Your learning pass stays intact.',
      '退出樂園好友？將刪除好友碼、分享、關係、封鎖名單及雙方的訊息。學習通行證將保留。')))call('leave')
  });
  M.on('circle-forget',async()=>{
    const bound=displayed;
    if(!canForget||!bound)return;
    if(!confirm(T('Forget local access only? This does not delete server data. Check your clock before continuing.',
      '只清除本機存取權？伺服器資料不會刪除。請先確認裝置時間正確。')))return;
    try{await bound.save(null);reset();M.render()}catch{changed()}
  });
  M.on('circle-share',field=>call('share',{field,value:snapshot(field)}));
  M.on('circle-hide',field=>call('share',{field,value:null}));
  M.on('circle-sticker',v=>call('sticker',{peer:view.visit.peer,item:Number(v)}));
  M.on('circle-answer',v=>{
    const [peer,item]=v.split('/');
    call('answer',{peer,item:Number(item),day:view.day})
  });
  M.on('circle-copy',async()=>{
    try{await navigator.clipboard.writeText(view.me);M.toast(T('Code copied','已複製好友碼'))}
    catch{M.toast(T('Select the code to copy it.','請選取好友碼並複製。'))}
  });
  function sharing(){
    return '<section class="panel"><h2>'+T('What friends can see','好友能看到的內容')+'</h2><p>'+
      T('Each snapshot is visible to all accepted friends until you hide it. Update manually after changes. Cottage visits show furniture and wallpaper only.',
      '每個快照會向所有已接受的好友顯示，直至你隱藏。變更後請手動更新。小屋只展示家具和牆紙。')+'</p>'+
      [['room','Cottage','小屋'],['badges','Badges','徽章'],['streak','Study streak','連續學習天數']].map(([field,en,zh])=>{
        const on=view.sharing[field];
        return '<div class="circle-row"><b>'+T(en,zh)+' · '+(on?T('Shared','已分享'):T('Private','私人'))+'</b>'+
          actions(control('share',field,on?T('Update','更新'):T('Share','分享'))+(on?control('hide',field,T('Hide','隱藏')):''))+'</div>'
      }).join('')+'</section>'
  }
  function requests(){
    return [['incoming','Friend requests','好友邀請'],['outgoing','Waiting for a reply','等待回覆'],['blocked','Blocked','已封鎖']].map(([key,en,zh])=>
      view[key].length?'<section class="panel"><h2>'+T(en,zh)+'</h2>'+view[key].map(id=>
        '<div class="circle-row">'+code(id)+actions(key==='blocked'?control('unblock',id,T('Unblock','解除封鎖')):
        (key==='incoming'?control('accept',id,T('Accept','接受'),'primary')+control('decline',id,T('Decline','拒絕')):
        control('cancel',id,T('Cancel','取消')))+control('block',id,T('Block','封鎖')))+'</div>').join('')+'</section>':'').join('')
  }
  function challenge(f){
    const {item,answer}=f.challenge,q=questions[item];
    return '<div class="circle-quiz"><b>'+T('Choose the meaning','選出正確意思')+'</b><h3 lang="ko">'+q[0]+'</h3>'+
      (answer===null?actions(q.slice(1,4).map((a,i)=>control('answer',f.code+'/'+i,T(...a))).join('')):
      (answer===q[4]?T('Correct! ','答對了！'):T('Answer · ','正確答案 · '))+T(...q[1+q[4]]))+'</div>'
  }
  // Only integer choices leave the device. The friend code is never printed on a photo.
  const gifts=['🍓','🍪','🍰','🌷','🎀','🧸'];
  const lines=[
    ['오늘도 파이팅!','You’ve got this today!','今天也要加油！'],
    ['우리 같이 공부하자!','Let’s study together!','我們一起學習吧！'],
    ['다음에 또 놀러 올게!','I’ll visit again!','下次再來玩！'],
    ['여기 진짜 아늑하다!','It’s so cosy here!','這裡真溫馨！'],
    ['초대해 줘서 고마워!','Thanks for inviting me!','謝謝你邀請我！'],
    ['인테리어 너무 예쁘다!','Love the decor!','佈置真好看！'],
    ['오늘 하루 어땠어?','How was your day?','今天過得怎麼樣？'],
    ['천천히 해도 괜찮아.','It’s okay to take your time.','慢慢來也沒關係。'],
    ['좋은 꿈 꿔!','Sweet dreams!','祝你好夢！'],
    ['콘서트 같이 가자!','Let’s go to a concert!','一起去演唱會吧！'],
    ['생일 축하해!','Happy birthday!','生日快樂！'],
    ['덕분에 힘이 났어!','You cheered me up!','多虧你，我有精神了！']
  ];
  const textLine=i=>gifts[i%6]+' '+lines[i][0]+' · '+T(lines[i][1],lines[i][2]);
  const noteBtn=(peer,kind,i,label)=>control('note',peer+'|'+kind+'|'+i,label);
  M.on('circle-note',value=>{
    const [peer,kind,i]=value.split('|');
    call('note',{peer,kind,item:Number(i)})
  });
  const options=(f,kind,title,labels)=>f.sent.includes(kind)?'<p>✓ '+title+'</p>':
    '<details><summary>'+title+'</summary>'+actions(labels.map((x,i)=>noteBtn(f.code,kind,i,x)).join(''))+'</details>';
  function extras(f){
    const notes=f.notes||[],theirs=notes.filter(n=>!n.mine),day=view.day;
    const active=new Set(notes.map(n=>n.day)),level=1+Math.floor(active.size/2);
    const shared=new Set(theirs.filter(n=>n.kind==='together'&&notes.some(x=>x.mine&&x.kind===n.kind&&x.day===n.day)).map(n=>n.day));
    let streak=0;
    for(let i=shared.has(day)?0:1;i<=7;i++){
      if(!shared.has(new Date(Date.parse(day)-i*86400000).toISOString().slice(0,10)))break;
      streak++
    }
    const post=theirs.filter(n=>['gift','guest','card'].includes(n.kind)).map(n=>
      '<div class="rl-letter"><small>'+n.day+' · '+(n.kind==='gift'?T('Gift','禮物'):n.kind==='guest'?T('Guestbook','留言簿'):T('Postcard','明信片'))+
      '</small><br>'+(n.kind==='gift'?gifts[n.item]:textLine(n.item))+'</div>').join('');
    const duel=kind=>{
      const ix=(Math.floor(Date.parse(day)/86400000)+(kind==='ear'?3:0))%questions.length;
      const q=questions[ix],mine=notes.find(n=>n.kind===kind&&n.mine),other=theirs.find(n=>n.kind===kind);
      return '<details><summary>'+(kind==='ear'?T('Listening duel','聽力對戰'):T('Word duel','單字對戰'))+'</summary>'+
        (kind==='ear'?btn('speak',q[0],T('Listen','聆聽'),'btn outline','speaker'):M.h(q[0]))+
        (mine?'<p>'+T('You','你')+' '+(mine.item===q[4]?'✓':'✗')+' · '+(other?T('Friend','好友')+' '+(other.item===q[4]?'✓':'✗'):T('Waiting for friend','等待好友'))+' · '+q[0]+' = '+T(...q[q[4]+1])+'</p>':
        actions(q.slice(1,4).map((x,i)=>noteBtn(f.code,kind,i,T(...x))).join('')))+'</details>'
    };
    const pose=theirs.find(n=>n.kind==='pose'),mine=notes.find(n=>n.kind==='pose'&&n.mine);
    const studying=S.history.some(x=>x.day===M.day()&&x.xp>0);
    return '<div class="rl-social"><p>♡ '+T('Weekly bond','近七天友誼')+' Lv. '+level+' · '+T('Together','一起學習')+' '+streak+'/7</p><small>'+T('Both check in after earning XP. Daily duels reveal your result to each other.','雙方獲得經驗值後各自打卡。每日對戰會互相顯示結果。')+'</small>'+
      (post?'<details><summary>💌 '+T('My mail','我的信箱')+' ('+theirs.filter(n=>['gift','guest','card'].includes(n.kind)).length+')</summary>'+post+'</details>':'')+
      options(f,'gift',T('Send a gift','送禮物'),gifts)+options(f,'card',T('Send a postcard','寄明信片'),lines.map((_,i)=>textLine(i)))+
      (f.sent.includes('together')?T('Study check-in shared ✓','已分享學習打卡 ✓'):studying?noteBtn(f.code,'together',0,T('Share today’s study check-in','分享今天的學習打卡')):T('Earn XP today to check in together.','今天獲得經驗值後即可一起打卡。'))+
      duel('words')+duel('ear')+
      options(f,'pose',T('Share a photo booth character','分享合照角色'),M.friends.map(x=>M.h(M.name(x.id))))+
      (pose&&mine?btn('rl-pair',[mine.item,pose.item,level].join('|'),T('Bestie photo booth','好友拍貼'),'btn primary'):T('Both choose a character to unlock a photo.','雙方選擇角色即可解鎖合照。'))+'</div>'
  }
  function card(f){
    return '<article class="panel">'+code(f.code)+
      (f.badges?'<p>🏅 '+(f.badges.map(id=>T(...badgeNames[id])).join(' · ')||T('No badges yet','尚無徽章'))+'</p>':'')+
      (f.streak!==undefined?'<p>🔥 '+T('Study streak · ','連續學習 · ')+f.streak+T(' days',' 天')+'</p>':'')+
      (f.stickers.length?'<p>'+T('Stickers this week','近七天的貼紙')+' '+f.stickers.map(x=>'<span title="'+x.day+'">'+stickers[x.item]+'</span>').join(' ')+'</p>':'')+
      (f.challenge?challenge(f):'')+
      actions((f.open?control('visit',f.code,T('Visit cottage','拜訪小屋'),'primary'):T('Private cottage','私人小屋'))+
        (f.sent.includes('challenge')?T('Challenge sent ✓','已送出挑戰 ✓'):control('challenge',f.code,T('Send daily challenge','送出每日挑戰'))))+
      '<details><summary>'+T('Manage friendship','管理好友')+'</summary>'+actions(control('remove',f.code,T('Remove','移除'))+control('block',f.code,T('Block','封鎖')))+'</details>'+extras(f)+'</article>'
  }
  function visit(){
    const {peer,room}=view.visit;
    const sent=view.friends.find(f=>f.code===peer).sent.includes('sticker');
    const pieces=room.pieces.sort((a,b)=>a.y-b.y).map(({id,x,y})=>{
      const f=M.furnishings[id];
      if(!f||f.friend)return '';
      return `<div class="room-piece" style="left:${x}%;top:${y}%;width:${f.width}%;z-index:${y+1}"><img alt="${h(M.L(f))}" src="./assets/furniture/${f.file}.svg"></div>`
    }).join('');
    return `<section class="panel">${code(peer)}<div class="room-cover"><div class="dollhouse">
      <div class="room-wall wallpaper paper-${room.wall}"></div><div class="wood-floor"></div><div class="skirting"></div>${pieces}</div></div>
      ${options(view.friends.find(f=>f.code===peer),'guest',T('Sign guestbook','留言簿'),lines.slice(0,6).map((_,i)=>textLine(i)))}<h2>${sent?T('Sticker delivered ✓','貼紙已送達 ✓'):T('Leave a sticker','留下一張貼紙')}</h2>
      ${sent?'':actions(stickers.map((s,i)=>control('sticker',i,s)).join(''))}
      ${control('list','',T('Back to friends','返回好友'))}</section>`
  }
  function content(){
    if(error)return '<section class="panel" role="alert"><p>'+
      (error===412?T('Access changed in another tab. Refresh and confirm any changes again.','其他分頁已更改存取權。請更新後重新確認操作。'):
       error===410?T('Access has ended. Clear local access to create a new private circle.','存取權已終止。清除本機存取權後可建立新的私人好友圈。'):
       error===401?T('Access unconfirmed. Check automatic date and time, then reconnect. Your keys are still saved.','無法確認存取權。請檢查自動日期及時間設定並重新連線。金鑰仍已保留。'):
       error===403?T('Code or access unavailable. Refresh your list.','好友碼無效或無權存取，請更新列表。'):
       error===409?T('This activity was completed or expired.','此活動已完成或過期。'):
       error===429?T('Too many requests. Try again later.','要求太多，請稍後再試。'):
       T('Friends unavailable. Check your connection or try later.','好友服務暫時無法使用，請檢查連線或稍後再試。'))+'</p>'+
      control('list','',T('Reconnect','重新連線'))+(canForget?control('forget','',T('Forget local access','清除本機存取權')):'')+'</section>';
    if(!view)return '<section class="panel"><h2>'+T('Your private circle','你的私人好友圈')+'</h2><p>'+
      T('Create a code for this browser pass. Share it only with people you know. Friends see your code and can send daily challenges. Your progress and room start private. Backups do not transfer your friend identity.',
      '為此瀏覽器的通行證建立好友碼，只告訴認識的人。好友可看到你的代碼及送出每日挑戰。學習進度和小屋預設為私人。備份不會轉移好友身分。')+'</p>'+
      control('join','',T('Create my friend code','建立好友碼'),'primary')+'</section>';
    if(view.visit)return visit();
    return `<section class="panel"><h2>${T('My friend code','我的好友碼')}</h2>
      ${actions(code(view.me)+control('copy','',T('Copy','複製'))+control('list','',T('Refresh','更新列表')))}
      <form data-form="circle-add" class="paper-form"><label class="field">${T('Add by friend code','輸入好友碼')}
      <input name="friend-code" autocomplete="off" autocapitalize="characters" maxlength="16" pattern="[A-Fa-f0-9]{16}" required></label>
      <button class="btn primary" type="submit">${T('Send request','送出邀請')}</button></form></section>
      ${requests()}${sharing()}<p>${T('One choice per activity per friend each day. Notes and shared study check-ins last seven calendar days. Duel results appear once both play. Level 2 unlocks matching bows.','每位好友每項活動每天一次，留言和打卡保留七個曆日。雙方作答後公布對戰結果。二級解鎖配對蝴蝶結。')}</p>
      <section class="panel"><h2>${T('Private access','私人存取')}</h2>
      <p>${T('Renew before this date to keep your code. Expired accounts are deleted.','請在此日期前更新以保留好友碼。過期帳戶會被刪除。')} ${new Date(view.expires).toISOString().slice(0,10)} UTC</p>
      ${actions(control('rotate','',T('Replace key · 90 days','更換金鑰 · 90 天'))+control('leave','',T('Leave and delete','退出並刪除')))}</section><h2>${T('My friends','我的好友')} · ${view.friends.length}</h2>
      <p>${T('One challenge and one sticker per friend each day. Resets at midnight in Hong Kong. Answers stay private.',
      '每天可向每位好友送出一個挑戰及一張貼紙，香港時間午夜重設。答案僅自己可見。')}</p>${view.friends.map(card).join('')}`
  }
  M.route('circle',()=>{
    if(!loaded&&!busy)queueMicrotask(()=>call('list'));
    return '<main class="shell narrow circle-page" id="main">'+M.backbar(T('My Cottage','我的小屋'),'cottage')+
      M.pageHead(T('Park friends','樂園好友'),T('A little Korean together','一起學一點韓語'),'heart','pink')+
      (!loaded||busy?'<p role="status">'+T('Connecting…','連線中…')+'</p>':
       (notice?'<p role="status">'+T('Saved ✓','已儲存 ✓')+'</p>':'')+content())+'</main>'
  })
})();
