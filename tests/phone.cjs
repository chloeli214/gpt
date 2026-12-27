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
   browser=await playwright[engine].launch({timeout:12000,headless:true,executablePath:process.env.BROWSER_BINARY});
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
 assert.equal(await p.locator('[data-v=phone],.rl-device,.rl-apps').count(),0);
 assert.equal(await p.evaluate(()=>!!ML.routes.phone),false);
 await click('go','messages');
 assert.equal(await p.locator('[data-act=rl-say]').count(),7);
 for(const width of [320,390,820,1360]){
  await p.setViewportSize({width,height:840});
  for(const route of ['studyroom','park','outings','memories','messages','briize','drive','cafe','claw','ride','cottage','mistakes']){
    await go(route);
    const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(delta<=1,route+' overflow '+width+' by '+delta);
  }
 }
 console.log('12 pages × 4 widths');
 await go('park');await p.evaluate(()=>ML.actions.preferences());await click('rl-cycle','night');await p.keyboard.press('Escape');await go('briize');await click('rl-study','daily');
 for(let i=0;i<5;i++){await click('rl-answer');await click('rl-part');await p.keyboard.press('Escape');await click('rl-next')}
 await go('mistakes');await go('outings');await click('rl-trip',1);await click('rl-egg');
 await go('ride');await click('rl-ride');await go('cafe');await click('rl-order',2);
 await go('cottage');await click('rl-room',1);await click('rl-room',2);await click('rl-room',0);await p.evaluate(()=>{ML.S.world.placed.bed.x=1;ML.actions['piece-select']('bed')});await click('rl-resize');await click('edit-room');
 await click('rl-snap');await p.waitForSelector('a[download$=".png"]');await p.keyboard.press('Escape');
 const status=await p.evaluate(async()=>{
  const phrase='only-for-test-123';ML.S.draft='private diary';ML.save();await ML.local.flush();ML.validateBackup(ML.S);
  const blob=await ML.packPass(phrase,ML.S);
  const raw=await ML.unpackPass(phrase,blob);const copy=ML.validateBackup(raw);
  const damaged=new Uint8Array(await blob.arrayBuffer());damaged[40]^=32;
  const reject=async(p,f)=>{try{await ML.unpackPass(p,f);return false}catch{return true}};
  return [copy.draft,copy.pocket.night,await reject(phrase,new Blob([damaged])),await reject('wrong-password',blob),!(await blob.text()).includes(ML.S.draft)]
 });
 assert.deepEqual(status,['private diary',true,true,true,true]);
 await go('drive');await p.fill('[name=phrase]','only-for-test-123');await p.fill('[name=again]','only-for-test-123');
 await p.click('[data-form=secure] button');await p.waitForSelector('[data-act=drive-save]');
 await p.evaluate(async()=>{
  window.savedCopies=[];
  window.showDirectoryPicker=async()=>({getFileHandle:async(name)=>({createWritable:async()=>({write:async f=>savedCopies.push({name,f}),close:async()=>{}})})})
 });
 await go('drive');
 await p.evaluate(async()=>{const d=new FormData();d.set('syncphrase','test-phrase-example');d.set('syncagain','test-phrase-example');await ML.forms['sync-folder'](d)});
 assert.equal(await p.evaluate(async()=>{const copy=await ML.unpackPass('test-phrase-example',savedCopies[0].f);return copy.draft}),'private diary');
 await click('drive-stop');
 await p.evaluate(async()=>{ML.S.draft='newer';ML.save();await ML.local.flush();const d=new FormData();d.set('archive',savedCopies[0].f);d.set('phrase','test-phrase-example');await ML.forms.secure(d)});
 p.once('dialog',d=>d.accept());await click('drive-restore');await p.waitForSelector('#gate-name');await login();
 assert.equal(await p.evaluate(()=>ML.S.draft),'private diary');
 assert.equal(await p.evaluate(async()=>(await ML.local.recovery()).draft),'newer');
 console.log('encrypted folder writer (mock picker), restore and undo snapshot passed');
 await go('messages');await click('lang');await p.waitForSelector('text=夥伴訊息');
 await p.evaluate(async()=>{ML.S.last='phone';ML.save();await ML.local.flush();history.replaceState(null,'','#phone')});
 await p.reload();await login();
 assert.deepEqual(await p.evaluate(()=>[ML.S.pocket.night,ML.current,location.hash,ML.S.draft]),[true,'park','#park','private diary']);
 assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);console.log('5-question lesson, rooms, photo download, encrypted backup, wrong phrase, tamper, privacy, language, reload passed')
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
