// Both addresses track this branch. Only the new production address runs the queue.
export const config={schedule:'*/3 * * * *'};
export default async function prepare(){
 if(process.env.URL?.replace(/\/$/,'')!=='https://riizing-land.netlify.app')return;
 const res=await fetch('https://mallang-land-korean-park.lichloe214.chatgpt.site/api/course-progress',{method:'POST',headers:{'X-Course-Job':'scheduled'},redirect:'error',signal:AbortSignal.timeout(26000)});
 if(!res.ok)throw Error('Course queue HTTP '+res.status);
 console.log(await res.json())
}
