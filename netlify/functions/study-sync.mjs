import {handlers} from '../../social/runtime.mjs';
export const config={path:'/study-sync',rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowLimit:90,windowSize:60}};
export default (req,context)=>handlers.progress(req,context);
