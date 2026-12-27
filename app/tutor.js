(()=>{
 const M=ML,{C,S,T,L,art,h,btn,iconBtn}=M;
 M.askServer=async()=>{throw Error('offline')};
 const personality={bear:'같이 해 보자!',stone:'하나씩 알아보자.',deer:'천천히 읽어 보자.',cat:'소리도 들어 봐.',duck:'차근차근 살펴보자.',puppy:'준비됐어? 시작!'};
 const norm=s=>s.trim().replace(/[?？!。.]+$/,'');
 
 // Resolve the full expression first. A familiar word inside a new phrase is not a match.
 M.builtInAnswer=(question,context,friend)=>{
   const q=norm(question.normalize('NFC')).trim();
   const clean=s=>s.trim().replace(/^[“‘"'「『]+|[”’"'」』]+$/g,'').trim();
   const term=clean(q.replace(/^(?:what (?:does|is|is the meaning of)|meaning of|define|translate|how (?:do you|to) say|請問|请问|什麼是|什么是)\s*/i,'')
    .replace(/\s+(?:mean|means|meaning)(?: in (?:english|chinese|korean))?$|\s+in korean$|(?:是?什[麼么]意思|的意思|是什麼|是啥意思|韓文怎麼說|用韓文怎麼說|的中文意思)$|(?:이?가? 무슨 뜻(?:이에요|이야|인가요)?| 뜻(?:이 뭐(?:예요|야|죠)|을 알려줘| 알려줘)?| 뭐예요)$/i,''));
   const korean=(q.match(/[가-힣ㄱ-ㅎㅏ-ㅣ]+/g)||[]).join(' ');
   const target=context?.word||term;
   const exact=word=>M.lookup(word)||M.corpus.find(l=>norm(l.ko)===word&&l.en&&l.zh);
   const reverse=!korean&&M.deckWords().find(w=>[w.zh,w.en].some(t=>t?.split(/[,;、/]/).some(s=>s.trim().toLowerCase()===term.toLowerCase())));
   const keys=[reverse?.ko,target];
   const spoken=q.match(/^(.+?)(?:은|는|이|가)?\s*(?:무슨 뜻|뜻이 뭐|뜻을 알려|뭐야|뭐예요)/);
   if(spoken)keys.push(clean(spoken[1]));
   if(korean&&/mean|translate|definition|explain|意思|翻譯|翻译|怎麼說|中文|英文/i.test(q))keys.push(korean);
   for(const key of keys.filter(Boolean)){
     const found=exact(key);
     if(found?.en&&found?.zh)return M.offlineAnswer(found.ko,context,friend)
   }
   const answer=M.offlineAnswer(question,context,friend);
   if(answer.covered&&(!answer.card||answer.card.ko===target||answer.card.ko===korean||
      /보고 싶어.*그리워|그리워.*보고 싶어|괜찮아.*괜찮아요|괜찮아요.*괜찮아|에 .?에서|만날 생각|looking forward to seeing|excited to see|期待.{0,3}(見|看)/i.test(q)))return answer;
   return null
 };
 M.offlineAnswer=(question,context,friend)=>{
   let q=norm(question),key=context?.word||q;
   const ko=q.match(/[가-힣ㄱ-ㅎㅏ-ㅣ]+/g)||[];
   let extra='',text='',more='',read='',card;
   if(/looking forward to seeing|excited to see|期待.{0,3}(見|看)|만날 생각/.test(q.toLowerCase()))key='만날 생각에 설레요';
   else if(q.includes('보고 싶어')&&q.includes('그리워')){
    key='보고 싶어';extra=T('보고 싶어 can be a direct “I miss you” or “I want to see you.” 그리워 tends to convey longing, even for a place or a time.','보고 싶어 可以直接表達「想見你、想你」。그리워 較有思念感，也能用來懷念地方或過去。')+'\n그때가 그리워. · I miss those days. · 我懷念那段時光。'
   }else if(q.includes('괜찮아')&&q.includes('괜찮아요')){
    key='괜찮아요';extra=T('괜찮아 is casual with close friends. 괜찮아요 adds politeness. Either can be a question depending on intonation.','괜찮아 是親友間的半語，괜찮아요 加了禮貌語尾；語調上揚都可以是詢問。')
   }else if(ko.includes('에')&&ko.includes('에서')){key='에서';extra='학교에 가요. → 학교에서 공부해요.'}
   else if(q.includes('ㄱㅊ')){key='ㄱㅊ';extra=T('You may see this in informal texts between friends. Avoid it with professors. I can’t verify current popularity by age.','熟朋友的非正式訊息中可見，不建議對教授使用。無法確認各年齡層現在的流行程度。')}
   else if(q.includes('반말'))key='반말';
   else if(!context?.word&&ko.length&&/[A-Za-z一-龥]/.test(q))key=ko.join(' ');
   if(/natural|自然|자연스/.test(q)&&!M.corpus.some(l=>norm(l.ko)===norm(key)))extra=T('I need the full sentence and relationship to assess naturalness. The offline dictionary can only show known uses.','判斷自然度需要整句和對象關係，離線詞庫只能說明已知用法。');
   const c=context||M.contextFor(key),parts=norm(c.sentence||key);
   const pattern=Object.values(C.patterns).find(p=>p.form===key||p.form.length>2&&q.includes(p.form)||norm(p.example.ko)===parts);
   const comparison=C.comparisons.find(p=>q.includes(p.a)&&q.includes(p.b));
   const slang=C.slang.find(p=>p.short.split(' / ').includes(key));
   card=M.lookup(key,c);
   if(!card&&!context?.word&&ko.length&&(!q.includes(' ')||/[一-龥a-z]|무슨|뜻|뭐|차이|설명|알려|알고/i.test(q))){
     for(const token of ko){
       const word=token.replace(/(이란|라는|은요|이랑|하고|의|은|는|을|를)$/,'');
       const result=M.lookup(token,c)||M.lookup(word,c);
       if(result&&result.ko.length>=2){card=result;break}
     }
   }
   const line=M.corpus.find(l=>norm(l.ko)===parts)||M.corpus.find(l=>norm(l.ko)===norm(key));
   if(!card&&line)card=M.lookup(line.ko,c);
   if(slang&&!card)card={...c,ko:key,zh:slang.meaning.zh,en:slang.meaning.en,lemma:slang.long,example:{ko:slang.dialogue},note:slang.context,pos:'abbreviation',register:'casual',nuance:T('Texting. Current trend status is unverified.','用於文字訊息，未核實目前流行度。')};
   if(comparison){text=`${comparison.a} · ${comparison.b}\n${L(comparison.why)}`;read=comparison.x+' '+comparison.y;more=read}
   else if(pattern&&(!card||key===pattern.form||parts===norm(pattern.example.ko))){
     const p=pattern;text=p.form+' · '+L(p.title)+'\n'+L(p.rule);more=[p.formula,p.example.ko,p.example.zh,p.example.en,p.parts.map(t=>t.ko+' · '+L(t)).join('\n'),L(p.issue),p.variations].join('\n');read=p.example.ko;
     card=card||{ko:p.form,...p.title,example:p.example,note:p.rule,level:c.level,group:c.group,pos:'pattern',similar:p.variations}
   }else if(card){
     text=`${card.ko} · ${card.zh}\n${card.en}\n${L(card.note)}`;
     read=[card.ko==='ㄱㅊ'?'괜찮아':card.ko,card.example?.ko!==card.ko?card.example?.ko:''].filter(Boolean).join('. ');
     if(card.lemma&&card.ko!==card.lemma)text+='\n'+T('Dictionary form','原形')+' · '+card.lemma;
     if(line&&line.ko!==card.ko)text+='\n'+line.ko+' · '+L(line);
     const examples=M.corpus.filter(x=>x.ko.includes(card.ko)&&x.ko!==card.ko&&x.ko!==card.example?.ko);
     more=[...new Set(examples.map(x=>x.ko+' · '+L(x)))].slice(0,3).join('\n')
   }
   if(parts.includes(' ')&&(!card||c.sentence||/word by word|逐字|단어별/.test(q))){
     const terms=parts.match(/[가-힣ㄱ-ㅎ]+/g)||[];
     const chunks=terms.slice(0,20).map(x=>{const v=M.lookup(x,c);return x+' · '+(v?L(v)+(v.lemma&&v.lemma!==x?' ('+v.lemma+')':''):T('uncertain','未確定'))});
     if(chunks.some(x=>!x.endsWith(T('uncertain','未確定'))))more+='\n'+chunks.join('\n')
   }
   const covered=!!text;
   if(!text&&!extra)text=T('I can’t verify that offline. Try a word like 설레다, a lesson sentence or a pattern like 아/어 주세요.','離線資料不足，無法確認。可以問 설레다、課文例句或 아/어 주세요 等句型。');
   return {covered,text:[personality[friend],extra,text].filter(Boolean).join('\n'),more:more.trim(),read:read||personality[friend],card,live:false}
 };
})();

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
