(function(){
  const C=ML_CONTENT,{pair,line}=C;
  C.comparisons=[
    ['은/는','이/가','저는 학생이에요.','제가 학생이에요.','The first sets “me” as a topic or contrast. The second identifies me as the student, for instance in answer to “Who is the student?”','前句把「我」當話題或作對比，後句指出學生是我，適合回答「誰是學生？」。'],
    ['에','에서','학교에 가요.','학교에서 공부해요.','에 marks the destination or the location of existence. 에서 marks where an activity takes place, or its point of origin.','에 標示目的地或存在的位置，에서 表示活動地點或出發點。'],
    ['안','못','오늘은 안 가요.','오늘은 못 가요.','안 simply negates going and may signal a choice. 못 points to a constraint or inability. In a refusal, 못 can sound less abrupt.','안 單純否定，也可能表示選擇不去。못 表示有困難或不能去，婉拒時可能較柔和。'],
    ['아/어서','(으)니까','늦어서 택시를 탔어요.','늦었으니까 택시를 타요.','The first explains why I took a taxi. The second gives a reason for suggesting a taxi. Prefer (으)니까 when a reason leads into a request.','前句解釋搭計程車的原因，後句以遲到為由提議搭車。用理由帶出請求時常用 (으)니까。'],
    ['고 싶다','(으)려고 하다','한국에 가고 싶어요.','한국에 가려고 해요.','The first expresses a wish. The second commits to an intention, even if the travel arrangements are still open.','前者表願望，後者已有前往的打算，即使行程尚未確定。'],
    ['(으)ㄹ게요','(으)ㄹ 거예요','제가 문을 닫을게요.','제가 문을 닫을 거예요.','The first volunteers to close the door for the listener. The second reports a future plan. ㄹ게요 normally commits the speaker to a controllable action.','前者主動答應關門，後者陳述未來打算。ㄹ게요 通常表示說話者能掌控的行動。'],
    ['거든요','잖아요','내일 시험이 있거든요.','내일 시험이 있잖아요.','거든요 supplies background the listener may need. 잖아요 appeals to something presented as shared knowledge and can sound like a reproach.','거든요 補充對方可能不知的背景。잖아요 提醒對方雙方都知道的事，有時像在責備。'],
    ['네요','군요','눈이 오네요.','눈이 오는군요.','네요 often reacts to a fresh observation. 군요 can sound more reflective. Present action verbs take 는군요 and descriptive stems take 군요.','네요 常表達眼前的新發現，군요 稍有恍然領會的語氣。現在動作動詞用 는군요，形容詞用 군요。']
  ].map(([a,b,x,y,en,zh])=>({a,b,x,y,why:pair(en,zh)}));
  C.real=[
    ['감사합니다.','Formal polite · 합니다체','正式禮貌體','Thank you.','謝謝您。','With professors, supervisors and strangers, this clearly conveys respect. It also fits professional email.','適合教授、主管、陌生人和正式郵件，能清楚表達尊重。'],
    ['고마워요.','Everyday polite · 해요체','日常禮貌體','Thank you.','謝謝你。','Warm with a coworker or a younger acquaintance. 감사합니다 can be safer when thanking an unfamiliar senior.','適合同事或較年輕的熟人。向不熟的前輩道謝時，감사합니다 更穩妥。'],
    ['고마워.','Casual · 반말','半語','Thanks.','謝啦。','Use with close friends who already speak casually. Being the same age or in the same year does not establish that agreement.','適合已約好說半語的親友。同齡或同年級都不代表已默許。'],
    ['고마워용.','Cute texting','可愛文字語氣','Thaaanks!','謝謝啦～','The playful final ㅇ adds affection. Between close friends it can feel sweet. In a serious discussion it can sound dismissive.','句尾加 ㅇ 有撒嬌感。好朋友之間很親切，認真討論時卻可能顯得敷衍。'],
    ['식사하셨어요?','Honorific vocabulary','尊敬詞彙','Have you eaten?','您吃過飯了嗎？','식사 and 시 show care toward an older person or a university senior. Do not raise your own action with 시.','식사 和 시 表達對長輩或學長姐的尊重。說自己的動作時不用 시 抬高自己。'],
    ['밥 먹었어?','Natural spoken Korean','自然口語','Have you eaten?','吃過飯了嗎？','Between close friends this can be a check-in. A younger student you just met may still prefer 밥 먹었어요?','好友間可作關心問候。剛認識的學弟妹也可能更喜歡 밥 먹었어요?。'],
    ['확인 부탁드립니다.','Written request','書面請求','Please review this.','煩請確認。','Useful with colleagues when the document is clear. With a professor, add a greeting, the request and a reasonable time frame.','同事間已明確指出文件時可用。寫給教授宜加上問候、具體請求與合理時間。'],
    ['오늘도 수고 많았어.','Affectionate encouragement','親近的鼓勵','You worked so hard today.','今天也辛苦了。','For a close friend who welcomes casual speech. To a supervisor, thank them for a specific action instead of evaluating their work.','適合接受半語的好友。對主管可感謝對方具體做過的事，避免像在評價其工作。'],
    ['늘 응원할게요!','Fan message','粉絲留言','I’ll keep cheering you on!','我會一直支持你！','A warm public message to a performer without presuming personal closeness. Use respectful language with other fans you just met.','公開留言給偶像時既親切又保有距離。和剛認識的粉絲交流也先用禮貌語。'],
    ['참 잘했네.','Praise or sarcasm','讚美或反諷','Well done.','真有你的。','After good news this can praise. After someone breaks a promise the same words can sting. Avoid ambiguous irony with new online acquaintances.','好消息之後可以是讚美，失約之後同一句卻可能諷刺。和剛認識的網友宜避免模糊的反話。']
  ].map(([ko,en,zh,a,b,x,y])=>({title:pair(en,zh),line:line(ko,a,b),note:pair(x,y)}));
  C.slang=[
    ['ㄱㅅ / ㄱㅅㄱㅅ','감사 · 감사합니다','gratitude','感謝','Thanks, thanks!','謝啦！','자료 보냈어. / ㄱㅅㄱㅅ','Breezy thanks to a close texting friend. It can seem ungrateful after a big favour or in a message to a professor.','熟朋友傳訊息時可輕鬆道謝。對方幫了大忙或寫給教授時，縮寫可能顯得不領情。'],
    ['ㅇㅋ','오케이','okay','好','Got it.','收到。','여섯 시에 보자. / ㅇㅋ','Quick, informal agreement in a friendly chat. With a client or supervisor this may sound brusque. Use 네, 알겠습니다.','熟人聊天可快速表示同意。對客戶或主管可能太生硬，改說 네, 알겠습니다。'],
    ['ㅇㅈ','인정','acknowledgement','承認','Fair point.','這我認同。','오늘 춥다. / ㅇㅈ','A concise concession between friends. It may look sarcastic or careless in a sensitive conversation with a new classmate.','朋友間簡短認同。和新同學談敏感話題時，可能像在諷刺或敷衍。'],
    ['최애','가장 좋아하는 사람이나 것 · 最愛','most loved','最愛','A favourite, often a favourite member.','最喜歡的成員或事物。','최애가 누구예요? / 저는 보컬이요.','Affectionate fan vocabulary. Use with interested peers. Ranking people directly in front of them may hurt feelings.','粉絲圈表達喜愛的詞語，適合有共同興趣者。當面把人排名可能傷感情。'],
    ['포카','포토 카드','photo card','相片卡','Collectible photocard.','收藏小卡。','포카 교환할래요? / 네, 좋아요.','Informal collector language. Clarify condition and trade terms first. It can exclude people unfamiliar with fan terms.','收藏者的口語簡稱。先說明狀況與交換方式，面對不熟圈內用語的人宜說全稱。'],
    ['갑분싸','갑자기 분위기가 싸해지다','the atmosphere suddenly goes cold','氣氛突然變冷','That got awkward.','瞬間冷場。','농담했는데 조용해졌어. / 갑분싸였네.','A joking description of an awkward pause among friends. Aimed at someone directly it can publicly blame or embarrass them.','朋友間形容尷尬沉默的玩笑說法。直接指著某人說，會像在公開怪責對方。'],
    ['ㅋㅋ','크크 · 웃음소리','a written chuckle','書寫的笑聲','Laughter or a softener.','笑聲，也可緩和語氣。','나 또 길을 잃었어. / 같이 찾자 ㅋㅋ','A laughter marker rather than initials for a sentence. It can sound warm in a shared joke, mocking when someone is upset.','這是笑聲符號。一起開玩笑時可顯親切，別人難過時使用則可能像嘲笑。'],
    ['ㅠㅠ','눈물을 그린 모양','a picture of tears','眼淚的形狀','Sadness, sympathy or playful disappointment.','難過、同情或撒嬌式失望。','표가 다 팔렸어. / 아쉽다 ㅠㅠ','An emotional symbol between friends. It may seem overly familiar in formal correspondence.','朋友間傳達情緒的符號，用在正式書信可能顯得過於親暱。']
  ].map(([short,long,en,zh,a,b,dialogue,x,y])=>({short,long,literal:pair(en,zh),meaning:pair(a,b),dialogue,context:pair(x,y)}));
  C.soundRules=[
    ['받침','옷','옫','At a pause, final ㅅ closes as an unreleased ㄷ sound. Keep it short and avoid adding a vowel.','停頓前的收音 ㅅ 讀成不爆破的 ㄷ。短暫收住，別再加母音。'],
    ['연음','한국어','한구거','Before a vowel-initial ending or particle, a final consonant can move into the next onset. Here ㄱ joins 어.','後面接以母音開頭的詞尾或助詞時，前面的收音可以連到下一音節。這裡 ㄱ 連到 어。'],
    ['비음화','국물','궁물','Before ㄴ or ㅁ, final stop sounds ㄱ, ㄷ, ㅂ become ㅇ, ㄴ, ㅁ respectively.','ㄱ、ㄷ、ㅂ 類收音遇到 ㄴ 或 ㅁ，分別鼻音化為 ㅇ、ㄴ、ㅁ。'],
    ['유음화','신라','실라','Adjacent ㄴ and ㄹ often become ㄹㄹ. Listen for one sustained tongue contact. Some compounds follow different rules.','ㄴ 和 ㄹ 相鄰時常讀成 ㄹㄹ，留意舌尖連續接觸的感覺。部分複合詞另有例外。'],
    ['된소리되기','학교','학꾜','A stop ending can tense the next plain consonant. The second ㄱ here is pronounced ㄲ.','塞音收音可使後面的平音變成緊音。此處第二個 ㄱ 讀作 ㄲ。'],
    ['구개음화','같이','가치','Final ㅌ followed by the suffix 이 becomes ㅊ. Keep the spelling 같이.','收音 ㅌ 遇到後綴 이 變成 ㅊ，拼寫仍是 같이。'],
    ['ㅎ 변화','좋다','조타','ㅎ combines with ㄷ to make aspirated ㅌ. Before a vowel, it can disappear, as in 좋아요 [조아요].','ㅎ 和 ㄷ 結合讀送氣音 ㅌ。遇到母音可脫落，如 좋아요 [조아요]。']
  ].map(([title,ko,pron,en,zh])=>({title,ko,pron,note:pair(en,zh)}));
  C.minimal=[['달','딸','탈'],['불','뿔','풀'],['자다','짜다','차다']];
  C.media=[
    ['live','오늘도 와 줘서 고마워요.','Thanks for coming again today.','謝謝你今天也來了。','Today too, for coming, thanks.','今天也、因為來了、謝謝你。','오늘도 / 와 줘서 / 고마워요','오늘도 와 줘서 고마워요.','와 줘서 expresses appreciation for the listener’s action.','와 줘서 感謝對方特意前來。','A warm greeting from a livestream host to returning viewers.','直播主向再次來到直播間的觀眾親切致謝。','오늘도 와 주셔서 감사합니다.','고마워요','thanks','謝謝你'],
    ['fan','항상 응원할게요.','I’ll always support you.','我會一直支持你。','Always, I promise to cheer.','一直、我承諾會支持。','항상 / 응원하다 / -(으)ㄹ게요','항상 응원할께요.','ㄹ게요 makes a promise to the listener.','ㄹ게요 向聽者作出承諾。','A supportive fan letter that keeps polite distance.','粉絲來信中的支持，保留禮貌距離。','늘 힘이 되어 줄게요.','항상','always','一直'],
    ['drama','비가 그칠 때까지 여기 있어요.','Stay here until it stops raining.','留在這裡，等雨停吧。','Until the rain stops, stay here.','直到雨停、在這裡待著。','비 / 그치다 / -(으)ㄹ 때까지 / 여기 / 있다','비가 그칠 때까지 여기 이써요.','ㄹ 때까지 marks the endpoint of waiting.','ㄹ 때까지 表示等候到哪個時間點。','In this original scene, a quiet invitation offers shelter without pressure.','這段原創場景中，說話者溫柔地邀對方避雨。','비가 그치면 가요.','비가','rain (subject)','雨（主語）'],
    ['music','내일은 우리 함께 걸어요.','Let’s walk together tomorrow.','明天一起散步吧。','Tomorrow, we, together, walk.','明天、我們、一起、走。','내일 / 은 / 우리 / 함께 / 걷다','내이른 우리 함께 거러요.','걷다 changes ㄷ to ㄹ before 어요.','걷다 在 어요 前把 ㄷ 變成 ㄹ。','The original refrain ends with a hopeful invitation.','原創副歌最後用邀約表達期待。','내일 같이 산책할까요?','함께','together','一起'],
    ['interview','팬들 덕분에 힘이 났어요.','The fans gave me strength.','多虧粉絲，我有了力量。','Thanks to fans, strength arose.','多虧粉絲、力量產生了。','팬들 / 덕분에 / 힘 / 나다','팬들 덕뿌네 히미 나써요.','덕분에 credits the positive result to someone.','덕분에 把正面的結果歸功於某人。','A performer credits the audience in an interview.','表演者在訪談中把功勞歸給觀眾。','응원해 주셔서 힘이 났어요.','덕분에','thanks to','多虧']
  ].map(([id,ko,en,zh,literal,literalZh,words,pron,g,gZh,n,nZh,alt,target,a,b])=>({id,...line(ko,en,zh,pron),literal:pair(literal,literalZh),words,grammar:pair(g,gZh),emotion:pair(n,nZh),alt,target,meaning:pair(a,b)}));
})();
