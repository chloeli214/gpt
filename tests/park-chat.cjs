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
 let posts=0;
 await c.route('**/*',r=>{
   const url=r.request().url();if(!url.startsWith(base+'/'))return r.abort();
   if(url.includes('/api/recordings/'))return r.fulfill({status:204});
   if(r.request().method()==='POST'){posts++;return r.abort()}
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
 const result=await p.evaluate(async()=>{
   const M=ML,scenes=new Set(),pairs=new Set(),voices=[],played=[],log=[];
   const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
   const buttons=()=>[...document.querySelectorAll('[data-act=chat-voice]')];
   const next=()=>document.querySelector('[data-act=next-moment]').click();
   const tick=()=>new Promise(r=>setTimeout(r,25));
   const voice=name=>({name,lang:'ko-KR',localService:true});
   speechSynthesis.getVoices=()=>voices;
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   speechSynthesis.speak=u=>{log.push([u.voice.name,u.text,u.pitch]);u.onend()};
   window.Audio=class{
     constructor(src){this.src=src}
     play(){played.push([this.src,this.playbackRate]);this.onended();return Promise.resolve()}
     pause(){}
   };
   for(let i=0;i<36;i++){
     const rows=buttons(),ids=rows.map(x=>x.dataset.v.split('|')[0]);
     assert(rows.length===3&&ids[0]===ids[2]&&ids[0]!==ids[1],'alternation');
     const texts=rows.map(x=>x.dataset.v.split('|')[1]);
     scenes.add(texts[0]);pairs.add(ids.slice(0,2).sort().join());
     for(let j=0;j<3;j++){
       assert(rows[j].parentElement.querySelector('b').textContent===M.name(ids[j]),'label');
       assert(M.hasRecording(ids[j],texts[j])&&ML_AUDIO[texts[j]],'inventory')
     }
     if(i===0)assert(ids.join()==='stone,deer,stone','first');
     if(i===1)assert(ids.join()==='duck,bear,duck','second');
     next()
   }
   const read=async i=>{const el=buttons()[i];el.click();for(let n=0;n<80;n++){if(document.querySelector('.chat-source').textContent)return;await tick()}throw Error('no source')};
   await read(0);await read(1);assert(played.length===2&&played[0][1]!==played[1][1],'pack');
   voices.push(voice('Korean'));
   await read(0);await read(1);assert(log.length===1&&played.length===3,'one voice');
   voices.push(voice('Korean enhanced'),voice('Korean premium'));
   await read(0);await read(1);assert(log.length===3&&log[1][0]!==log[2][0]&&log[1][0]!=='Korean'&&log[2][0]!=='Korean','pair');
   for(const f of M.friends)M.S.shelf.voice[f.id]='Korean';
   await read(0);await read(1);assert(log[3][0]===log[4][0]&&log[3][2]!==log[4][2],'manual assignment');
   const saved=M.fishAudio;
   let release;
   M.fishAudio=()=>new Promise(ok=>{release=ok});
   buttons()[0].click();next();release(URL.createObjectURL(new Blob(['cancelled'])));await tick();
   assert(played.length===3&&!document.querySelector('.chat-source').textContent,'late delivery');
   M.fishAudio=async()=>URL.createObjectURL(new Blob(['saved']));
   await read(0);assert(played[3][0].startsWith('blob:')&&played[3][1]===1&&document.querySelector('.chat-source').textContent.includes('Saved'),'saved priority');
   M.fishAudio=saved;
   return [scenes.size,pairs.size]
 });
 assert.equal(result[0],36);assert.equal(result[1],15);
 assert.equal(posts,0);assert.deepEqual(errors,[]);
 console.log('36 chats, 15 pairs, 108 line labels, 0/1/3 voices, explicit preferences, stale response, saved priority and zero generation passed')
 }finally{await browser?.close();server.kill();fs.rmSync(sandbox,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
