'use strict';
// Everyday stories are separate so new scripts and debug tools can share the same event list.
// Money, schedules and room navigation stay with their existing systems.
const dailyScenes=[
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
    // Everyday tier: no affection needed. The picture is tall, so the close-up beside the lines is cut from it.
    id:'tamaki_towel_door', title:'回覧板と湯上がり', cast:['tamaki'],
    conditions:{trigger:'door',location:'hall',day:{min:3},time:'19:00-22:30'}, priority:-2,
    scene:[
      ['大家','（回覧板を届けに、201号室の呼び鈴を押した。……中から、ぱたぱたと足音がする。）'],
      {text:'はあい、ちょっと待ってー！　……あら、大家さん。ごめんね、こんな格好で。……なーんて。悪いと思ってる顔に見える？',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
      ['大家','す、すみません。回覧板を……出直します。'],
      {text:'えー、帰っちゃうの？　受け取るだけじゃない。……ねえ、さっきから目が忙しいわよ？　どこ見て話してるの。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環',choices:[
        {key:'look_away',label:'目をそらして回覧板を渡す',effects:[{type:'kindness'}],scene:[
          {text:'もう、つまらないわねー！　せっかくタオル一枚で出てきてあげたのに。ちょっとくらい見なさいよ。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
          ['大家','からかわないでください。'],
          {text:'ふふ、冗談よ。回覧板ありがと。湯冷めしちゃうから閉めるわね。……今夜、思い出して眠れなくなっても知らないから。おやすみ！',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'}
        ]},
        {key:'honest',label:'「……見とれていました」',effects:[{type:'moment'},{type:'led'}],scene:[
          {text:'……っ、あはは！　正直すぎ！　……もう。そういう目で見られるの、嫌いじゃないのよね、私。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'},
          ['大家','失礼しました。……石けんの匂いがして、つい。'],
          {text:'でも、今夜はここまで。おあずけ！　……そんな顔しないの。いい子でおやすみなさい。',portrait:'events/tamaki-towel-face.webp',alt:'湯上がりにバスタオルを巻いた環',cg:'events/tamaki-towel-door.webp',cgAlt:'扉の陰からバスタオル姿で顔を出す環'}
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
      {text:'ねえねえ、大家さん。この前の夜、玄関で……どこ見てたか、覚えてる？'},
      ['大家','……忘れられるわけがないです。'],
      {text:'あはは、即答。……おあずけ、ちゃんと守れたものね。いい子には、ご褒美あげる。ほら、こっちおいで。'},
      {text:'じゃーん。今日はちゃんと服、着てるでしょ？　……中まで見せないとは、言ってないけど。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
      {text:'……ちょっと、固まらないでよ。こっちまで恥ずかしくなるじゃない。見たかったんでしょ？　好きなだけ、どうぞ。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環',choices:[
        {key:'gaze',label:'「……きれいです」と目を離さない',effects:[{type:'moment'},{type:'led'}],scene:[
          {text:'……っ。もう、まっすぐ言うんだから。そういう台詞、いつもは私が言わせる側なのよ？',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
          ['大家','からかっていません。'],
          {text:'知ってる。……あー、だめ。参った。私のほうが、熱くなってきちゃった。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'}
        ]},
        {key:'look_away',label:'思わず目をそらす',effects:[{type:'kindness'}],scene:[
          {text:'えー、今さら？　……ばかね。あなたに見せたくて、選んできたのに。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
          ['大家','……心臓に悪いです。'],
          {text:'ふふ、私だってどきどきしてるのよ。ほら、こっち向いて。逃げる人には、続き、あげないんだから。',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'}
        ]}
      ]},
      {text:'続きは、灯りを消してから。……今夜は、帰さないわよ。',cut:'tamaki_bedroom_tease',portrait:'events/tamaki-bedroom-face.webp',alt:'寝室で微笑む環',cg:'events/tamaki-bedroom-tease.webp',cgAlt:'寝室でインナーをたくし上げ、黒いレースの下着を見せる環'},
      ['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）']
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
    // Close tier: touch she asks for herself. Sits between the everyday events and the bedroom one.
    id:'tamaki_sofa_feet', title:'歩き疲れた夜', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',time:'18:00-23:30',stage:['close','crush','dating']}, priority:2,
    scene:[
      {text:'あー、疲れた！　今日は一日歩きどおしだったのよ。……ねえ大家さん、その手、ちょっと貸して？'},
      ['大家','貸す、というのは。'],
      {text:'こういうこと。えいっ。……ふふ、女の足を膝にのせられたの、初めて？　嫌なら逃げてもいいのよ。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
      ['大家','……このあたりですか。'],
      {text:'ん……あ、そこ。そこそこ。……やだ、上手じゃない。誰に教わったの？',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環',choices:[
        {key:'only_you',label:'「初めてです。痛かったら言ってください」',effects:[{type:'moment'}],scene:[
          {text:'うそ、初めてでこれ？　私、運がいいわー。……ねえ、もうちょっと、上のほうも。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
          ['大家','……環さん、からかっていますね。'],
          {text:'半分だけ。もう半分は、本当に気持ちいいの。……手、止めないで。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'}
        ]},
        {key:'tickle',label:'黙って足の裏をくすぐる',effects:[{type:'kindness'}],scene:[
          {text:'ひゃっ……！　ちょ、ちょっと！　だめだめ、そこは反則！',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'},
          ['大家','弱点があるんですね。'],
          {text:'……はあ、もう。笑わせないでよ。覚えてなさい、倍にして仕返ししてあげるんだから。',cg:'events/tamaki-sofa-feet.webp',cgAlt:'ソファにもたれて足をあずけ、微笑む環'}
        ]}
      ]}
    ]
  },
  // Her lead, step one: she stops the landlord on his way home. Trigger 'leave' fires when he
  // chooses to go home for the night while she is in her room.
  {
    id:'tamaki_stay_tonight', title:'帰さない夜', cast:['tamaki'],
    conditions:{trigger:'leave',location:['hall','room'],time:'19:00-21:59',day:{min:3},affection:{min:5}},
    scene:[
      ['大家','（今日はもう帰ろう。そう思って歩きだしたとき、201号室の扉が開いた。）'],
      {text:'あら、もう帰っちゃうの？　つまらないわねー。……ねえ、ちょっとだけ寄っていかない？',face:'neutral'},
      ['大家','もう遅いですし、ご迷惑では。'],
      {text:'迷惑かどうかは、私が決めるの。……それとも、夜に女の部屋へ上がるのが怖い？',face:'neutral',choices:[
        {key:'follow',label:'……少しだけ、お邪魔します',effects:[{type:'led'}],scene:[
          {text:'ふふ、いい子。素直な人は好きよ。',face:'neutral'},
          ['大家','（ソファに並んで座ると、環さんは湯のみを渡すついでに、指先を重ねてきた。）'],
          {text:'ねえ。あなたって、押されると断れないのね。……覚えとくわ。',face:'bashful'},
          {text:'今夜はお茶だけ。続きがほしかったら、私が呼ぶまで待ってて。……来るのは、私から。いい？',face:'neutral'}
        ]},
        {key:'decline',label:'今日は帰ります',effects:[{type:'resisted'}],scene:[
          {text:'あら、逃げるの？　……ふうん。',face:'neutral'},
          {text:'いいわ。逃げる人ほど、追いかけがいがあるもの。おやすみ、大家さん。',face:'bashful'}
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
  }
];
relationshipEvents.push(...dailyScenes);
