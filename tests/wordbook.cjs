const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const port=Number(process.env.PORT||43851);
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
  assert.equal(await p.evaluate(()=>ML.wordReader({friend:'bear',card:{ko:'학생'}})),'stone');
  const answers=await p.evaluate(async()=>{
   ML.actions['p-float']();ML.S.prefs.autoVoice=false;
   const out=[];
   for(const q of ['설레다','What does 금붕어 mean?','goldfish','金魚','金鱼','복숭아 是什麼意思？','낙하산은 무슨 뜻이야?','금붕어를','최애','포카','What does ㄱㅊ mean?','금붕어','xyzunknown987']){
     const d=new FormData();d.set('question',q);await ML.forms['p-send'](d);
     const a=ML.S.shelf.threads[0].log.at(-1);
     out.push([q,a.card?.origin||'',a.card?.ko||'',a.text.slice(0,56),a.live||false])
   }
   return out
  });
  console.log(answers.map(x=>x.slice(0,4).join(' | ')).join('\n'));
  assert.notEqual(answers[0][1],'NIKL');
  assert.deepEqual(answers.slice(1,8).map(a=>a[2]),['금붕어','금붕어','금붕어','금붕어','복숭아','낙하산','금붕어']);
  assert.equal(answers[1][1],'NIKL');assert(answers[1][3].includes('goldfish'));
  assert.equal(answers[9][2],'포카');assert.equal(answers.at(-1)[2],'');
  assert(answers.every(a=>!a[4]));
  const card=p.locator('.pocket-reply').nth(1);
  assert.equal(await card.locator('[data-act=p-local]').count(),1);
  assert.equal(await card.locator('[href="./wordbook/NOTICE.txt"]').count(),1);
  await card.locator('[data-act=p-save]').click();
  assert(await p.evaluate(()=>ML.savedWord(ML.S.shelf.threads[0].log[3].card)));
  await p.evaluate(async()=>{ML.actions.lang('zh');const d=new FormData();d.set('question','금붕어 是什麼意思');await ML.forms['p-send'](d);await ML.local.flush()});
  assert.match(await p.locator('.pocket-reply').last().innerText(),/金魚/);
  await p.reload();await p.fill('#gate-name','Offline');await p.fill('[name=password]','offline-test');await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  assert.deepEqual(await p.evaluate(()=>[ML.S.shelf.threads[0].log[3].card.origin,!!ML.savedWord(ML.S.shelf.threads[0].log[3].card)]),['NIKL',true]);
  assert.deepEqual(violations,[]);
  console.log('Dictionary outside course, three languages, no live calls, saved card + reload OK');

 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
