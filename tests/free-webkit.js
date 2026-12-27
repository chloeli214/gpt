try{
 const say=s=>window.webkit.messageHandlers.progressTest.postMessage(s);say('check started');
 const wait=ms=>new Promise(yes=>setTimeout(yes,ms));
 const poll=async cb=>{for(let t=0;t<24&&!cb();++t)await wait(125);if(!cb())throw Error('Timeout '+cb)};
 const one=s=>document.querySelector(s);
 const check=(cond,s)=>{if(!cond)throw Error(s)};
 await poll(()=>one('#gate-name'));
 check(one('.free-note')&&innerWidth===390&&document.documentElement.scrollWidth<392,'entry width '+innerWidth);
 one('#gate-lang').click();
 check(one('.free-note').textContent.includes('這個瀏覽器'),'translation');
 one('#gate-lang').click();
 one('#gate-name').value='SyntheticMobile';
 one('[name=password]').value='synthetic-local';
 one('[name=confirm]').value='synthetic-local';
 say('gate ready');one('#gate-form button[type=submit]').click();
 await poll(()=>window.ML?.go);
 if(one('.setup-bar [data-v=park]'))one('.setup-bar [data-v=park]').click();
 say('pass opened');const routes=['park','studyroom','cards','sixroom','messages','drive','cottage'];
 for(const id of routes){ML.go(id);check(ML.current===id,'route '+id);check(!one('[data-act=ls-lens]'),'lens '+id)}
 check(!ML.routes.phone&&!one('[data-v=phone]'),'old menu');
 const answer=await ML.dictionaryAnswer('금붕어 是什麼意思？');
 check(answer?.card?.zh==='金魚','wordbook');
 say('dictionary + routes verified');const played=[];
 for(const f of ML.friends){
   say(f.id);const src=await ML.fishAudio(ML.introduction(f.id).full.ko,f.id,new AbortController().signal);
   check(src?.startsWith('blob:'),'audio source '+f.id);
   const a=new Audio(src);
   a.preload='auto';a.load();
   await poll(()=>a.duration>0||a.error);
   check(!a.error&&a.duration>0,'audio '+f.id);
   played.push(f.id);URL.revokeObjectURL(src);
 }
 say('audio verified');ML.S.draft='synthetic only';ML.save();await ML.local.flush();
 const saved=await ML.packPass('synthetic-test-only',ML.S);
 const reopened=await ML.unpackPass('synthetic-test-only',saved);
 check(reopened.draft===ML.S.draft,'encrypted backup');
 check(played.length===6&&!testErrors.length,'console errors');
 return 'Passed '+innerWidth+'px. Both languages, private local pass, '+routes.join(', ')+', six introductions and encrypted backup.'
}catch(e){return String(e)+' '+(document.querySelector('#gate-error')?.textContent||'')+' '+(window.testErrors||[]).slice(0,3).join(', ')}
