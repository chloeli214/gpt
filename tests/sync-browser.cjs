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
 const packets=[];
 async function open(width){
  const c=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block',locale:'en-GB'});
  await c.route('**/*',r=>{
    const url=r.request().url();if(!url.startsWith(base+'/'))return r.abort();
    if(url.endsWith('/study-sync'))packets.push(r.request().postData());
    return r.continue()
  });
  const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(base);await login(p);return p
 }
 async function login(p){
  await p.fill('#gate-name','synthetic');await p.fill('[name=password]','synthetic-only');
  if(await p.locator('[name=confirm]').count())await p.fill('[name=confirm]','synthetic-only');
  await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]');
  await p.evaluate(()=>ML.go('sync'))
 }
 const act=(p,v)=>p.click('[data-act=study-action][data-v='+v+']');
 const add=(p,id)=>p.evaluate(async uid=>{
   ML.S.draft='private diary '+uid;
   ML.reward(uid,'lesson',ML.C.lessons[uid.length].id,1,1,4);ML.save();await ML.local.flush()
 },id);
 const seen=(p,id)=>p.waitForFunction(uid=>ML.S.history.some(x=>x.uid===uid),id,{timeout:15000});
 const status=p=>p.waitForFunction(()=>document.querySelector('[data-sync-status]')?.textContent.startsWith('Synced'));
 const a=await open(390),b=await open(1024);
 await add(a,'alpha');assert.equal(packets.length,0);
 await act(a,'new');await a.waitForSelector('#drawer code');const code=await a.textContent('#drawer code');await a.keyboard.press('Escape');
 await b.fill('[name=pairing]',code);await b.click('[data-form=pair-study] button');await status(b);await seen(b,'alpha');
 assert.equal(await b.evaluate(()=>ML.S.draft),'');
 console.log('opt in, encrypted pairing and private fields');
 const initial=await b.evaluate(async()=>(await ML.local.syncLink()).value.version);console.log('paired version', initial);await a.context().setOffline(true);await add(a,'bravo2');await add(b,'delta33');
 const waitVersion=async(p,v)=>{
   for(let i=0;i<70;i++){
    if(await p.evaluate(async()=> (await ML.local.syncLink()).value.version)>v)return;
    await p.waitForTimeout(150)
   }
   throw Error('version stalled')
 };
 await waitVersion(b,initial);await a.context().setOffline(false);await seen(a,'delta33');
 await waitVersion(a,initial+1);
 await b.reload();await login(b);await seen(b,'bravo2');
 for(const p of [a,b]){
   assert.equal(await p.evaluate(()=>ML.S.history.length),3);
   assert.equal(await p.evaluate(()=>ML.S.history.filter(x=>x.uid==='alpha').length),1);
   assert(!await p.evaluate(x=>JSON.stringify(ML.S).includes(x),code))
 }
 console.log('offline study and simultaneous device changes converge after reload');
 await act(b,'unlink');await b.waitForSelector('[name=pairing]');await act(a,'delete');await a.waitForSelector('[name=pairing]');
 await b.fill('[name=pairing]',code);await b.click('[data-form=pair-study] button');await b.waitForSelector('text=Code invalid',{timeout:5000});
 assert.equal(await a.evaluate(()=>ML.S.history.length),3);
 assert(!packets.some(x=>x.includes(code)||/private diary|alpha|bravo2|delta33|synthetic/.test(x)));
 assert.deepEqual(errors,[]);console.log('disconnect, cloud deletion, revoked code and local retention OK');
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
