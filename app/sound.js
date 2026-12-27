// A single user-activated graph owns the two loop buses and the short cue sprite.
(()=>{
  'use strict';
  const M=ML,{S,T,soundBank:bank}=M;
  let ctx,decoder,bus,unlocked=false,speaking=false,mic=false,hidden=false;
  let error='',activeCue=null,serial=0,queue=[],draining=false;
  const tracks=Object.keys(M.albums);
  const p=()=>S.audio;
  const level=k=>p()[k]/100;
  // A second visible window must not start a second copy of the soundtrack.
  let focusChannel,otherTab=false;
  try{
    focusChannel=new BroadcastChannel('mallang.audio.focus');
    focusChannel.onmessage=()=>{
      otherTab=true;unlocked=false;
      if(speaking)M.stopAudio();
      if(mic)M.stopMic();
      sync()
    }
  }catch{}
  const inactive=()=>document.hidden||hidden||otherTab||p().muted;
  const hourTrack=(hour=new Date().getHours())=>hour<6||hour>=20?'night':hour<12?'morning':hour<17?'afternoon':'sunset';
  function track(){
    const a=p(),season=M.season();
    if(a.mode==='manual')return a.track;
    return a.mode==='season'&&Object.hasOwn(M.albums,season)?season:hourTrack()
  }
  function scene(){
    const chosen=p().scene;
    if(chosen!=='auto')return chosen;
    const time=hourTrack(),season=M.season();
    if(time==='night')return 'crickets';
    if(time==='morning')return 'birds';
    if(season==='winter')return 'sleigh';
    if(season==='autumn')return 'leaves';
    if(time==='sunset')return 'wind';
    return season==='summer'?'cicadas':season==='spring'?'fountain':'bells'
  }
  const learning=new Set(['lesson','welcome','arcade','cards','lexicon','review','reading','reading-work','revision','chat','guided','match','quiz','post','notebook','checkpoint','studio','sound','grammar','workshop','real','trail','levels']);
  function where(){
    const [route,id]=M.current.split('/');
    const studying=learning.has(route)||route==='place'&&['post','train','academy','garden','castle','theatre','arcade','cafe'].includes(id);
    return p().study&&studying ? .42 : 1
  }
  function voiceFactor(){
    if(!speaking&&!mic)return 1;
    const mode=mic?p().micDuck:p().duck;
    return mode==='off'?1:mode==='mute'?0:mode==='light' ? .4 : mic ? .05 : .14
  }
  function order(){
    const a=p(),list=M.playlists[a.playlist][2];
    if(!a.shuffle)return list;
    if(!a.order.length)a.order=[a.track,...M.shuffle(list.filter(k=>k!==a.track))];
    return a.order
  }
  function skip(step,automatic=false){
    const a=p(),list=order(),i=list.indexOf(track());
    if(automatic&&i===list.length-1&&a.repeat==='off'){
      a.paused=true;save();return
    }
    a.track=list[(i+step+list.length)%list.length];
    a.mode='manual';
    if(automatic&&a.shuffle&&i===list.length-1){
      a.order=[a.track,...M.shuffle(list.filter(k=>k!==a.track))]
    }
    save()
  }
  function configure(k,value){
    const a=p();
    if(k==='mode'){
      a.track=track();a.mode=value;
      if(value!=='manual')Object.assign(a,{playlist:'all',order:[],shuffle:false,repeat:'one'})
    }else if(k==='playlist'){
      if(!Object.hasOwn(M.playlists,value))return;
      const list=M.playlists[value][2],current=track();
      Object.assign(a,{playlist:value,mode:'manual',track:list.includes(current)?current:list[0],order:[],repeat:'all'})
    }else if(k==='shuffle'||k==='repeat'){
      a.track=track();a.mode='manual';
      if(k==='shuffle'){a.order=[];if(value&&a.repeat==='one')a.repeat='all'}
      a[k]=value
    }else if(['scene','duck','micDuck','study','enabled'].includes(k)){
      a[k]=value;
      if(k==='enabled'&&value)a.paused=false
    }else return;
    order();save()
  }
  function ramp(node,value,seconds){
    const g=node.gain,now=ctx.currentTime;
    if(node.target===value&&node.time<=seconds)return;
    g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);
    g.linearRampToValueAtTime(value,now+seconds);
    node.target=value;node.time=seconds
  }
  function gain(dest,value=0){const node=ctx.createGain();node.gain.value=value;node.connect(dest);return node}
  const local=new Map();
  M.localTrack=(name,base64)=>local.get(name)?.(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer);
  // The downloadable file edition keeps the same encoded bytes in lazy script wrappers.
  async function read(file){
    if(location.protocol==='file:')return new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src='../file-audio/'+file+'.js';
      local.set(file,resolve);
      s.onload=s.onerror=()=>{local.delete(file);s.remove();reject(Error('Unavailable local track'))};
      document.head.append(s)
    });
    const r=await fetch('./assets/sound/'+file);
    if(!r.ok)throw Error('Audio '+r.status);
    return r.arrayBuffer()
  }
  // Both ends have 250 ms of the neighbouring cycle. Keep exactly the authored
  // frame count and blend the first 55 ms with the matching part of the tail.
  function splice(data,id){
    const length=Math.round(bank.frames[id]*data.sampleRate/bank.rate);
    const pad=Math.round(data.sampleRate*.25), blend=Math.round(data.sampleRate*.055);
    if(data.length<length+pad+blend)throw Error('Incomplete loop');
    const out=ctx.createBuffer(1,length,data.sampleRate),wave=out.getChannelData(0),src=data.getChannelData(0);
    wave.set(src.subarray(pad,pad+length));
    for(let i=0;i<blend;i++){
      const t=(1-Math.cos(i/blend*Math.PI))*.5;
      wave[i]=wave[i]*t+src[pad+length+i]*(1-t)
    }
    return out
  }
  // Keep at most one upcoming track decoded. Preparing it never starts a source.
  const waiting=new Map();
  let prepared=null,preparing='';
  function prepareNext(){
    const item=music.live;
    if(!item||item.source.loop||inactive()||!running())return;
    const n=item.source.buffer.duration,remaining=n-(ctx.currentTime-item.start)%n;
    if(remaining>10)return;
    const list=order(),i=list.indexOf(item.id);
    if(i<0||i===list.length-1&&p().repeat==='off')return;
    const id=list[(i+1)%list.length];
    if(prepared?.id===id||preparing===id)return;
    preparing=id;
    load(id).then(buffer=>{
      if(music.live===item&&preparing===id)prepared={id,buffer}
    }).catch(()=>{}).finally(()=>{if(preparing===id)preparing=''})
  }
  function setEnding(item){
    const {gain:g}=item.fader,now=ctx.currentTime,n=item.source.buffer.duration;
    if(item.fadeAt){
      g.cancelScheduledValues(item.fadeAt);
      if(item.fadeAt<now)g.linearRampToValueAtTime(1,now+.12);
      item.fadeAt=0
    }
    if(item.source.loop)return;
    const remaining=n-(Math.max(0,now-item.start)%n);
    const end=Math.max(item.start,now)+remaining;
    item.fadeAt=Math.max(now,end-.38);
    g.setValueAtTime(1,item.fadeAt);g.linearRampToValueAtTime(0,end)
  }
  let sprite;
  function load(id){
    if(id==='cues'&&sprite)return Promise.resolve(sprite);
    if(prepared?.id===id){const next=prepared;prepared=null;return Promise.resolve(next.buffer)}
    if(waiting.has(id))return waiting.get(id);
    const promise=read(id==='cues'?'cues.wav':id+'.m4a').then(bytes=>decoder.decodeAudioData(bytes))
      .then(buf=>id==='cues'?(sprite=buf):splice(buf,id)).finally(()=>waiting.delete(id));
    waiting.set(id,promise);return promise
  }
  function retire(node,seconds,when=ctx.currentTime+seconds){
    if(!node)return;
    if(seconds>0)ramp(node.fader,0,seconds);
    else node.fader.disconnect();
    node.source.stop(when);
  }
  class Loop {
    constructor(key){this.key=key;this.request=0;this.saved=0;this.want=''}
    async select(id){
      const score=this.key==='music',loop=!score||p().repeat==='one';
      if(this.want===id){
        if(this.live&&this.live.source.loop!==loop){this.live.source.loop=loop;setEnding(this.live)}
        return
      }
      this.want=id;
      const ticket=++this.request;
      if(!id){
        if(this.tail){retire(this.tail,0);this.tail=null}
        if(this.live){
          this.previous=this.live.id;
          this.saved=Math.max(0,ctx.currentTime-this.live.start)%this.live.source.buffer.duration;
          this.lastBuffer=this.live.source.buffer;
          this.tail=this.live;this.live=null;
          retire(this.tail,document.hidden ? .04 : .46)
        }
        return
      }
      if(this.live?.id===id){this.live.source.loop=loop;setEnding(this.live);return}

      try{
        const buffer=this.previous===id&&this.lastBuffer?this.lastBuffer:await load(id);
        if(ticket!==this.request||inactive())return;
        const source=ctx.createBufferSource(),fader=gain(bus[this.key]);
        source.buffer=buffer;source.loop=!score||p().repeat==='one';source.connect(fader);
        const offset=this.previous===id&&!this.live?this.saved:0;
        // A manual change fades the old source to zero before the new one begins.
        // Navigation never requests a new source for the same piece.
        const delay=this.live?(score ? .19 : .55):0,when=ctx.currentTime+delay;
        const next={id,source,fader,start:when-offset};
        source.onended=()=>{
          source.disconnect();fader.disconnect();
          if(this.tail===next)this.tail=null;
          if(this.live!==next)return;
          this.live=null;
          if(!score||this.want!==id)return;
          this.want='';this.previous='';this.saved=0;
          if(!inactive()&&p().enabled&&!p().paused){
            if(p().repeat==='one')sync();
            else skip(1,true)
          }
        };
        if(this.tail)retire(this.tail,0);
        this.lastBuffer=null;this.previous='';
        this.tail=this.live;retire(this.tail,delay,when);
        this.live=next;source.start(when,offset);
        fader.gain.setValueAtTime(0,when);
        fader.gain.linearRampToValueAtTime(1,when+(score ? .24 : .6));
        if(score){M.played(id);setEnding(next)}
        if(score&&p().track!==id){p().track=id;M.save()}
        error=''
      }catch{
        if(ticket!==this.request)return;
        this.want='';retire(this.live,.28);this.live=null;
        error=T('Track unavailable. Check your offline pack or tap play to retry.','無法播放。請檢查離線教材或按播放重試。');
        M.toast(error)
      }finally{paint()}
    }
  }
  const music=new Loop('music'),nature=new Loop('ambient');
  setInterval(prepareNext,3000);
  const paint=()=>M.paintSound?.();
  const running=()=>ctx?.state==='running';
  function sync(){
    if(bus){
      const a=p(),silent=inactive()||speaking||mic,area=where();
      const bg=a.enabled&&!a.paused&&!inactive();
      const ambience=M.current==='park'&&a.ambient&&!inactive()&&scene()!=='off';
      const fade=silent ? .055 : .42;
      ramp(bus.music,bg?level('music')*area*voiceFactor():0,fade);
      ramp(bus.ambient,ambience&&!silent?level('ambient')*.76:0,fade);
      ramp(bus.effects,silent?0:level('effects'),.034);
      ramp(bus.characters,silent?0:level('characters'),.034);
      if(running()||!bg)music.select(bg?track():'');
      if(running()||!ambience)nature.select(ambience?scene():'');
      if(silent)clearCues()
    }
    M.updateVoice?.();
    paint()
  }
  function activate(){
    if(p().muted||document.hidden)return;
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        ctx=M.entryContext||new Audio();delete M.entryContext;
        // Decoding at the source rate halves the decoded footprint on 48 kHz devices.
        try{decoder=new OfflineAudioContext(1,1,bank.rate)}catch{decoder=ctx}
        bus=Object.fromEntries(['music','ambient','effects','characters'].map(k=>[k,gain(ctx.destination)]));
        ctx.onstatechange=sync;
        if(p().effects||p().characters)load('cues').catch(()=>{});
      }
      if(!running()){
        ctx.resume().then(sync).catch(()=>{paint()});
        const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
        silent.connect(ctx.destination);silent.start();
      }
      if(!unlocked||otherTab)focusChannel?.postMessage('playing');
      otherTab=false;unlocked=true;sync()
    }catch{error=T('Audio unavailable in this browser.','此瀏覽器無法啟用聲音。');paint()}
  }
  function clearCues(){
    serial++;queue=[];draining=false;
    if(activeCue){const current=activeCue;activeCue=null;current.onended=null;current.stop();current.disconnect()}
  }
  async function drain(){
    if(draining||!queue.length)return;
    draining=true;const token=serial;
    try{
      const buffer=await load('cues');
      if(token!==serial)return;
      const id=queue.shift(),[start,length]=bank.cues[id];
      const channel=M.friends.some(f=>f.id===id)?'characters':'effects';
      const node=activeCue=ctx.createBufferSource();
      node.buffer=buffer;node.connect(bus[channel]);
      node.onended=()=>{node.disconnect();if(token===serial){activeCue=null;draining=false;drain()}};
      node.start(0,start/bank.rate,length/bank.rate)
    }catch{if(token===serial)clearCues()}
  }
  function cue(id){
    if(!ctx||inactive()||speaking||mic||!bank.cues[id])return;
    const character=M.friends.some(f=>f.id===id);
    if(!p()[character?'characters':'effects'])return;
    if(id==='click'&&draining)return;
    if(!character&&!['lesson','badge','friendship','coins'].includes(id))clearCues();
    if(queue.length<5&&!queue.includes(id)){queue.push(id);drain()}
  }
  function click(action,value){
    if(action.startsWith('radio-')||['music','master-mute','sound-test','prev-track','next-track','chat-voice','speak','normal','rate','play-all','stop-audio','microphone','shadow','minimal',
      'answer','submit-order','run-grade','chat-reply','pair','open-pack','exercise-answer','media-select','minimal-answer','quest-claim','birthday-gift'].includes(action))return;
    if(action==='go'){
      if(value.startsWith('friend/'))return cue(value.split('/')[1]);
      if(value.startsWith('place/'))return cue('enter');
      if(/^(reading|lesson|lexicon|grammar|trail|notebook|post)/.test(value))return cue('book')
    }
    if(['letter','bonus-letter'].includes(action)||action==='social'&&['letter','secret'].includes(value))return cue('letter');
    if(action==='social'&&value==='read'||action==='start-together')return cue('book');
    if(['social','pose','give','wear'].includes(action))return cue(M.current.split('/')[1]||S.profile.friend);
    if(['talk-to','talk-more','wizard-friend','choose-friend'].includes(action))return cue(value);
    if(['read-day','flip','month','mark','word','post-tab','study-again','reveal-line','run-next','next-question'].includes(action))return cue('page');
    cue('click')
  }
  const playing=()=>!!(running()&&music.want&&!inactive()&&p().enabled&&!p().paused);
  const audible=()=>!!(playing()&&music.live&&p().music&&voiceFactor());
  function save(){
    if(speaking&&(inactive()||!p()[M.voiceBus||'voice']))M.stopAudio();
    M.save();
    if((otherTab||!running())&&!p().muted&&navigator.userActivation?.isActive)activate();
    sync()
  }
  function play(){
    error='';Object.assign(p(),{paused:false,enabled:true,muted:false});
    if(!p().music)p().music=20;
    activate();save()
  }
  function choose(id){
    if(!tracks.includes(id))return;
    const a=p();
    if(!M.playlists[a.playlist][2].includes(id)){a.playlist='all';a.order=[]}
    Object.assign(a,{mode:'manual',track:id});
    order();if(a.muted)save();else play()
  }
  M.on('master-mute',()=>{p().muted=!p().muted;if(!p().muted)activate();save()});
  M.on('music',()=>{
    if(playing()&&!error){p().paused=true;save()}
    else play()
  });
  M.on('prev-track',()=>skip(-1));
  M.on('next-track',()=>skip(1));
  M.on('radio-shuffle',()=>configure('shuffle',!p().shuffle));
  M.on('radio-repeat',()=>configure('repeat',({off:'all',all:'one',one:'off'})[p().repeat]));
  M.sound={sync,click,cue,track,scene,choose,where,save,hourTrack,audible,order,configure,
    connectVoice(media){
      if(!ctx||location.protocol==='file:')return null;
      const volume=gain(ctx.destination,level('voice'));
      ctx.createMediaElementSource(media).connect(volume);
      return volume
    },
    userGesture:activate,answer:ok=>cue(ok?'correct':'incorrect'),
    speak(v){speaking=v;sync()},listen(v){mic=v;sync()},
    get state(){return {active:audible(),playing:playing(),ducked:voiceFactor()<1,ready:running()&&!otherTab,error,speaking,mic,loading:!!music.want&&music.want!==music.live?.id,
      track:music.live?.id,ambient:nature.live?.id,transition:!!music.tail}}
  };
  function gesture(e){
    if(M.loadFailed)return;
    if(!e.isTrusted||e.target.closest?.('[data-act="master-mute"],[data-act="music"],[data-act="radio-play"]'))return;
    if(otherTab||!unlocked||!running())activate()
  }
  document.addEventListener('click',gesture,true);
  document.addEventListener('keydown',gesture,true);
  document.addEventListener('pointerup',gesture,true);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{hidden=true;sync()});
  window.addEventListener('pageshow',()=>{hidden=false;sync()});
  window.addEventListener('online',sync);
  // Re-evaluate local time on the minute, including daylight-saving changes.
  function tick(){if(!document.hidden&&M.current)sync();setTimeout(tick,60025-Date.now()%60000)}
  setTimeout(tick,60025-Date.now()%60000);
})();
