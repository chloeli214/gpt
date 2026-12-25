import {handlers} from '../../social/runtime.mjs';

export const config={schedule:'17 * * * *'};
export default async function sweep(req,context){
  return handlers.sweep(req,context);
}
