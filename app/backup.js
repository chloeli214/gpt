(()=>{
  'use strict';
  const M=ML;
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const valid=ok=>{if(!ok)throw Error('Invalid passport')};
  const number=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const string=(s,max=90)=>typeof s==='string'&&!!s&&s.length<=max;
  const unique=(a,field)=>valid(new Set(a.map(v=>v[field])).size===a.length);
  M.readLedger=(raw,coins,dateOK)=>{
    // Prices already include the existing catalogue adjustment. No price or balance multiplier.
    if(raw.walletVersion===undefined&&raw.ledger===undefined){
      return coins?[{id:'opening',type:'opening',amount:coins,day:M.day(),activity:'version-1',status:'committed'}]:[]
    }
    valid(raw.walletVersion===1&&Array.isArray(raw.ledger));
    let balance=0;
    const records=raw.ledger.map(({id,type,amount,day,activity,status})=>{
      valid(string(id,240)&&string(activity,150)&&dateOK(day)&&status==='committed'&&Number.isSafeInteger(amount));
      valid(['opening','lesson','sound','chat','writing','review','game','mission','birthday','companion','item','sticker','login','badge','weekly','bonus'].includes(type));
      valid(['item','sticker','companion'].includes(type)?amount<=0:amount>=0);
      valid(number(balance+=amount));
      return {id,type,amount,day,activity,status}
    });
    unique(records,'id');valid(balance===coins);return records
  };
  M.checkBackup=(r,dateOK)=>{
    valid(object(r)&&r.version===1&&object(r.profile)&&object(r.prefs)&&number(r.coins));
    valid(typeof r.profile.name==='string'&&r.profile.name.length<=32&&number(r.profile.level,6));
    valid(M.friends.some(f=>f.id===r.profile.friend));
    for(const key of ['history','owned','saved','diary'])valid(Array.isArray(r[key]));
    for(const key of ['companions','attempts','bookmarks','excerpts','letters'])if(key in r)valid(Array.isArray(r[key]));
    for(const key of ['seconds','shelf','review','retention','world','coach','audio','assessments','readingNotes','studio'])if(key in r)valid(object(r[key]));
    if(r.walletVersion===1){
      for(const key of ['shelf','audio','world','coach','review','retention','assessments','seconds'])valid(object(r[key]));
      for(const key of ['companions','attempts','bookmarks'])valid(Array.isArray(r[key]));
      valid(typeof r.joined==='boolean'&&['en','zh'].includes(r.lang));
      for(const key of ['friends','placed'])valid(object(r.world[key]));
      for(const key of ['saved','track','due'])valid(object(r.shelf[key]));
      for(const key of ['threads','extra','boxes'])valid(Array.isArray(r.shelf[key]))
    }
    for(const [day,n] of Object.entries(r.seconds||{}))valid(dateOK(day)&&number(n,86400));
    for(const v of Object.values(r.shelf?.track||{}))valid(object(v)&&dateOK(v.due)&&number(v.stage,5));
    for(const v of Object.values(r.shelf?.saved||{}))valid(dateOK(v));
    for(const b of r.shelf?.boxes||[])valid(object(b)&&string(b.title,50)&&Array.isArray(b.words)&&b.words.every(M.shortTerm));
    for(const a of r.history){
      valid(object(a)&&dateOK(a.day)&&string(a.uid)&&string(a.id)&&number(a.total,999)&&number(a.score,a.total));
      if(a.xp!=null)valid(number(a.xp,20));
      if(a.earned!=null)valid(number(a.earned,200))
    }
    unique(r.history,'uid');
    for(const a of r.attempts||[])valid(object(a)&&string(a.id)&&string(a.lesson)&&dateOK(a.day)&&typeof a.ok==='boolean');
    for(const a of r.diary)valid(object(a)&&dateOK(a.day)&&string(a.id)&&string(a.body,2000));
    unique(r.diary,'id');
    if(r.placement!=null)valid(object(r.placement)&&number(r.placement.level,6)&&number(r.placement.total,40)&&number(r.placement.correct,r.placement.total));
    for(const n of Object.values(r.retention||{}))valid(number(n,5));
    for(const d of Object.values(r.review||{}))valid(dateOK(d));
    for(const k of ['threads','boxes','extra'])if(r.shelf&&k in r.shelf)valid(Array.isArray(r.shelf[k]));
    for(const t of r.shelf?.threads||[])valid(object(t)&&string(t.id,80)&&Array.isArray(t.log)&&t.log.every(m=>string(m?.text,4000)));
    unique(r.shelf?.threads||[],'id')
  };
  M.checkRestored=(r,s)=>{
    const retained=(before,after)=>{if(before!=null)valid(Array.isArray(before)&&before.length===after.length)};
    for(const key of ['history','owned','saved','diary','attempts','letters','bookmarks'])retained(r[key],s[key]);
    valid((r.companions||[]).every(id=>s.companions.includes(id)));
    for(const entry of s.ledger){
      if(entry.type==='item')valid(s.owned.includes(entry.activity));
      if(entry.type==='companion')valid(s.companions.includes(entry.activity));
      if(entry.type==='sticker')valid(s.world.stickers.includes(entry.activity))
    }
    for(const key of ['track','saved','due'])for(const ko of Object.keys(r.shelf?.[key]||{}))valid(Object.hasOwn(s.shelf[key],ko));
    for(const key of ['music','characters','effects','voice','mascot','enabled','track','playlist','repeat','shuffle']){
      if(r.audio&&key in r.audio&&key in s.audio)valid(s.audio[key]===r.audio[key])
    }
    for(const key of ['avatar','outfit','decor'])if(r.profile[key])valid(r.profile[key]===s.profile[key]);
    for(const key of ['review','retention','assessments'])for(const [id,v] of Object.entries(r[key]||{}))valid(s[key][id]===v);
    for(const key of ['threads','boxes','extra'])retained(r.shelf?.[key],s.shelf[key]);
    for(const key of ['badges','stickers'])retained(r.world?.[key],s.world[key]);
    for(const [id,p] of Object.entries(r.world?.placed||{}))valid(object(p)&&s.world.placed[id]&&number(p.x,100)&&number(p.y,100));
    for(const [id,f] of Object.entries(r.world?.friends||{})){
      valid(object(f)&&Object.hasOwn(s.world.friends,id));
      if(f.fp!=null)valid(f.fp===s.world.friends[id].fp);
      retained(f.album,s.world.friends[id].album)
    }
    for(const [id,v] of Object.entries(r.coach?.rooms||{}))retained(v.messages,s.coach.rooms[id].messages);
    retained(r.coach?.notes,s.coach.notes);retained(r.coach?.photos,s.coach.photos);
    r.diary.forEach((entry,i)=>retained(entry.photos,s.diary[i].photos))
  }
})();
