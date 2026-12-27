// Additional fields in the existing encrypted pass. Portable imports use the same checks.
(()=>{
 const M=ML,object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const check=x=>{if(!x)throw Error('Invalid collection')};
 const str=(x,n=100)=>typeof x==='string'&&x.length<=n;
 const key=x=>str(x)&&/^[a-z0-9-]+$/i.test(x)&&!['__proto__','constructor','prototype'].includes(x);
 const date=x=>str(x)&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const num=(n,max=86400)=>Number.isInteger(n)&&n>=0&&n<=max;
 const friends=M.friends.map(f=>f.id);
 const track=x=>key(x)&&Object.hasOwn(M.albums,x);
 const list=(a,p)=>Array.isArray(a)&&a.every(p);
 const distinct=(a,p,k)=>list(a,p)&&new Set(k?a.map(x=>x[k]):a).size===a.length;
 const tracks=v=>distinct(v,track);
 const obj=(o,p)=>object(o)&&Object.entries(o).every(([k,v])=>p(v,k));
 const position=v=>num(v.x,100)&&num(v.y,100);
 M.scenesArt=['cottage','park','cafe','garden','christmas','campus','beach','night'];
 M.poses=['idle','wave','read','jump','celebrate','eat','walk'];
 M.moods=['idle','happy','think','confused','sleep','encourage'];
 const composition=p=>object(p)&&M.scenesArt.includes(p.scene)&&str(p.caption,64)&&
   p.cast?.length>0&&distinct(p.cast,v=>friends.includes(v.id)&&position(v)&&M.poses.includes(v.pose)&&M.moods.includes(v.face)&&
   (v.outfit===''||M.items.some(i=>i.type==='outfit'&&i.id===v.outfit)),'id')&&p.stickers?.length<=18&&list(p.stickers,v=>position(v)&&num(v.icon,7));
 const style=(v,k)=>Object.hasOwn(M.furnishings,k)&&num(v.turn,3)&&num(v.color,4);
 const initial=()=>({version:1,indexed:false,visits:[],claims:[],earned:{},days:{},mail:[],stars:[],autoSleep:true,
   surprises:[],recent:[],music:[],playlists:[],expressions:[],notes:[],books:[],categories:[],
   layouts:[],styles:{},photos:[],studio:null,weeks:{},patterns:{},first:{},interactions:[]});
 M.readExtras=raw=>{
   const p=initial();if(raw===undefined)return p;
   check(object(raw)&&raw.version===1);
   for(const k of Object.keys(p))if(Object.hasOwn(raw,k))p[k]=raw[k];
   check(typeof p.indexed==="boolean"&&distinct(p.visits,date)&&typeof p.autoSleep==='boolean'&&distinct(p.claims,c=>date(c.day)&&num(c.step,7)&&c.step&&num(c.coins,100)&&Number.isFinite(c.time)&&Number.isFinite(c.zone)&&str(c.gift),'day'));
   check(obj(p.earned,(d,k)=>key(k)&&date(d))&&obj(p.first,(d,w)=>M.shortTerm(w)&&(d==="prior"||date(d))));
   check(obj(p.days,(v,d)=>date(d)&&distinct(v.learned,M.shortTerm)&&distinct(v.reviewed,M.shortTerm)&&num(v.chat)&&num(v.spoken)&&distinct(v.talked,x=>friends.includes(x))));
   check(obj(p.weeks,(v,k)=>date(k)&&num(v,6))&&obj(p.patterns,(v,k)=>/^pattern-([0-9]|[12][0-9]|3[0-2])$/.test(k)&&num(v,2)));
   check(list(p.interactions,v=>date(v.day)&&friends.includes(v.friend)&&key(v.action)));
   check(distinct(p.mail,v=>key(v.id)&&date(v.day)&&friends.includes(v.friend)&&num(v.line,13)&&typeof v.read==='boolean','id')&&distinct(p.stars,key));
   check(distinct(p.surprises,v=>date(v.day)&&key(v.reason)&&typeof v.won==='boolean','day'));
   check(p.stars.every(id=>p.mail.some(v=>v.id===id)));
   check(tracks(p.music)&&tracks(p.recent)&&distinct(p.playlists,v=>key(v.id)&&str(v.name,45)&&tracks(v.tracks),'id'));
   check(distinct(p.expressions,e=>M.shortTerm(e.ko)&&date(e.day)&&str(e.note,2000)&&str(e.en,600)&&str(e.zh,600)&&str(e.pron,180)&&str(e.example,600)&&str(e.register)&&Object.hasOwn(M.groups,e.topic)&&num(e.level,6),'ko'));
   check(distinct(p.books,b=>str(b,50))&&distinct(p.categories,b=>str(b,50)));
   check(distinct(p.notes,n=>key(n.id)&&date(n.day)&&['title','ko','en','zh','tags','topic','book','category'].every(k=>str(n[k],k==='ko'?6000:2000)),'id'));
   check(obj(p.styles,style)&&distinct(p.layouts,v=>key(v.id)&&str(v.name,45)&&Object.hasOwn(M.wallpapers,v.wall)&&obj(v.styles,style)&&obj(v.placed,(a,k)=>Object.hasOwn(M.furnishings,k)&&position(a)&&typeof a.show==='boolean'),'id'));
   check((p.studio===null||composition(p.studio))&&distinct(p.photos,v=>key(v.id)&&date(v.day)&&composition(v),'id'));
   return p
 };
 M.personalLists=p=>{
   const lists={};
   if(p.music.length)lists.liked=['♥ Favourites','♥ 我的最愛',p.music];
   for(const l of p.playlists)if(l.tracks.length)lists['mix-'+l.id]=[l.name,l.name,l.tracks];
   return lists
 }
})();
