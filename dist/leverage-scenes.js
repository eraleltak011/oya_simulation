'use strict';
// Money is the one subject where neither Tamaki nor Ritsu has the upper hand.
// Paying for her builds trust and costs real money. Asking for something in
// return builds obedience and wears trust down; see Relationships.risk.

// What the landlord can ask for. shame: 1 is fair work, 5 is the most she could be pushed to.
// outfit: the standing picture she is shown in once she agrees (dist/standing/<resident>/<outfit>.png).
const leverageRequests=[
  {id:'chores',label:'共用部の掃除を一週間',shame:1,outfit:'apron'},
  {id:'flyers',label:'メイド服で商店街のチラシ配り',shame:2,outfit:'maid'},
  {id:'swimsuit',label:'水着の撮影モデル',shame:3,outfit:'swimsuit'},
  {id:'lingerie',label:'下着の広告撮影',shame:4,outfit:'lace'},
  {id:'anything',label:'一日、何でも言うことを聞く',shame:5}
];

// How each resident answers, whatever the request. room is where she can be asked again.
const leverageVoices={
  tamaki:{
    room:'room',
    ask:'……代わりに？　ふうん、そういう顔もするのね。いいわ、聞かせて。今の私は、条件を選べる側じゃないもの。',
    again:{text:'……あ、その顔。また、おねだりでしょ。もう、わかりやすいんだから。',cg:'events/tamaki-request.webp',cgAlt:'腕を抱いて頬を赤らめ、目をそらす環'},
    comply:{
      low:['えっ、それだけ？　欲がないのねえ。……いいわ、喜んで。借りを作ったままって、落ち着かないのよ。','終わったら、ちゃんと見に来てね。……見たくて頼んだんでしょ？'],
      mid:['……見られるのは慣れてるわ。見せて、焦らして、帰すのもね。でも、頼まれて見せるのって、ちょっと違うのね。','わかった、やるわ。……目、そらさないでよ。頼んだのはあなたなんだから。'],
      high:['……嫌よ。でも、足りないのは私のほうだもの。断れる立場じゃないわね。','行くわ。……今日は、お茶は出さないから。']
    },
    refuse:['それは、お断り。','お金のことで頭が上がらないのは本当よ。でも、そこまで安い女じゃないの。……今の話、聞かなかったことにしてあげる。'],
    relent:['……そう。','謝るくらいなら、最初から言わないの！　……ううん。言ってくれて、ちょっと楽になった。']
  },
  ritsu:{
    room:'ritsu',
    ask:'代わりに……？　うん、言ってみて。今の私、あんまり断れないから。',
    again:'大家さん。……また頼みごと？　聞くよ。聞くだけなら。',
    comply:{
      low:['え、それでいいの？　やるやる。……ちゃんと働いて返すほうが、気が楽だし。','さぼってたら叱っていいよ。今だけね。'],
      mid:['……それ、けっこう恥ずかしいやつじゃん。','いいよ、やる。払えないの、私だし。……笑ったら、怒るからね。'],
      high:['……そっか。大家さん、そういうお願いもするんだ。','わかった、行く。……ねえ。前みたいに「お願い」って言い合うの、もうできないのかな。']
    },
    refuse:[{text:'……それは、やだ。',act:'fold-arms'},'お金ないのは私が悪いよ。でも、それとこれは別。……今の、忘れて。'],
    relent:['……ほんと？','じゃあさ、今度は私のお願い、聞いてよ。アイス。それでちょっとだけ、ちゃらにしてあげる。']
  }
};

