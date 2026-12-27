(function(){
  const C=ML_CONTENT,{pair}=C;
  C.scenes=ML_SCENES.map(([id,en,zh,name,age,relationship,occupation,opening,casual,a,b,aReply,bReply,aEnd,bEnd,goal,goalZh,x,y,u,v],i)=>({
    id,title:pair(en,zh),name,age:+age,relationship,occupation,opening,casual,choices:[[a,b],[x,y],[u,v]],responses:[aReply,bReply],closing:[aEnd,bEnd],goal:pair(goal,goalZh),face:['bear','stone','deer','cat','duck','puppy'][i%6]
  }));
  C.relationships={new:pair('New acquaintance','新朋友'),peer:pair('Classmate','同學'),close:pair('Close friend','親近好友'),senior:pair('University senior','大學前輩'),stranger:pair('Stranger','陌生人'),fan:pair('Fellow fan','同好'),professor:pair('Professor','教授'),employer:pair('Employer','僱主'),boss:pair('Supervisor','主管'),colleague:pair('Coworker','同事'),junior:pair('University junior','大學後輩')};
  C.occupations={student:pair('Student','學生'),organiser:pair('Club organiser','社團幹事'),server:pair('Restaurant staff','餐廳職員'),designer:pair('Designer','設計師'),professor:pair('Professor','教授'),manager:pair('Manager','經理')};
  C.tones={warm:pair('Warm','溫暖'),playful:pair('Playful','活潑'),calm:pair('Reserved','沉穩'),direct:pair('Direct','直接')};
  C.feedbackTypes={grammar:pair('Grammar','文法'),vocabulary:pair('Vocabulary','詞彙'),natural:pair('Naturalness','自然度'),structure:pair('Sentence structure','句子結構'),formality:pair('Formality','禮貌程度'),coherence:pair('Coherence','連貫性'),emotion:pair('Emotion','情感表達')};
  C.labels={grammar:pair('Grammar error','文法錯誤'),awkward:pair('Correct but less natural','文法正確但不夠自然'),formal:pair('Too formal for this chat','語氣過於正式'),casual:pair('Too casual here','語氣太隨意'),rude:pair('May sound rude','可能顯得無禮'),natural:pair('Natural in this context','自然合適'),unrated:pair('Outside the offline examples','超出離線示例範圍')};
  C.correctionFields={original:pair('Your wording','原句'),corrected:pair('Corrected sentence','修正句'),natural:pair('Natural alternative','自然說法'),polite:pair('Polite','禮貌語'),casual:pair('Casual','半語'),texting:pair('Text message','訊息寫法'),reason:pair('Why','原因'),nuance:pair('Tone','語氣'),pattern:pair('Pattern','相關文法'),examples:pair('More examples','更多例句')};
  C.rules=[
    ['할수있어요|할수 있어요|할 수있어요','할 수 있어요','할 수 있어요','할 수 있습니다','할 수 있어','할 수 있어요!','-(으)ㄹ 수 있다','In standard writing, the dependent noun 수 takes spaces on both sides.','標準書寫中，依存名詞 수 前後要留空格。','Informal texts often omit the spaces. Keep the original voice in a chat.','聊天時常省略空格，可保留原有語氣。','혼자 할 수 있어요. / 내일 올 수 있어요?'],
    ['어떻해요','어떡해요','어떻게 해요','어떻게 하면 좋겠습니까','어떡해','어떡해요 ㅠㅠ','어떻게 해요 → 어떡해요','The contracted question is 어떡해요. Before a separate verb use 어떻게.','어떻게 해요 可縮成 어떡해요。另一個動詞前用 어떻게。','The short form can convey worry or surprise.','短句可帶有擔心或驚訝。','이제 어떡해요? / 여기서 어떻게 가요?'],
    ['만나서 반가와요','만나서 반가워요','반가워요','만나서 반갑습니다','만나서 반가워','반가워요 ㅎㅎ','반갑다 → 반가워요','The irregular ㅂ in 반갑다 becomes 우 before 어요. 우 and 어 contract to 워.','반갑다 的不規則收音 ㅂ 在 어요 前變成 우，再合成 워。','The shorter greeting is friendly after introductions.','介紹後簡短問候顯得親切。','다시 만나서 반가워요. / 정말 반가워요!'],
    ['고마와요','고마워요','고마워요','감사합니다','고마워','고마워요!','고맙다 → 고마워요','Here the irregular ㅂ gives 워요.','這個 ㅂ 不規則動詞變成 워요。','The softer form can express warmth.','這個說法比較親切。','도와줘서 고마워요. / 와 주셔서 감사합니다.'],
    ['저는 학생이예요|저는 학생예요','저는 학생이에요','학생이에요','저는 학생입니다','난 학생이야','저 학생이에요!','받침 + 이에요','학생 ends in ㅇ. Add 이에요 after this final consonant.','학생 有收音 ㅇ，所以後接 이에요。','Once the subject is clear, leaving out 저는 sounds relaxed.','主語明確時，省略 저는 聽起來更輕鬆。','저는 대학생이에요. / 제 동생도 학생이에요.'],
    ['친구를 만났서요','친구를 만났어요','친구를 만났어요','친구를 만났습니다','친구 만났어','친구 만났어요!','만나다 + 았어요','만나 and 았어요 contract to 만났어요.','만나 和 았어요 縮成 만났어요。','Omitting 를 makes the line more conversational.','省略 를 顯得口語化。','어제 만났어요. / 지난주에 처음 만났어요.'],
    ['재밌었어여','재밌었어요','재미있었어요','재미있었습니다','재밌었어','재밌었어여','-었어요','For standard polite writing, choose 요.','標準禮貌書寫用 요。','여 can be an intentional soft or playful spelling in messages.','在短訊中，여 可刻意營造柔和、俏皮的感覺。','축제가 재밌었어요. / 공연이 재미있었어요.'],
    ['갈거에요|갈 거에요','갈 거예요','갈 거예요','갈 겁니다','갈 거야','갈 거예요!','-(으)ㄹ 거예요','The shortened noun 거 takes 예요. Leave a space before 거.','縮寫名詞 거 後接 예요，前面留空格。','This presents a plan or prediction. 갈게요 can sound like a promise instead.','這表達計劃或預測。갈게요 則可帶有承諾的語氣。','내일 갈 거예요. / 언제 갈 거예요?'],
    ['할거에요|할 거에요','할 거예요','할 거예요','할 겁니다','할 거야','할 거예요!','-(으)ㄹ 거예요','Write 거예요 with 예 and a space before 거.','寫成 거예요，用 예，之前留空格。','This presents an intention or prediction.','可以表達意圖或預測。','뭐 할 거예요? / 내일 공부할 거예요.'],
    ['했서요','했어요','했어요','했습니다','했어','했어요!','하다 → 했어요','The past form is 했어요. The ㅆ belongs to the first syllable.','過去式為 했어요，ㅆ 是第一個音節的收音。','A polite way to describe a completed action.','禮貌敘述已完成的動作。','숙제를 했어요. / 운동했어요.'],
    ['안되요|안 되요','안 돼요','안 돼요','안 됩니다','안 돼','안 돼 ㅠㅠ','되다 + 어요 → 돼요','되어요 contracts to 돼요. Separate 안 when negating permission.','되어요 縮成 돼요。否定許可時，안 要分開寫。','The polite form can set a boundary. 안 돼 can sound firm.','禮貌語可表達界線，안 돼 則較堅決。','지금은 안 돼요. / 들어가도 돼요?'],
    ['되요','돼요','돼요','됩니다','돼','돼요 ㅎㅎ','되다 + 어요','돼요 is the contracted spelling of 되어요.','되어요 的縮寫是 돼요。','Keep 요 for a polite chat.','保留 요 讓訊息保持禮貌。','지금 해도 돼요. / 지금 가도 돼요?'],
    ['할께요','할게요','할게요','하겠습니다','할게','할게요!','-(으)ㄹ게요','The ending sounds tense but is spelled 게요.','聽起來是緊音，拼寫仍是 게요。','It expresses a commitment to the listener.','向對方表明承諾。','제가 할게요. / 다시 연락할게요.'],
    ['갈께요','갈게요','갈게요','가겠습니다','갈게','갈게요!','-(으)ㄹ게요','Use 게요 after the future ㄹ.','表示打算的 ㄹ 後接 게요。','You are promising to go.','語氣像在答應前往。','금방 갈게요. / 먼저 들어갈게요.'],
    ['뭐에요','뭐예요','뭐예요','무엇입니까','뭐야','뭐예요?','N + 예요','뭐 ends with a vowel. Use 예요.','뭐 沒有收音，接 예요。','뭐야 can sound surprised or challenging.','뭐야 可能像在驚訝，也可能有質問感。','이게 뭐예요? / 취미가 뭐예요?'],
    ['아니예요','아니에요','아니에요','아닙니다','아니야','아니에요 ㅎㅎ','아니다 → 아니에요','The polite ending of 아니다 is 아니에요.','아니다 的禮貌形是 아니에요。','In a sensitive reply, add context after the negative.','談敏感話題時，否定後補充說明更柔和。','제 것이 아니에요. / 아직 아니에요.'],
    ['학생예요|학생이예요','학생이에요','학생이에요','학생입니다','학생이야','학생이에요!','받침 + 이에요','학생 ends with ㅇ. A noun ending in a consonant takes 이에요.','학생 有收音 ㅇ，後面接 이에요。','This is a neutral introduction.','適合自然地介紹自己。','저는 학생이에요. / 민준은 대학생이에요.'],
    ['친구이에요','친구예요','친구예요','친구입니다','친구야','친구예요!','N + 예요','친구 ends with a vowel. Use 예요.','친구 沒有收音，用 예요。','A simple, friendly introduction.','介紹朋友時親切自然。','학교 친구예요. / 제 친구예요.'],
    ['학교에서 가요','학교에 가요','학교에 가요','학교에 갑니다','학교에 가','학교 가요','에 / 에서','If school is your destination, use 에. 에서 can describe starting from school.','如果學校是目的地，用 에。에서 可表示從學校出發。','Use this suggestion only for going to school.','這個改法只適用於要去學校的意思。','집에 가요. / 학교에서 공부해요.'],
    ['먹었서요','먹었어요','먹었어요','먹었습니다','먹었어','먹었어요!','-았/었어요','The past ending is 었어요.','過去式詞尾是 었어요。','A straightforward account of a meal.','平實地交代吃過的事。','김밥을 먹었어요. / 빵도 먹었어요.'],
    ['갔어요요','갔어요','갔어요','갔습니다','갔어','갔어요!','가다 → 갔어요','Use one polite ending for a plain past report.','敘述過去時只需一個禮貌詞尾。','An extra 요 may be playful in chat.','聊天時重複 요 也可能是俏皮的語氣。','집에 갔어요. / 어제 갔어요.'],
    ['보고싶어요','보고 싶어요','보고 싶어요','보고 싶습니다','보고 싶어','보고싶어요 ㅠㅠ','-고 싶다','The auxiliary 싶다 is spaced in standard writing.','標準書面語中 싶다 要分開寫。','Omitting this space is common in a casual text.','隨意的短訊裡常省略空格。','친구가 보고 싶어요. / 영화를 보고 싶어요.']
  ];
  C.tonesByPhrase=[
    ['고마워|ㄱㅅ|ㄱㅅㄱㅅ|감사합니다|고마워요|고마워용','고마워요','감사합니다','고마워','고마워용','감사하다 / 고맙다','Use respectful thanks for a favour from a senior. Short forms work in an agreed casual chat.','感謝前輩幫忙時用敬語，熟人間可用簡短說法。','A clipped reply may seem dismissive when the favour was substantial.','對方幫了大忙時，太簡短可能像敷衍。','도와주셔서 감사합니다. / 진짜 고마워!'],
    ['안녕|안녕하세요|안녕하십니까','안녕하세요','안녕하세요','안녕','안녕 ㅎㅎ','안녕하다','A polite greeting is a comfortable starting point with someone new.','剛認識時，禮貌問候比較穩妥。','안녕 is familiar. 안녕하십니까 is noticeably formal.','안녕 很親近，안녕하십니까 則十分正式。','안녕하세요, 처음 뵙겠습니다. / 안녕, 잘 지냈어?'],
    ['밥 먹었어|식사하셨어요|밥 먹었어요','밥 먹었어요?','식사하셨어요?','밥 먹었어?','밥 먹었어? ㅎㅎ','-(으)시-','The honorific honours the person who ate.','敬語表示對吃飯的那個人的尊敬。','Asking about a meal can be a caring check-in.','問人吃過飯沒有也能表示關心。','점심 드셨어요? / 저녁 먹었어?'],
    ['너 뭐해|뭐해|뭐 해|뭐 해요|뭐 하세요','지금 뭐 해요?','지금 뭐 하세요?','뭐 해?','뭐해 ㅎㅎ','뭐 하다','Avoid 너 to a senior or a new acquaintance.','面對前輩或新朋友，避免稱呼對方 너。','A direct question can sound like a demand in a formal relationship.','面對需要禮貌的對象，直接追問可能顯得咄咄逼人。','잠시 괜찮으세요? / 지금 뭐 해?'],
    ['나는 당신을 좋아합니다|저는 당신을 좋아합니다|좋아해요|좋아해','좋아해요.','좋아합니다.','좋아해.','좋아해 ㅎㅎ','좋아하다','Korean often leaves out pronouns when the person is clear. 당신 can sound unusually distant or pointed.','對象清楚時韓語常省略代詞，당신 有時顯得疏離或帶針對性。','A direct confession can carry romantic weight.','直接說喜歡可能帶有告白意味。','저도 좋아해요. / 정말 좋아해.'],
    ['미안|미안해|죄송합니다|미안해요|ㅈㅅ','미안해요.','죄송합니다.','미안해.','미안해 ㅠㅠ','미안하다 / 죄송하다','Match the apology to the relationship and the impact.','道歉要考慮關係和事情的影響。','An abbreviation after a real misunderstanding can feel insincere.','真的發生誤會時使用縮寫，可能顯得沒有誠意。','늦어서 죄송합니다. / 기다리게 해서 미안해.']
  ];
})();

