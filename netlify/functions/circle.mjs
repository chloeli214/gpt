import {handlers} from '../../social/runtime.mjs';

export const config={path:'/friends-api',rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowLimit:90,windowSize:60}};
export default async function circle(req,context){
  return handlers.api(req,context);
}
