   // Separate from learning exports and Friends. Reject changes from stale tabs.
   async function syncLink(){
     const label='riizing-sync-1:'+record.id;
     const row=await read(record.id);
     let epoch=row.syncEpoch,link=row.syncLink?await decrypt(label,key,row.syncLink):null;
     async function current(){
       const r=await read(record.id);
       return !replacing&&!failed&&r.syncEpoch===epoch&&r.rev===rev
     }
     async function saveLink(next){
       const sealed=next?await seal(label,key,JSON.stringify(next)):null;
       const tag=Array.from(random(16)).join('-');
       const tx=db.transaction('passes','readwrite'),store=tx.objectStore('passes'),q=store.get(record.id);
       const end=done(tx);
       q.onsuccess=()=>{
         const r=q.result;
         if(!r||failed||replacing||r.rev!==rev||r.syncEpoch!==epoch){tx.abort();return}
         store.put({...r,syncLink:sealed,syncEpoch:tag})
       };
       await end;epoch=tag;link=next;
     }
     return {current,saveLink,get value(){return link}}
   }