(function(){
  const C=ML_CONTENT,P=C.pair;
  C.speech={auto:P('By relationship','依關係調整'),polite:P('Polite · 해요체','禮貌語 · 해요체'),casual:P('Agreed casual · 반말','已同意半語 · 반말'),formal:P('Formal · 합니다체','正式敬語 · 합니다체')};
  C.depth={easy:P('Guided','引導式'),medium:P('Independent','自主練習'),hard:P('Challenge','挑戰')};
  C.modes={instant:P('After each message','每句即時回饋'),end:P('At the end','對話結束後'),important:P('Significant mistakes only','只提醒重要錯誤')};
  const take=(v,len=2000)=>typeof v==='string'?v.slice(0,len):'';
  const list=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
  C.cleanPhotos=v=>list(v,2).filter(x=>typeof x==='string'&&x.length<=230000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(x));
  const choice=(v,options,d)=>Object.keys(options).includes(v)?v:d;
  C.cleanNote=v=>{
    if(!v||!Object.hasOwn(C.labels,v.kind)||!Object.keys(C.correctionFields).every(k=>typeof v[k]==='string'&&v[k].trim()&&v[k].length<=2200))return null;
    return Object.fromEntries(['kind',...Object.keys(C.correctionFields),'zhReason','zhNuance'].map(k=>[k,take(v[k],2200)]))
  };
  C.cleanCoach=raw=>{
    const obj=raw||{},rooms={};
    for(const scene of C.scenes){
      const a=obj.rooms?.[scene.id],p=a?.profile;
      const profile={name:take(p?.name,30)||scene.name,age:Math.max(18,Math.min(99,Math.floor(+p?.age||scene.age))),
        personality:choice(p?.personality,C.tones,'warm'),relationship:choice(p?.relationship,C.relationships,scene.relationship),
        occupation:choice(p?.occupation,C.occupations,scene.occupation),speech:choice(p?.speech,C.speech,'auto'),topic:take(p?.topic,90),difficulty:choice(p?.difficulty,C.depth,'easy')};
      const messages=list(a?.messages,Number.MAX_SAFE_INTEGER).filter(m=>typeof m?.text==='string').map(m=>({from:m.from==='me'?'me':'them',text:take(m.text,800),note:C.cleanNote(m.note),source:m.source==='ai'?'ai':'offline',known:!!m.known}));
      rooms[scene.id]={profile,messages,finished:!!a?.finished,branch:[0,1].includes(a?.branch)?a.branch:-1,stage:[1,2].includes(a?.stage)?a.stage:0,draft:take(a?.draft,450)};
    }
    return {rooms,scene:C.scenes.find(s=>s.id===obj.scene)?.id||'friend',mode:choice(obj.mode,C.modes,'instant'),notes:list(obj.notes,Number.MAX_SAFE_INTEGER).map(C.cleanNote).filter(Boolean),
      photos:C.cleanPhotos(obj.photos),original:take(obj.original),editing:take(obj.editing,90),backup:take(obj.backup),backupOriginal:take(obj.backupOriginal),backupPhotos:C.cleanPhotos(obj.backupPhotos),
      dimensions:Array.isArray(obj.dimensions)?Object.keys(C.feedbackTypes).filter(k=>obj.dimensions.includes(k)):['grammar','natural','emotion']}
  }
})();

