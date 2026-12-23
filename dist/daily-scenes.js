'use strict';
// Everyday stories are separate so new scripts and debug tools can share the same event list.
// Money, schedules and room navigation stay with their existing systems.
const dailyScenes=[
  // Why the residents work on the landlord: the building may be sold (docs/duel-trial.md).
  {
    id:'tamaki_sale_rumor', title:'売る話', cast:['tamaki'],
    conditions:{trigger:'talk',day:{min:2}}, priority:8,
    scene:[
      {text:'ねえ、大家さん。……このアパート、売る話が来てるって、本当？'},
      ['大家','……どこでそれを。'],
      {text:'不動産屋さんって、声が大きいのよ。廊下まで聞こえてたわ。'},
      {text:'売られたら困るの。ここ、気に入ってるんだから。……で、どうするつもり？',choices:[
        {key:'undecided',label:'「まだ、決めていません」',scene:[
          {text:'ふうん。……じゃあ、決めさせなければいいのね。'}
        ]},
        {key:'keep',label:'「売るつもりはありません」',scene:[
          {text:'口約束は信じないことにしてるの。……気が変わらないように、私が見張っててあげる。'}
        ]}
      ]},
      {text:'覚悟してね、大家さん。私、欲しいものは、自分で手に入れるほうなの。'}
    ]
  },
  {
    id:'ritsu_sale_rumor', title:'売る話', cast:['ritsu'],
    conditions:{trigger:'talk',day:{min:2}}, priority:8,
    scene:[
      {text:'ねえ大家さん。ここ、売っちゃうの？　環さんから聞いた。'},
      ['大家','まだ、何も決めていません。'],
      {text:'困るんだけど。ここ、音出しても怒られないし。……駅からも近いし。'},
      {text:'決めた。売らないって言うまで、毎日お願いしに行く。覚悟しててね。'}
    ]
  },
  {
    id:'tamaki_balcony_flower', title:'201号室の花', cast:['tamaki'],
    conditions:{trigger:'talk',location:'hall',day:{min:2}}, priority:-2,
    scene:[
      {text:'あっ、大家さん、そこ踏まないで！　いま水やったばっかりなの。……ふふ、セーフ。',face:'neutral',cg:'events/tamaki-balcony-flower.webp',cgAlt:'201号室の前の鉢植えに水をやる環'},
      ['大家','きれいな花ですね。環さんがいつも世話を？'],
      {text:'そうよー、毎朝ね。顔を見てると、葉っぱ一枚でも元気ないのがわかるの。……人も同じ。あなた、昨日あんまり寝てないでしょ。ほら、図星。',face:'neutral',choices:[
        {key:'help',label:'重そうですね。じょうろ、持ちましょうか',effects:[{type:'kindness'}],scene:[
          {text:'ほんと？　助かるー。……って、やだ、そんな大事そうに持って。壊れものじゃないのよ？',face:'neutral'},
          ['大家','こぼしたら申し訳ないと思って。'],
          {text:'あはは、赤くなった！　可愛いー。……あ、じょうろを褒めたんじゃないわよ？',face:'bashful'}
        ]},
        {key:'flower',label:'今度、花の名前を教えてください',effects:[{type:'moment'}],scene:[
          {text:'いいわよー、教えてあげる。……そのかわり、次に咲いたら、私より先に気づいてね。',face:'neutral'},
          ['大家','じゃあ、毎日通るときに見ておきます。'],
          {text:'えっ、毎日？　……ふふ、毎日うちの前で足を止めてくれるんだ。やだ、ちょっと嬉しいじゃない。',face:'neutral'}
        ]}
      ]}
    ]
  },
  {
    id:'tamaki_window_postcard', title:'窓辺の絵葉書', cast:['tamaki'],
    conditions:{trigger:'talk',location:['room','street'],day:{min:1}},
    priority:-1,
    scene:[
      {text:'あ、大家さん！　ちょうどいいところに。ねえ、これ何に見える？',face:'neutral',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'},
      ['大家','……アパート、ですよね。窓から見える屋根の。'],
      {text:'正解！　よかったー。隣の人には郵便局って言われて、ちょっとへこんでたの。',face:'bashful',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'},
      {text:'それでね、今度は人も描いてみようと思って。大家さん、モデルになってくれる？　お願い。',face:'neutral',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環',choices:[
        {key:'model',label:'僕でよければ',scene:[
          {text:'あはは、なにその背筋！　証明写真じゃないんだから。いつものあなたでいいの。……じっと見つめられるの、慣れてないのね？',face:'neutral',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'},
          ['大家','いつもより環さんが近いので、難しいです。'],
          {text:'あら、まだ近づけるわよ？　ほら。……あはは、その顔！　それも描いとかなきゃ。',face:'bashful',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'}
        ]},
        {key:'draw_together',label:'一緒に描きませんか',scene:[
          {text:'いいわね、それ！　じゃあ同じ景色を描いて、あとで交換しましょ。',face:'neutral',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'},
          ['大家','人の顔を描くのは苦手で……。'],
          {text:'奇遇ね。私も大家さんの顔だけ、何度も描き直しちゃいそう。',face:'bashful',cg:'events/tamaki-window-postcard.webp',cgAlt:'窓辺の机で、描いた絵葉書をこちらに見せる環'}
        ]}
      ]}
    ],
    effects:[{type:'moment'}]
  },
  {
    // She has started opening the door before the bell. Daylight hours only (mornings and weekend afternoons, when she is home); the evening bell stays free for the bath visit.
    id:'tamaki_door_wave', title:'呼び鈴の前に', cast:['tamaki'], free:true,
    conditions:{trigger:'door',location:'hall',day:{min:2},time:'06:00-18:59',affection:{min:3}}, priority:-3,
    scene:[
      {text:'やっぱり大家さんだ！　……ふふ、足音でわかったの。',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'},
      ['大家','足音で、ですか。'],
      {text:'そうよ。この階段、あなただけ二段目でちょっと止まるの。気づいてなかったでしょ？',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'},
      ['大家','……全然。'],
      {text:'だから最近、呼び鈴が鳴る前に手が動いちゃうのよ。……待たされるのは嫌いなの。待たせるのは、好きだけど。',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'tamaki_cabinet_hinge', title:'戸棚の蝶番', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',day:{min:2},seen:['tamaki_window_postcard']}, priority:-1,
    scene:[
      {text:'大家さん、ちょうどよかった！　ねえ、ここ見て。戸棚の扉が、おじぎするの。ほら、ぺこって。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
      ['大家','蝶番のねじがゆるんでいますね。'],
      {text:'やっぱりー。古いから、だましだまし使ってたんだけど。……ねえ、どうしたらいい？',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環',choices:[
        {key:'fix',label:'いま直します。ドライバーを取ってきます',effects:[{type:'kindness'}],scene:[
          {text:'ほんと？　頼もしいー！　……って、ちょっと。そんな近くで覗く？　女の戸棚の中なんて、下着の引き出しと同じなんだから。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
          ['大家','見ていません。ねじだけです。'],
          {text:'あはは、真面目！　……わ、まっすぐになった。すごいじゃない！　お礼に、とっておきの缶、開けるわね。この戸棚の、いちばん奥のお茶よ。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'}
        ]},
        {key:'pro',label:'傷めたくないので、業者を手配します',effects:[{type:'honesty'}],scene:[
          {text:'あら……大事にしてくれるんだ。嬉しい。この戸棚、ずいぶん長く使ってるの。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
          ['大家','それなら、なおさら慣れた人に任せましょう。'],
          {text:'うん、お願い。……見栄を張らない男って、案外いないのよ。気に入ったわ。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'}
        ]}
      ]}
    ]
  },
  {
    id:'tamaki_postcard_followup', title:'宛名のない一枚', cast:['tamaki'],
    conditions:{trigger:'talk',location:['room','hall'],seen:['tamaki_window_postcard'],day:{min:2}},
    priority:-1,
    scene:[
      {text:'大家さん！　この前の絵葉書、できたの。はい、これ。あげる。',face:'neutral',cg:'events/tamaki-postcard-followup.webp',cgAlt:'宛名のない絵葉書の裏を見つめる環'},
      ['大家','僕に？　……裏には何も書いてないですね。'],
      {text:'そう。渡したい人には直接会えるんだから、宛名はいらないでしょ？',face:'neutral',cg:'events/tamaki-postcard-followup.webp',cgAlt:'宛名のない絵葉書の裏を見つめる環'},
      ['大家','じゃあ、ここに今日の日付を書いてもいいですか。'],
      {text:'えっ、日付？　……ふふ、いいわよ。やだ、なんだか照れるじゃない。次の一枚も、あなたに選んでもらおうかな。',face:'bashful',cg:'events/tamaki-postcard-followup.webp',cgAlt:'宛名のない絵葉書の裏を見つめる環'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'tamaki_rain_umbrella', title:'傘の内側', cast:['tamaki'],
    conditions:{trigger:'talk',location:'hall',affection:{min:2},day:{min:2}},
    priority:-2,
    scene:[
      {text:'あ、大家さん。見て、降ってきちゃった。やーね。',face:'neutral',cg:'events/tamaki-rain-umbrella.webp',cgAlt:'雨の外廊下で傘を差し、片手で隣へ招く環'},
      ['大家','傘、持ってきてないんですか？'],
      {text:'一本あるわ。……あなたの分、空けてあるわよ。入りたいって顔してる。',face:'neutral',cg:'events/tamaki-rain-umbrella.webp',cgAlt:'雨の外廊下で傘を差し、片手で隣へ招く環'},
      ['大家','それだと環さんの肩が濡れます。'],
      {text:'もう、遠慮しないの！　もっとこっち。……腰、抱いてもいいのよ？　私が濡れたら、あなたのせいなんだから。',face:'bashful',cg:'events/tamaki-rain-umbrella.webp',cgAlt:'雨の外廊下で傘を差し、片手で隣へ招く環'},
      ['大家','その言い方、ずるいです。'],
      {text:'あはは、ずるいのはお互いさま。……ちゃんと隣に来てくれたから、今日は許してあげる。',face:'neutral',cg:'events/tamaki-rain-umbrella.webp',cgAlt:'雨の外廊下で傘を差し、片手で隣へ招く環'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'ritsu_record_bag', title:'重たいレコード', cast:['ritsu'],
    conditions:{trigger:'talk',location:['ritsu','street'],day:{min:1}},
    priority:-1,
    scene:[
      {text:'大家さん、ちょうどよかった。ねえ、この袋、持って？',face:'neutral'},
      ['大家','レコード、こんなに買ったんですか。'],
      {text:'うん。……その顔したら持ってくれると思って、ちょっと待ってた。',face:'bashful',choices:[
        {key:'carry',label:'半分持ちますよ',scene:[
          {text:'やった。大家さんのそういうところ、好きだなあ。',face:'neutral'},
          ['大家','荷物を持ってくれるところですか。'],
          {text:'それも。でも、半分って言ってくれるところ。',face:'bashful'}
        ]},
        {key:'bargain',label:'一曲おすすめしてくれたら',scene:[
          {text:'交渉するんだ。いいよ。じゃあ、帰り道にぴったりの一曲。',face:'neutral'},
          ['大家','袋の中にあります？'],
          {text:'ううん。今、大家さんの隣で思いついた。',face:'bashful'}
        ]}
      ]}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'ritsu_record_followup', title:'あの日の一曲', cast:['ritsu'],
    conditions:{trigger:'talk',location:['ritsu','hall'],seen:['ritsu_record_bag'],day:{min:2}},
    priority:-1,
    scene:[
      {text:'はい、大家さん。こないだのレコード、貸してあげる。',face:'neutral'},
      ['大家','いいんですか。大事にしてた一枚ですよね。'],
      {text:'うん。だから、聴いた感想を直接聞かせて。返す口実、できたでしょ。',face:'bashful'},
      ['大家','それなら、返すのが楽しみになります。'],
      {text:'……そういうの先に言われると、次のお願い考えてたのに忘れるんだけど。',face:'flustered'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'ritsu_evening_sound', title:'帰り道の音', cast:['ritsu'],
    conditions:{trigger:'talk',location:'street',affection:{min:2},day:{min:2}},
    priority:-2,
    scene:[
      {text:'しーっ。今、録ってるから。',face:'neutral'},
      ['大家','……シャッターが閉まる音？'],
      {text:'そう。この店だけ、最後にちょっと高い音がするの。',face:'neutral'},
      ['大家','律さん、街の音を集めてるんですね。'],
      {text:'うん。大家さんの足音も分かるよ。急いでる日と、ぼーっとしてる日。',face:'bashful'},
      ['大家','今日はどっちですか？'],
      {text:'私を探してた日。……違う？',face:'neutral'}
    ],
    effects:[{type:'moment'}]
  },
  // The pub in the new town. Drink loosens both of them: his reason and her poise (duel.js).
  {
    id:'tamaki_izakaya', title:'居酒屋で', cast:['tamaki'],
    conditions:{trigger:'drink',location:'izakaya'}, priority:2,
    scene:[
      ['大家','（カウンターで一杯目を頼んだところで、座敷から手が振られた。）'],
      {text:'大家さーん。こっち、こっち。一人で飲むなんて水くさいじゃない。',face:'neutral',cg:'events/tamaki-izakaya-table.webp',cgAlt:'居酒屋の座敷で、グラスを片手に頬を染めて笑う環'},
      ['大家','環さん。……もう、だいぶ飲んでますね。'],
      {text:'仕事のあとの一杯よ。一杯が、三杯になっただけ。……ほら、座って。枝豆、半分あげる。'},
      ['大家','いただきます。ここ、よく来るんですか。'],
      {text:'たまにね。部屋で一人で飲むと、考えごとばっかりしちゃうから。……アパートのこととか。'},
      {text:'ねえ。今日は、その話はしないであげる。だから付き合って。もう一杯。',choices:[
        {key:'drink',label:'付き合う',duel:{type:'drink',amount:15},scene:[
          {text:'ふふ、いい飲みっぷり。……顔、赤いわよ。私のせい？　お酒のせい？'},
          ['大家','……お酒のせい、ということにしておいてください。']
        ]},
        {key:'water',label:'水にしておく',effects:[{type:'kindness'}],scene:[
          {text:'あら、堅いのね。……でも、最後まで素面で送ってくれる人がいるのは、悪くないわ。'}
        ]}
      ]},
      {text:'また来ましょ。次は、大家さんのおごりでね。'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'tamaki_izakaya_late', title:'座敷で、もう一杯', cast:['tamaki'], repeatable:true, cooldown:3,
    conditions:{trigger:'drink',location:'izakaya',seen:['tamaki_izakaya']},
    scene:[
      {text:'遅い。先に始めちゃった。',face:'neutral',cg:'events/tamaki-izakaya-tatami.webp',cgAlt:'居酒屋の座敷で脚を伸ばし、グラスを掲げて笑う環'},
      ['大家','……靴、脱いでくつろぎすぎじゃないですか。'],
      {text:'座敷だもの。一日立ちっぱなしだったのよ、脚くらい伸ばさせて。……どこ見てるの？'},
      ['大家','……枝豆です。'],
      {text:'ふうん。枝豆ね。……酔ってるときくらい、正直でいいのに。',choices:[
        {key:'drink',label:'もう一杯、付き合う',duel:{type:'drink',amount:20},scene:[
          {text:'そうこなくちゃ。……ねえ、帰り道、ちゃんと歩ける？　歩けなかったら、肩、貸してね。'}
        ]},
        {key:'home',label:'そろそろ送る',effects:[{type:'kindness'}],scene:[
          {text:'もう？　……まあいいわ。同じ建物に帰るんだもの。続きは、廊下で考える。'}
        ]}
      ]}
    ],
    effects:[{type:'moment'}]
  }
];
relationshipEvents.push(...dailyScenes);
