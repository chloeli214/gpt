import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandlers,origin} from '../social/runtime.mjs';
import {store} from '../social/sqlite.mjs';
import {fixture} from './actors.mjs';

const site={id:'synthetic-site',name:'riizing-land',url:origin};
const deploy={context:'production',published:true};
const context={site,deploy};
const env={SITE_ID:site.id,URL:origin,RIIZING_FRIENDS_SITE_ID:site.id,
  NETLIFY_DB_URL:'in-memory-only',RIIZING_FRIENDS:'enabled',RIIZING_FRIENDS_CLEANUP:'enabled'};
const request=(url=origin,from=origin)=>new Request(url+'/friends-api',{method:'POST',headers:{
  origin:from,'content-type':'application/json','x-nf-deploy-context':'production','x-nf-deploy-published':'true'
},body:'{}'});

test('published context works without build CONTEXT, rejects previews, manual preview schedules and retired deploys even with cached pool',async t=>{
  const db=store();t.after(db.close);
  let opened=0,swept=0;
  const h=createHandlers(env,async()=>{opened++;return fn=>{swept++;return db.transaction(fn)}});
  // Auth rejection rather than a disabled service. All requests stay in memory.
  assert.equal((await h.api(request(),context)).status,401);
  await h.sweep(null,context);
  for(const bad of [null,{}, {site}, {deploy}, {site,deploy:{context:'production'}},
    ...['deploy-preview','branch-deploy','dev',''].map(name=>({site,deploy:{...deploy,context:name}})),
    ...[false,null,'true',1].map(published=>({site,deploy:{...deploy,published}})),
    ...[{name:'other'},{id:'other'},{url:'https://preview.invalid'}].map(s=>({deploy,site:{...site,...s}}))]){
    assert.equal((await h.api(request(),bad)).status,503);
    await h.sweep(request(),bad)
  }
  assert.equal(opened,1);assert.equal(swept,1);
});
test('no fallback to build context, wrong site, missing settings, preview host or spoofed origin',async()=>{
  let opens=0;
  const open=()=>{opens++;throw Error('unexpected connection')};
  for(const patch of [{URL:'https://example.invalid'},{SITE_ID:'wrong'},{RIIZING_FRIENDS_SITE_ID:'another'},
    {RIIZING_FRIENDS_SITE_ID:''},{NETLIFY_DB_URL:''},{RIIZING_FRIENDS:'',RIIZING_FRIENDS_CLEANUP:''}]){
    const h=createHandlers({...env,...patch},open);
    assert.equal((await h.api(request(),context)).status,503);
    await h.sweep(null,context);
  }
  const h=createHandlers({...env,CONTEXT:'production'},open);
  assert.equal((await h.api(request(),undefined)).status,503);
  await h.sweep(null,{site,deploy:{context:'deploy-preview',published:true}});
  assert.equal((await h.api(request('https://preview.invalid'),context)).status,403);
  assert.equal((await h.api(request(origin,'https://preview.invalid'),context)).status,403);
  assert.equal(opens,0)
});
test('API disabled, cleanup independent, private data expires during shutdown',async t=>{
  const db=store();t.after(db.close);
  const f=fixture(db,Date.now()-100*86400000);
  const a=f.actor(),b=f.actor();
  await a('join');const {me}=await b('join');await a('share',{field:'streak',value:5});
  await a('request',{peer:me});
  const count=()=>db.transaction(q=>q('SELECT * FROM rl_people'));
  const h=createHandlers({...env,RIIZING_FRIENDS:'disabled'},()=>db.transaction);
  assert.equal((await h.api(request(),context)).status,503);
  await h.sweep(null,{site,deploy:{...deploy,published:false}});
  assert.equal((await count()).length,2);
  await h.sweep(null,context);
  assert.deepEqual(await count(),[]);
  assert.deepEqual(await db.transaction(q=>q('SELECT * FROM rl_links')),[]);
});
test('independent cleanup switch and failed database initialization',async()=>{
  let opens=0;
  const h=createHandlers({...env,RIIZING_FRIENDS_CLEANUP:'disabled'},async()=>{opens++;throw Error('offline')});
  await h.sweep(null,context);assert.equal(opens,0);
  assert.equal((await h.api(request(),context)).status,503);
  const failed=createHandlers(env,async()=>{throw Error('synthetic failure')});
  await assert.rejects(failed.sweep(null,context),/synthetic failure/);
});

