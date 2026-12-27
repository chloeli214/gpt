// Build the static RIIZING LAND mirror only. Never deploy this to the original origin.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
await import('./build.mjs');
const {saved,proof}=await import('./free-media.mjs');
const read=file=>readFile('public/'+file,'utf8');
const put=(file,text)=>writeFile('public/'+file,text);
const edit=async(file,from,to)=>{
 const source=await read(file);
 if(!source.includes(from))throw Error('Review '+file+' before release');
 await put(file,source.replace(from,()=>to))
};
async function section(file,start,end,replacement=''){
 const source=await read(file);
 const pos=source.indexOf(start),last=end===null?source.length:source.indexOf(end,pos+start.length);
 if(pos<0||last<pos)throw Error('Unexpected section in '+file+' at '+start);
 await put(file,source.slice(0,pos)+replacement+source.slice(last))
}
const version=createHash('sha256').update(await readFile('free.mjs')).update(await readFile('free-player.js')).update(await readFile('free-voices.txt')).update(await readFile('build.mjs'));
const entries=[...saved].sort((a,b)=>a[1]-b[1]);
const index=JSON.stringify(entries);
version.update(index);
await put('app/fish.js',(await readFile('free-player.js','utf8')).replace('/*verified-index*/[]',()=>index).replace('/*verified-digests*/[]',()=>JSON.stringify(proof)));
await section('app/voices.js',"}else if(!chat&&config.engine==='cloud'",'   const preferred=',"}\n");
await edit('app/voices.js','if(chat&&!chat.local)return config.fish','if(chat&&!chat.local)return (config.fish||preview)');
await edit('app/mailbox.js','if(S.shelf.voice.fish&&S.prefs.autoVoice','if(S.shelf.voice.fish&&M.hasRecording(who,ko)&&S.prefs.autoVoice');
await section('app/home.js','  let progress=638,','  function chat(next=false)',"  const progress=Infinity;\n");
await edit('app/home.js','    refreshProgress();','');
await edit('app/home.js','Recording pending or offline','Recording unavailable offline');
await edit('app/home.js','等待錄音或網絡連線','暫時無法播放此錄音');
await section('app/tutor.js',' M.askServer=',' const personality='," M.askServer=async()=>{throw Error('offline')};\n");
await section('app/tutor.js',"(()=>{\n const M=ML,{h,T,btn}=M,models=",null);
// Course first, then licensed local dictionary shards. No personal text in fetches.
await put('app/tutor.js',await read('app/tutor.js')+'\n'+await readFile('wordbook.js','utf8'));
await edit('app/pocket.js','answer=M.builtInAnswer(q,context,id);','answer=M.builtInAnswer(q,context,id)||await M.dictionaryAnswer(q,context);');
await edit('app/pocket.js',"T('Offline · built-in tutor','離線 · 內建老師')","T('Course + dictionary','教材 + 詞典')");
await edit('app/pocket.js',"a.live?T('AI','AI'):T('Built-in','內建')","M.replySource(a)");
await edit('app/pocket.js',"${controls(a,i)}","${a.card?.origin==='NIKL'?M.sourceNotice():''}${controls(a,i)}");
await edit('app/pocket.js',"iconBtn('p-replay',i,T('Replay','重播'),'speaker')","M.replyLines(log).length?iconBtn('p-replay',i,T('Replay','重播'),'speaker'):btn('p-local',i,M.wordReader(log)?M.h(M.name(M.wordReader(log))):T('Local reading','本機朗讀'),'text-btn','speaker')");
await edit('app/pocket.js',"M.speak(M.voiceLines(a),S.prefs.speed,a.friend)","M.speak(M.replyLines(a),S.prefs.speed,a.friend)");
await edit('app/pocket.js',"M.on('p-replay',","M.on('p-local',v=>{const a=thread().log[+v],id=M.wordReader(a);if(id)M.speak(a.card.ko,S.prefs.speed,id);else M.speak(M.voiceLines(a),S.prefs.speed,a.friend,false,{local:true})});\n M.on('p-replay',");
await edit('app/pocket.js',"M.speak(M.voiceLines(answer),S.prefs.speed,id)","{const lines=M.replyLines({...answer,friend:id});if(lines.length)M.speak(lines,S.prefs.speed,id)}");
await edit('app/pocket.js','I couldn’t find that in the built-in material. Try another spelling or check the live connection.','I couldn’t match that in the course or dictionary. Try a single word, or a verb ending in 다. For example, ask “What does 금붕어 mean?”');
await edit('app/pocket.js','內建資料中找不到。請試試其他拼法或確認即時連線。','教材和詞典都找不到。請試試單一詞語或以 다 結尾的原形，例如「금붕어 是什麼意思？」');
await edit('app/pocket.js',"['설레다','보고 싶어 / 그리워'","['금붕어','설레다','보고 싶어 / 그리워'");
const wordFiles=['NOTICE.txt',...Array.from({length:32},(_,i)=>'ko'+i+'.json'),...Array.from({length:16},(_,i)=>'find'+i+'.json')];
for(const file of wordFiles)version.update(await read('wordbook/'+file));
await edit('precache.js','self.PARK_FILES = [','self.PARK_FILES = [\n'+wordFiles.map(file=>'  "./wordbook/'+file+'",').join('\n'));

