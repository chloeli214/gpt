const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const port=Number(process.env.PORT||43852);
const root='http://127.0.0.1:'+port+'/gpt/';
(async()=>{
 const server=spawn(process.execPath,['subpath.mjs',String(port)],{stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('server stopped')})]);
  for(const path of ['../free.mjs','free-voices.txt','.env','study-sync','friends-api','api/fish'])assert.equal((await fetch(root+path)).status,404);
  assert.equal((await fetch(root,{method:'POST'})).status,403);
  browser=await chromium.launch({headless:true});
  const c=await browser.newContext({viewport:{width:375,height:812},locale:'en-GB',isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const violations=[],files=new Set();
  await c.route('**/*',r=>{
    const req=r.request(),url=req.url();
    if(!url.startsWith(root)||req.method()!=='GET'||/\/(api\/|study-sync|friends-api)/.test(url)){violations.push(url);return r.abort()}
    if(url.includes('/clips/'))files.add(url);
    return r.continue()
  });
  const p=await c.newPage();
  p.on('pageerror',e=>violations.push(e.message));
  p.on('console',m=>{if(m.text().toLowerCase().includes('content security policy'))violations.push(m.text())});
  p.setDefaultTimeout(12000);
  await p.goto(root);
  await p.waitForSelector('.free-note');
  for(const width of [320,390,768,1440]){
   await p.setViewportSize({width,height:808});
   for(let i=0;i<2;i++){
    await p.click('#gate-lang');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+width)
   }
  }
  await p.setViewportSize({width:390,height:844});
  await p.fill('#gate-name','Offline');
  await p.fill('[name=password]','offline-test');await p.fill('[name=confirm]','offline-test');
  await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]');
  await p.evaluate(()=>ML.go('park'));
  assert.equal(files.size,0,'no speculative transfers');
  const inventory=require('../saved-voices.json');
  const manifest=require('node:fs').readFileSync('free-voices.txt','utf8').trim().split('\n');
  const rows=inventory.map(([role,line],i)=>[role,line,i]).filter(([, ,i])=>manifest[i]!=='-');
  assert.equal(rows.length,2205);
  const covered=await p.evaluate(()=>{
   const missing=Object.keys(ML_AUDIO).filter(t=>!ML.hasRecording(ML.recordedReader(t,'cat',true),t));
   const intro=ML.introduction('bear').full.ko;
   if(ML.hasRecording('cat',intro)||ML.recordedReader(intro,'cat',false)!=='cat')throw Error('swapped named actor');
   if(ML.recordedReader('학생','cat',true)!=='stone'||!ML.hasRecording('stone','  학생.  '))throw Error('missing available reading');
   return [Object.keys(ML_AUDIO).length,missing]
  });
  console.log('legacy course lines, unassigned lines',covered);
  assert.equal(covered[0],1421);assert.deepEqual(covered[1],['안녕하세요. 저는 유나예요.', '저는 유나예요.', '유나예요']);
  const routing=await p.evaluate(async()=>{
    const failed=[];
    for(const [i,f] of ML.friends.entries()){
      const rows=[...ML.parkVoiceLines.slice(12*i,12*(i+1)),...ML.parkVoiceLines.slice(72),...f.lines.map(x=>x.ko),ML.introduction(f.id).full.ko];
      for(const line of rows)if(!ML.hasRecording(f.id,line))failed.push(f.id+'|'+line)
    }
    const load=ML.fishAudio,voice=ML.pickVoice,old=ML.toast,signals=[];
    let fallback=0;
    try{
      ML.toast=()=>{};ML.pickVoice=()=>{fallback++;return null};
      ML.fishAudio=async(text,id)=>{signals.push([text,id]);return null};
      ML.go('cards');await ML.speak('학생');
      ML.go('patterns');await ML.speak('저는 학생이에요.');
      await ML.speak(ML.introduction('stone').full.ko,1,'bear');
      const ask=!!document.querySelector('#drawer [data-act=fish-local]');ML.closeDrawer();
      ML.go('briize');
      const marked=document.querySelector('[data-act=speak][data-v=응원봉] .rl-reader')?.textContent;
      return {failed,signals,ask,fallback,marked}
    }finally{ML.fishAudio=load;ML.pickVoice=voice;ML.toast=old}
  });
  assert.deepEqual(routing,{failed:[],signals:[['학생','stone'],['저는 학생이에요.','duck']],ask:true,fallback:0,marked:'Local reading'});
  const social=await p.evaluate(async()=>{
   const speak=ML.speak,calls=[];
   try{
    ML.speak=(ko,speed,id)=>calls.push([id,ko]);
    for(const f of ML.friends){
     ML.go('friend/'+f.id);
     for(const action of ['pet','feed','gift','favourite']){
       if(action==='pet'||action==='feed')ML.actions.social(action);
       else ML.actions.give(action==='gift'?ML.favourites.find(x=>x!==f.favourite).id:f.favourite.id);
       const replay=document.querySelector('.friend-says [data-act=friend-voice]').dataset.v;
       if(replay!==calls.at(-1)?.join('|')||!ML.hasRecording(...calls.at(-1)))throw Error(f.id+' '+action+' '+replay)
     }
     ML.go('messages');
     for(const el of document.querySelectorAll('[data-act=rl-say]'))if(!ML.hasRecording(...el.dataset.v.split('|')))throw Error(el.dataset.v)
    }
   }finally{ML.speak=speak}
   return calls.length
  });
  assert.equal(social,24);
  console.log('24 companion actions use same-actor replay');
  await p.evaluate(()=>{ML.go('park');ML.actions.voices();ML.actions['fish-download']()});
  await p.waitForFunction(()=>parseInt(document.querySelector('.fish-offline').textContent)>=15);
  await p.evaluate(()=>ML.actions['fish-download']());
  await p.waitForFunction(()=>document.querySelector('.fish-offline').textContent.includes('resume'));
  const summary=await p.evaluate(async()=>{
    await ML.actions['fish-download']();return document.querySelector('.fish-offline').textContent
  });
  console.log(summary);assert.match(summary,/2205 \/ 2205/);
  assert.equal(files.size,2205);
  const repaired=await p.evaluate(async()=>{
    const cache=await caches.open('riizing-static-voices-v1');
    const url=new URL('./clips/0.mp3',document.baseURI).href;
    await cache.put(url,new Response(new Blob(['broken'],{type:'audio/mpeg'})));
    const input=ML.introduction('bear').full.ko,signal=new AbortController().signal;
    const blob=await ML.fishAudio(input,'bear',signal);
    if(!blob)throw Error('missing repair');
    URL.revokeObjectURL(blob);
    return (await (await cache.match(url)).blob()).size
  });
  assert(repaired>1000);await c.setOffline(true);
  const result=await p.evaluate(async rows=>{
   const ac=new AudioContext(),signal=new AbortController().signal;
   const cache=await caches.open('riizing-static-voices-v1');
   let count=0,seconds=0;
   async function next(){
     while(rows.length){
       const [role,line,i]=rows.pop();
       const url=await ML.fishAudio(line,role,signal);
       if(!url?.startsWith('blob:'))throw Error('offline miss '+i);
       const data=await cache.match(new URL('./clips/'+i+'.mp3',document.baseURI));
       const audio=await ac.decodeAudioData(await data.arrayBuffer());
       URL.revokeObjectURL(url);
       if(audio.duration<=0||!audio.getChannelData(0).some(n=>Math.abs(n)>.001))throw Error('silent clip '+i);
       count++;seconds+=audio.duration
     }
   }
   await Promise.all(Array.from({length:4},next));await ac.close();
   return [count,Math.round(seconds)]
  },rows);
  assert.equal(result[0],2205);
  console.log('All offline recordings decoded with signal, count and seconds',result);
  assert.deepEqual(violations,[]);

 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
