(()=>{
 const M=ML,{C,S,T,L,h}=M,{pair}=C;
 const legacy=M.adaptiveQuestions;
 M.on('revisit',path=>{
   const id=path.split('/')[1];
   if(S.sessions[id]?.stage==='complete')delete S.sessions[id];
   M.go(path)
 });
 const idMap=new Map();
 function pool(l){
   if(idMap.has(l.id))return idMap.get(l.id);
   const a=[...l.questions],g=C.patterns[l.chapter],ch=C.chapters.find(c=>c.id===l.chapter);
   const add=(key,q)=>a.push({...q,id:l.id+'-'+key});
   const short=(key,prompt,answer,why,index)=>add(key,{kind:'short',prompt,accepted:[answer],explain:why,lineIndex:index,hard:true});
   const ko=ko=>({ko,en:ko,zh:ko});
   if(['conversation','grammar'].includes(l.type)){
    const scene=M.practical[l.chapter][l.type==='conversation'?0:1];
    add('situation',{kind:'choice',scene:scene.ko,prompt:scene.ask,options:scene.options.map(ko),answer:scene.index,explain:scene.why,hard:true});
   }
   if(l.type==='grammar'){
    short('repair',pair('Correct the highlighted choice. Type the replacement only.','改正括號中的錯誤，只寫替換部分。'),g.answers[0],g.reason,0);
    a.at(-1).scene=g.gap.replace(/_+/, '〔'+g.answers[1]+'〕');
    const others=Object.values(C.patterns).filter(v=>v.id!==g.id&&v.form!==g.form);
    add('focus',C.makeChoice(pair('Which pattern is the focus of this example? '+g.example.ko,'這個例句的重點句型是什麼？ '+g.example.ko),[g,others[0],others.at(-1)].map(v=>ko(v.form)),g.rule,l.level))
   }
   if(l.type==='reading'){
    for(const [i,q] of M.comprehension(ch).entries())if(![1,5].includes(i))a.push({...q,hard:i===0||i>=6})
   }
   for(const [i,v] of l.lines.entries()){
    const words=v.ko.trim().split(/\s+/);
    if(l.type==='vocabulary'){
     const word=C.words.find(x=>x.ko===v.ko);if(!word)continue;
     const line=word.example.ko,stem=word.ko.replace(/다$/,'');
     const phrase=line.includes(word.ko)?word.ko:line.includes(stem)?stem:'';
     if(phrase)short('use'+i,pair('Fill the exact missing part · '+line.replace(phrase,'___')+' ('+word.example.en+')','補上缺少的部分 · '+line.replace(phrase,'___')+'（'+word.example.zh+'）'),phrase,pair(line+' · '+word.note.en,line+' · '+word.note.zh),i);
     add('sense'+i,C.makeChoice(pair('In this example, what does '+v.ko+' mean? '+word.example.ko,'例句中「'+v.ko+'」是什麼意思？ '+word.example.ko),[v,...l.lines.filter(b=>b.ko!==v.ko)].map(x=>pair(x.en,x.zh)),word.note,i+1,i))
    }else if(l.type==='listening'){
     const key=words.at(-1);
     short('hear'+i,pair('Listen to line '+(i+1)+'. Type its last word, including the ending.','聆聽第 '+(i+1)+' 句，寫出最後一個詞（含語尾）。'),key,pair(v.ko+' · '+v.en,v.ko+' · '+v.zh),i);
     if(words.length>=3)add('rebuild'+i,{...C.makeOrder(v,pair(v.ko+' · '+v.en,v.ko+' · '+v.zh)),prompt:pair('Listen and rebuild line '+(i+1),'聽錄音，重組第 '+(i+1)+' 句'),hard:true})
    }else if(words.length>=2){
     const n=i%words.length,copy=[...words];copy[n]='___';
     short('write'+i,pair('Restore the word from the lesson · '+copy.join(' ')+' ('+v.en+')','依課文填詞 · '+copy.join(' ')+'（'+v.zh+'）'),words[n],pair(v.ko+' · '+v.en,v.ko+' · '+v.zh),i);
     if(l.type==='conversation'&&words.length>2&&!a.some(x=>x.solution?.join(' ')===v.ko))add('translate'+i,{...C.makeOrder(v,pair(v.ko+' · '+v.en,v.ko+' · '+v.zh)),hard:true})
    }
   }
   const unique=a.filter((q,i)=>a.findIndex(o=>o.prompt.en===q.prompt.en&&o.scene===q.scene)===i);
   idMap.set(l.id,unique);return unique
 }
 M.questionPool=pool;
 M.normalizeAnswer=v=>String(v).normalize('NFC').toLowerCase().replace(/[\s.,!?…~“”‘’。、？！·'"]/g,'');
 M.adaptiveQuestions=(l,s)=>{
   if(!s.picked&&s.mode&&s.stage!=='learn')return legacy(l,s);
   const qs=pool(l);
   if(s.picked){
     const saved=s.picked.map(id=>qs.find(a=>a.id===id));
     if(saved.every(Boolean))return saved
   }
   const mode=s.mode=M.difficulty(l),n=mode==='stretch'?5:mode==='support'?3:4;
   const recent=S.attempts.filter(t=>t.lesson===l.id).slice(-16).reverse(),day=M.day();
   const priority=q=>{
    const i=recent.findIndex(x=>x.id===q.id),due=S.shelf.due[q.id];
    return (due&&due<=day?100:due?-50:i<0?30:i)+(q.hard?(mode==='stretch'?6:mode==='support'?-12:0):0)+(q.scene?1:0)
   };
   const chosen=M.shuffle(qs).sort((a,b)=>priority(b)-priority(a)).slice(0,n);
   if(mode==='support')chosen.sort((a,b)=>Number(!!a.hard)-Number(!!b.hard));
   s.picked=chosen.map(q=>q.id);return chosen
 };
 M.modeStrip=(l,s)=>`<div class="note">${M.icon('star')}<span>${s.mode==='stretch'?T('Challenge · extra independent practice','挑戰 · 加入獨立應用練習'):s.mode==='support'?T('Guided practice · shorter set with study notes','引導 · 縮短題組，可回顧筆記'):T('Mixed practice · new questions and due reviews','綜合練習 · 新題及到期複習')}</span></div>`;
 M.shortInput=(q,s)=>s.selection?`<p>${T('Your answer','你的答案')} · <span lang="ko">${h(s.selection.value)}</span></p>`:`<form data-form="write-answer"><label class="field">${T('Write in Korean · spacing and punctuation are ignored','韓語作答 · 忽略空格和標點')}<input autocomplete="off" maxlength="160" name="answer" lang="ko" required></label><button class="btn primary">${T('Compare with model','對照範例')}</button></form>`;
})();
