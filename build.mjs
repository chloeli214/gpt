import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const root='https://mallang-land-korean-park.lichloe214.chatgpt.site/';
const files=Object.entries(JSON.parse(await readFile('release.json','utf8')));
let done=0;
async function install(file,expected){
 let data;
 if(file==='index.html')data=await readFile(file);
 else if(process.argv[2]==='--local')data=await readFile('../mallang-land/dist/client/'+file);
 else{
  const r=await fetch(root+file,{redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error(file+' HTTP '+r.status);
  data=Buffer.from(await r.arrayBuffer())
 }
 if(createHash('sha256').update(data).digest('base64')!==expected)throw Error('Version mismatch '+file);
 if(file==='app/fish.js')data=data.toString().replace("location.hostname==='mallang-land-korean-park.lichloe214.chatgpt.site'","true");
 if(file==='precache.js')data=data.toString().replace('self.PARK_BUILD = "','self.PARK_BUILD = "hk6-');
 if(file==='app/accounts.js')data=data.toString().replace('No ChatGPT account needed.', 'Moving here? Create a pass, then import your backup in Settings.').replace('無需 ChatGPT 帳號。','轉到香港版？建立通行證後，可在設定匯入備份。');
 await mkdir(dirname('public/'+file),{recursive:true});await writeFile('public/'+file,data);
 if(++done%200===0)console.log('Verified',done)
}
async function worker(){
 while(files.length){
   const args=files.shift();
   for(let i=0;;i++){
     try{await install(...args);break}catch(e){
       if(i>=4||e.message.includes('mismatch'))throw e;
       console.log('Retry',args[0],e.message);await delay(1200*2**i)
     }
   }
 }
}
await Promise.all(Array.from({length:5},worker));
console.log('Park ready:',done)

import {cp} from 'node:fs/promises';
await cp('updates','public/app',{recursive:true});

// Rename visible copy only. Keep storage, backup identifiers and service origins stable.
for(const name of ['index.html','manifest.webmanifest',...['accounts','welcome','main','town','assessment','analytics','life','photo'].map(n=>'app/'+n+'.js')]){
  const path='public/'+name;
  const source=await readFile(path,'utf8');
  const branded=source.replaceAll('Mallang Land','RIIZING LAND').replaceAll('말랑랜드','라이징 랜드')
    .replaceAll("letters('Mallang',","letters('RIIZING',").replaceAll("letters('Land',","letters('LAND',")
    .replace('a.download=`mallang-land-', 'a.download=`riizing-land-').replace("a.download='Mallang-","a.download='RIIZING-LAND-")
    .replace('라이징 랜드 — RIIZING LAND · 我的韓語遊樂園','RIIZING LAND · 라이징 랜드')
    .replace('<title>RIIZING LAND · 라이징 랜드 · 我的韓語遊樂園</title>','<title>RIIZING LAND · 라이징 랜드</title>\n<meta name="apple-mobile-web-app-title" content="RIIZING LAND">');
  await writeFile(path,branded);
}

async function change(file,from,to){
 const path='public/'+file,src=await readFile(path,'utf8');
 if(!src.includes(from))throw Error(file+' changed');
 await writeFile(path,src.replace(from,to))
}
await change('app/accounts.js','let record=await read(id)',`// Unlock one silent context inside the submit gesture, before asynchronous login.
   try{
     const Audio=window.AudioContext||window.webkitAudioContext;
     const ctx=M.entryContext??=new Audio();
     ctx.resume().catch(()=>{});
     const pulse=ctx.createBufferSource();
     pulse.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
     pulse.connect(ctx.destination);pulse.start();
   }catch{}
   let record=await read(id)`);
await change('app/sound.js','ctx=new Audio();','ctx=M.entryContext||new Audio();delete M.entryContext;');
await change('app/main.js','S.last=M.current;M.render();',`S.last=M.current;M.render();
  if(S.audio.enabled&&!S.audio.paused&&!S.audio.muted&&S.audio.music&&!M.loadFailed)M.sound.userGesture();`);
await change('data/music.js','const prefs={muted:false,enabled:false','const prefs={entryMusic:true,muted:false,enabled:true');
await change('app/core.js','if(M.local&&!M.loadFailed)M.local.raw=null;',`const previous=M.local?.raw?.audio;
  if(previous?.enabled===false&&previous.entryMusic===undefined){
    const defaults=M.cleanAudio({});
    if(Object.keys(defaults).every(k=>k==='enabled'||k==='entryMusic'||JSON.stringify(previous[k])===JSON.stringify(defaults[k])))S.audio.enabled=true;
  }
  if(M.local&&!M.loadFailed)M.local.raw=null;`);
await change('app/main.js','M.afterExtras(route);','M.afterExtras(route);M.warmVoices?.();');

// Keep the base passport format and offline learning pack intact.
await change('app/accounts.js','M.local={name:record.name,',
  (await readFile('social/pass.inc','utf8'))+'   M.local={circleKey,name:record.name,');
await change('index.html','<script type="text/plain" data-module="./app/main.js">',
  '<script type="text/plain" data-module="./app/circle.js"></script>\n<script type="text/plain" data-module="./app/main.js">');
await change('precache.js','"hk6-','"hk8-circle-');
await change('precache.js','self.PARK_FILES = [','self.PARK_FILES = [\n  "./app/circle.js",');

// Keep the local passport format and service worker manifest compatible.
// Keep the same script paths for visitors with an older sign-in screen open.
for(const [target,modules] of [['core',['drive']],['main',['phone','briize','study','six']]]){
  const file='public/app/'+target+'.js';
  const sources=await Promise.all([...modules,target].map(id=>readFile('public/app/'+id+'.js','utf8')));
  await writeFile(file,sources.join('\n;\n'));
}
await change('precache.js','hk8-circle-','hk9-phone-');
await change('app/park.js','${map()}','${M.parkShortcuts()}${map()}');
await change('app/main.js',"  const initial=S.joined?",`  // Saved links and passes from the previous phone screen return to the park.
  if(location.hash==='#phone')history.replaceState(null,'','#park');
  if(S.last==='phone')S.last='park';
  const initial=S.joined?`);
await change('app/main.js','M.refreshGreeting();','M.parkPhase();M.refreshGreeting();');
await change('app/main.js','M.afterLife?.(route,arg);','M.afterShortcuts(route);M.afterLife?.(route,arg);');
await change('app/main.js',"['lesson','cards','dictionary'","['briize','lesson','cards','dictionary'");
await change('app/interior.js','styles:structuredClone(S.plus.styles),placed','sizes:{...S.pocket.sizes},styles:structuredClone(S.plus.styles),placed');
await change('app/interior.js',"S.world.wall=l?.wall", "S.pocket.sizes=M.cleanSizes(l?.sizes);S.world.wall=l?.wall");
await change('app/pocket.js',"const offerHidden=()=>M.current==='welcome';","const offerHidden=()=>M.current==='welcome'||(!open&&M.current==='drive');");

await change('app/accounts.js','M.local={circleKey,',(await readFile('social/link.inc','utf8'))+'   M.local={syncLink,circleKey,');
await change('app/accounts.js','rev++;recovered=false','rev++;recovered=false;M.queueStudySync?.()');
await change('app/main.js','S.last=M.current;M.render();',(await readFile('updates/sync.js','utf8'))+'\n S.last=M.current;M.render();');
await change('precache.js','hk9-phone-','hk15-cast-');

const saved=JSON.parse(await readFile('saved-voices.json','utf8')).map(([role,text])=>role+'|'+text);
await change('app/fish.js','/*saved-pairs*/[]',()=>JSON.stringify(saved));
await change('app/cards.js','const mark=(w,stage)=>','const mark=M.rateStudyWord=(w,stage)=>');
await change('app/course-map.js',"${btn('go','levels'",()=>"${btn('go','studyroom',T('Study room','自習室'),'btn primary')}${btn('go','levels'");
await change('app/lookup.js',"['trail','levels'","['studyroom','wordlens','retrylab','sixroom','sixchat','textschool','tales','shadowlab','messages','briize','trail','levels'");
await change('app/main.js','M.afterShortcuts(route);',`if(!setup){
      const target=app.querySelector('main .backbar,main .rl-bar');
      if(target)target.insertAdjacentHTML('beforeend',M.lensButton())
    }
    M.afterShortcuts(route);`);

await change('app/sound.js',"'next-track','speak',","'next-track','chat-voice','speak',");
