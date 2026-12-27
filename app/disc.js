(()=>{
  'use strict';
  const M=ML,{S,T,icon,btn,sound}=M;
  const labels=()=>({
    music:T('Background music','背景音樂'),effects:T('Interface sounds','介面音效'),characters:T('Character sounds','角色音效'),
    mascot:T('Mascot speech','角色語音'),voice:T('Korean pronunciation','韓語發音'),ambient:T('Environmental sounds','環境音效')
  });
  const modes=()=>({auto:T('Local time','當地時間'),season:T('Seasonal','季節限定'),manual:T('Manual','手動選曲')});
  const title=()=>T('Sound & music','聲音與音樂');
  const paths={
    collapse:'<path d="M5 12h14" stroke-width="2.6"/>',
    shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2.2 0 3.4-1.4 4.6-3.1m4.8-6C15.5 7 16.8 6 18 6h3m-3-3 3 3-3 3" stroke-width="2.2"/>',
    repeat:'<path d="m14 2 4 4-4 4M3 12v-2a4 4 0 0 1 4-4h11M10 22l-4-4 4-4m11-2v2a4 4 0 0 1-4 4H6" stroke-width="2.1"/>',
    once:'<path d="m15 1 3 3-3 3M3 11V8a4 4 0 0 1 4-4h11M9 23l-3-3 3-3m12-4v3a4 4 0 0 1-4 4H6m5-11 2-1v8" stroke-width="2.1"/>',
    list:'<path d="M3 5h14M3 10h9M3 15h6m6 3V9l6-1v3l-6 1" stroke-width="2.2"/><ellipse cx="12" cy="18" rx="3" ry="2.5" fill="currentColor"/>',
    close:'<path d="m6 6 12 12M6 18 18 6" stroke-width="2.4"/>',
    play:'<path d="M7 4.8q0-1.3 1.4-.5l11.4 7q1 .7 0 1.4l-11.4 7Q7 20.5 7 19.2Z" fill="currentColor"/>',
    pause:'<rect x="5" y="4" width="5" height="16" rx="2" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="2" fill="currentColor"/>',
    next:'<path d="M5 5.5Q5 4 6.4 5L16 12l-9.6 7Q5 20 5 18.5Z" fill="currentColor"/><path d="M18.5 5v14" stroke-width="3"/>',
    prev:'<path d="M19 5.5q0-1.5-1.4-.5L8 12l9.6 7q1.4 1 1.4-.5Z" fill="currentColor"/><path d="M5.5 5v14" stroke-width="3"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 9q3 3 0 6m3-9q5 6 0 12"/>',
    silent:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    settings:'<path d="M3 7h18M3 17h18"/><circle cx="8" cy="7" r="3" fill="#fff"/><circle cx="16" cy="17" r="3" fill="#fff"/>'
  };
  const symbol=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${paths[k]}</svg>`;
  const control=(act,label,sym,cls='')=>`<button class="disc-key ${cls}" type="button" data-act="${act}" aria-label="${label}" title="${label}">${symbol(sym)}</button>`;
  const slot=(act,label,cls,inside)=>`<button type="button" class="${cls}" data-act="${act}" aria-label="${label}" title="${label}">${inside}</button>`;
  M.muteButton=()=>control('master-mute',T('Mute all sounds','全部靜音'),'sound','master-key');
  // Tiny printing on the reflective disc. The centre spindle stays still.
  function disc(){
    const stars=[[29,25,1.2],[75,62,.7],[29,77,.65],[66,19,.55],[78,37,.48],[15,54,.43]];
    return `<span class="cd-rim"><span class="cd-vinyl"><svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".85"/>
      <circle cx="50" cy="50" r="39" stroke="#78a2c4" stroke-width=".8" stroke-dasharray="1 3" fill="none"/>
      <path d="M22 60q-4-8 4-9 3-13 14-8 7-1 10 7 10-1 8 9l-3 3H26Z" fill="#fffefa" stroke="#b2cddd" stroke-width="1.2" transform="translate(0,4)"/>
      <path d="M51 32q-1-6 6-7 4-11 14-4 5-1 6 5 9 1 6 7H54Z" fill="#fffefa" stroke="#b2cddd"/>
      ${stars.map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-9 3-3 10-2 5 3 6 10 0 7-6 10-5 3-10-2-3-3Z" stroke="#ce915f" stroke-width="1.5" stroke-linejoin="round" fill="#ffe491"/>`).join('')}
      <path d="M59 79C38 65 59 62 59 70 63 61 79 67 59 79Z" fill="#ffa9b1" stroke="#c98587"/>
      <circle cx="50" cy="50" r="16" fill="#fff0ce" stroke="#d3a688" stroke-width="1.6"/>
      <circle cx="50" cy="50" r="10.5" fill="#fffff9" stroke="#deb585" stroke-width="1.1"/>
    </svg></span><i></i></span>`
  }
  const slider=key=>`<input type="range" data-gain="${key}" aria-label="${labels()[key]}" min="0" max="100" value="${S.audio[key]}">`;
  M.deck=()=>`<section class="pocket-deck" aria-label="${T('Park music player','樂園音樂播放器')}">
    <span class="cd-notes" aria-hidden="true"><i>♪</i><i>♫</i></span><span class="dj" aria-hidden="true"></span>
    ${slot('audio-panel',title(),'disc-door',disc())}
    <div class="cd-console">
      ${slot('radio-library',T('Choose music','選擇音樂'),'cd-display','<span class="cd-status"></span><b lang="ja"></b>')}
      <div class="cd-buttons">${control('prev-track',T('Previous track','上一首'),'prev')}
        ${control('music',T('Play music','播放音樂'),'play','play-key')}
        ${control('next-track',T('Next track','下一首'),'next')}
        ${M.muteButton()}${slider('music')}${control('audio-panel',title(),'settings','mix-key')}
      </div>
    </div></section>`;
  M.audioShortcut=()=>`<div class="audio-shortcut">${btn('audio-panel','settings',title(),'text-btn','music')}${M.muteButton()}</div>`;
  function toggle(k,label){return `<label>${label}<input role="switch" type="checkbox" data-mix="${k}" ${S.audio[k]?'checked':''}></label>`}
  function select(k,label,options,v){
    return `<label class="audio-select"><b>${label}</b><select data-mix="${k}">${Object.entries(options).map(([key,name])=>`<option value="${key}" ${key===v?'selected':''}>${M.h(name)}</option>`).join('')}</select></label>`
  }
  const translated=([en,zh])=>T(en,zh);
  const sceneName=id=>translated(M.landscapes[id]);
  const albums=()=>Object.fromEntries(Object.entries(M.albums).map(([k,[name,en,zh]])=>[k,T(en,zh)+' · '+name]));
  const playKey=()=>control('music',T('Play music','播放音樂'),'play','play-key');
  const transport=()=>`<div class="radio-keys">
    ${control('radio-shuffle',T('Shuffle','隨機播放'),'shuffle')}
    ${control('prev-track',T('Previous track','上一首'),'prev')}
    ${playKey()}${control('next-track',T('Next track','下一首'),'next')}
    ${control('radio-repeat',T('Repeat','重複播放'),'repeat')}</div>`;
  const volume=()=>`<label class="radio-volume">${symbol('sound')}${slider('music')}<output data-readout="music"></output></label>`;
  const library=()=>T('Music library','音樂庫');
  const repeatLabel=()=>({all:T('Repeat playlist','重複播放清單'),one:T('Repeat one','單曲循環'),off:T('Repeat off','不重複')})[S.audio.repeat];
  const time=id=>{
    const s=Math.round(M.soundBank.frames[id]/M.soundBank.rate);
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
  };
  const listNames=()=>Object.fromEntries(Object.entries(M.playlists).map(([k,list])=>[k,translated(list)]));
  const info=()=>`<span class="radio-song"><small></small><b lang="ja"></b></span>`;
  const minimise=()=>T('Minimise player','縮小播放器');
  const expand=()=>T('Open music player','開啟音樂播放器');
  M.radioLaunch=()=>`<div class="radio-launch">
    <button type="button" data-act="radio-toggle" aria-controls="music-bar" aria-expanded="${S.audio.expanded}" aria-label="${expand()}" title="${expand()}">${disc()}<span>${T('Music','音樂')}</span></button>${playKey()}</div>`;
  M.radioDialogLink=()=>control('radio-library',library(),'list','dialog-music');
  M.musicBar=()=>`<section id="music-bar" class="radio-bar" aria-label="${T('Music player','音樂播放器')}" ${S.audio.expanded?'':'hidden'}>
    <div class="radio-body">
      ${slot('radio-library',library(),'radio-title',disc()+info())}
      ${transport()}${volume()}
      <div class="radio-actions">${control('radio-library',library(),'list')+control('audio-panel',title(),'settings')+control('radio-toggle',minimise(),'collapse')}</div>
    </div></section>`;
  const room=document.body.appendChild(document.createElement('dialog'));
  room.id='radio-room';room.setAttribute('aria-labelledby','radio-title');
  const duckChoices=()=>({soft:T('Very quiet','大幅降低'),light:T('Lower volume','稍微降低'),mute:T('Silent','暫時靜音'),off:T('Keep volume','維持音量')});
  function mixer(){
    const a=S.audio;
    return `<section class="mixer">
      <div class="audio-shortcut"><b>${T('Master mute','全部靜音')}</b>${M.muteButton()}</div>
      <div class="settings-list">${toggle('enabled',labels().music)}${toggle('study',T('Quieter music during study','學習時降低音量'))}</div>
      ${select('duck',T('During speech & pronunciation','韓語及角色說話時'),duckChoices(),a.duck)}
      ${select('micDuck',T('While using the microphone','使用麥克風時'),duckChoices(),a.micDuck)}
      <div class="album-select">
      ${select('mode',T('Music mode','播放方式'),modes(),a.mode)}
      ${select('track',T('Choose track','選擇曲目'),albums(),sound.track())}
      </div>
      <div class="album-note" role="status"></div>
      <div class="mix-bars">${Object.keys(labels()).map(k=>`<label><span>${labels()[k]}</span>${slider(k)}<output data-readout="${k}"></output></label>`).join('')}</div>
      ${btn('voices','',T('Korean voices & speed','韓語聲線與速度'),'btn outline','speaker')}${select('scene',T('Park ambience','樂園環境聲'),Object.fromEntries(Object.keys(M.landscapes).map(k=>[k,sceneName(k)])),a.scene)}
      <p class="ambience-now"></p>
      <div class="sound-tests">${btn('sound-test','friend',T('Hear companion','試聽角色'),'text-btn','heart')}${btn('speak',M.C.lessons[0].lines[0].ko,T('Hear Korean','試聽韓語'),'text-btn','speaker')}</div>
    </section>`
  }
  function playlist(){
    const a=S.audio;
    return `<div class="playlist-tools">${select('playlist',T('Playlist','播放清單'),listNames(),a.playlist)}
      <span class="repeat-note"></span></div>${M.mixControls()}<div class="record-listing"></div>`
  }
  function playlistRows(){
    const box=room.querySelector('.record-listing');if(!box)return;
    const list=sound.order();
    if(box.dataset.order===list.join())return;
    box.dataset.order=list.join();
    box.innerHTML=list.map(id=>{
      const [name,en,zh,ins,insZh]=M.albums[id];
      return `<div class="track-wrap"><button type="button" class="radio-record sleeve-${id}" data-act="radio-play" data-v="${id}">
        <span class="record-art">${icon(({cafe:'cup',study:'book',forest:'leaf',moon:'moon',morning:'sun',afternoon:'wheel',sunset:'castle',night:'star',spring:'flower',summer:'berry',autumn:'leaf',winter:'snow'})[id])}</span>
        <span><b lang="ja">${name}</b><small>${T(en,zh)} · ${T(ins,insZh)}</small></span>
        <span class="record-length">${time(id)}</span></button><button type="button" class="heart-record" data-act="heart-track" data-v="${id}" aria-label="${T('Favourite','收藏')} · ${T(en,zh)}" aria-pressed="${S.plus.music.includes(id)}">${S.plus.music.includes(id)?'♥':'♡'}</button></div>`
    }).join('')
  }
  function openRoom(mix){
    room.innerHTML=`<div class="radio-head"><h2 id="radio-title">${icon('music')}${mix?title():library()}</h2>
      ${control('radio-close',T('Close','關閉'),'close')}</div>
      <div class="radio-now"><div class="now-song">${disc()}${info()}</div>${transport()}${volume()}</div>
      <div class="radio-tabs">${btn('radio-library','',library(),'radio-tab','cards')}
        ${btn('audio-panel','',title(),'radio-tab','settings')}</div>
      ${mix?mixer():playlist()}`;
    room.querySelectorAll('.radio-tab').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(mix))));
    if(!room.open)room.showModal();
    room.scrollTop=0;M.paintSound()
  }
  M.on('radio-toggle',(_,el)=>{
    const bar=document.getElementById('music-bar');if(!bar)return;
    const a=S.audio;
    a.expanded=!a.expanded;bar.hidden=!a.expanded;
    M.save();M.paintSound();M.recheckDock?.();
    if(a.expanded)bar.querySelector('.radio-title').focus({preventScroll:true});
    else if(bar.contains(el))document.querySelector('.radio-launch [data-act="radio-toggle"]')?.focus({preventScroll:true})
  });
  M.on('radio-library',()=>openRoom(false));
  M.on('audio-panel',()=>openRoom(true));
  M.on('radio-play',id=>id===sound.track()&&sound.state.playing?M.actions.music():sound.choose(id));
  M.on('radio-close',()=>room.close());
  room.addEventListener('click',e=>{
    if(e.target.closest('[data-act="voices"]'))room.close();
    if(e.target===room){
      const r=room.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)room.close()
    }
  });
  room.addEventListener('close',()=>{if(!room.open)room.replaceChildren()});
  M.on('sound-test',()=>sound.cue(S.profile.friend));
  const $=s=>document.querySelector(s);
  const all=(s,fn)=>document.querySelectorAll(s).forEach(fn);
  const describe=(el,label,key)=>{
    el.title=label;el.setAttribute('aria-label',label);
    if(el.dataset.symbol!==key){el.innerHTML=symbol(key);el.dataset.symbol=key}
  };
  M.paintSound=()=>{
    const a=S.audio,state=sound.state,key=sound.track(),[name,en,zh,ins,insZh]=M.albums[key];
    const status=state.error?T('Try again','再試一次'):a.muted?T('Muted','已靜音'):!a.enabled?T('Music off','音樂已關閉'):a.paused?T('Paused','暫停'):
      !a.music?'0%':state.ducked?T('Voice','語音'):!state.ready?T('Tap play','按下播放'):state.loading?T('Loading…','載入中…'):modes()[a.mode];
    const repeat=repeatLabel(),list=listNames()[a.playlist];
    const playback=state.playing&&a.music&&!state.error&&!state.loading&&!state.ducked?T('Playing','播放中'):status;
    all('.radio-launch,.radio-body,.radio-now',el=>el.classList.toggle('spinning',state.playing));
    all('.radio-launch [data-act="radio-toggle"]',el=>{
      el.title=(a.expanded?minimise():expand())+' · '+name;
      el.setAttribute('aria-label',el.title);el.setAttribute('aria-expanded',String(a.expanded))
    });
    all('.radio-song',el=>{
      el.querySelector('b').textContent=name;
      el.querySelector('small').textContent=playback+' · '+(a.mode==='manual'?list:modes()[a.mode])
    });
    all('[data-act="radio-shuffle"]',el=>el.setAttribute('aria-pressed',String(a.shuffle)));
    all('[data-act="radio-repeat"]',el=>{
      describe(el,repeat,a.repeat==='one'?'once':'repeat');
      el.setAttribute('aria-pressed',String(a.repeat!=='off'))
    });
    all('.repeat-note',el=>el.textContent=repeat);
    if(room.open){
      playlistRows();
      all('.radio-record',el=>{
        const selected=el.dataset.v===key;
        el.setAttribute('aria-current',String(selected));
        el.classList.toggle('is-playing',selected&&state.playing)
      });
    }
    all('[data-mix]',el=>{
      const k=el.dataset.mix;
      if(el.type==='checkbox')el.checked=a[k];
      else el.value=k==='track'?key:a[k]
    });
    const deck=$('.pocket-deck');
    if(deck){
      deck.classList.toggle('spinning',state.active);
      deck.querySelector('.cd-status').textContent=status+' · '+T(en,zh);
      const display=deck.querySelector('.cd-display');
      display.querySelector('b').textContent=name;
      display.title=display.ariaLabel=T('Choose music','選擇音樂')+' · '+name;
      display.setAttribute('aria-label',display.title);
      if(!state.active||!M.moving())deck.querySelector('.dj').replaceChildren()
    }
    all('[data-act="music"]',el=>{
      const pause=state.playing&&!state.error;
      describe(el,pause?T('Pause music','暫停音樂'):a.muted?T('Unmute and play','取消靜音並播放'):T('Play music','播放音樂'),pause?'pause':'play');
      el.classList.toggle('playing',state.active)
    });
    all('[data-act="master-mute"]',el=>{
      describe(el,a.muted?T('Unmute all sounds','解除全部靜音'):T('Mute all sounds','全部靜音'),a.muted?'silent':'sound');
      el.setAttribute('aria-pressed',String(a.muted))
    });
    all('input[data-gain]',el=>{
      const value=a[el.dataset.gain];
      if(+el.value!==value)el.value=value;
      el.setAttribute('aria-valuetext',value+'%')
    });
    all('[data-readout]',o=>o.textContent=a[o.dataset.readout]+'%');
    const note=$('dialog[open] .album-note');
    if(note){
      const label=a.mode==='auto'?T('Follows your clock','跟隨所在地時間'):a.mode==='season'?T('Follows park events, otherwise local time','跟隨樂園活動，其他時候按當地時間播放'):T('Your selection','手動選曲');
      const length=Math.round(M.soundBank.frames[key]/M.soundBank.rate);
      note.textContent=state.error||(label+' · '+T(ins,insZh)+' · '+Math.floor(length/60)+':'+String(length%60).padStart(2,'0'));
      $('.ambience-now').textContent=(a.scene==='auto'?sceneName(sound.scene())+' · ':'')+T('Ambience plays on the park map. Korean speech takes priority.','環境聲只在樂園地圖播放，韓語語音優先。')
    }
  };
  document.addEventListener('input',e=>{
    const k=e.target.dataset.gain;
    if(!k||!Object.hasOwn(labels(),k))return;
    S.audio[k]=Number(e.target.value);sound.sync()
  });
  document.addEventListener('change',e=>{
    const el=e.target,k=el.dataset.mix;
    if(el.dataset.gain){sound.save();return}
    if(!k)return;
    if(k==='track')return sound.choose(el.value);
    sound.configure(k,el.type==='checkbox'?el.checked:el.value)
  });
  let dj=-1;
  setInterval(()=>{
    const dock=$('.spinning .dj');
    if(!dock||document.hidden||!M.moving())return;
    dj=(dj+1)%M.friends.length;
    dock.innerHTML=M.art(M.friends[dj].id,'happy');
    setTimeout(()=>dock.replaceChildren(),6400)
  },24500)
})();
