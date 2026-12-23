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
 if(file==='precache.js')data=data.toString().replace('self.PARK_BUILD = "','self.PARK_BUILD = "hk4-');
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
