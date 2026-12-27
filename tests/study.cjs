const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const engine=process.env.ENGINE||'chromium';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const port=Number(process.env.PORT||43789);
const base='http://127.0.0.1:'+port;
const fs=require('node:fs'),path=require('node:path');
const sandbox=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'circle-preview-'));
const testDb=path.join(sandbox,'synthetic.sqlite');
const server=spawn(process.execPath,['offline.mjs',String(port)],{
  env:{...process.env,PORT:String(port),RENDER_EXTERNAL_HOSTNAME:'',FRIENDS_LOCAL_FILE:testDb},stdio:['ignore','pipe','inherit']
});
(async()=>{
 let browser;
 try{
   await new Promise((resolve,reject)=>{
     server.stdout.once('data',resolve);
     server.once('exit',()=>reject(Error('test server stopped')));
   });
   browser=await playwright[engine].launch({timeout:12000,headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],executablePath:process.env.BROWSER_BINARY});
   const errors=[];
 const c=await browser.newContext({viewport:{width:375,height:820},locale:'en-GB',serviceWorkers:'block',isMobile:true,hasTouch:true});
 const blocked=[];
 await c.route('**/*',r=>{
  const url=r.request().url();if(!url.startsWith(base+'/'))return r.abort();
  if(r.request().method()==='POST'){blocked.push(url);return r.abort()}
  return r.continue()
 });
 const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const login=async()=>{
  await p.fill('#gate-name','Pocket');await p.fill('[name=password]','synthetic-only');if(await p.locator('[name=confirm]').count())await p.fill('[name=confirm]','synthetic-only');
  await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]')
 };
 const go=v=>p.evaluate(x=>ML.go(x),v),click=(act,v)=>p.locator('[data-act="'+act+'"]'+(v!==undefined?'[data-v="'+v+'"]':'')).first().click();
 await p.goto(base);await login();await go('park');
 const noLens=async()=>{
   assert.equal(await p.locator('[data-act=ls-lens]').count(),0);
   assert.equal(await p.getByRole('button',{name:/Word lens|單字鏡/i}).count(),0);
 };
 await noLens();await click('lang');await noLens();await click('lang');
 await p.locator('.daily-ko strong').first().tap();
 await p.waitForSelector('#drawer[open] .term-meaning');await p.keyboard.press('Escape');
 await click('go','studyroom');await click('minutes',20);
 assert.equal(await p.evaluate(()=>ML.S.profile.minutes),20);
 for(const width of [320,390,820,1360]){
   await p.setViewportSize({width,height:840});
   for(const route of ['studyroom','shadowlab','retrylab','textschool','tales','recall','mockexam','wordlens','sixroom','sixchat','cottage','trail']){
     await go(route);await noLens();
     assert.equal(await p.evaluate(()=>ML.current),route);
     const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     assert(overflow<=1,route+' overflow '+overflow+' at '+width);
     if(process.env.SHOTS&&width===390&&['studyroom','sixroom','park'].includes(route))await p.screenshot({path:'../'+route+'.png'})
   }
 }
 console.log('12 routes at four widths');
 await p.setViewportSize({width:390,height:840});
 await click('go','studyroom');
 await go('wordlens');await p.locator('main .term-link').first().tap();
 assert.match(await p.locator('#drawer[open] .term-meaning').innerText(),/tomorrow/);await p.keyboard.press('Escape');
 await go('textschool');await click('ls-txt',0);
 assert.equal(await p.locator('#drawer[open]').count(),0);await click('ls-txt','next');
 await go('match');await noLens();
 await click('peek-words');await p.locator('.match-word .term-link').first().tap();
 await p.waitForSelector('#drawer[open]');await p.keyboard.press('Escape');
 assert.equal(await p.locator('.match-word[aria-pressed=true]').count(),0);
 await click('peek-words');await p.locator('.match-word .term-link').first().tap();
 assert.equal(await p.locator('.match-word[aria-pressed=true]').count(),1);
 console.log('Word Lens removed, word cards, translation and answer buttons passed');
 await go('tales');for(const book of [0,1]){await click('ls-book',book);await click('ls-turn',0);await click('ls-turn',1)}
 await go('mockexam');for(const [i,answers] of [[0,[1,0,2,3,0]],[1,[1,0,2,1,3]]]){
   await click('ls-test',i);for(const n of answers)await click('ls-answer',n);await p.waitForSelector('text=5 / 5')
 }
 await click('ls-test',0);
 await p.evaluate(()=>{const t=Date.now();window.realNow=Date.now;Date.now=()=>t+125000});
 await p.waitForSelector('text=0 / 5');await p.evaluate(()=>Date.now=window.realNow);
 const word=await p.evaluate(()=>{const w=ML.deckWords()[0];ML.saveTerm(w);ML.noteMiss(w.ko);return w.ko});
 await go('recall');await click('ls-reveal');await click('ls-grade','yes');
 assert.ok(await p.evaluate(()=>ML.cardStatus(ML.deckWords()[0]).due>ML.day()));
 await go('retrylab');await click('ls-drill');await p.fill('[name=response]',word);await p.locator('[data-form=ls-check] button').click();
 await p.evaluate(()=>{ML.askServer=async()=>({read:ML.deckWords()[0].ko+' 테스트',text:'hint',more:'more'})});
 await click('ls-ai');await p.waitForSelector('text=AI hint');
 console.log('plans, lookup, texting, both stories and exams, review and AI mock');
 await go('shadowlab');await click('ls-record');await p.waitForSelector('text=Stop recording');await p.waitForTimeout(550);await click('ls-record');await p.waitForSelector('#ls-play');
 await p.evaluate(async()=>{const el=document.querySelector('#ls-play');await el.play();el.pause()});await click('ls-discard');
 assert.equal(await p.locator('#ls-play').count(),0);
 await go('sixchat');await click('six-chat',1);await click('six-chat',4);await click('six-chat',1);
 await go('sixroom');
 assert.ok(await p.evaluate(()=>ML.S.pocket.six.chat.at(-1)===1));
 await p.evaluate(()=>{ML.S.world.birthday=ML.day().slice(5);ML.render()});
 await click('events');await p.waitForSelector('[data-act=birthday-gift]');await p.keyboard.press('Escape');
 for(const id of ['bear','stone','deer','cat','duck','puppy']){
   await click('six-pick',id);await click('six-call','start');await click('six-call',1);await click('six-call','end')
 }
 await p.evaluate(()=>{window.realHour=Date.prototype.getHours;Date.prototype.getHours=()=>22;ML.bond('puppy').fp=15;ML.render()});
 assert.equal(await p.locator('main .ls-box .ls-art').count(),3);
 await click('six-night');await go('cottage');
 await p.waitForSelector('.room-friend.ls-sleep img[src*="moon-pajamas"]');
 await p.evaluate(()=>{Date.prototype.getHours=()=>8;ML.go('park')});
 await p.waitForSelector('.ls-welcome .ls-hello');
 await p.evaluate(()=>{Date.prototype.getHours=window.realHour;ML.go('cottage')});
 await p.evaluate(async()=>{ML.save();await ML.local.flush()});await p.reload();await login();
 assert.deepEqual(await p.evaluate(()=>[ML.S.pocket.six.chat.at(-1),Object.keys(ML.S.pocket.six.calls).length,ML.S.pocket.six.night]),[1,6,true]);
 await go('sixroom');await click('six-forget');await click('lang');
 assert.equal(await p.evaluate(()=>ML.S.pocket.six.chat.length),0);
 await p.evaluate(()=>{const l=ML.plan()[0],q=ML.questionPool(l)[0];ML.recordAttempt(l,q,false);ML.go('retrylab')});
 await click('ls-drill');await p.waitForSelector('[name=response]');
 assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
 console.log('synthetic recording, 6 calls, birthday, chat, sleepover setting, reload and erasure');
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