// When she runs short. amount is what paying or lending costs the landlord.
const leverageTroubles=[
  {
    id:'arrears',title:'今月の家賃',cooldown:56,
    amount:{tamaki:48000,ritsu:46000},
    conditions:{trigger:'door',location:'hall',period:{min:2},rent:'unpaid'},
    leave:{label:'今月中に払ってもらう',effects:[{type:'insisted'}]},
    lines:{
      tamaki:{
        open:['はあい。……大家さん。ええ、家賃のことよね。',
          {text:'ごめんなさい。今月、ちょっと足りないの。実家のほうで、急に入り用があって。',cg:'events/tamaki-rent-envelope.webp',cgAlt:'玄関で封筒を両手で差し出し、目を伏せる環'},
          {text:'……だめね。男の人をあしらうのは得意なのに、お金の話になると、うまく笑えないの。',cg:'events/tamaki-rent-envelope.webp',cgAlt:'玄関で封筒を両手で差し出し、目を伏せる環'}],
        cover:['……だめよ、そんなの。あなたにだって借金があるでしょ。',
          ['大家','それでも。環さんが困っている顔は、あまり見たくないので'],
          '……っ、ずるい。私が口説かれる側になるなんて、聞いてないわよ。',
          'ありがとう。……今日だけは、はぐらかさないで受け取るわ。'],
        lend:['……貸して、くれるの。',{text:'うん、必ず返す。毎月、少しずつ。……利子は、何で払ってほしい？　ふふ、冗談よ。お茶くらいは淹れさせて。',act:'bow'}],
        leave:['そうよね、当然。……月末までには、必ず。','気を遣わせてごめんね。大家さんは、何も間違ってないわ。'],
        offer:{
          what:'今夜　201号室へ。値段は彼女が決める',
          open:['……ふふ。黙って待ってくれるのね。そういうところ、ずるいわ。',
            'じゃあ、私から提案。足りない分は、あなたが出して。……そのかわり今夜、うちにいらっしゃい。',
            '値段は私が決めるわ。高いわよ？　……でも、損はさせない。どうする？'],
          accept:['いい返事。……もう、そんな顔しないの。取って食べたりしないわよ。……たぶんね。',
            '今夜、鍵は開けておくわ。来るのよ？　逃げたら、利子をつけるから。'],
          decline:['あら、堅いのね。……ふうん。','いいわ、月末までにはちゃんと払う。……惜しいことしたって、あとで思っても知らないから。']
        }
      },
      ritsu:{
        open:['あー……大家さん。うん、家賃だよね。',
          'ごめん。今月、ちょっと無理。来月のライブのチケット、先に払ったら足りなくなっちゃって。',
          '……いつもの顔でお願いしても、これはだめだよね。さすがに。'],
        cover:['え。……いいの？　私、まだなんにもお願いしてないのに。',
          ['大家','お願いされる前に決めました'],
          '……なにそれ。ずるい。顔、見ないで。',
          'ありがと、大家さん。この借り、ちゃんと覚えとくから。'],
        lend:['貸してくれるの？　……助かる。ほんとに。','毎月ちゃんと返す。忘れてたら、ドア叩いて。'],
        leave:['だよね。……うん、月末までになんとかする。',{text:'レコード、何枚か売ればいけるかな。……冗談。たぶん。',act:'fold-arms'}]
      }
    }
  },
  {
    id:'expense',title:'急な出費',cooldown:45,amount:30000,inRoom:true,
    conditions:{trigger:'talk',day:{min:10},affection:3},
    leave:{label:'話を聞くだけにする',effects:[]},
    lines:{
      tamaki:{
        open:[{text:'……あら、顔に出てた？　隠すのは得意なつもりだったのに。',cg:'events/tamaki-expense.webp',cgAlt:'ソファで明細を手に、困った顔をする環'},
          {text:'友だちの結婚式が続いてね、ご祝儀で今月ちょっと苦しいの。見栄を張った私が悪いんだけど。',cg:'events/tamaki-expense.webp',cgAlt:'ソファで明細を手に、困った顔をする環'},
          {text:'……男の人に弱みを見せるなんて。らしくないわね、私。',cg:'events/tamaki-expense.webp',cgAlt:'ソファで明細を手に、困った顔をする環'}],
        cover:['……受け取れない、って言いたいところだけど。',{text:'……ありがとう。ほんとに。……お礼は弾むわよ？　今夜は、いちばんいいお茶と、いちばん近い席。',act:'bow'}],
        lend:['……助かる。ほんとに助かるわ。必ず返すから。','借用書、書こうか。……それとも、別の形で縛っておく？　ふふ、冗談。半分だけね。'],
        leave:['うん。聞いてくれただけで、十分。','ちょっと切り詰めればいいだけだもの。']
      },
      ritsu:{
        open:['……ばれた？　今、ちょっとお金なくて。',
          '録音の機材が壊れてさ。買い直したら、今月すっからかん。',
          '……いつもの顔でお願いするの、なんかできなくて。'],
        cover:['え、いいの？　……やば。ちょっと泣きそう。','直ったら、最初の録音は大家さんに聴かせるね。'],
        lend:['貸してくれるの？　……助かる。','毎月ちゃんと返す。忘れてたら、ドア叩いて。'],
        leave:['ん、大丈夫。言ってみただけ。','しばらくスマホで録るよ。それはそれで、味あるし。']
      }
    }
  }
];

relationshipEvents.push(...Leverage.events({troubles:leverageTroubles,requests:leverageRequests,voices:leverageVoices}));
