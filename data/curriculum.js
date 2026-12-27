/* Mallang Land · original Korean course. This classic script also runs from a local file. */
globalThis.ML_CONTENT = (() => {
  'use strict';

  const pair = (en, zh) => ({ en, zh });
  const korean = ko => ({ ko, en: ko, zh: ko });

  // Latin readings use the sound guides, retaining spelling distinctions such as lexical ㄲ.
  // Letter values follow https://www.korean.go.kr/front_eng/roman/roman_01.do .
  const initials = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
  const vowels = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
  const finals = ['','k','k','k','n','n','n','t','l','k','m','l','l','p','l','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
  function latinReading(spelling, sounds) {
    const original = [...spelling];
    let previousFinal = '';
    return [...sounds].map((ch, i) => {
      const syllable = ch.charCodeAt(0) - 0xac00;
      if (syllable < 0 || syllable > 11171) {
        previousFinal = '';
        return ch;
      }
      const onset = Math.floor(syllable / 588);
      let initial = initials[onset];
      const written = original[i]?.charCodeAt(0) - 0xac00;
      const writtenOnset = Math.floor(written / 588);
      if ([1, 4, 8, 10, 13].includes(onset) && writtenOnset === onset - 1) initial = initials[writtenOnset];
      if (initial === 'r' && previousFinal === 'l') initial = 'l';
      previousFinal = finals[syllable % 28];
      return initial + vowels[Math.floor(syllable / 28) % 21] + previousFinal;
    }).join('');
  }
  function line(ko, en, zh, pron = ko, speaker) {
    const item = { ko, en, zh, roman: latinReading(ko, pron), pron };
    if (speaker) item.speaker = speaker;
    return item;
  }
  const choice = (prompt, options, answer, explain, refs = []) =>
    ({ kind: 'choice', prompt, options, answer, explain, refs });
  const order = (prompt, tokens, solution, explain) =>
    ({ kind: 'order', prompt, options: [], answer: -1, tokens, solution, explain });
  const chapters = [
    ['hello',1,'friendship','A first hello','初次見面'],
    ['cafe',2,'food','At the café','來咖啡店點餐'],
    ['metro',2,'travel','Finding your way','問路與轉車'],
    ['campus',3,'study','Life on campus','校園生活'],
    ['show',4,'entertainment','After the encore','安可曲之後'],
  ].map(([id, level, theme, en, zh]) => ({ id, level, theme, title: pair(en, zh), lessonIds: [] }));
  const lessons = [];
  function lesson(chapterId, type, title, intro, lines, note, questions) {
    const chapter = chapters.find(item => item.id === chapterId);
    const id = chapterId + '-' + type;
    lines.forEach((item, i) => { item.id = id + '-' + (i + 1); });
    questions.forEach((item, i) => {
      item.id = id + '-q' + (i + 1);
      if (item.refs?.length) {
        item.lineIndexes = item.refs;
        item.lineIndex = item.refs[0];
        item.lineIds = item.refs.map(n => lines[n].id);
        item.script = item.refs.map(n => lines[n].ko).join(' ');
      }
      delete item.refs;
    });
    chapter.lessonIds.push(id);
    lessons.push({ id, chapter: chapterId, level: chapter.level, theme: chapter.theme, type, title, intro, lines, note, questions });
  }

  // Two distinct voices are marked A and B. Each question refers to its supporting audio lines.
  lesson('hello', 'listening', pair('Meet the conversation club','聽聽韓語聚會的開場'),
    pair('Two learners meet at a Korean conversation club. Listen for the names and the starting time.','兩位學員在韓語聚會初次見面。聽聽他們的名字和聚會開始的時間。'), [
      line('안녕하세요. 여기가 한국어 모임이에요?', 'Hello. Is this the Korean language meetup?', '你好，這裡是韓語聚會嗎？', '안녕하세요. 여기가 한구거 모이미에요?', 'A'),
      line('네, 맞아요. 저는 지우예요.', 'Yes, that’s right. I’m Jiu.', '是的，沒錯。我叫知優。', '네, 마자요. 저는 지우예요.', 'B'),
      line('반가워요. 저는 민수예요.', 'Nice to meet you. I’m Minsu.', '很高興認識你。我叫敏洙。', '반가워요. 저는 민수예요.', 'A'),
      line('우리 모임은 세 시에 시작해요.', 'Our meetup starts at three.', '我們的聚會三點開始。', '우리 모이믄 세 시에 시자캐요.', 'B'),
    ], pair('In 한국어, the last consonant of 국 connects to 어. Listen for 한구거.','讀 한국어 時，국 的尾音會連到 어，聽起來像 한구거。'), [
      choice(pair('What kind of meetup is this?','這是什麼聚會？'), [pair('A film club','電影社聚會'),pair('A Korean language meetup','韓語聚會'),pair('A dance rehearsal','舞蹈排練')], 1, pair('한국어 is the Korean language and 모임 is a gathering.','한국어 是韓語，모임 是聚會。'), [0]),
      choice(pair('What is speaker A’s name?','說話者 A 叫什麼名字？'), [korean('민수'),korean('지우'),korean('소라')], 0, pair('A introduces themself with 저는 민수예요.','A 用 저는 민수예요 介紹自己叫敏洙。'), [2]),
      choice(pair('What time does the meetup start?','聚會幾點開始？'), [pair('At one','一點'),pair('At two','兩點'),pair('At three','三點')], 2, pair('세 시 means three o’clock.','세 시 是三點。'), [3]),
    ]);
  lesson('cafe', 'listening', pair('Catch the order','聽清楚飲品訂單'),
    pair('A customer orders for two. Listen for the quantity and what changes in one cup.','客人點了兩杯飲品。聽聽數量，以及其中一杯有什麼特別要求。'), [
      line('딸기 우유 두 잔 주세요.', 'Two strawberry milks, please.', '麻煩給我兩杯草莓牛奶。', '딸기 우유 두 잔 주세요.', 'A'),
      line('두 잔 다 차갑게 드릴까요?', 'Would you like both drinks cold?', '兩杯都要冰的嗎？', '두 잔 다 차갑께 드릴까요?', 'B'),
      line('네. 한 잔은 얼음 빼 주세요.', 'Yes. Please leave the ice out of one.', '對，其中一杯請不要加冰塊。', '네. 한 자는 어름 빼 주세요.', 'A'),
      line('네, 한 잔만 얼음 없이 드릴게요.', 'Sure. I’ll make just one without ice.', '好的，只有一杯去冰。', '네, 한 잔만 어름 업씨 드릴께요.', 'B'),
    ], pair('In 한 잔은, ㄴ connects to 은. The connected phrase sounds like 한 자는.','한 잔은 裡，잔 的 ㄴ 連到 은，整句聽起來像 한 자는。'), [
      choice(pair('Which drink did A order?','A 點了哪種飲品？'), [korean('유자차'),korean('딸기 우유'),korean('커피')], 1, pair('The first words are 딸기 우유, strawberry milk.','開頭說的是 딸기 우유，也就是草莓牛奶。'), [0]),
      choice(pair('How many cups did A ask for?','A 要了幾杯？'), [pair('One','一杯'),pair('Three','三杯'),pair('Two','兩杯')], 2, pair('두 잔 is two cups.','두 잔 表示兩杯。'), [0]),
      choice(pair('How many drinks should have no ice?','有幾杯要去冰？'), [pair('Just one','只有一杯'),pair('Both drinks','兩杯都要'),pair('Neither drink','兩杯都不去冰')], 0, pair('한 잔만 means just one cup. 얼음 없이 means without ice.','한 잔만 是「只有一杯」，얼음 없이 是「不加冰塊」。'), [2,3]),
    ]);
  lesson('metro', 'listening', pair('A transfer on the park line','聽懂園內轉乘指示'),
    pair('A passenger asks for directions on the park’s fictional metro. Follow the transfer instructions.','乘客在樂園的模擬地鐵問路。聽聽該在哪裡轉乘。'), [
      line('실례합니다. 시청에 가려면 어디에서 갈아타요?', 'Excuse me. Where do I change trains to get to City Hall?', '不好意思，要去市政府，請問在哪裡轉車？', '실례함니다. 시청에 가려면 어디에서 가라타요?', 'A'),
      line('여기서 내려서 이 호선으로 갈아타세요.', 'Get off here and transfer to Line Two.', '請在這裡下車，再轉乘二號線。', '여기서 내려서 이 호서느로 가라타세요.', 'B'),
      line('여기서요? 밖으로 나가야 해요?', 'Here? Do I have to go outside?', '在這裡嗎？需要走到外面嗎？', '여기서요? 바끄로 나가야 해요?', 'A'),
      line('아니요. 안에서 바로 갈아타세요.', 'No. Transfer directly inside.', '不用，在裡面直接轉車就可以了。', '아니요. 아네서 바로 가라타세요.', 'B'),
    ], pair('갈아타다 means to transfer between vehicles. The ㄹ in 갈 moves into the next syllable, so listen for 가라타다.','갈아타다 是轉乘交通工具。갈 的 ㄹ 會連到下一個音節，聽起來像 가라타다。'), [
      choice(pair('Where does the passenger want to go?','乘客想去哪裡？'), [pair('City Hall','市政府'),pair('The airport','機場'),pair('The museum','博物館')], 0, pair('시청 is City Hall. 시청에 가려면 means “to get to City Hall.”','시청 是市政府。시청에 가려면 表示「要去市政府的話」。'), [0]),
      choice(pair('Which line should the passenger take next?','乘客接下來該轉哪條線？'), [pair('Line One','一號線'),pair('Line Two','二號線'),pair('Line Three','三號線')], 1, pair('이 is the Sino-Korean number two in 이 호선.','이 호선 的 이 是漢字數詞「二」。'), [1]),
      choice(pair('Where should the passenger change trains?','乘客該在哪裡轉車？'), [pair('Outside the station','車站外'),pair('Across the street','馬路對面'),pair('Inside the station','車站內')], 2, pair('안에서 바로 갈아타세요 tells the passenger to transfer inside.','안에서 바로 갈아타세요 的意思是在裡面直接轉車。'), [2,3]),
    ]);
  lesson('campus', 'listening', pair('Reschedule a study date','聽懂讀書約會改期'),
    pair('Two classmates work out a new time. Notice how one of them gives a reason before suggesting another day.','兩位同學商量讀書時間。留意他們如何先說明原因，再另約時間。'), [
      line('오늘 도서관에서 같이 공부할래요?', 'Would you like to study together at the library today?', '今天要不要一起去圖書館讀書？', '오늘 도서과네서 가치 공부할래요?', 'A'),
      line('오늘은 수업이 늦게 끝나서 어려워요.', 'Today is difficult because my class ends late.', '我今天很晚才下課，恐怕不方便。', '오느른 수어비 늗께 끈나서 어려워요.', 'B'),
      line('그럼 내일 점심 먹고 만날까요?', 'Then shall we meet tomorrow after lunch?', '那我們明天吃完午餐再見面，好嗎？', '그럼 내일 점심 먹꼬 만날까요?', 'A'),
      line('좋아요. 한 시에 도서관 앞에서 만나요.', 'Sounds good. Let’s meet in front of the library at one.', '好呀，一點在圖書館門口見。', '조아요. 한 시에 도서관 아페서 만나요.', 'B'),
    ], pair('같이 is pronounced 가치. Listen for the ㅊ sound when the classmates suggest studying together.','같이 讀作 가치。聽他們邀約一起溫習時，留意中間的 ㅊ 音。'), [
      choice(pair('Why is today difficult for B?','為什麼 B 今天不方便？'), [pair('The library is closed.','圖書館休館。'),pair('B’s class ends late.','B 很晚才下課。'),pair('B is leaving town.','B 要離開本地。')], 1, pair('수업이 늦게 끝나서 gives the reason, a class that finishes late.','수업이 늦게 끝나서 說明了原因，是因為很晚才下課。'), [1]),
      choice(pair('When do they settle on?','他們最後約了什麼時間？'), [pair('Today at one','今天一點'),pair('Tomorrow at noon','明天正午'),pair('Tomorrow at one','明天一點')], 2, pair('A proposes 내일 and B specifies 한 시에.','A 提議 내일（明天），B 再定下 한 시에（一點）。'), [2,3]),
      choice(pair('Where exactly will they meet?','他們約在哪個位置見面？'), [pair('In front of the library','圖書館門口'),pair('Inside the classroom','課室裡'),pair('Behind the cafeteria','飯堂後面')], 0, pair('도서관 앞에서 names the front of the library as the meeting place.','도서관 앞에서 表示見面地點在圖書館前。'), [3]),
    ]);
  lesson('show', 'listening', pair('Radio scene · One umbrella','廣播劇・一把傘'),
    pair('In this original radio scene, two friends are on their way to a concert. Listen for a surprise, an offer and a reassurance.','在這段原創廣播劇中，兩位朋友正趕往演唱會。聽聽發生了什麼意外、誰提出幫忙，又如何讓對方安心。'), [
      line('비가 이렇게 많이 올 줄 몰랐어요.', 'I didn’t expect it to rain this hard.', '我沒想到雨會下得這麼大。', '비가 이러케 마니 올 쭐 몰라써요.', 'A'),
      line('제 우산이 커서 둘이 같이 써도 돼요.', 'My umbrella is big enough for us to share.', '我的傘很大，我們兩個可以一起撐。', '제 우사니 커서 두리 가치 써도 돼요.', 'B'),
      line('고마워요. 덕분에 공연에 늦지 않겠어요.', 'Thank you. Thanks to you, I should make it to the concert on time.', '謝謝！多虧有你，我應該來得及趕上演唱會。', '고마워요. 덕뿌네 공연에 늗찌 안케써요.', 'A'),
      line('천천히 가요. 아직 시간이 남았어요.', 'Take your time. We still have time left.', '慢慢走吧，還有時間。', '천천히 가요. 아직 시가니 나마써요.', 'B'),
    ], pair('Listen to the soft reassurance 천천히 가요. The next sentence explains why there is no need to rush.','聽聽 천천히 가요 安撫對方的語氣；下一句再說明為什麼不用趕。'), [
      choice(pair('What caught A by surprise?','什麼讓 A 覺得意外？'), [pair('The tickets sold out.','門票售罄。'),pair('The venue changed.','場地更換了。'),pair('The rain is much heavier than expected.','雨比預期大得多。')], 2, pair('이렇게 많이 올 줄 몰랐어요 expresses an unexpected amount of rain.','이렇게 많이 올 줄 몰랐어요 表示雨量出乎意料。'), [0]),
      choice(pair('What does B offer?','B 提出了什麼？'), [pair('To share one umbrella','兩人共撐一把傘'),pair('To lend A a spare ticket','借給 A 一張票'),pair('To call a taxi','幫忙叫車')], 0, pair('둘이 같이 써도 돼요 gives permission to use the umbrella together.','둘이 같이 써도 돼요 表示兩人可以一起撐這把傘。'), [1]),
      choice(pair('Why does B say 천천히 가요?','B 為什麼說 천천히 가요？'), [pair('The concert is over.','演唱會已經結束。'),pair('They still have time.','他們還有時間。'),pair('A has lost the tickets.','A 弄丟了票。')], 1, pair('아직 시간이 남았어요 reassures A that there is time left.','아직 시간이 남았어요 是說還有剩餘時間，讓 A 放心。'), [3]),
    ]);

  // Chapter 1 · Greetings, names, and the first exchange.
  lesson('hello','conversation',pair('Hello, I’m Yuna','你好，我叫柔娜'),
    pair('At the park gate, Yuna makes a new friend. Try introducing yourself in her place.','柔娜在樂園門口認識了新朋友。試著換成自己的名字來介紹自己。'), [
      line('안녕하세요. 저는 유나예요.','Hello. I’m Yuna.','你好，我叫柔娜。','안녕하세요. 저는 유나예요.','A'),
      line('반가워요. 저는 민준이에요.','Nice to meet you. I’m Minjun.','很高興認識你，我叫珉俊。','반가워요. 저는 민주니에요.','B'),
      line('어디에서 왔어요?','Where are you from?','你從哪裡來？','어디에서 와써요?','A'),
      line('대만에서 왔어요.','I’m from Taiwan.','我從台灣來。','대마네서 와써요.','B'),
    ], pair('With a new acquaintance, a polite 요 ending is a comfortable starting point. A small nod can accompany 안녕하세요.','初次見面可以先用 요 結尾的禮貌說法；說 안녕하세요 時，也可以輕輕點頭致意。'), [
      choice(pair('Which opening fits a first meeting?','初次見面時，哪句適合作為開場白？'),[korean('잘 자요.'),korean('안녕하세요.'),korean('또 만나요.')],1,pair('안녕하세요 is a polite greeting. 잘 자요 wishes someone good night.','안녕하세요 是禮貌的問候。잘 자요 是祝對方晚安。')),
      choice(pair('What is Minjun telling Yuna with 대만에서 왔어요?','珉俊說 대만에서 왔어요，是在告訴柔娜什麼？'),[pair('Where he came from','他從哪裡來'),pair('Where he is going','他要去哪裡'),pair('What he studies','他學什麼')],0,pair('A place followed by 에서 왔어요 gives the place someone came from.','地點加 에서 왔어요，表示從那個地方來。')),
      choice(pair('A new friend says 반가워요. What fits as a reply?','新朋友說 반가워요，哪一句回答最合適？'),[korean('얼음 빼 주세요.'),korean('표 한 장 주세요.'),korean('저도 반가워요.')],2,pair('저도 means “me too,” so this returns the greeting.','저도 意思是「我也」，可以用來回應對方的問候。')),
    ]);
  lesson('hello','vocabulary',pair('People you meet','認識新朋友的詞語'),
    pair('Learn the words you see on a name card and hear in a first conversation.','一起認識名牌上常見、初次見面時也常聽到的詞語。'), [
      line('이름','name','名字'),line('친구','friend','朋友'),line('고향','hometown','家鄉'),
      line('학생','student','學生','학쌩'),line('선생님','teacher','老師'),line('처음','the first time','第一次'),
    ], pair('Hangul groups letters into syllable blocks. In 학, ㅎ starts the block, ㅏ is the vowel, and ㄱ is its final consonant.','韓文字母會拼成一個個音節方塊。以 학 為例，ㅎ 是初聲，ㅏ 是母音，ㄱ 是尾音（收音）。'), [
      choice(pair('Which word goes on the “name” line of a form?','表格的「姓名」欄通常會寫哪個韓語詞？'),[korean('이름'),korean('고향'),korean('처음')],0,pair('이름 is a person’s name.','이름 是人的名字。')),
      choice(pair('A classmate talks about their 고향. What are they talking about?','同學談起自己的 고향，指的是什麼？'),[pair('Their teacher','他們的老師'),pair('Their hometown','他們的家鄉'),pair('Their classroom','他們的課室')],1,pair('고향 is the place someone thinks of as their hometown.','고향 是一個人心目中的家鄉。')),
      choice(pair('How do you address a teacher politely?','該如何有禮貌地稱呼老師？'),[korean('친구'),korean('학생'),korean('선생님')],2,pair('선생님 is the polite title for a teacher. 님 shows respect.','선생님 是對老師的敬稱，님 表示尊敬。')),
    ]);
  lesson('hello','grammar',pair('Introduce yourself with 예요','用 예요 介紹自己'),
    pair('Attach 예요 or 이에요 to a noun to say who someone is. Look at the final letter of the noun.','在名詞後加 예요 或 이에요，就能說明身分。先看看名詞最後一個音節有沒有收音。'), [
      line('저는 유나예요.','I’m Yuna.','我叫柔娜。'),line('저는 학생이에요.','I’m a student.','我是學生。','저는 학쌩이에요.'),
      line('제 친구예요.','This is my friend.','這是我的朋友。'),
    ], pair('Use 예요 after a vowel, as in 친구예요. Use 이에요 after a final consonant, as in 학생이에요. 저는 sets “I” as the topic.','沒有收音的名詞後接 예요，例如 친구예요；有收音的名詞後接 이에요，例如 학생이에요。저는 把「我」設為談話主題。'), [
      choice(pair('민준 ends in ㄴ. Complete 저는 민준___.','민준 以 ㄴ 收尾。請填入 저는 민준___。'),[korean('예요'),korean('이에요'),korean('에서')],1,pair('준 has the final consonant ㄴ, so 민준이에요 is the complete form.','준 有收音 ㄴ，所以完整寫法是 민준이에요。')),
      choice(pair('Complete 제 친구___. (“This is my friend.”)','請填入 제 친구___。（這是我的朋友。）'),[korean('예요'),korean('이에요'),korean('에서')],0,pair('구 ends in the vowel ㅜ. Attach 예요 directly.','구 以母音 ㅜ 結尾，直接接 예요。')),
      order(pair('Say hello first, then introduce yourself as Yuna.','先問好，再介紹自己叫柔娜。'),['유나예요.','안녕하세요.','저는'],['안녕하세요.','저는','유나예요.'],pair('안녕하세요 opens the exchange. 저는 is the topic and 유나예요 completes the introduction.','先用 안녕하세요 問好，再以 저는 作主題，最後用 유나예요 說出名字。')),
    ]);
  lesson('hello','reading',pair('Sora’s name card','讀一讀素羅的自我介紹'),
    pair('Read a new club member’s card. Find her hometown, current city and weekend activity.','讀一位新社員寫的自我介紹，找出她的家鄉、現居城市和週末活動。'), [
      line('제 이름은 소라예요.','My name is Sora.','我的名字是素羅。','제 이르믄 소라예요.'),
      line('홍콩에서 왔어요.','I’m from Hong Kong.','我從香港來。','홍콩에서 와써요.'),
      line('지금은 서울에 살아요.','I live in Seoul now.','我現在住在首爾。','지그믄 서우레 사라요.'),
      line('주말에 친구와 한국어를 공부해요.','On weekends, I study Korean with a friend.','週末我會和朋友一起學韓語。','주마레 친구와 한구거를 공부해요.'),
    ], pair('Look for the verb before deciding what a place means. 에서 왔어요 gives an origin. 에 살아요 gives a place of residence.','看到地名時，配合動詞一起讀：에서 왔어요 說明來處，에 살아요 說明居住地。'), [
      choice(pair('Where is Sora from?','素羅從哪裡來？'),[pair('Seoul','首爾'),pair('Taipei','台北'),pair('Hong Kong','香港')],2,pair('홍콩에서 왔어요 names Hong Kong as her place of origin.','홍콩에서 왔어요 說明她從香港來。')),
      choice(pair('Where does she live now?','她現在住在哪裡？'),[pair('Seoul','首爾'),pair('Hong Kong','香港'),pair('Busan','釜山')],0,pair('지금은 서울에 살아요 means she lives in Seoul now.','지금은 서울에 살아요 表示她現在住在首爾。')),
      choice(pair('Who studies Korean with her on weekends?','週末誰和她一起學韓語？'),[pair('Her teacher','她的老師'),pair('A friend','一位朋友'),pair('Her brother','她的哥哥')],1,pair('친구와 means “with a friend.”','친구와 表示「和朋友一起」。')),
    ]);

  // Chapter 2 · Ordering, counting and reading a café notice.
  lesson('cafe','conversation',pair('A warm cup of yuja tea','點一杯熱柚子茶'),
    pair('Practice ordering one drink and saying where you will have it.','練習點一杯飲品，再告訴店員要內用還是外帶。'), [
      line('어서 오세요. 뭐 드릴까요?','Welcome. What can I get you?','歡迎光臨，想點些什麼？','어서 오세요. 뭐 드릴까요?','A'),
      line('따뜻한 유자차 한 잔 주세요.','One hot yuja tea, please.','請給我一杯熱柚子茶。','따뜨탄 유자차 한 잔 주세요.','B'),
      line('여기서 드세요?','Will you have it here?','要在這裡喝嗎？','여기서 드세요?','A'),
      line('네, 여기서 마실게요.','Yes, I’ll drink it here.','對，我在這裡喝。','네, 여기서 마실께요.','B'),
    ], pair('드세요 is a respectful form of “eat” or “drink” when addressing a customer. To talk about your own drink, 마셔요 or 마실게요 is natural.','店員對客人說 드세요，是「吃、喝」的敬語。說自己喝飲品時，用 마셔요 或 마실게요 很自然。'), [
      choice(pair('Which drink did the customer order?','客人點了什麼？'),[pair('Iced coffee','冰咖啡'),pair('Hot yuja tea','熱柚子茶'),pair('Strawberry milk','草莓牛奶')],1,pair('따뜻한 means warm or hot, and 유자차 is yuja (citron) tea.','따뜻한 是溫熱的，유자차 是柚子茶。')),
      choice(pair('Which answer asks for takeaway?','想要外帶時，該怎麼回答？'),[korean('포장해 주세요.'),korean('여기서 마실게요.'),korean('반가워요.')],0,pair('포장해 주세요 asks the server to pack the order to go.','포장해 주세요 是請店員把餐點打包外帶。')),
      choice(pair('The server asks 뭐 드릴까요? What do they want to know?','店員問 뭐 드릴까요?，想知道什麼？'),[pair('Your name','你的名字'),pair('Your destination','你的目的地'),pair('What you would like to order','你想點什麼')],2,pair('드릴까요 is a polite offer. At a counter, this asks for your order.','드릴까요 是有禮貌地詢問能為對方做什麼，在櫃檯就是詢問要點什麼。')),
    ]);
  lesson('cafe','vocabulary',pair('At the counter','咖啡店櫃檯用語'),
    pair('Use these words to read a drinks menu and customize an order.','學會這幾個詞，就能看飲品單，也能說出自己的點餐喜好。'), [
      line('유자차','yuja (citron) tea','柚子茶'),line('딸기','strawberry','草莓'),line('우유','milk','牛奶'),
      line('얼음','ice','冰塊','어름'),line('포장','takeaway packaging','外帶、打包'),line('잔','cup; counter for drinks','杯；飲品的量詞'),
    ], pair('잔 counts cups of a drink. The item normally comes first, then the number and counter, as in 유자차 한 잔.','잔 用來數杯裝飲品。通常先說飲品，再說數量和量詞，例如 유자차 한 잔。'), [
      choice(pair('Which word means ice?','哪個詞是「冰塊」？'),[korean('얼음'),korean('우유'),korean('딸기')],0,pair('얼음 is ice. In 얼음 빼 주세요 you ask for the ice to be left out.','얼음 是冰塊；얼음 빼 주세요 是「請不要加冰塊」。')),
      choice(pair('What is 딸기 우유?','딸기 우유 指的是什麼？'),[pair('Lemon tea','檸檬茶'),pair('Strawberry milk','草莓牛奶'),pair('Iced water','冰水')],1,pair('딸기 is strawberry and 우유 is milk.','딸기 是草莓，우유 是牛奶。')),
      choice(pair('You hear 포장 in a café. What is being discussed?','咖啡店裡聽到 포장，大概在談什麼？'),[pair('A new friend','新朋友'),pair('A transfer ticket','轉乘票'),pair('Getting an order to go','把餐點打包外帶')],2,pair('포장 refers to packaging. In a café it can mean takeaway.','포장 原指包裝，在咖啡店也用來表示外帶。')),
    ]);
  lesson('cafe','grammar',pair('Count cups and make requests','用量詞點餐'),
    pair('Build an order with the item, a number, a counter and 주세요.','依序說出品項、數字、量詞，再用 주세요 提出要求。'), [
      line('커피 한 잔 주세요.','One coffee, please.','麻煩給我一杯咖啡。'),line('빵 두 개 주세요.','Two pieces of bread, please.','麻煩給我兩個麵包。'),
      line('물 세 잔 주세요.','Three glasses of water, please.','麻煩給我三杯水。'),
    ], pair('하나, 둘 and 셋 become 한, 두 and 세 before counters. 잔 counts drinks by the cup. 개 is a general counter for individual items.','하나、둘、셋 放在量詞前會變成 한、두、세。잔 用來數杯裝飲品，개 是計算物件的通用量詞。'), [
      choice(pair('Two cups of tea are 차 ___ 잔.','兩杯茶是 차 ___ 잔。'),[korean('둘'),korean('두'),korean('이')],1,pair('둘 shortens to 두 directly before a counter.','둘 放在量詞前要縮成 두。')),
      choice(pair('Which counter fits 커피 한 ___?','커피 한 ___ 應填入哪個量詞？'),[korean('장'),korean('명'),korean('잔')],2,pair('잔 counts cups of a drink. 장 counts flat items and 명 counts people.','잔 數杯裝飲品，장 數薄片狀物件，명 數人。')),
      order(pair('Order three glasses of water. Put the drink first.','點三杯水，先說飲品。'),['주세요.','잔','물','세'],['물','세','잔','주세요.'],pair('물 is followed by 세 잔, and 주세요 makes the request polite.','물 後面接數量 세 잔，最後用 주세요 禮貌地提出要求。')),
    ]);
  lesson('cafe','reading',pair('Today’s café board','看懂今日飲品牌'),
    pair('Read the café board, compare two prices and check what can be taken away.','讀讀咖啡店的飲品牌，比較兩款飲品的價格，再找出外帶資訊。'), [
      line('오늘의 메뉴','Today’s menu','今日餐牌','오느레 메뉴'),
      line('따뜻한 유자차는 사천 원이에요.','Hot yuja tea is 4,000 won.','熱柚子茶四千韓圜。','따뜨탄 유자차는 사천 워니에요.'),
      line('딸기 우유는 오천 원이에요.','Strawberry milk is 5,000 won.','草莓牛奶五千韓圜。','딸기 우유는 오천 워니에요.'),
      line('딸기 우유는 포장도 돼요.','Strawberry milk is also available to go.','草莓牛奶也可以外帶。','딸기 우유는 포장도 돼요.'),
    ], pair('Prices use Sino-Korean numbers. 천 is one thousand, so 사천 is four thousand and 오천 is five thousand. 원 is the currency unit.','價格用漢字數詞。천 是千，所以 사천 是四千，오천 是五千。원 是韓圜的單位。'), [
      choice(pair('How much is the yuja tea on this board?','這裡的柚子茶多少錢？'),[pair('4,000 won','四千韓圜'),pair('5,000 won','五千韓圜'),pair('9,000 won','九千韓圜')],0,pair('사천 원 means 4,000 won.','사천 원 是四千韓圜。')),
      choice(pair('Which drink costs more?','哪款飲品比較貴？'),[pair('They cost the same.','兩款一樣貴。'),pair('Yuja tea','柚子茶'),pair('Strawberry milk','草莓牛奶')],2,pair('오천 is greater than 사천, so the milk costs more.','오천 比 사천 多，所以草莓牛奶較貴。')),
      choice(pair('What does the last line say about the strawberry milk?','最後一行說明草莓牛奶可以怎樣？'),[pair('Add a free slice of cake','免費加一件蛋糕'),pair('Order it to go','點來外帶'),pair('Buy it only today','只限今天購買')],1,pair('포장도 돼요 means takeaway is possible too.','포장도 돼요 表示也可以選擇外帶。')),
    ]);

  // Chapter 3 · Directions, transport, and a fictional station notice.
  lesson('metro','conversation',pair('How do I get to the station?','請問車站怎麼走？'),
    pair('Ask a passerby for directions, then repeat the route to check that you heard correctly.','向路人問路，再重複一次路線，確認自己沒有聽錯。'), [
      line('실례합니다. 지하철역이 어디예요?','Excuse me. Where is the subway station?','不好意思，請問地鐵站在哪裡？','실례함니다. 지하철려기 어디예요?','A'),
      line('이 길로 쭉 가세요.','Go straight along this road.','沿著這條路一直走。','이 길로 쭉 까세요.','B'),
      line('은행 앞에서 오른쪽으로 도세요.','Turn right in front of the bank.','在銀行門口右轉。','은행 아페서 오른쪼그로 도세요.','B'),
      line('은행 앞에서 오른쪽이요? 감사합니다.','Right in front of the bank? Thank you.','在銀行門口右轉，對嗎？謝謝。','은행 아페서 오른쪼기요? 감사함니다.','A'),
    ], pair('실례합니다 politely gets someone’s attention. Repeating a direction with a rising 요 ending is a natural way to check what you heard.','실례합니다 可以禮貌地引起別人的注意。重複方向並用微微上揚的 요 結尾，就能確認自己聽到的指示。'), [
      choice(pair('What place is A looking for?','A 正在找什麼地方？'),[pair('The bank','銀行'),pair('The subway station','地鐵站'),pair('The library','圖書館')],1,pair('지하철역 is the subway station. The bank is a landmark.','지하철역 是地鐵站。銀行只是辨認路線的地標。')),
      choice(pair('What should A do first?','A 第一步應該怎麼走？'),[pair('Go straight along this road.','沿這條路一直走。'),pair('Enter the bank.','走進銀行。'),pair('Cross the bridge.','過橋。')],0,pair('이 길로 쭉 가세요 says to continue straight along this road.','이 길로 쭉 가세요 表示沿這條路一直走。')),
      choice(pair('Which phrase checks “to the right?”','哪個說法可以確認「往右，對嗎？」'),[korean('왼쪽이요?'),korean('몇 시예요?'),korean('오른쪽이요?')],2,pair('오른쪽 is the right side. The rising intonation turns the repetition into a check.','오른쪽 是右邊，配合上揚語調，就能確認方向。')),
    ]);
  lesson('metro','vocabulary',pair('Words for getting around','出門找路的詞語'),
    pair('Read the signs and collect words for finding the right direction.','看看路牌，記住用來找方向和轉車的詞語。'), [
      line('역','station','車站'),line('입구','entrance','入口','입꾸'),line('출구','exit','出口'),
      line('왼쪽','left','左邊'),line('오른쪽','right','右邊'),line('갈아타다','to transfer to another vehicle','轉車、轉乘','가라타다'),
    ], pair('입구 leads in and 출구 leads out. Signs often put a number before 출구, for example 삼 번 출구, Exit Three.','입구 是進去的入口，출구 是離開的出口。路牌常在 출구 前面加編號，例如 삼 번 출구 是三號出口。'), [
      choice(pair('Which sign leads out of the station?','應跟著哪個標示離開車站？'),[korean('입구'),korean('출구'),korean('매표소')],1,pair('출구 is the exit. 입구 is the entrance.','출구 是出口，입구 是入口。')),
      choice(pair('Which verb means to switch trains?','哪個動詞表示轉乘另一班列車？'),[korean('갈아타다'),korean('기다리다'),korean('만나다')],0,pair('갈아타다 is changing from one vehicle to another.','갈아타다 是從一種或一班交通工具轉乘另一種或另一班。')),
      choice(pair('On a sign, 왼쪽 points which way?','標示上的 왼쪽 指哪一邊？'),[pair('To the right','向右'),pair('Straight ahead','直行'),pair('To the left','向左')],2,pair('왼쪽 is left, while 오른쪽 is right.','왼쪽 是左邊，오른쪽 是右邊。')),
    ]);
  lesson('metro','grammar',pair('Choose a direction with (으)로','用 (으)로 說方向'),
    pair('Attach 으로 or 로 to a direction or means of transport.','在方向或交通工具後面接 으로 或 로，就可以說明往哪裡走、用什麼方式去。'), [
      line('오른쪽으로 가세요.','Please go to the right.','請向右走。','오른쪼그로 가세요.'),
      line('버스로 가요.','I go by bus.','我坐巴士去。'),line('지하철로 가요.','I go by subway.','我搭地鐵去。'),
    ], pair('Use 으로 after most final consonants. Use 로 after a vowel or ㄹ. This is why 오른쪽 takes 으로 and 지하철 takes 로.','多數有收音的名詞後接 으로；以母音或 ㄹ 收尾則接 로。因此 오른쪽 接 으로，지하철 接 로。'), [
      choice(pair('Choose the ending for 왼쪽___ 가세요.','왼쪽___ 가세요 應填入哪個助詞？'),[korean('로'),korean('으로'),korean('를')],1,pair('쪽 ends in ㄱ, so 왼쪽으로 is the direction “to the left.”','쪽 有收音 ㄱ，所以「向左」是 왼쪽으로。')),
      choice(pair('Complete “I go by subway”: 지하철___ 가요.','「我搭地鐵去」是 지하철___ 가요。'),[korean('로'),korean('으로'),korean('를')],0,pair('Final ㄹ takes 로 directly, giving 지하철로.','ㄹ 收音直接接 로，合起來是 지하철로。')),
      order(pair('Ask someone to go right at the bank. Start with the bank.','請對方在銀行向右走，先說地點。'),['가세요.','오른쪽으로','은행에서'],['은행에서','오른쪽으로','가세요.'],pair('은행에서 gives the place of the action. 오른쪽으로 gives the direction, and 가세요 is the request.','은행에서 是動作發生的地點，오른쪽으로 說明方向，가세요 是請對方走。')),
    ]);
  lesson('metro','reading',pair('A note at Exit Two','二號出口的告示'),
    pair('A temporary notice is posted at Mallang Station. Work out which exit to use today.','말랑 站貼了一張臨時告示。讀一讀，看看今天可以走哪個出口。'), [
      line('말랑역 안내','Mallang Station notice','말랑 站公告','말랑녁 안내'),
      line('오늘은 이 번 출구를 이용할 수 없어요.','Exit Two is unavailable today.','今天不能使用二號出口。','오느른 이 번 출구를 이용할 쑤 업써요.'),
      line('공원에 가는 분은 삼 번 출구로 나가세요.','If you are going to the park, please use Exit Three.','前往公園的乘客，請從三號出口離開。','공워네 가는 부는 삼 번 출구로 나가세요.'),
      line('삼 번 출구 앞에 공원 지도가 있어요.','There is a park map in front of Exit Three.','三號出口前有公園地圖。','삼 번 출구 아페 공원 지도가 이써요.'),
    ], pair('이용할 수 없어요 means something cannot be used. The next line directs the reader to an alternative.','이용할 수 없어요 表示無法使用，接著一行再提示乘客另走哪個出口。'), [
      choice(pair('Which exit is unavailable today?','今天哪個出口不能使用？'),[pair('Exit One','一號出口'),pair('Exit Two','二號出口'),pair('Exit Three','三號出口')],1,pair('The notice says 이 번 출구를 이용할 수 없어요.','告示寫著 이 번 출구를 이용할 수 없어요，即二號出口不能使用。')),
      choice(pair('Which exit should a park visitor use?','要去公園的人應該走哪個出口？'),[pair('Exit Three','三號出口'),pair('Exit Two','二號出口'),pair('Exit One','一號出口')],0,pair('삼 번 출구로 나가세요 directs visitors to Exit Three.','삼 번 출구로 나가세요 指示乘客由三號出口離開。')),
      choice(pair('What is in front of that exit?','那個出口前有什麼？'),[pair('A ticket counter','售票處'),pair('A bakery','麵包店'),pair('A park map','公園地圖')],2,pair('공원 지도 means a map of the park.','공원 지도 是公園地圖。')),
    ]);

  // Chapter 4 · Campus resources, meeting times and giving a reason.
  lesson('campus','conversation',pair('Borrow a book','到圖書館借書'),
    pair('Ask the librarian about borrowing a book and listen for the return deadline.','向圖書館職員詢問借書，留意職員說的還書期限。'), [
      line('이 책을 빌릴 수 있어요?','Can I borrow this book?','請問這本書可以借嗎？','이 채글 빌릴 쑤 이써요?','A'),
      line('네. 학생증이 있어요?','Yes. Do you have your student ID?','可以，你有學生證嗎？','네. 학쌩쯩이 이써요?','B'),
      line('네, 여기 있어요. 언제까지 돌려줘야 해요?','Yes, here it is. By when do I have to return it?','有，在這裡。最遲什麼時候要還？','네, 여기 이써요. 언제까지 돌려줘야 해요?','A'),
      line('다음 주 금요일까지 돌려주세요.','Please return it by next Friday.','請在下星期五或之前歸還。','다음 주 그묘일까지 돌려주세요.','B'),
    ], pair('언제까지 asks for a deadline. 까지 includes the endpoint, so 금요일까지 includes Friday.','언제까지 用來問期限。까지 包含所說的時間點，所以 금요일까지 包括星期五當天。'), [
      choice(pair('Which document does the librarian ask for?','職員想看什麼證件？'),[pair('A passport','護照'),pair('A train ticket','車票'),pair('A student ID','學生證')],2,pair('학생증 is a student ID card.','학생증 是學生證。')),
      choice(pair('When is the book due?','這本書最遲幾時要還？'),[pair('By this Friday','本星期五或之前'),pair('By next Friday','下星期五或之前'),pair('By next Monday','下星期一或之前')],1,pair('다음 주 is next week, and 금요일 is Friday.','다음 주 是下星期，금요일 是星期五。')),
      choice(pair('Which question asks for the return deadline?','哪句是在詢問還書期限？'),[korean('언제까지 돌려줘야 해요?'),korean('어디에서 만나요?'),korean('이건 얼마예요?')],0,pair('언제까지 asks “by when,” and 돌려주다 means to return something.','언제까지 是「最遲何時」，돌려주다 是歸還物品。')),
    ]);
  lesson('campus','vocabulary',pair('A student’s week','學生一週的常用詞'),
    pair('Collect the words you will need for a class schedule and a study meetup.','學會安排課程、約人一起溫習時常用的詞語。'), [
      line('수업','class; lesson','課堂'),line('과제','assignment','作業'),line('도서관','library','圖書館'),
      line('학생증','student ID','學生證','학쌩쯩'),line('빌리다','to borrow','借入'),line('돌려주다','to return something','歸還物品'),
    ], pair('빌리다 is to borrow something from someone. 빌려주다 means to lend it to someone. 돌려주다 is to give it back.','빌리다 是向別人借入，빌려주다 是把東西借給別人，돌려주다 則是把東西還回去。'), [
      choice(pair('Which word refers to work assigned by a teacher?','哪個詞指老師交代的作業？'),[korean('과제'),korean('입구'),korean('공연')],0,pair('과제 can be an assignment or task.','과제 是作業或任務。')),
      choice(pair('After you finish a borrowed book, what do you do with it?','看完借來的書，接著要做什麼？'),[korean('만나다'),korean('돌려주다'),korean('갈아타다')],1,pair('돌려주다 means to return the item to its owner.','돌려주다 是將物品歸還給原主人。')),
      choice(pair('Which word names a place to borrow books?','哪個詞是一個可以借書的地方？'),[korean('지하철'),korean('공연장'),korean('도서관')],2,pair('도서관 is the library.','도서관 是圖書館。')),
    ]);
  lesson('campus','grammar',pair('Give a reason with 아서 or 어서','用 아서 或 어서 說明原因'),
    pair('Connect a reason to its result in one sentence, as when you explain a change of plans.','把原因和結果連成一句話，練習解釋為什麼要更改安排。'), [
      line('과제가 많아서 바빠요.','I’m busy because I have a lot of assignments.','因為作業很多，所以我很忙。','과제가 마나서 바빠요.'),
      line('시간이 없어서 못 가요.','I can’t go because I don’t have time.','我沒有時間，所以去不了。','시가니 업써서 몯 까요.'),
      line('비가 와서 집에서 공부해요.','I study at home because it’s raining.','因為下雨，我在家讀書。','비가 와서 지베서 공부해요.'),
    ], pair('For these cause-and-result sentences, choose 아서 after a stem whose last vowel is ㅏ or ㅗ, and 어서 after other vowels. 하다 becomes 해서. 오다 plus 아서 contracts to 와서.','這些句子先說原因，再說結果。詞幹最後的母音是 ㅏ 或 ㅗ，通常接 아서；其他母音接 어서。하다 變成 해서，오다 加 아서 會縮成 와서。'), [
      choice(pair('Complete “I’m busy because I have a lot of assignments”: 과제가 ___ 바빠요.','「因為作業很多，所以我很忙」這句話的空格要填什麼？과제가 ___ 바빠요.'),[korean('많으면'),korean('많지만'),korean('많아서')],2,pair('많아서 gives a reason. 많으면 introduces a condition and 많지만 a contrast.','많아서 表示原因，많으면 表示條件，많지만 表示轉折。')),
      choice(pair('Which form joins 오다 to 아서 in 비가 ___?','비가 ___ 裡，오다 接 아서 會變成哪種形式？'),[korean('와서'),korean('왔지만'),korean('오면')],0,pair('오아 contracts to 와, giving 비가 와서.','오아 縮成 와，所以是 비가 와서。')),
      order(pair('Give the lack of time first, then say you cannot go.','先說沒有時間，再說去不了。'),['못','가요.','시간이','없어서'],['시간이','없어서','못','가요.'],pair('시간이 없어서 supplies the reason. 못 goes directly before 가요.','시간이 없어서 說明原因，못 放在 가요 前面表示無法去。')),
    ]);
  lesson('campus','reading',pair('A study group moves indoors','讀書會換地點了'),
    pair('Read a class group message and update your study plans.','讀讀班上群組的訊息，確認讀書會的新安排。'), [
      line('여러분, 내일 모임 장소가 바뀌었어요.','Everyone, the place for tomorrow’s meetup has changed.','各位，明天的聚會換地點了。','여러분, 내일 모임 장소가 바뀌어써요.'),
      line('비가 와서 공원에서 만나기 어려워요.','Because of the rain, it’s difficult to meet at the park.','因為下雨，不方便在公園見面。','비가 와서 공워네서 만나기 어려워요.'),
      line('오후 두 시에 도서관 이 층에서 만나요.','Let’s meet at two in the afternoon on the second floor of the library.','下午兩點在圖書館二樓見。','오후 두 시에 도서관 이 층에서 만나요.'),
      line('한국어 책과 공책을 가져오세요.','Please bring your Korean book and a notebook.','請帶韓語課本和筆記簿。','한구거 책꽈 공채글 가저오세요.'),
    ], pair('Separate time, place and what to bring. 에 after 두 시 marks time, while 에서 after 이 층 marks where the meeting happens.','把時間、地點、要帶的物品分開找。두 시 後的 에 標示時間，이 층 後的 에서 則標示見面的地點。'), [
      choice(pair('Why has the meeting place changed?','為什麼要更改聚會地點？'),[pair('The library is closed.','圖書館休館。'),pair('It is raining.','因為下雨。'),pair('The books are missing.','找不到課本。')],1,pair('비가 와서 gives the rain as the reason.','비가 와서 說明原因是下雨。')),
      choice(pair('Which plan matches the message?','哪項安排符合訊息內容？'),[pair('2 p.m., second floor of the library','下午兩點，圖書館二樓'),pair('2 p.m., at the park','下午兩點，公園'),pair('1 p.m., first floor of the library','下午一點，圖書館一樓')],0,pair('오후 두 시 is two in the afternoon. 도서관 이 층 is the library’s second floor.','오후 두 시 是下午兩點，도서관 이 층 是圖書館二樓。')),
      choice(pair('Along with the Korean book, what should you bring?','除了韓語課本，還要帶什麼？'),[pair('A ticket','門票'),pair('An umbrella for the host','給主辦人的雨傘'),pair('A notebook','筆記簿')],2,pair('공책 is a notebook. 책과 공책 lists both items.','공책 是筆記簿。책과 공책 用 과 連接兩樣物品。')),
    ]);

  // Chapter 5 · A concert, an original refrain and a theatre notice.
  lesson('show','conversation',pair('Comparing favourite moments','聊聊最喜歡的片段'),
    pair('After the show, two friends compare memories and plan another visit.','演出結束後，兩位朋友分享感想，還相約再來。'),[
      line('어떤 무대가 제일 기억에 남아요?','Which performance stands out most in your memory?','哪一場表演最讓你難忘？','어떤 무대가 제일 기어게 나마요?','A'),
      line('저는 마지막 노래가 정말 좋았어요.','I really liked the last song.','我很喜歡最後一首歌。','저는 마지막 노래가 정말 조아써요.','B'),
      line('저도요. 다음에도 같이 보러 갈까요?','Me too. Shall we go together next time?','我也是。下次要不要再一起去看？','저도요. 다으메도 가치 보러 갈까요?','A'),
      line('좋아요. 표가 나오면 알려 주세요.','Sure. Please tell me when tickets go on sale.','好呀，門票開賣時請告訴我。','조아요. 표가 나오면 알려 주세요.','B')
    ],pair('기억에 남다 literally means to remain in memory. Use it to talk about a scene, song or person that made an impression.','기억에 남다 字面意思是「留在記憶裡」，可以用來談令人印象深刻的場面、歌曲或人物。'),[
      choice(pair('What stayed with B?','B 最難忘的是什麼？'),[korean('첫 장면'),korean('마지막 노래'),korean('무대 의상')],1,pair('마지막 노래 is the final song.','마지막 노래 指最後一首歌。')),
      choice(pair('Which phrase suggests an outing together?','哪句是邀請對方一起出門？'),[korean('같이 보러 갈까요?'),korean('잘 다녀오세요.'),korean('표가 없어요.')],0,pair('같이 means together. 갈까요 invites the other person to decide with you.','같이 是一起，갈까요 是邀請對方一起商量的說法。')),
      choice(pair('What should A do when tickets go on sale?','門票開賣時，A 應該做什麼？'),[pair('Buy three tickets','買三張票'),pair('Go alone','獨自去'),pair('Let B know','通知 B')],2,pair('알려 주세요 is a polite request for information.','알려 주세요 是禮貌地請對方告知。'))
    ]);
  lesson('show','vocabulary',pair('Backstage words','舞台前後的詞語'),
    pair('Read a concert listing and tell a friend what you enjoyed.','讀一讀演唱會介紹，用這些詞分享自己的感受。'),[
      line('공연','performance','演出'),line('무대','stage','舞台'),line('가사','lyrics','歌詞'),line('관객','audience','觀眾','관객'),line('앙코르','encore','安可'),line('예매','advance booking','預訂門票')
    ],pair('예매 is booking a ticket in advance. 매진 means all tickets have sold out. An encore is often called 앙코르.','예매 是預先購票，매진 表示票已售罄。加演通常叫 앙코르。'),[
      choice(pair('Which word means “stage”?','哪個詞表示「舞台」？'),[korean('관객'),korean('무대'),korean('예매')],1,pair('무대 is the stage where performers appear.','무대 是表演者演出的舞台。')),
      choice(pair('You want to read the words of a song. Look for…','想看一首歌的文字內容，該找哪個詞？'),[korean('표'),korean('공연'),korean('가사')],2,pair('가사 means song lyrics.','가사 指歌詞。')),
      choice(pair('What does 예매 시작 mean?','예매 시작 是什麼意思？'),[pair('Booking opens','開始預售'),pair('Show ends','演出結束'),pair('Doors close','關閉入口')],0,pair('시작 is a start. Here it marks the beginning of ticket sales.','시작 表示開始，這裡指開始售票。'))
    ]);
  lesson('show','grammar',pair('When something happens · (으)면','表示條件的 (으)면'),
    pair('Make plans that depend on a condition.','練習說出某個條件成立後的打算。'),[
      line('시간이 있으면 같이 가요.','If you have time, let’s go together.','如果有時間，就一起去吧。','시가니 이쓰면 가치 가요.'),
      line('공연이 끝나면 전화할게요.','I’ll call when the performance ends.','表演結束後我會打給你。','공여니 끈나면 전화할께요.'),
      line('표를 살 수 있으면 좋겠어요.','I hope I can get tickets.','希望能買到票。','표를 살 쑤 이쓰면 조케써요.')
    ],pair('Add 으면 after a consonant other than ㄹ, and 면 after a vowel or ㄹ. With 좋겠어요 the condition expresses a wish.','詞幹有收音時通常接 으면，沒有收音或以 ㄹ 結尾時接 면。後面加 좋겠어요 可表達願望。'),[
      choice(pair('Complete 시간이 ___ 같이 가요. Use 있다.','用 있다 完成 시간이 ___ 같이 가요。'),[korean('있으면'),korean('있면'),korean('있어서요')],0,pair('있 ends in a consonant, so add 으면.','있 有收音，要接 으면。')),
      choice(pair('Which is a wish?','哪一句表達願望？'),[korean('공연이 끝났어요.'),korean('표를 사면 좋겠어요.'),korean('표가 없었어요.')],1,pair('사면 좋겠어요 expresses hope of buying a ticket.','사면 좋겠어요 表達希望買到票。')),
      order(pair('Begin with the performance. Say you will call when it ends.','先說演出，再說結束後會打電話。'),['전화할게요.','끝나면','공연이'],['공연이','끝나면','전화할게요.'],pair('끝나면 introduces the condition for the promise 전화할게요.','끝나면 先說明條件，再用 전화할게요 作出承諾。'))
    ]);
  lesson('show','reading',pair('A song for the last train','寫給末班車的一首歌'),
    pair('Read this original pop refrain. Find the two images that carry the singer’s wish.','讀這段原創流行歌曲副歌，找出寄託歌者心願的兩個意象。'),[
      line('마지막 기차가 강을 건너요.','The last train crosses the river.','末班車越過河流。','마지막 기차가 강을 건너요.'),
      line('창문에 작은 별이 하나 떠요.','One little star appears in the window.','車窗上浮現一顆小星星。','창무네 자근 벼리 하나 떠요.'),
      line('이 노래가 너에게 닿으면,','If this song reaches you,','如果這首歌能傳到你身邊，','이 노래가 너에게 다으면,'),
      line('내일은 우리 함께 걸어요.','let’s walk together tomorrow.','明天就一起散步吧。','내이른 우리 함께 거러요.')
    ],pair('The familiar pronoun 너 and the softer ending 요 can coexist in a song. In conversation, use a name or title with someone you have just met.','歌曲有時會把親近的 너 和柔和的 요 放在一起。和剛認識的人交談時，宜用名字或稱謂。'),[
      choice(pair('What crosses the river?','什麼越過了河流？'),[korean('별'),korean('친구'),korean('기차')],2,pair('기차가 identifies the train as the subject.','기차가 表明火車是主語。')),
      choice(pair('Where does the star appear?','星星在哪裡出現？'),[korean('창문에'),korean('강에'),korean('무대에')],0,pair('창문에 places the star in the window.','창문에 指在車窗上。')),
      choice(pair('What does the singer hope to do tomorrow?','歌者希望明天做什麼？'),[pair('Sing on stage','上台唱歌'),pair('Walk together','一起散步'),pair('Buy a ticket','買票')],1,pair('함께 걸어요 invites the listener to walk together.','함께 걸어요 是邀請對方一起走一走。'))
    ]);
  const placement = [
    [1,'Which greeting suits a first meeting?','初次見面時，哪一句問候最合適？',['안녕하세요.','잘 자요.','맛있어요.'],0,'안녕하세요 is a polite greeting.','안녕하세요 是禮貌的問候。'],
    [1,'Which word means “friend”?','哪個詞表示「朋友」？',['학교','친구','내일'],1,'친구 means a friend.','친구 就是朋友。'],
    [1,'Complete 저는 학생___.','完成 저는 학생___。',['예요','해요','이에요'],2,'A noun with a final consonant takes 이에요.','有收音的名詞後接 이에요。'],
    [1,'Someone says 감사합니다. What did they express?','聽到 감사합니다，對方表達了什麼？',['Gratitude|感謝','Surprise|驚訝','An apology|歉意'],0,'감사합니다 means thank you.','감사합니다 表示謝謝。'],
    [2,'Order two cups of tea.','點兩杯茶。',['차 두 명 주세요.','차 두 잔 주세요.','차 두 장 주세요.'],1,'잔 counts cups of a drink.','飲品用 잔 來計算杯數。'],
    [2,'Where does 오른쪽으로 가세요 direct you?','오른쪽으로 가세요 指示你往哪邊走？',['Left|左邊','Straight ahead|直走','Right|右邊'],2,'오른쪽 means the right-hand side.','오른쪽 是右邊。'],
    [2,'Which sentence describes yesterday?','哪一句描述昨天的事？',['어제 만났어요.','내일 만나요.','지금 만나요.'],0,'어제 means yesterday and 만났어요 is in the past.','어제 是昨天，만났어요 是過去式。'],
    [2,'Which asks for the price?','哪句是問價錢？',['몇 시예요?','얼마예요?','어디예요?'],1,'얼마예요 asks how much something costs.','얼마예요 用來問價錢。'],
    [3,'Why did the speaker stay home? 비가 와서 집에 있었어요.','為什麼說話的人留在家？비가 와서 집에 있었어요.',['It rained.|下雨了。','They felt sick.|身體不適。','They were studying.|在溫習。'],0,'와서 links rain to the result.','와서 把下雨和後面的結果連起來。'],
    [3,'Ask a classmate for permission to sit down.','問同學能不能坐在這裡。',['여기 앉았어요.','여기 앉지 마세요.','여기 앉아도 돼요?'],2,'아도 돼요 asks whether an action is allowed.','아도 돼요 用來詢問是否可以做某事。'],
    [3,'Complete 시간이 ___ 연락해 주세요.','完成 시간이 ___ 연락해 주세요。',['있지만','있으면','있을게요'],1,'있으면 means if you have time here.','這裡 있으면 表示如果有時間。'],
    [3,'What does the speaker regret? 늦게 일어나서 버스를 놓쳤어요.','說話的人錯過了什麼？늦게 일어나서 버스를 놓쳤어요.',['A bus|巴士','A film|電影','A class|課堂'],0,'버스를 놓치다 is to miss a bus.','버스를 놓치다 是錯過巴士。'],
    [4,'비가 올 줄 몰랐어요. What was unexpected?','비가 올 줄 몰랐어요. 什麼事出乎意料？',['The wait|等候','The rain|下雨','The price|價錢'],1,'올 줄 몰랐어요 signals that the rain was unexpected.','올 줄 몰랐어요 表示沒想到會下雨。'],
    [4,'Which expression suggests a missed opportunity?','哪一句表示差一點錯過機會？',['갈 수 있어요.','가고 싶어요.','못 갈 뻔했어요.'],2,'ㄹ 뻔했다 marks something that nearly happened.','ㄹ 뻔했다 表示差點發生某事。'],
    [4,'What does 자리가 남아 있기는 한데요 imply?','자리가 남아 있기는 한데요 暗示什麼？',['Seats remain, with a reservation.|還有位子，但另有考量。','There are no seats.|沒有位子。','Everything is free.|全部免費。'],0,'기는 한데요 acknowledges a fact and signals a qualification.','기는 한데요 先承認事實，再暗示有保留。'],
    [4,'Which makes a commitment to a friend?','哪一句向朋友作出承諾？',['전화해 봤어요.','도착하자마자 전화할게요.','전화해도 돼요?'],1,'할게요 expresses the speaker’s intention and 자마자 means as soon as.','할게요 表示說話者的意願，자마자 表示一……就……。']
  ].map(([level,en,zh,options,answer,a,b],i)=>({id:'p'+i,level,...choice(pair(en,zh),options.map(s=>s.includes('|')?pair(...s.split('|')):korean(s)),answer,pair(a,b))}));
  const turn=(cue,options,answer,en,zh)=>({cue,options,answer,explain:pair(en,zh)});
  const chats=[
    {id:'order',title:pair('A drink to go','外帶一杯飲品'),turns:[
      turn(line('어서 오세요. 뭘 드릴까요?','Welcome. What would you like?','歡迎光臨，想喝點什麼？','어서 오세요. 뭘 드릴까요?'),[line('커피 한 잔 주세요.','One coffee, please.','請給我一杯咖啡。'),line('두 시예요.','It is two o’clock.','現在兩點。','두 시예요.')],0,'Name your drink and add 주세요.','說出飲品後加 주세요，就能禮貌點餐。'),
      turn(line('따뜻한 걸로 드릴까요?','Would you like it hot?','要熱的嗎？','따뜨탄 걸로 드릴까요?'),[line('여기가 역이에요.','This is the station.','這裡是車站。','여기가 여기예요.'),line('네, 따뜻한 걸로 주세요.','Yes, hot please.','對，請給我熱的。','네, 따뜨탄 걸로 주세요.')],1,'걸로 주세요 selects one of the choices.','걸로 주세요 用來選擇其中一個選項。'),
      turn(line('매장에서 드실 거예요?','Will you have it here?','請問要內用嗎？','매장에서 드실 꺼예요?'),[line('아니요, 포장해 주세요.','No, to go, please.','不用，麻煩外帶。'),line('잘 잤어요.','I slept well.','我睡得很好。','잘 자써요.')],0,'포장해 주세요 asks for takeaway.','포장해 주세요 是請店員打包外帶。')
    ]},
    {id:'friend',title:pair('Meet a study partner','結識語伴'),turns:[
      turn(line('저는 민지예요. 이름이 뭐예요?','I’m Minji. What is your name?','我叫敏智，你叫什麼名字？','저는 민지예요. 이르미 뭐예요?'),[line('지금 가요.','I’m going now.','我現在出發。'),line('저는 하늘이에요.','I’m Haneul.','我叫天空。','저는 하느리에요.')],1,'Introduce yourself with 저는 and your name.','用 저는 加名字作自我介紹。'),
      turn(line('주말에 같이 공부할까요?','Shall we study together this weekend?','週末一起讀書好嗎？','주마레 가치 공부할까요?'),[line('좋아요. 어디에서 만나요?','Great. Where shall we meet?','好呀，在哪裡見？','조아요. 어디에서 만나요?'),line('저는 학생이에요.','I’m a student.','我是學生。','저는 학쌩이에요.')],0,'좋아요 accepts an invitation.','用 좋아요 接受邀請。'),
      turn(line('토요일에 도서관 앞에서 만나요.','Let’s meet in front of the library on Saturday.','星期六在圖書館前見吧。','토요이레 도서관 아페서 만나요.'),[line('두 잔 주세요.','Two cups, please.','請給我兩杯。'),line('네, 그때 봐요!','Sure, see you then!','好，到時見！')],1,'그때 봐요 confirms the arrangement.','그때 봐요 可用來確認約定。')
    ]}
  ];
  const prompts=[
    ['name','Introduce yourself and write where you are from.','介紹自己，寫下你來自哪裡。',line('저는 지우예요. 홍콩에서 왔어요.','I’m Jiu. I’m from Hong Kong.','我是知優，來自香港。','저는 지우예요. 홍콩에서 와써요.')],
    ['tea','What did you drink today?','今天你喝了什麼？',line('오늘은 유자차를 마셨어요.','I drank yuja tea today.','今天我喝了柚子茶。','오느른 유자차를 마셔써요.')],
    ['friend','Invite a friend to do something tomorrow.','邀朋友明天一起做一件事。',line('내일 같이 산책할까요?','Shall we take a walk together tomorrow?','明天一起散步好嗎？','내일 가치 산채칼까요?')],
    ['song','Describe a song you still remember.','描述一首令你難忘的歌。',line('가사가 참 따뜻해서 자주 들어요.','I listen often because the words are so warm.','歌詞很溫暖，所以我常聽。','가사가 참 따뜨태서 자주 드러요.')]
  ].map(([id,en,zh,example])=>({id,prompt:pair(en,zh),example}));
  const letters=[
    ['bear','오늘도 만나서 반가워요. 다음에는 같이 차를 마셔요!','It’s lovely to see you again. Let’s have tea together next time!','今天又見到你，真開心。下次一起喝茶吧！','오늘도 만나서 반가워요. 다으메는 가치 차를 마셔요!'],
    ['stone','정원에서 작은 돌을 찾았어요. 오늘 배운 단어도 하나 떠올려 봐요.','I found a little stone in the garden. Try remembering one word you learned today.','我在花園裡找到了一顆小石頭。也來想想今天學的一個詞吧。','정워네서 자근 도를 차자써요. 오늘 배운 다너도 하나 떠올려 봐요.'],
    ['deer','오늘은 어떤 이야기를 읽었어요? 제일 좋은 문장을 적어 봐요.','What story did you read today? Write down your favourite sentence.','今天讀了什麼故事？試著寫下你最喜歡的一句話。','오느른 어떤 이야기를 일거써요? 제일 조은 문장을 저거 봐요.'],
    ['cat','비가 와요. 창문을 열고 빗소리를 들어 봐요.','It’s raining. Open the window and listen to the rain.','下雨了。打開窗戶聽聽雨聲吧。','비가 와요. 창무늘 열고 비쏘리를 드러 봐요.'],
    ['duck','한 문장씩 천천히 연습해요. 매일 조금씩 해도 괜찮아요.','Practise slowly, one sentence at a time. A little each day is fine.','一句一句慢慢練，每天一點點就很好。','한 문장씩 천천히 연스패요. 매일 조금씩 해도 괜차나요.'],
    ['puppy','우리 또 놀아요! 틀려도 괜찮아요. 같이 다시 해 봐요.','Let’s play again! Mistakes are okay. We can try again together.','再一起玩吧！答錯也沒關係，我們一起再試試看。','우리 또 노라요! 틀려도 괜차나요. 가치 다시 해 봐요.']
  ].map(([friend,ko,en,zh,pron])=>({id:'note-'+friend,friend,body:line(ko,en,zh,pron)}));
  const typeOrder = ['conversation','vocabulary','grammar','reading','listening'];
  chapters.forEach(ch => ch.lessonIds.sort((a,b) => typeOrder.indexOf(a.split('-')[1]) - typeOrder.indexOf(b.split('-')[1])));
  lessons.sort((a,b) => chapters.indexOf(chapters.find(ch => ch.id === a.chapter)) - chapters.indexOf(chapters.find(ch => ch.id === b.chapter)) || typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type));
  return { chapters, lessons, placement, chats, prompts, letters, line };
})();
