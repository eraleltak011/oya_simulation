'use strict';
// Event data. Adding an object here is enough to add an event; see docs/relationships-guide.md.
// A line is a string (the first cast member speaks), ['大家', '…'] for the landlord,
// or {who, text, portrait, alt, cg, cgAlt, when, choices, face, outfit, act}.
const relationshipEvents=[
  {
    id:'tamaki_yesterdays_tea',
    title:'昨日のお茶',
    cast:['tamaki'],
    conditions:{trigger:'talk',memory:{type:'served',ago:1}},
    scene:[
      {text:'昨日のお茶、ごちそうさま！　……でね、大家さん。ひとつ白状して？',act:'teacup',cg:'events/tamaki-yesterdays-tea.webp',cgAlt:'湯のみを両手で包み、こちらに笑いかける環'},
      {text:'私のだけ、濃く淹れたでしょ。……気を引きたかったの？　それとも、手が震えた？',cg:'events/tamaki-yesterdays-tea.webp',cgAlt:'湯のみを両手で包み、こちらに笑いかける環',choices:[
        {key:'on_purpose',label:'環さんの好みかと思って',effects:[{type:'moment'}],scene:[
          'えっ。私、濃いのが好きだなんて、一度も言ってないのに。',
          ['大家','いつも窓際で、冷めるまでゆっくり飲んでいるので'],
          '……やだ、よく見てるのね、私のこと。嬉しい。次は、帰したくなくなる理由も用意しといて。'
        ]},
        {key:'nervous',label:'緊張して、手元が狂いました',effects:[{type:'honesty'}],scene:[
          'あはは、正直！　誰のせいで震えたのかは、訊かないであげる。……顔に書いてあるもの。',
          ['大家','……助かります'],
          '次は私が淹れてあげる。手元じゃなくて、ちゃんと私を見ててね。'
        ]}
      ]}
    ]
  },
  {
    id:'ritsu_small_favor',
    title:'小さなおねだり',
    cast:['ritsu'],
    conditions:{trigger:'shift',location:'mart'},
    scene:[
      {text:'あ、今日のレジ、大家さんだ。ラッキー。',act:'wave'},
      {text:'ねえ、大家さぁん。からあげ、いちばん大きいの選んで？　……この顔で頼んだら、聞いてくれるでしょ。',choices:[
        {key:'yes',label:'……一番大きいの、こっちです',effects:[{type:'kindness'}],scene:[
          'やった。ほんとに選んでくれるんだ。',
          'はい、一個あげる。共犯のぶん。'
        ]},
        {key:'no',label:'順番どおりに取ります。仕事中なので',effects:[{type:'refusal'}],scene:[
          'えー、まじめ。……ま、そういうとこ、嫌いじゃないけど。',
          'じゃあ休憩になったら、外で一個ちょうだい。それなら仕事じゃないでしょ。'
        ]}
      ]}
    ]
  },
  {
    id:'ritsu_favor_echo',
    title:'おねだりの続き',
    cast:['ritsu'],
    conditions:{trigger:'talk',seen:['ritsu_small_favor']},
    scene:[
      {text:'あ、大家さん。こないだの「一番大きいの」、ほんとに大きかったよ。',act:'wave',when:{knows:{fact:'ritsu_small_favor',value:'yes'}}},
      {text:'大家さんって、私が頼むとだいたい聞いてくれるよね。……覚えとこ。',when:{knows:{fact:'ritsu_small_favor',value:'yes'}}},
      {text:'あ、まじめな店員さんだ。今日は仕事中じゃないよね？',act:'wave',when:{knows:{fact:'ritsu_small_favor',value:'no'}}},
      {text:'じゃあ今日こそ、おねだり聞いてもらお。……ちょっとだけ遠回りして帰ろ、ってだけなんだけど。',when:{knows:{fact:'ritsu_small_favor',value:'no'}}}
    ]
  },
  {
    id:'tea_for_three_invite',
    title:'三人でお茶を',
    cast:['tamaki'],
    conditions:{trigger:'talk',seen:['tamaki_yesterdays_tea','ritsu_favor_echo'],unseen:['tea_for_three'],noPromise:'tea_for_three'},
    repeatable:true,
    scene:[
      '律ちゃんがね、大家さんのレジに並ぶのが最近の楽しみなんだって。……隅に置けないわね、あなた。',
      {text:'明日の夜、うちにいらっしゃいよ。律ちゃんにも声かけとくわ。夜になったら、201号室。……両手に花よ、嬉しいでしょ？',choices:[
        {key:'promise',label:'行きます。約束です',
          effects:[{type:'promise',id:'tea_for_three',cast:['tamaki','ritsu'],in:1,by:'her',what:'夜　201号室をノックして三人でお茶'}],
          scene:['うん、約束。……私との約束をすっぽかした男はいないの。最初のひとりにならないでね。']},
        {key:'later',label:'明日は少し難しいです',
          scene:['えー、振られちゃった！　……断られるの、慣れてないのよ？　次は絶対、来なさいね。']}
      ]}
    ]
  },
  {
    id:'tea_for_three',
    title:'三人のお茶',
    cast:['tamaki','ritsu'],
    conditions:{trigger:'door',location:'hall',time:'20:30-22:00',promise:'tea_for_three'},
    priority:10,
    scene:[
      {who:'tamaki',text:'いらっしゃい！　約束どおりね、いい子。……さ、入って入って。今日は三つ淹れてあるの。',cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'ritsu',text:'大家さん、こっち。環さんちのソファ、座ると立てなくなるやつだよ。',cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'tamaki',text:'この人ね、私のお茶だけ濃く淹れるのよ。好みを当てたつもりなんだって。可愛いでしょ。',when:{knows:{fact:'tamaki_yesterdays_tea',value:'on_purpose'}},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'tamaki',text:'この人ね、私の前だと緊張してお茶が濃くなるの。自分で白状したのよ。',when:{knows:{fact:'tamaki_yesterdays_tea',value:'nervous'}},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'ritsu',text:'え、なにそれ。私、聞いてない。',when:{unaware:'tamaki_yesterdays_tea'},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'ritsu',text:'私のほうはね、からあげ。頼んだら一番大きいの選んでくれた。',when:{knows:{fact:'ritsu_small_favor',value:'yes'}},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'ritsu',text:'私なんか、からあげ選んでって頼んだら断られたんだよ。仕事中だからって。',when:{knows:{fact:'ritsu_small_favor',value:'no'}},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'tamaki',text:'えっ、なにそれ。初耳なんだけど。',when:{unaware:'ritsu_small_favor'},cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      ['大家','……二人とも、本人の前で答え合わせしないでください'],
      {who:'ritsu',text:'じゃあ次は、どっちのお願いを先に聞くかだね。',cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'},
      {who:'tamaki',text:'ふふ。それは大家さんに選んでもらいましょ。……どっちを選んでも、高くつくわよ？',cg:'events/tea-for-three.webp',cgAlt:'201号室のソファで急須を持つ環と、隣で手を振る律'}
    ],
effects:[
      {type:'keep',id:'tea_for_three'},
      {type:'group'},
      {type:'bond',amount:5},
      {type:'tell',fact:'tamaki_yesterdays_tea',who:'ritsu'},
      {type:'tell',fact:'ritsu_small_favor',who:'tamaki'}
    ]
  }
];
