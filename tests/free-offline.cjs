const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const engine=process.env.ENGINE||'chromium';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const port=Number(process.env.PORT||43789);
const base='http://127.0.0.1:'+port+'/gpt/';
const fs=require('node:fs'),path=require('node:path');
const sandbox=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'circle-preview-'));
const testDb=path.join(sandbox,'synthetic.sqlite');
const server=spawn(process.execPath,['subpath.mjs',String(port)],{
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
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',locale:'en-GB'});
 await c.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 const login=async()=>{
  await p.fill('#gate-name','Offline');await p.fill('[name=password]','offline-test');if(await p.locator('[name=confirm]').count())await p.fill('[name=confirm]','offline-test');
  await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]')
 };
 await p.goto(base);await login();
 const pack=await p.evaluate(async()=>{
   const sw=await navigator.serviceWorker.ready;
   return new Promise(resolve=>{
    const ch=new MessageChannel();let count=0;
    ch.port1.onmessage=e=>{if(e.data.progress)count=e.data.progress;if('ok' in e.data)resolve([e.data.ok,count])};
    sw.active.postMessage({action:'download'},[ch.port2]);
    setTimeout(()=>resolve([false,count]),90000);
   })
 });
 assert.deepEqual(pack,[true,1898]);console.log('Cached',pack[1]);
 await c.setOffline(true);await p.reload();await login();
 const translation=await p.evaluate(async()=>[(await ML.dictionaryAnswer('金魚'))?.card?.ko,(await ML.dictionaryAnswer('what does 복숭아 mean?'))?.card?.en]);
 assert.deepEqual(translation,['금붕어','peach']);
 for(const r of ['studyroom','shadowlab','tales','mockexam','wordlens','recall','retrylab','sixroom','sixchat','textschool','messages','briize','cottage','outings','place/cafe','place/wheel','place/garden','place/theatre','place/arcade','place/post']){
  await p.evaluate(v=>ML.go(v),r);assert.equal(await p.evaluate(()=>ML.current),r)
 }
 assert.deepEqual(errors,[]);console.log('Offline study and companions, sign-in, messages, club, home, outings and six attractions OK')
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
