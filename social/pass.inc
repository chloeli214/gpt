   // Outside exportable learning state. Even a delete changes the version so
   // a tab cannot reuse an earlier view after a delete / re-enroll cycle.
   async function circleKey(){
     const label='riizing-friends-v2:'+record.id;
     const row=await read(record.id);
     const version=r=>r.circleVersion||String(r.circleV2?.iv||'empty');
     let epoch=version(row);
     let state=row.circleV2?await decrypt(label,key,row.circleV2):null;
     async function save(next){
       const replacement=next?await seal(label,key,JSON.stringify(next)):null;
       const nextEpoch=Array.from(random(16)).join('-');
       const tx=db.transaction('passes','readwrite'),store=tx.objectStore('passes');
       const finished=done(tx),q=store.get(record.id);
       q.onsuccess=()=>{
         const latest=q.result;
         if(!latest||version(latest)!==epoch){tx.abort();return}
         delete latest.circle;
         latest.circleVersion=nextEpoch;
         if(replacement)latest.circleV2=replacement;
         else delete latest.circleV2;
         store.put(latest)
       };
       await finished;
       epoch=nextEpoch;state=next;
       if(!next||(!next.pending&&!next.leaving&&!next.joining)){
         // An opaque change hint only. Every action also checks IndexedDB.
         try{localStorage.setItem('riizing.circle.changed',nextEpoch)}catch{}
       }
     }
     return {get state(){return state},save,get epoch(){return epoch},current:async()=>version(await read(record.id))===epoch}
   }
