// RIIZING LAND free-18feca9ee62c3b1f-
importScripts('./precache.js');
const CACHE='mallang-v1-'+self.PARK_BUILD;
const READY=new URL('./.offline-ready',self.registration.scope).href;
const offlineAssets=new Set(self.PARK_FILES.map(v=>new URL(v,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const menu=new URL('./app/main.js',self.registration.scope);
  const latest=await fetch(menu,{cache:'reload',credentials:'same-origin',redirect:'error'});
  if(latest.status!==200)throw Error('Menu unavailable');
  const bytes=await latest.clone().arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if(btoa(String.fromCharCode(...new Uint8Array(digest)))!=='3Krxdc+PmWf7ltV0xxKtx1JjTZ7kashUO3F2L2Yr4Xg=')throw Error('Menu release mismatch');
  await (await caches.open(CACHE)).put(menu,latest);
  await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await clients.claim();
  const old=(await caches.keys()).filter(key=>key.startsWith('mallang-v1-')&&key!==CACHE);
  const hadPack=await caches.match(READY);
  if(hadPack)try{await download()}catch{return}
  await Promise.all(old.map(key=>caches.delete(key)));
})()));
async function download(port){
  const cache=await caches.open(CACHE);
  const files=[...offlineAssets];
  let done=0;
  async function fetchNext(){
    while(files.length){
      const url=files.pop();
      if(!await cache.match(url)){
        // The online host redirects /index.html to the canonical home URL.
        const home=new URL('./index.html',self.registration.scope).href;
        const response=await fetch(url===home?self.registration.scope:url,{cache:'reload',credentials:'same-origin'});
        if(!response.ok||response.redirected||(!url.endsWith('.html')&&response.headers.get('content-type')?.includes('text/html')))throw Error('asset');
        await cache.put(url,response);
      }
      port?.postMessage({progress:++done,total:offlineAssets.size});
    }
  }
  await Promise.all(Array.from({length:6},fetchNext));
  await cache.put(READY,new Response(self.PARK_BUILD));
}
self.addEventListener('message',e=>{
  if(e.data?.action!=='download')return;
  const port=e.ports[0];e.waitUntil(download(port).then(()=>port.postMessage({ok:true}),()=>port.postMessage({ok:false})));
});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return;
  // SVG fragment identifiers control animation, but share one cached file.
  url.hash='';
  const path=req.mode==='navigate'?new URL('./index.html',self.registration.scope).href:url.href;
  if(!offlineAssets.has(path))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    let response=await cache.match(path);
    if(!response){
      try{const code=/[.](js|css|html)$/.test(url.pathname)||req.mode==='navigate';
 const live=await fetch(req,code?{cache:'reload'}:{});
 if(live.status===200&&!live.redirected&&(path.endsWith(".html")||!live.headers.get("content-type")?.includes("text/html"))){
    try{await cache.put(path,live.clone())}catch{}
 }return live
}catch{response=await caches.match(path)}
    }
    if(!response)return Response.error();
    const range=req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/);
    if(range){
      const data=await response.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],data.byteLength-1):data.byteLength-1;
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.byteLength}});
      return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':response.headers.get('content-type')||'audio/mp4','Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
    }
    return response;
  })());
});
