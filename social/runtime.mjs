import {progress,pruneProgress} from './sync.mjs';
import {postgres} from './postgres.mjs';
import {friends,cleanup} from './service.mjs';

export const origin='https://riizing-land.netlify.app';

// Netlify supplies this context as the second handler argument. Neither
// request headers nor the build-time CONTEXT variable establish publication.
function published(context,env){
  const site=context?.site,deploy=context?.deploy;
  return deploy?.context==='production'&&deploy.published===true&&
    site?.name==='riizing-land'&&site.url===origin&&env.URL===origin&&
    !!env.RIIZING_FRIENDS_SITE_ID&&site.id===env.RIIZING_FRIENDS_SITE_ID&&
    site.id===env.SITE_ID&&!!env.NETLIFY_DB_URL;
}

async function connect(connectionString){
  const {default:pg}=await import('pg');
  return postgres(new pg.Pool({connectionString,max:2,connectionTimeoutMillis:2500,
    query_timeout:5000,idleTimeoutMillis:10000}));
}

export function createHandlers(env,open=connect){
  let db;
  async function transaction(){
    try{return await (db??=open(env.NETLIFY_DB_URL))}
    catch(e){db=undefined;throw e}
  }
  return {
    async api(req,context){
      const unavailable=()=>new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
      if(!published(context,env)||env.RIIZING_FRIENDS!=='enabled')return unavailable();
      if(req.url!==origin+'/friends-api'||req.headers.get('origin')!==origin)
        return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
      try{return await friends(req,origin,await transaction())}
      catch{return unavailable()}
    },
    async progress(req,context){
      if(!published(context,env)||env.RIIZING_SYNC!=='enabled')return new Response(null,{status:503});
      try{return await progress(req,origin,await transaction())}catch{return new Response(null,{status:503})}
    },
    async sweep(_req,context){
      if(published(context,env)&&env.RIIZING_SYNC==='enabled'){
        try{await pruneProgress(await transaction())}catch{console.error('sync_cleanup_failed')}
      }
      if(!published(context,env)||env.RIIZING_FRIENDS_CLEANUP!=='enabled')return;
      await cleanup(await transaction());
      console.info("circle_cleanup_committed");
    }
  };
}

export const handlers=createHandlers(process.env);
