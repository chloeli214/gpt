(()=>{
 const M=ML,{C,T,L,S,h,btn}=M;
 const rows=`-고 싶다|want to|想要|제주도에 가[고 싶어요].|I want to go to Jeju.|我想去濟州島。
-고 있다|action in progress|正在進行|편지를 쓰[고 있어요].|I’m writing a letter.|我正在寫信。
-지 않다|negate an action|否定動作|오늘은 일하[지 않아요].|I’m not working today.|我今天不上班。
-지 못하다|be unable to|無法|어제는 잠을 자[지 못했어요].|I couldn’t sleep yesterday.|我昨天睡不著。
-아/어 보다|try doing|試著做|이 차를 마[셔 봐요].|Try this tea.|喝喝看這杯茶。
-(으)ㄴ 적이 있다|have experienced|曾經|한복을 입[은 적이 있어요].|I’ve worn a hanbok before.|我穿過韓服。
-기 전에|before an action|做某事之前|자[기 전에] 책을 읽어요.|I read before going to bed.|我睡前看書。
-(으)ㄴ 후에|after doing|做完之後|밥을 먹[은 후에] 산책해요.|I walk after eating.|吃完飯後我會散步。
-(으)면서|while doing|一邊…一邊…|음악을 들[으면서] 공부해요.|I study while listening to music.|我邊聽音樂邊讀書。
-자마자|as soon as|一…就…|집에 오[자마자] 잤어요.|I slept as soon as I got home.|我一到家就睡了。
-기 때문에|because of an action|因為|비가 오[기 때문에] 취소했어요.|We cancelled because it’s raining.|因為下雨而取消了。
-는데도|even though|儘管|비가 오[는데도] 뛰었어요.|I ran even though it was raining.|儘管下雨我還是跑了。
-(으)ㄹ 수 있다|be able to|能夠|김밥을 만들[ 수 있어요].|I can make gimbap.|我會做紫菜飯捲。
-(으)ㄹ 줄 알다|know how to|懂得如何|수영[할 줄 알아요].|I know how to swim.|我會游泳。
-기로 하다|decide to|決定|금요일에 만나[기로 했어요].|We decided to meet on Friday.|我們決定週五見面。
-게 되다|come to do|後來開始|한국에서 살[게 됐어요].|I ended up living in Korea.|我後來住在韓國。
-는 중이다|be in the middle of|正在…當中|회의하[는 중이에요].|I’m in a meeting.|我正在開會。
-다가|switch mid-action|做著…轉而…|책을 읽[다가] 잠들었어요.|I fell asleep while reading.|我看書看到睡著。
-(으)ㄹ까 봐|for fear that|擔心會|늦[을까 봐] 택시를 탔어요.|I took a taxi for fear of being late.|擔心遲到所以搭了計程車。
-아/어 놓다|do and leave ready|事先做好|문을 열[어 놓았어요].|I opened the door and left it open.|我把門打開了。
-는 대신에|instead of doing|代替|버스를 타[는 대신에] 걸었어요.|I walked instead of taking the bus.|我沒搭公車，改用走的。
-는 바람에|an event causing a setback|因…而有不良結果|버스를 놓치[는 바람에] 늦었어요.|I was late because I missed the bus.|我錯過公車，所以遲到了。
-느라고|busy doing at a cost|忙著做而耽誤|일하[느라고] 전화를 못 받았어요.|I missed your call because I was working.|忙著工作，沒接到電話。
-도록|so that|為了讓|잘 보이[도록] 불을 켰어요.|I turned the light on so we could see.|我開燈讓大家看清楚。
-(으)ㄴ 덕분에|thanks to an action|多虧|도와[준 덕분에] 끝냈어요.|I finished thanks to your help.|多虧你幫忙，我才完成。
-다 보니|discover through repeated action|做著做著發現|매일 쓰[다 보니] 익숙해졌어요.|Writing daily, I found I got used to it.|每天寫著寫著就習慣了。
-(으)ㄹ 뻔하다|almost did|差點|넘어[질 뻔했어요].|I almost fell.|我差點跌倒。
-기는커녕|far from doing|別說…連…|쉬[기는커녕] 점심도 못 먹었어요.|Far from resting, I couldn’t even eat lunch.|別說休息了，連午飯都吃不了。
-(으)ㄹ수록|the more … the more|越…越…|읽[을수록] 재미있어요.|The more I read, the more fun it gets.|越讀越有趣。
-는 편이다|tend to|算是比較|일찍 자[는 편이에요].|I tend to go to bed early.|我算是比較早睡。
-기 마련이다|be bound to|難免會|처음에는 실수하[기 마련이에요].|Mistakes are natural at first.|剛開始難免出錯。
-고 나서|once finished|做完再|숙제를 하[고 나서] 놀아요.|I play after finishing homework.|做完功課再玩。
-지 마세요|polite prohibition|請不要|여기서 사진을 찍[지 마세요].|Please don’t take photos here.|請不要在這裡拍照。`.split('\n').map(r=>r.split('|'));
 let index=0,feedback='';
 const key=()=> 'pattern-'+index;
 M.route('patterns',()=>{
   const [form,en,zh,line,a,b]=rows[index],level=S.plus.patterns[key()]||0;
   const full=line.replace(/[\[\]]/g,''),gap=line.replace(/\[.*\]/,' ___ ');
   return `<main id="main" class="shell narrow">${M.backbar(T('Grammar lab','文法教室'),'grammar')}${M.pageHead(T('Pattern practice','句型練習'),T('Match the meaning, then restore the missing text from the model.','先選意思，再依照範例填空。'),'book','butter')}
     <section class="panel note-paper"><label class="field">${T('Pattern','句型')}<select data-change="choose-pattern">${rows.map(([f],i)=>`<option value="${i}" ${i===index?'selected':''}>${S.plus.patterns['pattern-'+i]===2?'★ ':''}${f}</option>`).join('')}</select></label><h2>${form}</h2>
     ${level!==1?M.line(C.line(full,a,b)):`<p lang="ko" class="hangul">${gap}</p><p>${T(a,b)}</p>`}
     ${level===0?`<div class="actions">${[0,1,2].map(i=>(index+i+rows.length-index%3)%rows.length).map(i=>btn('pattern-meaning',i,T(rows[i][1],rows[i][2]),'btn outline')).join('')}</div>`:level===1?`<form data-form="pattern-gap" class="paper-form"><input name="part" aria-label="${T('Missing text','填空')}" required lang="ko"><button class="btn primary">${T('Check','確認')}</button></form>`:`<p>★ ${T(en,zh)} · ${T('Mastered','已掌握')}</p>`}
     <p role="status">${h(feedback)}</p><div class="actions">${btn('expression',full,T('Save expression','收藏用語'),'text-btn')}${btn('pattern-next','',T('Next','下一題'),'btn primary')}</div></section></main>`
 });
 M.patternLines=rows.map(([, , ,line,en,zh])=>C.line(line.replace(/[\[\]]/g,''),en,zh));
 M.changes['choose-pattern']=el=>{index=+el.value;feedback='';M.render()};
 M.on('pattern-next',()=>M.changes['choose-pattern']({value:(index+1)%rows.length}));
 function grade(ok,step){
   if((S.plus.patterns[key()]||0)!==step)return;
   const [,en,zh,line]=rows[index];if(ok)S.plus.patterns[key()]=step+1;
   feedback=ok?T('Correct!','答對了！'):T(en,zh)+' · '+line;
   S.attempts.push({id:key()+'-'+step,lesson:'pattern-practice',day:M.day(),ok,independent:step===1});M.recordBadges();M.render()
 }
 M.on('pattern-meaning',v=>grade(+v===index,0));
 M.forms['pattern-gap']=d=>grade(M.normalizeAnswer(d.get('part'))===M.normalizeAnswer(rows[index][3].match(/\[(.+)\]/)[1]),1)
})();
