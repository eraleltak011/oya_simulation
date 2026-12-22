'use strict';
// Everyday stories are separate so new scripts and debug tools can share the same event list.
// Money, schedules and room navigation stay with their existing systems.
const dailyScenes=[
  {
    id:'tamaki_balcony_flower', title:'201号室の花', cast:['tamaki'],
    conditions:{trigger:'talk',location:'hall',day:{min:2}}, priority:-2,
    scene:[
      {text:'あら、大家さん。そこ、足元に気をつけてね。今、水をやったばかりなの。',face:'neutral',cg:'events/tamaki-balcony-flower.webp',cgAlt:'201号室の前の鉢植えに水をやる環'},
      ['大家','きれいな花ですね。環さんがいつも世話を？'],
      {text:'ええ。毎朝顔を見ていると、葉っぱ一枚でも、元気がないのがわかるものよ。',face:'neutral',choices:[
        {key:'help',label:'重そうですね。じょうろ、持ちましょうか',effects:[{type:'kindness'}],scene:[
          {text:'ふふ、じゃあお願い。そんなに大切に持つものでもないのよ。',face:'neutral'},
          ['大家','こぼしたら申し訳ないと思って。'],
          {text:'そういう顔、可愛いわね。……あら、じょうろは褒めていないわよ？',face:'bashful'}
        ]},
        {key:'flower',label:'今度、花の名前を教えてください',effects:[{type:'moment'}],scene:[
          {text:'もちろん。覚えてくれたら、次は花が咲いたときに気づいてちょうだい。',face:'neutral'},
          ['大家','じゃあ、毎日通るときに見ておきます。'],
          {text:'ふふ。楽しみが一つ増えたわね。私も。',face:'neutral'}
        ]}
      ]}
    ]
  },
  {
    // Everyday tier: no affection needed. The picture is tall, so the close-up beside the lines is cut from it.
    id:'tamaki_towel_door', title:'回覧板と湯上がり', cast:['tamaki'],
    conditions:{trigger:'door',location:'hall',day:{min:3},time:'19:00-22:30'}, priority:-2,
    scene:[
      ['大家','（回覧板を届けに、201号室の呼び鈴を押した。……中から、ぱたぱたと足音がする。）'],
      {text:'はあい。……あら、大家さん。ごめんなさいね、こんな格好で。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
      ['大家','す、すみません。回覧板を……出直します。'],
      {text:'いいのよ、受け取るだけだもの。……ふふ。大家さん、どこを見て話しているの？',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環',choices:[
        {key:'look_away',label:'目をそらして回覧板を渡す',effects:[{type:'kindness'}],scene:[
          {text:'あら、紳士ね。……少しくらい見てくれないと、それはそれで張り合いがないのだけれど。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
          ['大家','からかわないでください。'],
          {text:'回覧板、ありがとう。湯冷めする前に閉めるわね。……おやすみなさい、大家さん。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'}
        ]},
        {key:'honest',label:'「……見とれていました」',effects:[{type:'moment'}],scene:[
          {text:'……正直ね。そういうところ、嫌いじゃないわ。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
          ['大家','失礼しました。……石けんの匂いがして、つい。'],
          {text:'ふふ。続きは、ちゃんと服を着ているときにね。……おやすみなさい。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'}
        ]}
      ]}
    ]
  },
  {
    // High-affection tier: follows the towel visit. The public version ends on the fade-out.
    id:'tamaki_bedroom_tease', title:'ご褒美', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',time:'19:00-23:30',stage:['crush','dating'],seen:['tamaki_towel_door']}, priority:3,
    scene:[
      ['大家','（お茶のあと。環さんが、ふいに湯のみを置いた。）'],
      {text:'ねえ、大家さん。この前の夜、玄関で……どこを見ていたか、覚えている？'},
      ['大家','……忘れられるわけがないです。'],
      {text:'ふふ。正直な人には、ご褒美をあげないとね。……こっちへいらっしゃい。'},
      {text:'ほら。今日は、ちゃんと服を着ているでしょう？　……中まで見せないとは、言っていないけれど。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
      {text:'……どうしたの、固まって。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環',choices:[
        {key:'gaze',label:'「……きれいです」と目を離さない',effects:[{type:'moment'}],scene:[
          {text:'……そう、まっすぐ言うのね。年上をからかうものじゃないわ。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
          ['大家','からかっていません。'],
          {text:'知っているわ。だから困るの。……嬉しくて。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'}
        ]},
        {key:'look_away',label:'思わず目をそらす',effects:[{type:'kindness'}],scene:[
          {text:'あら、今さら。……いいのよ。見せたくて、見せているんだから。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
          ['大家','……心臓に悪いです。'],
          {text:'ふふ。こっちを向いて。逃げる人には、続きをあげないわよ。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'}
        ]}
      ]},
      {text:'続きは、灯りを落としてからにしましょうか。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
      ['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）']
    ]
  },
  {
    id:'tamaki_window_postcard', title:'窓辺の絵葉書', cast:['tamaki'],
    conditions:{trigger:'talk',location:['room','street'],day:{min:1}},
    priority:-1,
    scene:[
      {text:'あら、大家さん。ちょうどいいところに。これ、何に見える？',face:'neutral'},
      ['大家','……アパート、ですよね。窓から見える屋根の。'],
      {text:'正解。隣の人には郵便局だと言われたから、少し自信をなくしていたの。',face:'bashful'},
      {text:'今度は人も描いてみようと思って。大家さん、モデルになってくださる？',face:'neutral',choices:[
        {key:'model',label:'僕でよければ',scene:[
          {text:'ふふ、そんなに背筋を伸ばさなくても。いつもの大家さんが描きたいの。',face:'neutral'},
          ['大家','いつもより環さんが近いので、難しいです。'],
          {text:'じゃあ、それも絵に描いておかないとね。',face:'bashful'}
        ]},
        {key:'draw_together',label:'一緒に描きませんか',scene:[
          {text:'いいわね。じゃあ同じ景色を描いて、あとで交換しましょう。',face:'neutral'},
          ['大家','人の顔を描くのは苦手で……。'],
          {text:'奇遇ね。私も大家さんの顔だけ、何度も描き直してしまいそう。',face:'bashful'}
        ]}
      ]}
    ],
    effects:[{type:'moment'}]
  },
  {
    // She has started opening the door before the bell. Daylight hours only (mornings and weekend afternoons, when she is home); the evening bell stays free for the bath visit.
    id:'tamaki_door_wave', title:'呼び鈴の前に', cast:['tamaki'],
    conditions:{trigger:'door',location:'hall',day:{min:2},time:'06:00-18:59',affection:{min:3}}, priority:-3,
    scene:[
      {text:'あら、大家さん。……ふふ、足音でわかったわ。',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'},
      ['大家','足音で、ですか。'],
      {text:'ええ。この階段、あなただけ二段目で少し止まるのよ。気づいていなかった？',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'},
      ['大家','……全然。'],
      {text:'だから最近は、呼び鈴が鳴る前に手が動いてしまって。……内緒よ。こういうのは、気づかれないうちが楽しいんだから。',cg:'events/tamaki-door-wave.webp',cgAlt:'201号室の扉を開けて、片手を小さく振る環'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'tamaki_cabinet_hinge', title:'戸棚の蝶番', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',day:{min:2},seen:['tamaki_window_postcard']}, priority:-1,
    scene:[
      {text:'大家さん、ちょうどよかった。ここ、見てくださる？　戸棚の扉が、少しおじぎをするの。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
      ['大家','蝶番のねじがゆるんでいますね。'],
      {text:'やっぱり。古い家具だから、だましだまし使っていたのだけれど。……どうしたらいいかしら。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環',choices:[
        {key:'fix',label:'いま直します。ドライバーを取ってきます',effects:[{type:'kindness'}],scene:[
          {text:'あら、頼もしい。……そんなに近くで見られると、戸棚の中まで片づけておけばよかったわ。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
          ['大家','見ていません。ねじだけです。'],
          {text:'ふふ。はい、まっすぐになった。お礼に、とっておきの缶を開けましょう。この戸棚の、いちばん奥のお茶よ。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'}
        ]},
        {key:'pro',label:'傷めたくないので、業者を手配します',effects:[{type:'honesty'}],scene:[
          {text:'まあ、大事にしてくれるのね。この戸棚、ずいぶん長く使っているものなの。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'},
          ['大家','それなら、なおさら慣れた人に任せましょう。'],
          {text:'ええ、お願い。……自分でやると言わないところ、正直でいいわ。',cg:'events/tamaki-cabinet-hinge.webp',cgAlt:'戸棚の扉を押さえて、ゆるんだ蝶番を指さす環'}
        ]}
      ]}
    ]
  },
  {
    // Close tier: touch she asks for herself. Sits between the everyday events and the bedroom one.
    id:'tamaki_sofa_feet', title:'歩き疲れた夜', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',time:'18:00-23:30',stage:['close','crush','dating']}, priority:2,
    scene:[
      {text:'今日は一日歩きどおしだったの。……ねえ大家さん、そこに座ったついでに、足を貸してくれない？'},
      ['大家','貸す、というのは。'],
      {text:'こういうこと。……あら、嫌なら蹴ったりしないから、逃げてもいいのよ。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
      ['大家','……このあたりですか。'],
      {text:'ん……そこ。上手ね。誰に教わったのか、聞いてもいい？',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環',choices:[
        {key:'only_you',label:'「初めてです。痛かったら言ってください」',effects:[{type:'moment'}],scene:[
          {text:'初めてでこれなら、私は運がいいわ。……もう少しだけ、上のほうも。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
          ['大家','……環さん、からかっていますね。'],
          {text:'半分だけ。もう半分は、本当に気持ちいいの。……手、止めないで。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'}
        ]},
        {key:'tickle',label:'黙って足の裏をくすぐる',effects:[{type:'kindness'}],scene:[
          {text:'ちょ、っと……！　だめ、そこは反則。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
          ['大家','弱点があるんですね。'],
          {text:'……覚えていなさい。今の顔を見たのは、あなただけなんだから。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'}
        ]}
      ]}
    ]
  },
  {
    id:'tamaki_postcard_followup', title:'宛名のない一枚', cast:['tamaki'],
    conditions:{trigger:'talk',location:['room','hall'],seen:['tamaki_window_postcard'],day:{min:2}},
    priority:-1,
    scene:[
      {text:'大家さん、先日の絵葉書ができたの。はい、これ。',face:'neutral'},
      ['大家','僕に？　……裏には何も書いてないですね。'],
      {text:'ええ。渡したい人には直接会えるから、宛名はいらないでしょう？',face:'neutral'},
      ['大家','じゃあ、ここに今日の日付を書いてもいいですか。'],
      {text:'もちろん。……次の一枚も、あなたに選んでもらおうかしら。',face:'bashful'}
    ],
    effects:[{type:'moment'}]
  },
  {
    id:'tamaki_rain_umbrella', title:'傘の内側', cast:['tamaki'],
    conditions:{trigger:'talk',location:'hall',affection:{min:2},day:{min:2}},
    priority:-2,
    scene:[
      {text:'あら、大家さん。外、降り始めたみたいよ。',face:'neutral'},
      ['大家','傘、持ってきてないんですか？'],
      {text:'一本あるわ。……あなたが入る場所も空けておいたけれど。',face:'neutral'},
      ['大家','それだと環さんの肩が濡れます。'],
      {text:'じゃあ、もう少し近くに来て。私が濡れたら、あなたのせいよ。',face:'bashful'},
      ['大家','その言い方、ずるいです。'],
      {text:'ふふ。ちゃんと隣に来てくれたから、今日は許してあげる。',face:'neutral'}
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
  }
];
relationshipEvents.push(...dailyScenes);