await section('app/coach.js','  M.askTutor=','  M.coachError=',"  M.askTutor=async()=>{throw Error('unavailable')};\n");
await section('app/theatre.js',"  M.on('analyze-line',","  const notesForm=");
await put('app/sync.js','// No network sync in the free mirror.\n');
await section('app/main.js',"  if(['localhost','127.0.0.1'].includes(location.hostname))fetch("," S.last=M.current;M.render();",'\n');
await put('app/circle.js',[
 "(()=>{const M=ML,{T,btn}=M; M.inboxCount=async()=>null;",
 "const info=()=>M.parkPage(T('Free edition','免費版'),'<section class=\"panel\">'+M.art('bear','wave')+",
 "'<h2>'+T('Progress stays here','進度保留在這裡')+'</h2><p>'+T('This pass belongs to this browser. The original site has separate progress. Friends, automatic sync and live AI are unavailable here.','護照只存在這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI 服務。')+'</p>'+",
 "'<p>'+T('Keep an encrypted backup in Files. Restoring replaces progress for the selected pass. It does not merge two passes.','請將加密備份儲存至「檔案」。還原會取代所選護照的進度，無法合併兩本護照。')+'</p>'+",
 "btn('go','drive',T('Encrypted backup','加密備份'),'btn primary')+btn('go','studyroom',T('Study room','自習室'),'btn outline')+'</section>');",
 "M.route('circle',info);M.route('sync',info)})();"
].join('\n'));
await edit('app/life.js',"<h3>${T('Your progress','學習進度')}</h3>","<h3>${T('Your progress','學習進度')}</h3><p>${T('Free edition · This browser only. No automatic sync.','免費版 · 只存於此瀏覽器，不會自動同步。')}</p>");
await edit('app/life.js','Save the lessons, Korean audio, park music, sounds and artwork on this device.','Save the lessons, course audio, music and artwork on Wi-Fi. Save all character recordings under Korean voices.');
await edit('app/life.js','將課程、韓語錄音、音樂、音效與樂園插畫儲存到這部裝置。','請用 Wi-Fi 儲存課程、教材錄音、音樂與插畫。請在「韓語聲線」儲存所有角色錄音。');
await edit('app/accounts.js',"T('Park entrance','樂園入口')","T('Free edition','免費版')");
await edit('app/accounts.js','<h2>${title}</h2>','<h2>${title}</h2><p class="free-note">${T("This pass stays in this browser. Your original progress is separate. Friends, auto-sync and live AI are off.","護照只存於這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI。")}</p>');
await section('app/accounts.js','Moving here? Create a pass,','</p>',"Have a backup? Create a new pass, then open Settings to import it. Keep your password safe. There is no reset.','有備份嗎？請先建立新護照，再到設定匯入。請妥善保管密碼，無法重設。')}");
await put('app/style.css',await read('app/style.css')+'\n#gate-form .free-note{margin:0 0 .7rem;padding:.7rem .9rem;border:1px solid #c0ded5;border-radius:16px;background:#eff9f4;color:#315d55;font-size:.9rem;line-height:1.45;text-align:left} #gate-form .gate-top{flex-wrap:wrap;gap:6px}.circle-page img{max-width:7rem}\n');
await edit('index.html','<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">\n<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'self\'; style-src \'self\' \'unsafe-inline\'; media-src \'self\' blob: data:; img-src \'self\' blob: data:; font-src \'self\' data:; object-src \'none\'; base-uri \'none\'; form-action \'none\'">');
await edit('manifest.webmanifest','"start_url": "./index.html"','"start_url": "./"');
await edit('manifest.webmanifest','"short_name": "RIIZING LAND"','"short_name": "RIIZING Free"');
await put('robots.txt','User-agent: *\nDisallow: /\n');
// The browser may still have the previous menu in its HTTP cache. Pin the
// correct entry before taking over, even for pages using a cached index.
const menuDigest=createHash('sha256').update(await read('app/main.js')).digest('base64');
await edit('sw.js','event.waitUntil(self.skipWaiting())',`event.waitUntil((async()=>{
  const menu=new URL('./app/main.js',self.registration.scope);
  const latest=await fetch(menu,{cache:'reload',credentials:'same-origin',redirect:'error'});
  if(latest.status!==200)throw Error('Menu unavailable');
  const bytes=await latest.clone().arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if(btoa(String.fromCharCode(...new Uint8Array(digest)))!=='${menuDigest}')throw Error('Menu release mismatch');
  await (await caches.open(CACHE)).put(menu,latest);
  await self.skipWaiting()
})())`);
// Cache successful visits to published assets. Never cache private data, redirects or error pages.
await edit('sw.js','try{return await fetch(req)}catch{response=await caches.match(path)}',[
  "try{const code=/[.](js|css|html)$/.test(url.pathname)||req.mode==='navigate';",
 " const live=await fetch(req,code?{cache:'reload'}:{});",
 ' if(live.status===200&&!live.redirected&&(path.endsWith(".html")||!live.headers.get("content-type")?.includes("text/html"))){',
 '    try{await cache.put(path,live.clone())}catch{}',
 ' }return live',
 '}catch{response=await caches.match(path)}'
].join('\n'));
for(const file of (await readdir('public/app')).sort()){
 if(!file.endsWith('.js'))continue;
 const s=await read('app/'+file);
 new Script(s,{filename:file});
 if(/fetch\s*\(\s*['"]\.?\/(api|friends-api|study-sync)/.test(s))throw Error('Online call in '+file);
 version.update(s)
}
const release='free-'+version.digest('hex').slice(0,16)+'-';
await edit('precache.js','hk15-cast-',release);
// Change the worker itself so installed browsers also notice a new asset manifest.
await put('sw.js','// RIIZING LAND '+release+'\n'+await read('sw.js'));
console.log('RIIZING LAND free edition ready');
