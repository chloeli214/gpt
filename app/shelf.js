(()=>{
 const M=ML;
 M.groups={
  daily:['Daily Life in Korea','韓國日常生活','store cafe metro looks','cafe'],
  uni:['University and Exchange Life','大學與交換生活','campus dorm','castle'],
  social:['Social Life and Friendships','社交與友誼','hello plans','garden'],
  digital:['Digital Communication','數位溝通','photo','post'],
  pop:['K-pop and Entertainment','韓流與娛樂','show live fans','theatre'],
  youth:['Korean Youth Culture','韓國青年文化','culture forum','arcade'],
  work:['Workplace and Professional Life','職場與專業生活','mail shift','academy'],
  base:['Korean Language Foundation','韓語基礎','letters sounds essay','train']
 };
 M.groupOf=ch=>Object.keys(M.groups).find(k=>M.groups[k][2].split(' ').includes(ch))||'base';
 M.band=n=>Math.min(5,Math.max(1,Number(n)||1));
 M.shortTerm=v=>typeof v==='string'&&/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(v)&&v.length<=180;
 const string=(v,n=600)=>typeof v==='string'?v.slice(0,n):'';
 const arr=a=>Array.isArray(a)?a:[];
 const date=x=>/^\d{4}-\d\d-\d\d$/.test(string(x))?x:'';
 M.safeCard=x=>{
  if(!M.shortTerm(x?.ko))return null;
  const c={group:Object.hasOwn(M.groups,x.group)?x.group:'base',level:M.band(parseInt(x.level)),example:{},note:{}};
  for(const k of ['ko','zh','en','pron','lemma','pos','register','similar','grammar','mistake','nuance','origin'])c[k]=string(x[k]);
  for(const k of ['ko','en','zh']){c.example[k]=string(x.example?.[k]);c.note[k]=string(x.note?.[k])}
  return c
 };
 M.cleanShelf=x=>{
  const out={misses:{},extra:[],saved:{},boxes:[],track:{},threads:[],last:'',dismissed:[],next:0,voice:{},due:{}};
  if(!x)return out;
  if(x.home){
    const r=x.home,terms=(a,n)=>[...new Set(arr(a).filter(M.shortTerm))].slice(-n);
    const scenes=(a,n)=>[...new Set(arr(a).filter(i=>Number.isInteger(i)&&i>=0&&i<M.parkChats.length))].slice(-n);
    out.home={cast:Number.isInteger(r.cast)&&r.cast>=0&&r.cast<15?r.cast:0,day:date(r.day),level:M.band(parseInt(r.level)),words:terms(r.words,3),recent:terms(r.recent,60),
      chatDay:date(r.chatDay),chats:scenes(r.chats,M.parkChats.length),previous:scenes(r.previous,12)}
  }
  const seen=new Set();
  for(const raw of arr(x.extra)){
    const v=M.safeCard(raw);
    if(v&&!seen.has(v.ko)){seen.add(v.ko);out.extra.push(v)}
  }
  const d=x.deck;
  if(d&&Number.isInteger(d.level)&&d.level>=0&&d.level<=5){
    out.deck={subset:Array.isArray(d.subset)?d.subset.filter(M.shortTerm):null,level:d.level,topic:Object.hasOwn(M.groups,d.topic)?d.topic:'all',query:string(d.query,180),
      filter:/^(learn|all|saved|hard|mastered|due|box\d+)$/.test(d.filter)?d.filter:'learn',
      term:string(d.term,180),pos:Number.isSafeInteger(d.pos)?d.pos:0,back:d.back===true,
      order:Array.isArray(d.order)?[...new Set(d.order.filter(M.shortTerm))]:null}
  }
  out.misses={};
  for(const [ko,n] of Object.entries(x.misses||{}))if(M.shortTerm(ko)&&Number.isSafeInteger(n)&&n>0)out.misses[ko]=n;
  for(const [k,v] of Object.entries(x.saved||{}))if(M.shortTerm(k)&&date(v))out.saved[k]=v;
  for(const b of arr(x.boxes))if(string(b?.title))out.boxes.push({title:string(b.title,50),words:[...new Set(arr(b.words).filter(M.shortTerm))]});
  for(const [k,v] of Object.entries(x.track||{}))if(M.shortTerm(k)&&date(v?.due))out.track[k]={due:v.due,stage:Math.min(5,Math.max(0,parseInt(v.stage)||0)),day:date(v.day)};
  for(const [k,v] of Object.entries(x.due||{}))if(/^[a-z][\w-]*-[\w-]+$/.test(k)&&date(v))out.due[k]=v;
  out.last=string(x.last,80);out.dismissed=arr(x.dismissed).filter(M.shortTerm).slice(-10);out.next=Number(x.next)||0;
  for(const t of arr(x.threads)){
   if(!/^[a-z0-9-]{6,80}$/.test(string(t?.id)))continue;
   const log=[];
   for(const a of arr(t.log))if(string(a?.text))log.push({ask:!!a.ask,star:!!a.star,live:!!a.live,text:string(a.text,4000),more:string(a.more,6000),read:string(a.read,1200),friend:M.friends.find(f=>f.id===a.friend)?.id||'bear',card:M.safeCard(a.card),context:M.cleanContext(a.context)});
   out.threads.push({id:t.id,date:date(t.date),log})
  }
  for(const k of ['bear','stone','deer','cat','duck','puppy','male','female','general','engine'])out.voice[k]=string(x.voice?.[k],160);
  out.voice.fish=x.voice?.fish===true;
  out.mascotOffline=x.mascotOffline===true;
  out.voice.deviceOnly=x.voice?.deviceOnly===true;
  out.voice.gains={};
  for(const id of Object.keys(MALLANG_FISH)){
    const n=x.voice?.gains?.[id];if(Number.isInteger(n)&&n>=0&&n<=100)out.voice.gains[id]=n
  }
  return out
 };
 M.cleanContext=o=>o&&typeof o==='object'?{word:string(o.word,180),sentence:string(o.sentence,800),topic:string(o.topic,140),group:Object.hasOwn(M.groups,o.group)?o.group:'base',level:M.band(parseInt(o.level))}:null;
})();
