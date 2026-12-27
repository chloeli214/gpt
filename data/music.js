(()=>{
  const M=ML;
  M.albums={
    cafe:['いちごミルク喫茶','Strawberry café','草莓牛奶咖啡館','Soft keys & guitar','柔和琴聲與吉他'],
    study:['ノートのすみの雲','Clouds in the margins','筆記本邊的小雲朵','Felt piano & celesta','柔音鋼琴與鋼片琴'],
    forest:['木もれ日の散歩道','Sunlit woodland walk','樹影小徑','Flute, guitar & soft keys','長笛、吉他與柔和琴聲'],
    moon:['月うさぎの夢','Moon rabbit’s dream','月兔的夢','Music box & felt piano','音樂盒與柔音鋼琴'],
    morning:['おはよう遊園地','Morning','早晨','Piano, ukulele & bells','鋼琴、烏克麗麗與鈴鐺'],
    afternoon:['ふわふわパレード','Afternoon','午後','Xylophone, strings & accordion','木琴、撥弦與手風琴'],
    sunset:['夕焼けのメリーゴーランド','Sunset','黃昏','Acoustic guitar & soft piano','木吉他與柔和鋼琴'],
    night:['おやすみ星空','Night','夜晚','Music box, celesta & piano','音樂盒、鋼片琴與鋼琴'],
    spring:['桜色の手紙','Spring','春天','Flute, piano & music box','長笛、鋼琴與音樂盒'],
    summer:['ラムネの波','Summer','夏天','Wooden keys, flute & ukulele','木琴、長笛與烏克麗麗'],
    autumn:['どんぐりの小道','Autumn','秋天','Accordion, flute & guitar','手風琴、長笛與吉他'],
    winter:['雪降るクリスマス','Christmas','聖誕節','Celesta, strings & bells','鋼片琴、撥弦與鈴鐺']
  };
  M.playlists={
    all:['All music','所有音樂',Object.keys(M.albums)],
    cafe:['Japanese café','日式咖啡館',['cafe','morning','sunset','autumn']],
    park:['Amusement park','遊樂園巡遊',['afternoon','spring','summer','winter','morning']],
    piano:['Piano & music box','鋼琴與音樂盒',['moon','spring','night','study','winter']],
    study:['Relaxing study','專心自習',['study','sunset','forest','moon','night']],
    seasonal:['Four seasons','四季',['spring','summer','autumn','winter']],
    christmas:['Christmas lights','聖誕燈飾',['winter','moon','night']],
    rain:['Rainy-day piano','雨天鋼琴',['study','moon','night','forest']],
    box:['Music box','音樂盒',['moon','night','spring']],
    happy:['Sunny days','晴天好心情',['summer','cafe','afternoon','morning']],
    night:['Calm nights','靜謐夜晚',['night','moon','study','sunset']],
    nature:['Peaceful nature','森林微風',['forest','autumn','spring','summer']]
  };
  M.landscapes={
    off:['Off','關閉'],auto:['Follow park time & events','跟隨時間和樂園活動'],
    birds:['Morning birds','清晨鳥鳴'],wind:['Soft wind','微風'],leaves:['Rustling leaves','樹葉沙沙聲'],
    bells:['Distant park bells','遠處鐘聲'],fountain:['Fountain','噴泉'],cicadas:['Summer cicadas','夏日蟬鳴'],
    crickets:['Night crickets','夜晚蟲鳴'],rain:['Gentle rain','細雨'],sleigh:['Christmas bells','聖誕鈴聲']
  };
  M.cleanAudio=(raw,lists={})=>{
    const available={...M.playlists,...lists};
    const prefs={entryMusic:true,muted:false,enabled:true,paused:false,study:false,mode:'manual',track:'cafe',scene:'off',
      playlist:'all',shuffle:false,repeat:'all',duck:'soft',micDuck:'soft',order:[],expanded:false,
      music:20,effects:31,characters:35,mascot:85,voice:100,ambient:12};
    for(const key of Object.keys(prefs)){
      const v=raw?.[key];
      if(typeof prefs[key]==='boolean'&&typeof v==='boolean')prefs[key]=v;
      if(typeof prefs[key]==='number'&&Number.isFinite(v))prefs[key]=Math.round(Math.min(100,Math.max(0,v)));
    }
    if(['auto','season','manual'].includes(raw?.mode))prefs.mode=raw.mode;
    if(typeof raw?.track==='string'&&Object.hasOwn(M.albums,raw.track))prefs.track=raw.track;
    if(typeof raw?.scene==='string'&&Object.hasOwn(M.landscapes,raw.scene))prefs.scene=raw.scene;
    if(typeof raw?.playlist==='string'&&Object.hasOwn(available,raw.playlist)&&(!/^(liked|mix-)/.test(raw.playlist)||Object.hasOwn(lists,raw.playlist)))prefs.playlist=raw.playlist;
    if(['one','all','off'].includes(raw?.repeat))prefs.repeat=raw.repeat;
    for(const key of ['duck','micDuck'])if(['off','soft','mute','light'].includes(raw?.[key]))prefs[key]=raw[key];
    // Existing clock and seasonal players keep looping the chosen score.
    if(prefs.mode!=='manual')Object.assign(prefs,{playlist:'all',shuffle:false,repeat:'one'});
    const tracks=available[prefs.playlist][2];
    if(!tracks.includes(prefs.track))prefs.track=tracks[0];
    if(prefs.shuffle&&Array.isArray(raw?.order)&&raw.order.length===tracks.length&&
       new Set(raw.order).size===tracks.length&&raw.order.every(k=>tracks.includes(k)))prefs.order=raw.order.slice();
    return prefs
  };
})();
