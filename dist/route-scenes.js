'use strict';
// Scenes of the three routes: lover (the two are even), her lead (sway) and his lead (obedience).
// Each night scene ends on a line with a `cut`. The game fades out there; extra scenes kept
// outside the repository can continue from that line. See docs/local-scenes.md.
const routeScenes=[
  // --- Her lead -------------------------------------------------------------------------------
  // The night of the offer she made over the rent (leverage-scenes.js, `offer`).
  {
    id:'tamaki_her_price', title:'彼女の言い値', cast:['tamaki'],
    conditions:{trigger:'door',location:'hall',time:'19:00-23:30',promise:'tamaki_her_price'}, priority:12,
    scene:[
      ['大家','（夜。201号室の扉は、言われたとおり鍵が開いていた。）'],
      {text:'いらっしゃい。……ふふ、ちゃんと来たのね。えらいえらい。',face:'neutral'},
      ['大家','あの、値段というのは……。'],
      {text:'せっかちねえ。まず座って。……そう、そこ。動かないで。',face:'neutral'},
      {text:'お代はね、今夜ひと晩、私の言うとおりにすること。簡単でしょ？　……返事は「はい」だけよ。',face:'bashful',choices:[
        {key:'yes',label:'「……はい」',effects:[{type:'led'}],scene:[
          {text:'あはは、素直！　……やだ、可愛い。そんな顔されたら、やさしくできなくなるじゃない。',face:'bashful'}
        ]},
        {key:'terms',label:'先に、条件を聞かせてください',scene:[
          {text:'だーめ。聞いたら、楽しくないでしょ？　……ほら、目を閉じて。',face:'neutral'},
          ['大家','（言われるまま、目を閉じた。）']
        ]}
      ]},
      {text:'いい子。……灯り、消すわね。朝まで、たっぷり払ってもらうから。',face:'bashful',cut:'tamaki_her_price'},
      ['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）']
    ],
    effects:[{type:'keep',id:'tamaki_her_price'},{type:'led'}]
  },
  // After she has caught him once, she calls him in whenever he tries to go home.
  {
    id:'tamaki_night_call', title:'呼ばれる夜', cast:['tamaki'],
    conditions:{trigger:'leave',location:['hall','room'],time:'19:00-23:30',lead:'hers',sway:{min:20},seen:['tamaki_stay_tonight']},
    repeatable:true, cooldown:3,
    scene:[
      ['大家','（帰ろうとした足が、201号室の前で止まった。扉が、少しだけ開いている。）'],
      {text:'……どこ行くの。今夜は、私が呼ぶ番でしょ？',face:'neutral'},
      ['大家','……待っていました。'],
      {text:'ふふ、正直。待てができる子は好きよ。……こっち、おいで。',face:'bashful'},
      {text:'今夜は、帰さない。……嫌なら、いま言って。言えないでしょ？',face:'bashful',cut:'tamaki_night_call'},
      ['大家','（扉が閉まる。——そこから先は、二人だけの話だ。）']
    ],
    effects:[{type:'led'}]
  },
  // --- Lover ------------------------------------------------------------------------------------
  {
    id:'tamaki_stay_over', title:'帰らないで', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',time:'19:00-23:30',stage:['crush','dating'],lead:'even',trust:{min:40}},
    priority:1, repeatable:true, cooldown:3,
    scene:[
      ['大家','（お茶のおかわりを断って立ちあがると、環さんが袖をつまんだ。）'],
      {text:'……ねえ。今夜は、帰らないで。',face:'bashful'},
      ['大家','環さん？'],
      {text:'からかってないわよ。……こういうの、いつもは言わせる側なのに。あなたには、自分で言いたくなっちゃった。',face:'bashful',choices:[
        {key:'stay',label:'「僕も、帰りたくなかったです」',effects:[{type:'moment'}],scene:[
          {text:'……っ。もう。先に言ってよ、そういうことは。',face:'flustered'}
        ]},
        {key:'tease',label:'「帰さない」じゃないんですね',effects:[{type:'honesty'}],scene:[
          {text:'もう、意地悪！　……帰さない。これでいい？',face:'flustered'},
          ['大家','はい。帰りません。']
        ]}
      ]},
      {text:'ふふ。……灯り、消して。今夜は、駆け引きはなし。ね？',face:'bashful',cut:'tamaki_stay_over'},
      ['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）']
    ],
    effects:[{type:'moment'}]
  },
  // --- His lead ---------------------------------------------------------------------------------
  // She says in her own words that she wants this to go on, and names the word that stops it.
  // Nothing below happens unless she has said so here.
  {
    id:'tamaki_accepts', title:'家賃のせいにしない', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',lead:'his',obedience:{min:30},trust:{min:20},risk:'none',flags:{reported:false}},
    priority:6,
    scene:[
      {text:'……大家さん。ひとつ、白状してもいい？',face:'worried'},
      ['大家','どうぞ。'],
      {text:'最初はね、足りない分の埋め合わせだと思ってたの。借りを返してるだけ、って。',face:'worried'},
      {text:'……でも、この前。あなたに言われて、従って。嫌じゃなかったのよ。むしろ——',face:'bashful'},
      {text:'やだ、言わせないで！　……とにかく。もう、家賃を理由にしなくていいわ。',face:'flustered',choices:[
        {key:'continue',label:'じゃあ、これからも僕の言うとおりに',effects:[{type:'yielded'}],flags:{tamaki_willing:true},scene:[
          {text:'……ええ。言って。あなたの声で言われるの、嫌いじゃないの。',face:'bashful'},
          {text:'ただし。本気で嫌なときは「お茶にしましょう」って言うわ。そのときは、やめて。約束よ？',face:'neutral'},
          ['大家','約束します。'],
          {text:'ふふ。……じゃあ、決まり。今夜から、ね。',face:'bashful'}
        ]},
        {key:'stop',label:'もうやめましょう。普通に戻りたいです',effects:[{type:'relented'}],scene:[
          {text:'……そう。ふふ、優しいのね。',face:'neutral'},
          {text:'……ちょっとだけ、残念。なんて、言わないわよ。',face:'bashful'}
        ]}
      ]}
    ]
  },
  {
    id:'tamaki_command_night', title:'言うとおりに', cast:['tamaki'],
    conditions:{trigger:'talk',location:'room',time:'19:00-23:30',lead:'his',risk:'none',flags:{tamaki_willing:true,reported:false}},
    priority:4, repeatable:true, cooldown:3,
    scene:[
      ['大家','（部屋に入ると、環さんは何も言わずに湯のみを片づけた。）'],
      {text:'……今夜は、何をすればいいの？　言って。',face:'bashful',choices:[
        {key:'order',label:'「こっちへ来て、座ってください」',effects:[{type:'yielded'}],scene:[
          {text:'……はい。',face:'bashful'},
          {text:'不思議ね。あしらうのは得意なのに、あなたに言われると、膝から力が抜けるの。',face:'bashful'},
          {text:'……続けて。今夜は、最後まで言うとおりにするから。',face:'bashful',cut:'tamaki_command_night'},
          ['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）']
        ]},
        {key:'tea',label:'今日は、お茶にしましょう',effects:[{type:'kindness'}],scene:[
          {text:'あら。……ふふ、拍子抜け。',face:'neutral'},
          {text:'でも、そういう夜があってもいいわね。……ありがと。いちばんいい缶、開けるわ。',face:'neutral'}
        ]}
      ]}
    ]
  }
];
relationshipEvents.push(...routeScenes);
