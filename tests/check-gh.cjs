const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root='https://chloeli214.github.io/gpt/';
(async()=>{
 let browser;
 try{
   browser=await chromium.launch({headless:true});
  const c=await browser.newContext({viewport:{width:375,height:812},locale:'en-GB',isMobile:true,hasTouch:true,serviceWorkers:"block"});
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
  p.setDefaultTimeout(75000);
  await p.goto(root,{waitUntil:"domcontentloaded",timeout:50000});
  if(!await p.locator("#app").count())throw Error("GitHub has not updated the full app yet");
  console.log('RIIZING title',await p.title());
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
  for(const lang of ['en','zh']){
   await p.evaluate(v=>ML.actions.lang(v),lang);
   assert.equal(await p.locator('[data-act=ls-lens],[data-v=phone]').count(),0);
   assert.equal(await p.getByRole('button',{name:/Word lens|單字鏡/i}).count(),0);
   assert.equal(await p.locator('.rl-bar [data-act=go]').count(),3);
  }
  await p.evaluate(()=>ML.actions.lang('en'));
  console.log('Park shortcuts verified in English and Traditional Chinese');
  const check=await p.evaluate(async()=>{
   const unique=new Set(),pairs=new Set(),ids=new Set(),clips=new Set();
   const read=async(role,text)=>{
    if(!ML.hasRecording(role,text))throw Error('missing '+role+' '+text);
    const blob=await ML.fishAudio(text,role,new AbortController().signal);
    if(!blob?.startsWith('blob:'))throw Error('Missing audio '+text);
    const sound=new Audio(blob);
    await new Promise((resolve,reject)=>{sound.onloadedmetadata=resolve;sound.onerror=reject;sound.load()});
    if(!(sound.duration>0))throw Error('silent');
    URL.revokeObjectURL(blob);
   };
   for(const f of ML.friends)await read(f.id,ML.introduction(f.id).full.ko);
   for(let i=0;i<1;i++){
    const rows=[...document.querySelectorAll('[data-act=chat-voice]')].map(b=>b.dataset.v.split('|'));
    if(rows.length!==3||rows[0][0]!==rows[2][0]||rows[0][0]===rows[1][0])throw Error('pair');
    unique.add(rows[0][1]);pairs.add(rows.slice(0,2).map(x=>x[0]).sort().join());
    for(const [id,text] of rows){ids.add(id);clips.add(id+text);await read(id,text)}
    document.querySelector('[data-act=next-moment]').click()
   }
   if(await ML.fishAudio('private synthetic note','bear',new AbortController().signal))throw Error('unexpected recording');
   return [unique.size,pairs.size,ids.size,clips.size]
  });
  assert.deepEqual(check.slice(0,3),[1,1,2]);
  console.log('First conversation and six introductions decoded from GitHub Pages',check,files.size);
  for(const v of ['studyroom','cards','patterns','sixroom','cottage','circle','sync','drive','messages']){
   await p.evaluate(v=>ML.go(v),v);assert.equal(await p.evaluate(()=>ML.current),v);
   assert.equal(await p.locator('[data-act=ls-lens]').count(),0)
  }
  assert.equal(await p.evaluate(()=>!!ML.routes.phone),false);
  const result=await p.evaluate(async()=>{
    ML.actions['p-float']();const d=new FormData();d.set('question','What does 금붕어 mean?');
    await ML.forms['p-send'](d);const reply=ML.S.shelf.threads[0].log.at(-1);
    ML.actions['p-close']();return [reply.card?.en,reply.card?.origin,ML.hasRecording('stone','하루만 날 수 있다면 뭐 할래?')]
  });
  assert.deepEqual(result,['goldfish','NIKL',true]);console.log('Updated mascot, removed phone and recovered voice index passed');
  assert(await p.evaluate(()=>!ML.aiReady&&!ML.mascotReady&&!ML.voiceOwner&&!ML.queueStudySync));
  await p.evaluate(()=>ML.actions.preferences());
  assert.equal(await p.locator('#drawer [data-act=import-file]').count(),1);
  assert.equal(await p.locator('#drawer [data-act=go][data-v=drive]').count(),1);
  await p.evaluate(()=>{ML.closeDrawer();ML.actions.voices()});
  assert.equal(await p.locator('[data-act=fish-preview]').count(),6);
  await c.setOffline(true);
  await p.locator('[data-act=fish-preview]').first().click();
  await p.waitForFunction(()=>document.querySelector('.fish-status')?.innerText.includes('Recorded voice'));
  assert.deepEqual(violations,[]);
  console.log('Bilingual gate, backups, offline preview, no automatic clip reads, no external requests or writes passed')
 }finally{await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
