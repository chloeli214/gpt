const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const engine=process.env.ENGINE||'chromium';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const port=Number(process.env.PORT||43789);
const base='http://127.0.0.1:'+port;
const fs=require('node:fs'),path=require('node:path');
const sandbox=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'circle-preview-'));
const testDb=path.join(sandbox,'synthetic.sqlite');
const server=spawn(process.execPath,['server.mjs','--local-friends'],{
  env:{...process.env,PORT:String(port),RENDER_EXTERNAL_HOSTNAME:'',FRIENDS_LOCAL_FILE:testDb},stdio:['ignore','pipe','inherit']
});
(async()=>{
 let browser;
 try{
   await new Promise((resolve,reject)=>{
     server.stdout.once('data',resolve);
     server.once('exit',()=>reject(Error('test server stopped')));
   });
   browser=await playwright[engine].launch({timeout:12000,headless:true,executablePath:process.env.BROWSER_BINARY});
   const errors=[];
   const click=(p,a)=>p.locator('[data-act="circle-'+a+'"]').first().click();
   const login=async p=>{
     await p.fill('#gate-name','Synthetic');
     await p.fill('[name=password]','synthetic-only');
     if(await p.locator('[name=confirm]').count())await p.fill('[name=confirm]','synthetic-only');
     await p.click('#gate-form [type=submit]');
     await p.waitForFunction(()=>window.ML?.go&&ML.routes.circle);
     if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]');
     await p.click('.user-pic[data-v=cottage]');
     await p.click('[data-act=go][data-v=circle]');
   };
   const make=async width=>{
     const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,locale:'en-GB',serviceWorkers:'block'});
     await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
     const p=await ctx.newPage();
     p.setDefaultTimeout(6500);
     p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
     p.on('dialog',d=>d.accept());
     await p.goto(base);
     await login(p);
     await click(p,'join');
     const code=await p.locator('.circle-code').first().textContent();
     return {p,code};
   };
   const {p:a,code:A}=await make(375),{p:b,code:B}=await make(1100);
   assert.notEqual(A,B);
   console.log('separate identities');
   const ready=p=>p.waitForSelector('.circle-page:not([aria-busy=true]) [data-act=circle-list]');
   const keepPosition=async(p,locator,check)=>{
     await locator.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
     const before=await p.evaluate(()=>scrollY);
     assert.ok(before>50,'scroll precondition '+before);
     await locator.click();
     await check();
     const after=await p.evaluate(()=>({y:scrollY,limit:document.documentElement.scrollHeight-innerHeight}));
     assert.ok(after.y>0 && Math.abs(Math.min(before,after.limit)-after.y)<155,
       'unexpected scroll '+JSON.stringify({before,after}));
   };
   const refresh=async p=>{await click(p,'list');await ready(p)};
   const add=async()=>{
     await a.fill('[name=friend-code]',B);
     await a.click('[data-form=circle-add] button');
     await a.waitForSelector('[data-act=circle-cancel]');
     await refresh(b);
   };
   await add();await click(b,'decline');await ready(b);await refresh(a);
   await add();await click(b,'accept');await ready(b);
   assert.equal(await b.locator('[data-act=circle-visit]').count(),0);
   for(const field of ['room','badges','streak']){
     await keepPosition(b,b.locator('[data-act=circle-share][data-v='+field+']'),
       ()=>b.waitForSelector('[data-act=circle-hide][data-v='+field+']'));
   }
   await refresh(a);
   assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click(a,'visit');await a.waitForSelector('.room-piece img');
   await a.setViewportSize({width:375,height:370});
   await keepPosition(a,a.locator('[data-act=circle-sticker]').first(),()=>a.waitForSelector('text=Sticker delivered'));
   await a.setViewportSize({width:375,height:850});
   await click(a,'list');await click(a,'challenge');
   await a.waitForSelector('text=Challenge sent');
   await refresh(b);
   await b.waitForSelector('text=Stickers this week');
   const correct={'안녕하세요.':'Hello','사과':'Apple','내일 만나요.':'See you tomorrow','도서관':'Library',
     '같이 갈까요?':'Shall we go together?','비가 와요.':'It is raining','주말':'Weekend'};
   const word=await b.locator('.circle-quiz h3').textContent();
   const choice=b.locator('.circle-quiz').getByRole('button',{name:correct[word],exact:true});
   await keepPosition(b,choice,()=>ready(b));
   assert.ok((await b.locator('.circle-quiz').textContent()).includes('Correct! '+correct[word]));
   assert.equal(await b.locator('[data-act=circle-answer]').count(),0);
   console.log('decline, accept, sharing, visit, sticker and Korean challenge');
   const note=async(p,kind,n)=>{
     const item=p.locator('[data-act=circle-note][data-v*="|'+kind+'|"]').nth(n);
     await item.evaluate(el=>{el.closest('details').open=true});await item.click();await ready(p)
   };
   await note(a,'gift',1);await note(a,'card',2);await note(a,'pose',2);await note(a,'words',1);
   await refresh(b);await note(b,'words',2);await note(b,'pose',4);
   await b.click('[data-act=rl-pair]');await b.click('[data-act=rl-frame]');await b.click('[data-act=rl-print]');
   await b.waitForSelector('a[download$=".png"]');await b.keyboard.press('Escape');
   assert((await b.locator('.rl-social').textContent()).includes('🍪'));
   console.log('two-way friend notes, paired photo print, duel');
   const localPub=()=>a.evaluate(async()=>{
     await ML.local.flush();
     const {state}=await ML.local.circleKey();
     if(JSON.stringify(ML.S).includes(state.key.secret))throw Error('key in pass');
     return state.key.pub
   });
   const old=await localPub();
   await click(a,'rotate');await ready(a);
   assert.notEqual(await localPub(),old);
   await a.reload();await login(a);
   assert.equal(await a.locator('.circle-code').first().textContent(),A);
   await a.click('.circle-page details summary');
   await click(a,'remove');await ready(a);
   assert.equal(await a.locator('[data-act=circle-visit]').count(),0);
   await add();await click(b,'accept');await ready(b);await refresh(a);
   await a.click('[data-act=lang]');
   await a.waitForSelector('text=我的好友碼');
   await b.click('.circle-page details summary');
   await keepPosition(b,b.locator('[data-act=circle-block]'),()=>b.waitForSelector('[data-act=circle-unblock]'));
   await click(a,'visit');await a.waitForSelector('.circle-page [role=alert]');
   assert.equal(await a.locator('.room-piece').count(),0);
   await click(b,'leave');await b.waitForSelector('[data-act=circle-join]');
   assert.equal(await b.evaluate(async()=>(await ML.local.circleKey()).state),null);
   await b.reload();await login(b);
   await b.waitForSelector('[data-act=circle-join]');
   await click(b,'join');await ready(b);
   assert.notEqual(await b.locator('.circle-code').first().textContent(),B);
   assert.equal(await b.locator('[data-act=circle-hide]').count(),0);
   // Hold the first signed packet outside the server. Recovery on reload
   // must commit the same pending key before the original can arrive.
   const vault=p=>p.evaluate(async()=>{
     const {state}=await ML.local.circleKey();
     return state&&{pub:state.key.pub,pending:state.pending?.pub,me:state.me}
   });
   const lost=async(p,deliver)=>{
     let captured;
     const intercept=async route=>{
       const req=route.request();
       if(req.postDataJSON().action!=='rotate')return route.continue();
       captured={headers:await req.allHeaders(),data:req.postData()};
       if(deliver)assert.equal((await route.fetch()).status(),200);
       await route.abort()
     };
     await p.route('**/friends-api',intercept);
     await click(p,'rotate');
     await p.waitForSelector('.circle-page [role=alert]');
     await p.unroute('**/friends-api',intercept);
     assert.ok(captured);
     return captured
   };
   for(const deliver of [false,true]){
     const original=await lost(b,deliver);
     const before=await vault(b);
     assert.ok(before.pending);
     await b.reload();await login(b);await ready(b);
     assert.deepEqual(await vault(b),{me:before.me,pub:before.pending,pending:undefined});
     if(!deliver){
       const late=await b.context().request.post(base+'/friends-api',original);
       assert.equal(late.status(),401)
     }
     await refresh(b);
     assert.equal(await b.locator('.circle-code').first().textContent(),before.me)
   }
   console.log('delayed delivery and lost committed reply across reload');
   const other=async suppress=>{
     const tab=await b.context().newPage();
     tab.setDefaultTimeout(6500);
     tab.on('pageerror',e=>errors.push(e.message));
     tab.on('dialog',d=>d.accept());
     if(suppress)await tab.addInitScript(()=>{
       window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)
     });
     await tab.goto(base);await login(tab);await ready(tab);
     return tab
   };
   const live=await other(false);
   const stale=await other(true);
   const earlier=await vault(b);
   await click(b,'leave');await b.waitForSelector('[data-act=circle-join]');
   await live.waitForSelector('.circle-page [role=alert]');
   await click(b,'join');await ready(b);
   const replacement=await vault(b);
   assert.notEqual(replacement.me,earlier.me);
   assert.equal(await stale.locator('.circle-code').first().textContent(),earlier.me);
   const attempts=[];
   stale.on('request',r=>{if(r.url()===base+'/friends-api')attempts.push(r.postDataJSON().action)});
   await click(stale,'leave');
   await stale.waitForSelector('.circle-page [role=alert]');
   assert.deepEqual(attempts,[]);
   assert.deepEqual(await vault(b),replacement);
   await refresh(stale);
   assert.equal(await stale.locator('.circle-code').first().textContent(),replacement.me);
   assert.deepEqual(attempts,['list']);
   await refresh(b);
   assert.equal(await b.locator('.circle-code').first().textContent(),replacement.me);
   console.log('cross-tab notification and stale destructive confirmation without storage events');
   // Two readers recover the same interrupted rotation. Only one can write
   // the final IndexedDB envelope, and both must converge on its identity.
   await lost(b,false);
   const outstanding=await vault(b);
   await Promise.all([click(b,'list'),click(stale,'list')]);
   await b.waitForFunction(async()=>!(await ML.local.circleKey()).state.pending);
   for(const tab of [b,stale]){
     await tab.waitForSelector('[data-act=circle-list]');
     await refresh(tab);
     assert.equal((await vault(tab)).pub,outstanding.pending);
     assert.equal(await tab.locator('.circle-code').first().textContent(),replacement.me)
   }
   console.log('concurrent rotation recovery in shared IndexedDB');
   await live.close();await stale.close();
   await lost(b,false);
   const saved=await vault(b);
   await b.evaluate(()=>{const real=Date.now;window.restoreClock=()=>{Date.now=real};Date.now=()=>real()+300000});
   await click(b,'list');
   await b.waitForSelector('text=Check automatic date and time');
   assert.equal(await b.locator('[data-act=circle-forget]').count(),0);
   assert.deepEqual(await vault(b),saved);
   await b.evaluate(()=>window.restoreClock());
   // Expire the synthetic record and run the real cleanup transaction.
   const {store}=await import('../social/sqlite.mjs');
   const {cleanup}=await import('../social/service.mjs');
   const db=store(testDb);
   try{
     await db.transaction(q=>q('UPDATE rl_people SET valid_until=1 WHERE code=?',saved.me));
     await cleanup(db.transaction)
   }finally{db.close()}
   await b.reload();await login(b);
   await b.waitForSelector('[data-act=circle-forget]');
   assert.deepEqual(await vault(b),saved);
   await click(b,'forget');await b.waitForSelector('[data-act=circle-join]');
   assert.equal(await vault(b),null);
   await click(b,'join');await ready(b);
   assert.notEqual((await vault(b)).me,saved.me);
   assert.equal(await b.locator('[data-act=circle-hide]').count(),0);
   console.log('clock error preserves keys, confirmed expiry permits fresh private enrollment');
   // Drop a real join response before the browser can persist the assigned code.
   const interruptJoin=async(deliver=true)=>{
     await click(b,'leave');await b.waitForSelector('[data-act=circle-join]');
     let packet,me;
     const intercept=async route=>{
       const req=route.request();
       if(req.postDataJSON().action!=='join')return route.continue();
       packet={headers:await req.allHeaders(),data:req.postData()};
       if(deliver){
         const res=await route.fetch();
         assert.equal(res.status(),200);
         me=(await res.json()).me
       }
       await route.abort()
     };
     await b.route('**/friends-api',intercept);
     await click(b,'join');await b.waitForSelector('.circle-page [role=alert]');
     await b.unroute('**/friends-api',intercept);
     assert.ok(await b.evaluate(async()=>{
       const {state}=await ML.local.circleKey();
       return state.joining&&!state.me
     }));
     return {packet,me,pub:(await vault(b)).pub}
   };
   const interrupted=await interruptJoin();
   const expired=store(testDb);
   try{
     await expired.transaction(q=>q('UPDATE rl_people SET valid_until=1 WHERE code=?',interrupted.me));
     await cleanup(expired.transaction)
   }finally{expired.close()}
   await b.reload();await login(b);
   await b.waitForSelector('.circle-page [role=alert]');
   assert.equal((await vault(b)).pub,interrupted.pub);
   assert.equal(await b.locator('[data-act=circle-forget]').count(),1,'expired pending enrollment must offer confirmed erasure');
   await click(b,'forget');await b.waitForSelector('[data-act=circle-join]');
   await click(b,'join');await ready(b);
   assert.notEqual((await vault(b)).me,interrupted.me);
   assert.equal(await b.locator('[data-act=circle-hide]').count(),0);
   const active=await interruptJoin();
   await b.evaluate(()=>{const real=Date.now;window.restoreClock=()=>{Date.now=real};Date.now=()=>real()-300000});
   await click(b,'list');await b.waitForSelector('text=Check automatic date and time');
   assert.equal(await b.locator('[data-act=circle-forget]').count(),0);
   assert.equal((await vault(b)).pub,active.pub);
   await b.evaluate(()=>window.restoreClock());
   await refresh(b);
   assert.equal((await vault(b)).me,active.me);
   const delayed=await interruptJoin(false);
   const dual=await other(true);
   await refresh(b);
   const late=await b.context().request.post(base+'/friends-api',delayed.packet);
   assert.equal(late.status(),200);
   const assigned=(await late.json()).me;
   for(const tab of [b,dual]){
     assert.equal((await vault(tab)).pub,delayed.pub);
     assert.equal(await tab.locator('.circle-code').first().textContent(),assigned)
   }
   await dual.close();
   console.log('interrupted enrollment, confirmed expiry, skew recovery, delayed join across tabs');
   assert.deepEqual(errors,[]);
   console.log(engine,'passed reload, language switch, stale visit after block');
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