(function(){
  const C=ML_CONTENT;
  const diary=[
    ['evening','What plans do you have this evening?','今晚有什麼安排？','오늘 저녁에 약속이 있어요.'],
    ['study','Where do you like to study?','你喜歡在哪裡讀書？','도서관에서 공부해요.'],
    ['memory','Describe a performance that left an impression.','寫一場讓你印象深刻的表演。','첫 무대가 인상적이었어요.'],
    ['shift','How do you spend your weekends?','你平常週末怎樣過？','주말에 아르바이트를 해요.'],
    ['gratitude','Thank someone who helped you recently.','感謝一位最近曾幫助你的人。','배려해 주셔서 감사합니다.'],
    ['peace','Write about a small change in your mood.','寫下今天心情的微小變化。','마음이 조금 편해졌어요.'],
    ['style','What colour did you like in an outfit today?','今天看到的穿搭中，你喜歡哪種顏色？','이 색상이 잘 어울려요.'],
    ['errand','What did you buy on your last trip to the shop?','上次去商店買了什麼？','우유 한 팩을 샀어요.'],
    ['neighbourhood','Describe where you live at the moment.','介紹你現在住的地方。','기숙사에 살고 있어요.'],
    ['finished','Write about something you finished this week.','記錄這星期完成的一件事。','과제를 벌써 제출했어요.']
  ];
  C.prompts.push(...diary.map(([id,en,zh,ko])=>({id,prompt:C.pair(en,zh),example:C.words.find(w=>w.example.ko===ko).example})));
})();
