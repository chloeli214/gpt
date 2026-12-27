(function(){
  'use strict';
  const M=ML,C=ML_CONTENT,{pair}=C;
  M.seasons={auto:pair('Follow the calendar','跟隨月份'),off:pair('Classic park','原版樂園'),spring:pair('Cherry picnic','櫻花野餐'),summer:pair('Seaside summer','夏日海灘'),autumn:pair('Maple harvest','楓葉豐收祭'),winter:pair('Snow festival','冬日雪祭'),birthday:pair('Birthday party','生日派對')};
  M.favourites=[
    ['snack','Berry shortcake','草莓蛋糕'],['shell','Pearl shell','珍珠貝殼'],['book','Storybook','童話書'],['music','Headphones','耳機'],['pencil','Pencil set','彩色鉛筆'],['ball','Beach ball','沙灘球']
  ].map(([id,en,zh],i)=>({id,en,zh,friend:M.friends[i].id}));
  const dialog=[
    [['오늘도 네 자리 비워 뒀어!','I saved your seat again!','今天也幫你留了位子！'],['딸기 향이 나네. 같이 먹자!','I smell strawberries. Let’s share!','有草莓香！一起吃吧！'],['이제 카페에서 직접 주문해 볼까?','Shall we try ordering at the café now?','現在去咖啡屋試試自己點餐吧？'],['따뜻한 차 한 잔 마시고 다시 해 보자.','Let’s try again after a warm cup of tea.','喝杯熱茶再試試吧。'],['우리만 아는 메뉴를 만들었어. 이름은 뭐가 좋을까?','I made a secret menu just for us. What shall we call it?','我做了我們的秘密菜單。取什麼名字好呢？']],
    [['오늘은 어떤 단어를 모을까?','What words shall we collect today?','今天要收集什麼單字？'],['이 조개껍데기, 내 보물 상자에 넣을래!','This shell is going in my treasure box!','我要把這貝殼放進寶箱裡！'],['단어 하나하나가 다 보물이야.','Every single word is a treasure.','每一個單字都是寶物。'],['잊어도 괜찮아. 다시 만나면 더 반가울 거야.','Forgetting is okay. It’s lovely to meet a word again.','忘了也沒關係。下次遇到這個詞會更開心。'],['네 이름을 닮은 예쁜 돌을 주웠어. 다음에 보여 줄게!','I found a pretty stone that reminds me of your name. I’ll show you next time!','我撿到一顆讓我想起你名字的美麗石頭。下次給你看！']],
    [['나무 그늘에서 책 한 쪽만 읽을까?','Shall we read a page in the shade?','一起在樹蔭下讀一頁吧？'],['벌써 첫 장부터 재미있어!','I’m hooked from the very first page!','第一頁就好有趣！'],['오늘 읽은 문장에 책갈피를 꽂아 두자.','Let’s bookmark a sentence from today.','給今天讀到的句子夾個書籤吧。'],['어려운 문장은 천천히 나눠 읽어 봐.','Try reading a hard sentence in small pieces.','試著把難句分成小段慢慢讀。'],['책 사이에 네 잎 클로버를 넣어 뒀어. 행운을 빌어!','I tucked a four-leaf clover into your book. Good luck!','我在你的書裡放了四葉草。祝你好運！']],
    [['이어폰 한쪽 빌려줄까?','Want to share my earphones?','要分你一邊耳機嗎？'],['딱 내가 좋아하는 소리야. 고마워!','Just the sound I love. Thanks!','就是我最愛的聲音。謝謝！'],['오늘은 리듬을 잘 탔네!','You found a good rhythm today!','今天節奏抓得很好！'],['잘 안 들리면 한 번 더 들어 보자.','If it’s hard to hear, let’s play it again.','聽不清楚就再聽一次吧。'],['병아리랑 네가 좋아할 만한 노래를 골랐어. 같이 듣자!','The chick and I picked a song you might like. Let’s listen together!','小雞和我挑了你可能會喜歡的歌。一起聽吧！']],
    [['오늘의 문장, 준비됐어?','Ready for today’s sentence?','準備好今天的句子了嗎？'],['이 연필로 예쁜 문장을 쓸게!','I’ll write lovely sentences with this pencil!','我要用這支鉛筆寫漂亮的句子！'],['한 걸음 더 나아갔어. 멋진데!','Another step forward. Nice work!','又前進了一步。真棒！'],['실수한 곳에 작은 별을 그려 두자.','Let’s mark tricky spots with little stars.','在出錯的地方畫顆小星星吧。'],['오늘은 모자를 벗고 쉴 거야. 너도 푹 쉬어!','I’m taking my hat off for a rest today. You should rest too!','今天我要脫帽休息。你也好好休息吧！']],
    [['나랑 한 판 할래?','Want to play a round with me?','要跟我玩一局嗎？'],['공이다! 같이 뛰자!','A ball! Let’s run together!','是球！一起跑吧！'],['끝까지 해냈네! 하이파이브!','You finished! High five!','你做到了！擊掌！'],['이번엔 천천히 해 보자. 기다릴게!','Let’s slow down this time. I’ll wait!','這次慢慢來。我等你！'],['산책길에 작은 꽃밭을 찾았어. 다음엔 꼭 같이 가자!','I found a flower patch on my walk. Come with me next time!','散步時發現了小花田。下次一定要一起去！']]
  ];
  M.friends.forEach((f,i)=>{
    f.favourite=M.favourites[i];
    f.lines=dialog[i].map(([ko,en,zh])=>C.line(ko,en,zh));
  });
  M.moments=[
    ['bear','duck','케이크 같이 먹을래?','Want to share a cake?','要一起吃蛋糕嗎？','좋아! 반씩 나누자.','Sure! Let’s split it in half.','好啊！一人一半。'],
    ['cat','deer','무슨 책 읽어?','What are you reading?','你在讀什麼？','고양이가 주인공인 책이야!','A book about a cat!','一本主角是小貓的書！'],
    ['stone','puppy','이 돌 좀 봐.','Look at this stone.','看看這顆石頭。','우와, 공처럼 동그랗다!','Wow, it’s round like a ball!','哇，像球一樣圓！']
  ];
  M.wallpapers={cream:pair('Buttercream stripes','奶油條紋'),rose:pair('Berry blossoms','莓果小花'),sky:pair('Blue gingham','晴空格紋'),mint:pair('Mint leaves','薄荷葉')};
  // Horizontal centre, baseline, width as a percentage of a 900 by 540 room.
  M.furnishings={};
  const things=[
    ['window','Bay window','觀景窗',0,52,43,28],['shelf','Oak bookcase','橡木書櫃',0,14,63,20],
    ['rug','Bloom rug','花朵地毯',0,51,94,41],['bed','Quilted bed','拼布小床',0,20,89,35],
    ['desk','Writing desk','書桌',0,77,63,26],['plant','Little plant','小盆栽',0,31,60,10],
    ['loveseat','Berry loveseat','草莓雙人椅',36,80,91,31],['sofa','Cloud sofa','雲朵沙發',32,80,91,31],['lamp','Reading lamp','閱讀立燈',18,93,69,11],
    ['plushie','Teddy plush','抱抱玩偶',12,71,98,10],
    ['bunting','Festival bunting','節慶彩旗',24,25,18,43],['flowers','Window garden','窗邊花園',36,52,48,21,'garden'],['lanterns','Star lanterns','星星燈籠',50,79,25,10,'lantern']
  ];
  for(const [id,en,zh,price,x,y,width,file] of things){
    const o={id,en,zh,price,x,y,width,file:file||id,type:'decor',tint:'mint'};
    M.furnishings[id]=o;
    if(price&&!M.items.some(item=>item.id===id))M.items.push(o)
  }
  for(const [i,id] of ['spring','summer','autumn','winter','birthday'].entries()){
    const key='event-'+id;
    const o={...M.seasons[id],id:key,type:'decor',file:'../events/'+id,price:24,x:38,y:99,width:21,tint:'peach'};
    M.furnishings[key]=o;M.items.push(o)
  }
  for(const f of M.friends)M.furnishings['card-'+f.id]={id:'card-'+f.id,en:f.en+' card',zh:f.zh+'小卡',x:32,y:33,width:9,friend:f.id};
  const keep=(v,a,defaultKey)=>a.includes(v)?v:defaultKey;
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v));
  const number=(value,max=999999)=>Number.isFinite(+value)?Math.min(max,Math.max(0,Math.round(+value))):0;
  const subset=(a,b)=>Array.isArray(a)?b.filter(k=>a.includes(k)):[];
  M.cleanWorld=(raw={},s={})=>{
    raw=raw||{};
    const validOutfits=M.items.filter(i=>i.type==='outfit'&&s.owned?.includes(i.id)).map(i=>i.id);
    const photos=['idle','jump','celebrate','happy','wave','eat','read','think','sleep','blink','confused','encourage','walk',...validOutfits];
    const world={season:keep(raw.season,Object.keys(M.seasons),'auto'),birthday:'',party:number(raw.party,9999),wall:keep(raw.wall,Object.keys(M.wallpapers),'cream'),
      placed:{},friends:{},badges:subset(raw.badges,M.friends.map(f=>f.id)),stickers:subset(raw.stickers,M.favourites.map(v=>v.id)),claims:[],recalls:{}};
    if(typeof raw.birthday==='string'&&/^\d\d-\d\d$/.test(raw.birthday)&&validDate('2000-'+raw.birthday)&&new Date('2000-'+raw.birthday+'T12:00Z').toISOString().slice(5,10)===raw.birthday)world.birthday=raw.birthday;
    for(const f of M.friends){
      const v=raw.friends?.[f.id],last={};
      for(const a of ['pet','feed','gift','dance'])if(validDate(v?.last?.[a]))last[a]=v.last[a];
      const album=(Array.isArray(v?.album)?v.album:[]).filter(x=>photos.includes(x?.pose)&&validDate(x.day)).map(x=>({pose:x.pose,day:x.day,other:keep(x.other,M.friends.map(v=>v.id),''),frame:keep(x.frame,Object.keys(M.seasons),'classic')}));
      world.friends[f.id]={fp:number(v?.fp),last,album,outfit:keep(v?.outfit,validOutfits,!v&&s.profile?.friend===f.id?s.profile.outfit||'':''),post:!!v?.post}
    }
    for(const [id,item] of Object.entries(M.furnishings)){
      if(item.friend?!world.friends[item.friend].album.length:item.price&&!s.owned?.includes(id))continue;
      const a=raw.placed?.[id];
      const photo=item.friend?world.friends[item.friend].album.find(p=>p.pose===a?.photo?.pose&&p.day===a?.photo?.day&&p.frame===a?.photo?.frame&&p.other===a?.photo?.other):null;
      world.placed[id]={photo,x:a?number(a.x,100):item.x,y:a?number(a.y,100):item.y,show:a?a.show===true:!item.price&&!item.friend||s.profile?.decor===id}
    }
    world.claims=(Array.isArray(raw.claims)?raw.claims:[]).filter(k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d-[a-z]+$/.test(k));
    for(const word of C.words)if(validDate(raw.recalls?.[word.card]))world.recalls[word.card]=raw.recalls[word.card];
    return world
  }
})();
