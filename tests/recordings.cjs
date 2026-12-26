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
 const c=await browser.newContext({viewport:{width:375,height:820},locale:'en-GB',serviceWorkers:'block',isMobile:true,hasTouch:true});
 // Run from project root with CLIPS pointing at 1.mp3 ... N.mp3 in manifest order.
 const plan=require('../saved-voices.json'),start=Number(process.env.START||1),list=plan.slice(start-1,Number(process.env.END||plan.length)),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
 const files=new Map(list.map(([role,t],i)=>['/api/recordings/'+role+'/'+hash(t),path.resolve(process.env.CLIPS,(i+start)+'.mp3')]));
 assert.ok(list.length);assert.equal(files.size,list.length);
 let posts=0,gets=0,miss=false;
 await c.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==base)return r.abort();
   if(r.request().method()==='POST'){if(u.pathname==='/api/fish')posts++;return r.abort()}
   if(files.has(u.pathname)){
     gets++;
     return miss?r.fulfill({status:204}):r.fulfill({path:files.get(u.pathname),contentType:'audio/mpeg'})
   }
   return r.continue()
 });
 const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const login=async()=>{
  await p.fill('#gate-name','Pocket');await p.fill('[name=password]','synthetic-only');if(await p.locator('[name=confirm]').count())await p.fill('[name=confirm]','synthetic-only');
  await p.click('#gate-form [type=submit]');await p.waitForFunction(()=>window.ML?.go);
  if(await p.locator('.setup-bar').count())await p.click('.setup-bar [data-v=park]')
 };
 await p.goto(base);await login();await p.evaluate(()=>ML.go('sync'));
 // A miss must never be cached. Make the same clip available without reloading the page.
 assert.ok(await p.evaluate(items=>items.every(([id,t])=>ML.hasRecording(id,t)),plan));
 miss=true;
 assert.equal(await p.evaluate(async([id,t])=>{
   const pick=ML.pickVoice,speak=speechSynthesis.speak;
   let heard='';
   ML.pickVoice=()=>({});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
   speechSynthesis.speak=u=>{heard=u.text;u.onend()};
   await ML.speak(t,1,id);
   ML.pickVoice=pick;speechSynthesis.speak=speak;
   return heard
 },list[0]),list[0][1]);
 assert.equal(gets,1);assert.equal(posts,0);miss=false;gets=0;
 console.log('queued routes',plan.length,'local speech on miss, retry in same tab');
 const check=async(cold)=>p.evaluate(async({list,cold})=>{
   const ctx=new AudioContext(),results=[],blobs=new Map(),create=URL.createObjectURL;
   URL.createObjectURL=b=>{const url=create.call(URL,b);blobs.set(url,b);return url};
   let i=0;
   async function worker(){
     while(i<list.length){
       const k=i++,[role,t]=list[k];
       const src=await ML.speechSource(t,role,new AbortController().signal);
       if(!src?.startsWith('blob:'))throw Error('missing '+(k+1)+' '+src);
       const bytes=await blobs.get(src).arrayBuffer();blobs.delete(src);
       const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
       results[k]={sha};
       if(cold){
         const buf=await ctx.decodeAudioData(bytes);
         let peak=0;
         for(const x of buf.getChannelData(0))peak=Math.max(peak,Math.abs(x));
         if(!(peak>0&&buf.duration>0))throw Error('silent '+(k+1));
         const a=new Audio(src);a.muted=true;await a.play();a.pause();a.removeAttribute('src');a.load();
         Object.assign(results[k],{peak,seconds:buf.duration})
       }
       URL.revokeObjectURL(src)
     }
   }
   await Promise.all(Array.from({length:4},worker));URL.createObjectURL=create;await ctx.close();return results
 },{list,cold});
 const expected=[...files.values()].map(f=>hash(fs.readFileSync(f)));
 const cold=await check(true);
 assert.deepEqual(cold.map(x=>x.sha),expected);
 assert.equal(gets,list.length);
 console.log('decoded and started',cold.length,'saved requests',gets);
 const warm=await check(false);
 assert.deepEqual(warm.map(x=>x.sha),expected);
 assert.equal(gets,list.length);
 console.log('cache hits',warm.length);
 const race=()=>p.evaluate(async([role,t])=>{
   const pair=await Promise.all([0,1].map(()=>ML.fishAudio(t,role,new AbortController().signal,false)));
   pair.forEach(s=>s&&URL.revokeObjectURL(s));return pair.filter(Boolean).length
 },list[0]);
 await p.evaluate(()=>Object.defineProperty(window,'caches',{value:undefined}));
 assert.equal(await race(),2);assert.equal(gets,list.length+1);
 miss=true;assert.equal(await race(),0);assert.equal(gets,list.length+2);
 assert.equal(posts,0);assert.deepEqual(errors,[]);
 console.log('concurrent play, no cache, missing recording passed. Generation requests',posts);
 if(process.env.RESULTS)fs.writeFileSync(process.env.RESULTS,JSON.stringify(cold))
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
