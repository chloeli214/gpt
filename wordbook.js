// Static lookup on this origin only. Questions and lesson context never enter a URL.
// Text selection and bilingual glosses from 한국어기초사전. See wordbook/NOTICE.txt.
(()=>{
 'use strict';
 const M=ML,{T}=M,cache=new Map();
 const letters=/^[가-힣ㄱ-ㅎㅏ-ㅣ -]+$/u;
 function term(q){
   return q.normalize('NFC').trim().replace(/[?？!！。.]+$/u,'').trim()
    .replace(/^(?:(?:can you |could you |please )?(?:explain|define|translate|what(?:'s| is)(?: the (?:meaning|definition) of)?|what does|how (?:do (?:you|i)|to) say|(?:meaning|definition) of)\s+|(?:請問|请问|什麼是|什么是|請解釋|请解释|解釋一下|解釋)\s*)/i,'')
    .replace(/\s+(?:(?:mean|means|meaning)(?: in (?:english|chinese|korean))?|(?:in|into) korean|please)$|\s*(?:是?什[麼么]意思|是?[咩啥]意思|的意思|是什麼|(?:用)?[韓韩][語语文]怎[麼么]說|(?:用)?[韓韩][語语文]怎[麼么]说|[韓韩]文|的中文意思|中文意思|中文|英文)$|(?:이|가|은|는|의)?\s*(?:무슨\s*뜻(?:이에요|이야|인가요)?|뜻(?:이\s*뭐(?:예요|야|죠)|을?\s*알려\s*줘)?|뭐예요|뭐야)$/i,'')
    .trim().replace(/^[“‘"'「『]+|[”’"'」』]+$/gu,'').trim().replace(/\s+/g,' ').toLowerCase()
 }
 async function lookup(name,k){
   const group=Array.from(k).reduce((n,c)=>n+c.codePointAt(0),0)%(name==='ko'?32:16);
   const file=name+group;
   if(!cache.has(file)){
     const read=async()=>{
       const timeout=new AbortController(),id=setTimeout(()=>timeout.abort(),10000);
       try{
         const response=await fetch('./wordbook/'+file+'.json',{credentials:'omit',signal:timeout.signal,redirect:'error'});
         if(!response.ok)throw Error('wordbook');
         return await response.json()
       }finally{clearTimeout(id)}
     };
     if(cache.size>=8)cache.delete(cache.keys().next().value);
     cache.set(file,read())
   }
   try{
     const page=await cache.get(file);
     return Object.hasOwn(page,k)?page[k]:null
   }catch(e){cache.delete(file);throw e}
 }
 function reply(ko,[en,zh],extra={}){
   return {live:false,read:ko,text:ko+' · '+T(en,zh),card:{ko,en,zh,lemma:ko,...extra}}
 }
 M.dictionaryAnswer=async(q,context)=>{
   const input=term(context?.word||q);
   if(!input||input.length>40)return null;
   const club=M.clubTerms?.find(x=>[x.ko,x.en,x.zh].some(v=>v.toLowerCase()===input));
   if(club)return reply(club.ko,[club.en,club.zh],{origin:'BRIIZE'});
   if(!letters.test(input)&&!/^([a-z][a-z' -]{1,28}|[一-鿿]{1,13})$/u.test(input))return null;
   try{
     let ko=input,n=0,others=[],row=letters.test(ko)?await lookup('ko',ko):null;
     if(!row){
       const found=await lookup('find',input);
       if(found?.length){
         [ko,n]=found[0];
         others=found.slice(1).map(([w])=>w);
         row=await lookup('ko',ko)
       }
     }
     if(!row&&letters.test(input)){
       const noun=input.replace(/(?:에서|에게|한테|까지|부터|으로|보다|이랑|은|는|을|를|이|가|의|에|와|과|도)$/u,'');
       if(noun&&noun!==input){
         const item=await lookup('ko',noun);
         if(item&&['명사','대명사','수사'].includes(item[1])){ko=noun;row=item}
       }
       const verb=input.replace(/(?:했어요|했어|합니다|해요|했나요|하고 있어요)$/u,'하다');
       if(!row&&verb!==input){
         const item=await lookup('ko',verb);
         if(item&&['동사','형용사'].includes(item[1])){ko=verb;row=item}
       }
     }
     if(!row)return null;
     const [,pos,pron,example,senses]=row;
     const answer=reply(ko,senses[n],{origin:'NIKL',pron:n?'':pron,pos:n?'':pos,example:{ko:n?'':example},
       note:{en:'Korean Learners’ Dictionary · NIKL · CC BY-SA 2.0 KR',zh:'韓國國立國語院《韓國語基礎辭典》· CC BY-SA 2.0 KR'}});
     if(input!==ko&&letters.test(input))answer.text=input+' → '+answer.text;
     const more=senses.filter((_,i)=>i!==n).map(s=>T(...s));
     if(more.length)answer.text+='\n'+T('Other meanings','其他意思')+' · '+more.slice(0,2).join(' / ');
     answer.more=[...more.slice(2),others.length?T('Related entries','其他相關詞條')+' · '+others.join(' / '):''].filter(Boolean).join('\n');
     return answer
   }catch{
     return {live:false,text:T('I couldn’t open the dictionary. Reconnect and ask again, or download the offline pack in Settings.','無法開啟詞典。請連線後重試，或在設定下載離線教材。')}
   }
 };
 M.replyLines=a=>{
   const lines=[M.voiceLines(a)].flat().filter(Boolean);
   return M.S.shelf.voice.fish?lines.filter(line=>M.hasRecording(a.friend,line)):lines
 };
 // Mascot speech stays in character. Offer another available study recording
 // by name for a word that this particular companion hasn't recorded.
 M.wordReader=a=>{
   if(!a.card||!M.S.shelf.voice.fish||!M.followCompanion())return '';
   const id=M.recordedReader(a.card.ko,a.friend,true);
   return M.hasRecording(id,a.card.ko)?id:''
 };
 M.replySource=a=>a.card?.origin==='NIKL'?T('Dictionary','詞典'):a.card?.origin==='BRIIZE'?'BRIIZE':a.live?'AI':a.card||a.read?T('Built-in','內建'):T('Tutor','老師');
 M.sourceNotice=()=>'<small><a href="./wordbook/NOTICE.txt" target="_blank" rel="noopener noreferrer">'+T('National Institute of Korean Language · adapted dictionary · CC BY-SA 2.0 KR','韓國國立國語院 · 改編詞典 · CC BY-SA 2.0 KR')+'</a></small>';
})();
