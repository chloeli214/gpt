(function(){
  'use strict';
  const M=ML,{S,C,h,T,L,art,icon,btn,iconBtn,bi}=M;
  const p=S.profile;
  const newWizard=()=>({step:1,level:2,answers:[],current:'',retake:false});
  const wiz=()=>S.wizard||(S.wizard=newWizard());
  const interestSet=(what,data)=>`<div class="chip-group">${Object.entries(data).map(([id,lab])=>`<button type="button" class="select-chip" aria-pressed="${p[what].includes(id)}" data-act="interest" data-v="${what}/${id}">${p[what].includes(id)?icon('check'):''}${L(lab)}</button>`).join('')}</div>`;
  M.interests=()=>`<fieldset><legend>${T('What interests you?','你對什麼感興趣？')}</legend>${interestSet('themes',M.themes)}</fieldset><fieldset><legend>${T('What would you like to do?','你的韓語學習目標是什麼？')}</legend>${interestSet('goals',M.goals)}</fieldset>`;
  M.on('interest',v=>{const [type,id]=v.split('/'),list=p[type];p[type]=list.includes(id)?list.filter(x=>x!==id):[...list,id];M.save();M.render()});
  M.duration=()=>`<div class="duration-choices">${[5,10,15,20,30,45,60].map(n=>`<button type="button" class="select-chip" data-act="minutes" data-v="${n}" aria-pressed="${p.minutes===n}">${n} ${T('min','分鐘')}</button>`).join('')}</div><label class="field">${T('Custom minutes per day','自訂每日分鐘數')}<input type="number" inputmode="numeric" min="1" max="240" name="minutes" value="${p.minutes}" required></label>`;
  M.on('minutes',v=>{p.minutes=Number(v);S.plan=null;M.save();M.render()});
  M.companions=()=>`<div class="pickers">${M.friends.map(f=>`<button class="companion-choice tint-${f.tint}" data-act="wizard-friend" data-v="${f.id}" type="button" aria-pressed="${p.friend===f.id}">${art(f.id,f.id===p.friend?'wave':'idle')}<b>${M.name(f.id)}</b><small>${L(f.role)}</small>${M.lockLine(f.id)}</button>`).join('')}</div>`;
  M.on('wizard-friend',id=>M.selectFriend(id));
  M.profileFields=()=>`<div class="profile-fields"><div class="photo-pick">${M.avatar('avatar-big')}<label class="btn outline">${icon('plus')}${T('Choose photo','選擇照片')}<input class="visually-hidden" data-change="picture" type="file" accept="image/jpeg,image/png,image/webp"></label>${p.avatar?btn('clear-photo','',T('Remove photo','移除照片'),'text-btn'):''}</div><label class="field">${T('Your name','你的名字')}<input name="name" required maxlength="32" autocomplete="nickname" value="${h(p.name)}" placeholder="${T('Enter your name','輸入你的名字')}"></label></div>`;
  M.changes.picture=async(el)=>{
    const file=el.files?.[0];if(!file)return;
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
      const blob=URL.createObjectURL(file),img=new Image();
      try{img.src=blob;await img.decode()}finally{URL.revokeObjectURL(blob)}
      const canvas=document.createElement('canvas');canvas.width=canvas.height=272;
      const size=Math.min(img.width,img.height);
      canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,272,272);
      p.avatar=canvas.toDataURL('image/jpeg',.88);M.save();M.render()
    }catch{M.toast(T('Choose a JPEG, PNG or WebP photo.','請選擇 JPEG、PNG 或 WebP 格式的照片。'))}
  };
  M.on('clear-photo',()=>{p.avatar='';M.save();M.render()});
  const casting=[['stone','idle'],['cat','idle'],['bear','wave'],['deer','idle'],['duck','idle'],['puppy','happy']];
  function entrance(){
    const letters=(word,cls)=>`<span class="logo-word ${cls}">${[...word].map((c,i)=>`<span style="--turn:${[-5,2,-3,2,-3,3,-2][i]}deg">${c}</span>`).join('')}</span>`;
    return `<main id="main" class="welcome-screen"><div class="welcome-picture" aria-hidden="true"></div>
      <div class="entry-tools">${btn('import-file','',T('Restore progress','匯入進度'),'restore-btn','passport')}<div>${M.radioLaunch()}${iconBtn('preferences','',T('Settings','設定'),'settings','round-control')}</div></div>
      <div class="welcome-illustration"><div class="logo-block">
        <div class="logo-ko" lang="ko"><span>✦</span> 라이징 랜드 <span>✦</span></div>
        <h1 class="logo-title" aria-label="RIIZING LAND">${letters('RIIZING','coral')} ${letters('LAND','blue')}</h1>
        <div class="ribbon-wrap"><i>✦</i><div class="welcome-ribbon"><span>${T('My Korean Playground','我的韓語遊樂園')}</span></div><i>✦</i></div>
      </div>
      <div class="parade">${casting.map(([id,pose],i)=>`<div class="parade-friend cast-${id}" style="--i:${i}">${art(id,pose,'',M.name(id))}</div>`).join('')}</div></div>
      <section class="entry-paper"><div class="paper-inner">
      <div class="language-legend"><span class="little-line"></span>${T('Choose your language','選擇介面語言')}<span class="little-line"></span></div>
      <div class="language-choice" role="group" aria-label="Language · 語言">${[['zh','繁體中文'],['en','English']].map(([code,label])=>`<button type="button" lang="${code==='zh'?'zh-Hant':'en'}" aria-pressed="${S.lang===code}" data-act="lang" data-v="${code}"><span class="radio-mark">${S.lang===code?icon('check'):''}</span>${label}</button>`).join('')}</div>
      <div class="entry-action">${btn('wizard-next','',T('Get started','開始旅程'),'btn primary start-btn','ticket')}</div>
      ${btn('go','park',T('Explore as a guest','以遊客身分探索'),'guest-btn')}</div></section></main>`;
  }
  M.planView=()=>{
    const plan=M.plan();return `<div class="plan-box">${plan.map((l,i)=>{const f=M.friends.find(f=>f.type===l.type);return `<button class="lesson-row" data-act="go" data-v="lesson/${l.id}">${art(f.id,'face','round-face')}<span class="lesson-meta"><small>${L(f.role)} · ${L(M.themes[l.theme])}</small><b>${L(l.title)}</b></span><span class="end-mark">${S.history.some(r=>r.id===l.id&&r.day===M.day())?icon('check'):M.stopMinutes(i)}</span></button>`}).join('')}</div>`;
  };
  function setStep(n){const w=wiz();w.step=n;M.save();M.render(true)}
  M.route('welcome',()=>{
    const w=wiz(),s=w.step;
    if(s===1)return entrance();
    const titles=['','',T('Make your park pass','製作樂園通行證'),T('Choose a companion','選擇同行夥伴'),T('Your Korean journey','你的韓語旅程'),T('Set a daily goal','設定每日目標'),T('Find your starting point','找出你的起點'),T('Your learning report','你的學習報告'),T('Your first learning plan','你的第一份學習計劃')];
    let body='';
    if(s===2)body=M.profileFields()+btn('import-file','',T('Restore an exported pass','匯入已備份的護照'),'text-btn','passport');
    if(s===3)body=`<p>${T('Choose your first companion for free. Other companions cost 150 coins each. All tutors are free.','首位夥伴免費，其他夥伴每位 150 枚金幣。六位老師都可免費請教。')}</p>${M.companions()}`;
    if(s===4)body=M.interests();
    if(s===5)body=M.duration();
    if(s===6)body=M.testView();
    if(s===7)body=M.report()+`<p>${h(p.name)} · ${p.minutes} ${T('min a day','分鐘／天')} · ${p.themes.map(x=>L(M.themes[x])).join(' · ')}</p>`;
    if(s===8)body=`<p>${T('Your route combines lesson and review time.','今天的路線已安排新課和複習時間。')}</p>${M.revisionSummary()}<div class="plan-preview">${M.plan().map((l,i)=>`<div class="plan-stop">${art(M.friends.find(f=>f.type===l.type).id,'face','round-face')}<b>${L(l.title)}</b><span>${M.stopMinutes(i)}</span></div>`).join('')}</div>`;
    return `<main class="setup" id="main"><div class="setup-shell"><div class="setup-bar">${btn('logout','',T('Log out','登出'),'text-btn')}${btn('go','park',T('Park map','樂園地圖'),'btn light','map')}${M.radioLaunch()}${M.muteButton()}${btn('lang',S.lang==='en'?'zh':'en',S.lang==='en'?'繁體中文':'English','btn light','globe')}</div>
    <form data-form="wizard" class="panel setup-panel"><div class="step-dots" aria-label="${s} / 8">${Array.from({length:8},(_,i)=>`<i class="${i<s?'done':''}"></i>`).join('')}</div><h1>${titles[s]}</h1>${body}
    <div class="setup-footer">${s!==7&&s!==8?btn('wizard-back','',T('Back','上一步'),'text-btn','back'):''}
    ${s===6?'':`<button type="submit" class="btn primary">${s===8?T('Enter RIIZING LAND','進入樂園'):s===7?T('See my plan','查看學習計劃'):s===5?T('Start placement test','開始程度測驗'):T('Continue','繼續')}</button>`}</div></form></div></main>`;
  });
  M.on('wizard-next',()=>setStep(wiz().step+1));
  M.on('wizard-back',()=>{if(wiz().retake){S.wizard=null;M.go('ticket');return}setStep(Math.max(1,wiz().step-1))});
  M.on('retake',()=>{S.wizard=newWizard();S.wizard.retake=true;S.wizard.step=6;S.wizard.current='hangul-0';S.wizard.order=[];M.go('welcome')});
  M.forms.wizard=data=>{
    const s=wiz().step;
    if(s===2){const n=String(data.get('name')||'').trim();if(!n)return M.toast(T('Enter a name to continue.','請先輸入名字。'));p.name=n}
    if(s===3&&!S.companions.length)S.companions=[p.friend];
    if(s===4&&(!p.themes.length||!p.goals.length))return M.toast(T('Choose at least one interest and one goal.','請至少選擇一項興趣和一個目標。'));
    if(s===5){p.minutes=Number(data.get('minutes'));S.plan=null;return M.beginAssessment()}
    if(s===6)return;
    if(s===8){S.joined=true;S.wizard=null;M.save();M.go('park');return}
    setStep(s+1);
  };
  M.route('ticket',()=>`<main class="shell narrow" id="main">${M.backbar()}${M.pageHead(T('Ticket Booth','售票亭'),T('Your daily plan and placement check','每日學習計劃與程度測驗'),'ticket','butter')}<section class="panel">${S.joined?M.report():`<h2>${T('Create your personal pass','製作個人通行證')}</h2><p>${T('Choose your study time and interests, then take a 20–36 question placement check.','選好學習時間和興趣，再回答 20 至 36 道程度測驗題。')}</p>`}
    <div class="actions">${S.joined?btn('retake','',T('Retake placement test','重新測驗'),'btn outline','ticket')+btn('go','cottage',T('Edit goals','編輯目標'),'btn outline'):btn('go','welcome',T('Set up my pass','設定通行證'),'btn primary','ticket')}</div></section>
    <section class="panel"><h2>${T('Today’s route','今天的學習路線')}</h2>${M.revisionSummary(true)}${M.planView()}<div class="actions">${btn('go','trail',T('All chapters','全部章節'),'btn outline','train')}${btn('go','workshop',T('Practice desk','練習桌'),'btn outline','cards')}${M.libraryLink()}${M.questLink()}</div></section></main>`);
})();
