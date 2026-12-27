// Only already-published course recordings. No credentials, speech API, or user text.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const clips=JSON.parse(await readFile('saved-voices.json','utf8'));
export const proof=(await readFile('free-voices.txt','ascii')).trim().split('\n');
const hash=(data,format='hex')=>createHash('sha256').update(data).digest(format);
if(clips.length!==proof.length||proof.filter(x=>x!=='-').length!==2205)throw Error('Unexpected recording inventory');
const root='https://mallang-land-korean-park.lichloe214.chatgpt.site/api/recordings/';
const jobs=[];
for(const [i,[role,text]] of clips.entries()){
  if(proof[i]==='-')continue;
  if(!/^(bear|stone|deer|cat|duck|puppy)$/.test(role)||!/^[a-zA-Z0-9+/]{43}=$/.test(proof[i]))throw Error('Bad manifest');
  jobs.push({role,text,key:role+'/'+hash(text),digest:proof[i],i});
}
await mkdir('public/clips',{recursive:true});
let done=0,miss=0;
export const saved=new Map();
const maxTries=process.argv.includes('--cached')?0:3;
async function worker(){
  while(jobs.length){
    const {key,i,text,role,digest}=jobs.shift();
    const file='clips/'+i+'.mp3';
    let bytes=await readFile('public/'+file).catch(()=>null);
    if(bytes&&hash(bytes,'base64')!==digest)throw Error('Bad file '+file);
    for(let attempt=0;!bytes&&attempt<maxTries;attempt++){
      try{
        const r=await fetch(root+key,{redirect:'error',signal:AbortSignal.timeout(18000)});
        if(r.status!==200||!r.headers.get('content-type')?.startsWith('audio/mpeg')){await r.body?.cancel();throw Error('HTTP '+r.status)}
        const audio=Buffer.from(await r.arrayBuffer());
        if(hash(audio,'base64')!==digest)throw Error('Different recording');
        await writeFile('public/'+file,audio);
        bytes=audio;
      }catch(error){
        if(attempt+1<maxTries)await delay(1200*(attempt+1));
        else if(miss<8)console.warn('Skipped',i,error.message);
      }
    }
    if(bytes)saved.set(role+'|'+text,i);
    else if(++miss>=15&&saved.size===0&&maxTries)throw Error('Recording source unavailable');
    if(++done%250===0)console.log('Checked',done,'saved',saved.size);
  }
}
await Promise.all(Array.from({length:6},worker));
console.log('Verified recordings',saved.size,'unavailable',miss);
if(miss||saved.size!==2205)throw Error('Incomplete recording set');