test('actual function entry points pass Netlify context, use distinct switches and reject manual preview invocations',async t=>{
  const {handlers}=await import('../social/runtime.mjs');
  const {default:api,config:apiConfig}=await import('../netlify/functions/circle.mjs');
  const {default:sweep,config:schedule}=await import('../netlify/functions/circle-cleanup.mjs');
  assert.equal(apiConfig.path,'/friends-api');
  assert.deepEqual(schedule,{schedule:'55 * * * *'});
  const db=store();t.after(db.close);
  const settings={...env};
  let runs=0;
  const h=createHandlers(settings,()=>fn=>{runs++;return db.transaction(fn)});
  t.mock.method(handlers,'api',h.api);
  t.mock.method(handlers,'sweep',h.sweep);
  // Request objects only. Never use fetch or the hosted database.
  const actor=fixture(db,Date.now(),origin).actor();
  const join=()=>new Request(origin+apiConfig.path,actor.packet({action:'join'}));
  const preview={site,deploy:{context:'deploy-preview',published:false}};
  assert.equal((await api(join(),preview)).status,503);
  await sweep(request(),preview);assert.equal(runs,0);
  const first=await api(join(),context);
  assert.equal(first.status,200);
  assert.deepEqual((await first.json()).sharing,{room:false,badges:false,streak:false});
  settings.RIIZING_FRIENDS='off';
  assert.equal((await api(join(),context)).status,503);
  await sweep(null,preview);assert.equal(runs,1);
  await sweep(null,context);assert.equal(runs,2);
  settings.RIIZING_FRIENDS_CLEANUP='off';
  await sweep(null,context);assert.equal(runs,2);
  assert.equal((await api(join(),context)).status,503);
});
test('cleanup-only mode preserves active accounts and drains expired accounts in bounded batches',async t=>{
  const db=store();t.after(db.close);
  const stale=fixture(db,Date.now()-100*86400000);
  for(let i=0;i<26;i++)await stale.actor()('join');
  const active=fixture(db,Date.now()).actor();
  const {me}=await active('join');
  const h=createHandlers({...env,RIIZING_FRIENDS:undefined},()=>db.transaction);
  const count=()=>db.transaction(q=>q('SELECT code FROM rl_people'));
  await h.sweep(null,context);
  assert.equal((await count()).length,2);
  await h.sweep(null,context);
  assert.deepEqual((await count()).map(r=>r.code),[me]);
  assert.equal((await active()).me,me);
});

test('cleanup marker follows commit and is absent for disabled, skipped or rolled back runs',async t=>{
  const events=[];
  t.mock.method(console,'info',(...args)=>events.push(args));
  const db=store();t.after(db.close);
  const settings={...env,RIIZING_FRIENDS:'off'};
  let abort=true;
  const h=createHandlers(settings,()=>async fn=>{
    await db.transaction(async q=>{await fn(q);if(abort)throw Error('rollback')});
    events.push('commit');
  });
  await h.sweep(null,{site,deploy:{...deploy,published:false}});
  await assert.rejects(h.sweep(null,context),/rollback/);
  assert.deepEqual(events,[]);
  abort=false;
  await h.sweep(null,context);
  settings.RIIZING_FRIENDS_CLEANUP='off';
  await h.sweep(null,context);
  assert.deepEqual(events,['commit',['circle_cleanup_committed']]);
});
