(function(){
  const M=globalThis.ML={};
  const friendRows=[
    ['bear','리즈코','리즈코','Conversation','日常會話','conversation','cafe','pink','A mischievous café regular who always saves you a seat.','愛開玩笑的咖啡店常客，總會替你留個位子。'],
    ['stone','송용돌이','송용돌이','Vocabulary','詞彙','vocabulary','garden','mint','A curious collector of pebbles, words and excellent snacks.','喜歡收集石子、新詞和好吃的點心。'],
    ['deer','우락밤','우락밤','Reading','閱讀','reading','castle','butter','A gentle reader with a story for every quiet afternoon.','溫柔的小鹿，午後總有故事可以分享。'],
    ['cat','토냥덕','토냥덕','Listening','聆聽','listening','theatre','lilac','A quiet music lover. That tiny chick is always listening, too.','愛聽音樂的安靜夥伴，身邊的小雞也總是豎起耳朵。'],
    ['duck','똘병','똘병','Grammar','文法','grammar','academy','sky','A very serious guard who loves a well-built sentence.','一絲不苟的衛兵，最喜歡把句子排得整整齊齊。'],
    ['puppy','멍룡이','멍룡이','Games','遊戲','arcade','arcade','peach','A cheerful playmate who celebrates every little victory.','活潑的玩伴，每進步一點都會為你歡呼。']
  ];
  M.friends=friendRows.map(([id,en,zh,enRole,zhRole,type,place,tint,aboutEn,aboutZh])=>({id,en,zh,role:{en:enRole,zh:zhRole},type,place,tint,about:{en:aboutEn,zh:aboutZh}}));
  const rows=[
    ['ticket','Ticket Booth','售票亭','Placement & daily plan','程度測驗與每日計劃','ticket','peach',42.3,60.9,'life'],
    ['cafe','Strawberry Café','草莓咖啡屋','Conversation & role-play','日常會話與情境對話','berry','pink',12.4,45.2,'learn'],
    ['garden','Vocabulary Garden','詞彙花園','Flashcards & review','單字卡與複習','flower','mint',66.1,38.2,'learn'],
    ['castle','Storybook Castle','繪本城堡','Stories & reading','短篇故事與閱讀理解','castle','lilac',19.8,23.8,'learn'],
    ['theatre','Music Theatre','音樂劇場','Listening & pronunciation','聆聽與發音練習','music','butter',82.5,24.5,'learn'],
    ['academy','Grammar Academy','文法學院','Patterns & sentence building','文法與句子重組','book','sky',26,64.4,'learn'],
    ['arcade','Carnival Arcade','嘉年華遊戲屋','Quizzes & matching games','測驗與配對遊戲','game','peach',92.2,40,'learn'],
    ['wheel','Ferris Wheel','摩天輪','Your learning statistics','學習統計','wheel','pink',50.8,24.5,'life'],
    ['train','Little Train','小火車','Chapters & learning trail','課程章節與學習路線','train','sky',22.4,87.8,'learn'],
    ['shop','Souvenir Shop','紀念品店','Spend your park coins','用樂園金幣換禮物','shop','butter',63.4,65.7,'life'],
    ['cottage','My Cottage','我的小屋','Profile & companions','個人檔案與夥伴','home','mint',78.9,56.8,'life'],
    ['post','Post Office','郵局','Diary & letters','韓語日記與書信','mail','pink',92.8,65.2,'life'],
    ['stamps','Stamp Station','集章站','Your park passport','樂園集章護照','stamp','lilac',80.4,75.5,'life']
  ];
  M.places=rows.map(([id,en,zh,detailEn,detailZh,icon,tint,x,y,group])=>({id,en,zh,detail:{en:detailEn,zh:detailZh},icon,tint,x,y,group}));
  M.themes={friendship:{en:'Making friends',zh:'結交朋友'},food:{en:'Cafés & food',zh:'咖啡與美食'},travel:{en:'Travel',zh:'旅行'},study:{en:'Life & study',zh:'生活與留學'},entertainment:{en:'Music & drama',zh:'音樂與韓劇'}};
  M.goals={talk:{en:'Speak naturally',zh:'自然地交談'},understand:{en:'Understand Korean',zh:'聽懂與讀懂韓語'},live:{en:'Live or study in Korea',zh:'在韓國生活或留學'}};
  M.levels=[{en:'First steps',zh:'從零起步'},{en:'Everyday basics',zh:'基礎日常'},{en:'Building fluency',zh:'進階表達'},{en:'Making connections',zh:'靈活運用'}];
  M.phases={auto:{en:'Local time',zh:'依當地時間'},morning:{en:'Morning',zh:'早晨'},afternoon:{en:'Afternoon',zh:'午後'},sunset:{en:'Sunset',zh:'黃昏'},night:{en:'Night',zh:'夜晚'}};
  M.items=[
    {id:'bunting',price:24,en:'Festival bunting',zh:'節慶彩旗',icon:'flags',tint:'pink',type:'decor'},
    {id:'flowers',price:36,en:'Window garden',zh:'窗邊花園',icon:'flower',tint:'mint',type:'decor'},
    {id:'lanterns',price:50,en:'Star lanterns',zh:'星星燈籠',icon:'star',tint:'butter',type:'decor'},
    {id:'spring',price:30,en:'Spring picnic outfit',zh:'春日野餐裝',icon:'flower',tint:'pink',type:'outfit'},
    {id:'summer',price:30,en:'Summer holiday outfit',zh:'夏日度假裝',icon:'sun',tint:'sky',type:'outfit'},
    {id:'autumn',price:30,en:'Autumn stroll outfit',zh:'秋日散步裝',icon:'leaf',tint:'peach',type:'outfit'},
    {id:'winter',price:30,en:'Winter festival outfit',zh:'冬日慶典裝',icon:'snow',tint:'lilac',type:'outfit'}
  ];
})();
