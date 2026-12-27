// Build the static RIIZING LAND mirror only. Never deploy this to the original origin.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
await import('./build.mjs');
const {saved}=await import('./free-media.mjs');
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
await put('app/fish.js',(await readFile('free-player.js','utf8')).replace('/*verified-index*/[]',()=>index));
await section('app/voices.js',"}else if(!chat&&config.engine==='cloud'",'   const preferred=',"}\n");
await edit('app/voices.js','if(chat&&!chat.local)return config.fish','if(chat&&!chat.local)return (config.fish||preview)');
await section('app/home.js','  let progress=638,','  function chat(next=false)',"  const progress=Infinity;\n");
await edit('app/home.js','    refreshProgress();','');
await edit('app/home.js','Recording pending or offline','Recording unavailable offline');
await edit('app/home.js','等待錄音或網絡連線','暫時無法播放此錄音');
await section('app/tutor.js',' M.askServer=',' const personality='," M.askServer=async()=>{throw Error('offline')};\n");
await section('app/tutor.js',"(()=>{\n const M=ML,{h,T,btn}=M,models=",null);
await section('app/coach.js','  M.askTutor=','  M.coachError=',"  M.askTutor=async()=>{throw Error('unavailable')};\n");
await section('app/theatre.js',"  M.on('analyze-line',","  const notesForm=");
await put('app/sync.js','// No network sync in the free mirror.\n');
await section('app/main.js',"  if(['localhost','127.0.0.1'].includes(location.hostname))fetch("," S.last=M.current;M.render();",'\n');
await edit('app/main.js',"T('Notifications','通知')","T('On this device','這部裝置')");
await edit('app/main.js',"T('Park friends','樂園好友')","T('Friends offline','好友功能離線')");
await put('app/circle.js',[
 "(()=>{const M=ML,{T,btn}=M; M.inboxCount=async()=>null;",
 "const info=()=>M.phonePage(T('Free edition','免費版'),'<section class=\"panel\">'+M.art('bear','wave')+",
 "'<h2>'+T('Progress stays here','進度保留在這裡')+'</h2><p>'+T('This pass belongs to this browser. The original site has separate progress. Friends, automatic sync and live AI are unavailable here.','護照只存在這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI 服務。')+'</p>'+",
 "'<p>'+T('Keep an encrypted backup in Files. Restoring replaces progress for the selected pass. It does not merge two passes.','請將加密備份儲存至「檔案」。還原會取代所選護照的進度，無法合併兩本護照。')+'</p>'+",
 "btn('go','drive',T('Encrypted backup','加密備份'),'btn primary')+btn('go','studyroom',T('Study room','自習室'),'btn outline')+'</section>');",
 "M.route('circle',info);M.route('sync',info)})();"
].join('\n'));
await edit('app/life.js',"<h3>${T('Your progress','學習進度')}</h3>","<h3>${T('Your progress','學習進度')}</h3><p>${T('Free edition · This browser only. No automatic sync.','免費版 · 只存於此瀏覽器，不會自動同步。')}</p>");
await edit('app/life.js','Save the lessons, Korean audio, park music, sounds and artwork on this device.','Save the lessons, course audio, music and artwork on Wi-Fi. Character recordings are saved separately as you play them.');
await edit('app/life.js','將課程、韓語錄音、音樂、音效與樂園插畫儲存到這部裝置。','請用 Wi-Fi 儲存課程、教材錄音、音樂與插畫。播放過的角色錄音會另外儲存。');
await edit('app/accounts.js',"T('Park entrance','樂園入口')","T('Free edition','免費版')");
await edit('app/accounts.js','<h2>${title}</h2>','<h2>${title}</h2><p class="free-note">${T("This pass stays in this browser. Your original progress is separate. Friends, auto-sync and live AI are off.","護照只存於這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI。")}</p>');
await section('app/accounts.js','Moving here? Create a pass,','</p>',"Have a backup? Create a new pass, then open Settings to import it. Keep your password safe. There is no reset.','有備份嗎？請先建立新護照，再到設定匯入。請妥善保管密碼，無法重設。')}");
await put('app/style.css',await read('app/style.css')+'\n#gate-form .free-note{margin:0 0 .7rem;padding:.7rem .9rem;border:1px solid #c0ded5;border-radius:16px;background:#eff9f4;color:#315d55;font-size:.9rem;line-height:1.45;text-align:left} #gate-form .gate-top{flex-wrap:wrap;gap:6px}.circle-page img{max-width:7rem}\n');
await edit('index.html','<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">\n<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'self\'; style-src \'self\' \'unsafe-inline\'; media-src \'self\' blob: data:; img-src \'self\' blob: data:; font-src \'self\' data:; object-src \'none\'; base-uri \'none\'; form-action \'none\'">');
await edit('manifest.webmanifest','"start_url": "./index.html"','"start_url": "./"');
await edit('manifest.webmanifest','"short_name": "RIIZING LAND"','"short_name": "RIIZING Free"');
await put('robots.txt','User-agent: *\nDisallow: /\n');
// Cache successful visits to published assets. Never cache private data, redirects or error pages.
await edit('sw.js','try{return await fetch(req)}catch{response=await caches.match(path)}',[
 'try{const live=await fetch(req);',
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
await edit('precache.js','hk15-cast-', 'free-'+version.digest('hex').slice(0,16)+'-');
console.log('RIIZING LAND free edition ready');
