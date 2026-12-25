import {handlers} from '../../social/runtime.mjs';

export const config={schedule:'55 * * * *'};
export default async function sweep(req,context){
  return handlers.sweep(req,context);
}
