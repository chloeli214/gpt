// Keep HTTP caching enabled. Playwright request interception disables the cache.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createHash}=require('node:crypto');
const worker=readFileSync('public/sw.js','utf8'),manifest=readFileSync('public/precache.js','utf8');
const entry=readFileSync('public/app/main.js');
const version=manifest.match(/PARK_BUILD = "([^"]+)"/)[1];
const hash=b=>createHash('sha256').update(b).digest('hex');
const old='document.body.innerHTML="<button>Word lens</button>"';
let warm=true,base,entryRequests=0;
const server=createServer((req,res)=>{
 const url=new URL(req.url,base);
 if(req.method!=='GET'||!url.href.startsWith(base))return res.writeHead(403).end();
 const file=url.pathname.slice('/gpt/'.length);
 const headers={'Cache-Control':'max-age=600','Content-Type':'text/javascript'};
 if(!file)return res.writeHead(200,{...headers,'Content-Type':'text/html'}).end('<!doctype html><title>Menu test</title><body><script src="./app/main.js"></script>');
 if(file==='app/main.js'){entryRequests++;return res.writeHead(200,headers).end(warm?old:entry)}
 if(file==='sw.js')return res.writeHead(200,headers).end(worker);
 if(file==='precache.js')return res.writeHead(200,headers).end(manifest);
 return res.writeHead(404).end()
});
(async()=>{
 let browser;
 try{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  base='http://127.0.0.1:'+server.address().port+'/gpt/';
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  await page.goto(base);
  await page.getByText('Word lens').waitFor();
  warm=false;
  assert.equal(await page.evaluate(()=>fetch('./app/main.js').then(r=>r.text())),old);
  assert.equal(entryRequests,1,'the stale response must come from HTTP cache');
  await page.evaluate(async()=>{
   await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))
  });
  const menu=()=>page.evaluate(()=>fetch('./app/main.js').then(r=>r.text()));
  const fresh=await menu();
  assert.equal(hash(fresh),hash(entry),'the new worker must not preserve the stale menu');
  assert(!fresh.includes('ls-lens'));
  await page.waitForFunction(async key=>!!await (await caches.open(key)).match('./app/main.js'),'mallang-v1-'+version);
  await page.context().setOffline(true);
  assert.equal(hash(await menu()),hash(entry));
  assert.equal(entryRequests,2,'offline menu comes from the updated pack');
  console.log('Cold worker, warm 600-second HTTP cache, current menu and offline replay passed');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
