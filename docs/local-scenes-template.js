// ローカルの追加場面のひな形。
// 使い方：このファイルを dist/local/scenes.js としてコピーし、絵を dist/local/ に置いて、
// 下のファイル名と台詞を書き換える。?local=1 で一度開くと読み込む。くわしくは docs/local-scenes.md。
// dist/local/ はGitに入らないので、ここに書いた中身は公開されない。
//
// 一行の形：
//   {text:'環の台詞', cg:'local/ファイル名.webp', cgAlt:'絵の説明'}   絵つきの台詞
//   ['大家','大家の台詞や地の文']                                     大家の行（絵は一度引っ込む）
// 絵だけ見せたい行は text:'……' にする。同じ絵を続けるなら同じ cg をもう一度書く。
// 使わない差し込み口は、その項目ごと消してよい（暗転のまま終わる）。
const localScenes={

  // 【彼女が主導】ご褒美 — 湯上がりのあと、夜の寝室。「続きは、灯りを消してから。……今夜は、帰さないわよ。」の続き
  tamaki_bedroom_tease:[
    {text:'……', cg:'local/tamaki-bedroom-1.webp', cgAlt:''},
    {text:'……', cg:'local/tamaki-bedroom-2.webp', cgAlt:''}
  ],

  // 【彼女が主導】彼女の言い値 — 家賃の提案を受けた夜、201号室。「灯り、消すわね。朝まで、たっぷり払ってもらうから。」の続き
  // 前提：大家は座らされ、「今夜ひと晩、私の言うとおりにすること」と言われている
  tamaki_her_price:[
    {text:'……', cg:'local/tamaki-price-1.webp', cgAlt:''},
    {text:'……', cg:'local/tamaki-price-2.webp', cgAlt:''}
  ],

  // 【彼女が主導】呼ばれる夜 — 帰ろうとすると呼ばれる。3日おきにくり返す。「今夜は、帰さない。……嫌なら、いま言って。言えないでしょ？」の続き
  tamaki_night_call:[
    {text:'……', cg:'local/tamaki-call-1.webp', cgAlt:''}
  ],

  // 【恋人】帰らないで — 対等。「灯り、消して。今夜は、駆け引きはなし。ね？」の続き
  tamaki_stay_over:[
    {text:'……', cg:'local/tamaki-stay-1.webp', cgAlt:''}
  ],

  // ---- 攻守の試作（docs/duel-trial.md）。誘惑に負けると attack、追い込んで折れると press ----
  // 【環が攻める】1〜5段。渡すもの：1 家賃の猶予／2 家賃の値下げ／3 合鍵／4 帳簿と管理／5 売却の決定
  tamaki_attack_1:[{text:'……', cg:'local/tamaki-attack-1.webp', cgAlt:''}],
  tamaki_attack_2:[{text:'……', cg:'local/tamaki-attack-2.webp', cgAlt:''}],
  tamaki_attack_3:[{text:'……', cg:'local/tamaki-attack-3.webp', cgAlt:''}],
  tamaki_attack_4:[{text:'……', cg:'local/tamaki-attack-4.webp', cgAlt:''}],
  tamaki_attack_5:[{text:'……', cg:'local/tamaki-attack-5.webp', cgAlt:''}],
  // 【大家が攻める】1〜8段。1〜2 言うとおりに／3 拘束／4〜5 さらに重く／6〜8 複数
  tamaki_press_1:[{text:'……', cg:'local/tamaki-press-1.webp', cgAlt:''}],
  tamaki_press_2:[{text:'……', cg:'local/tamaki-press-2.webp', cgAlt:''}],
  tamaki_press_3:[{text:'……', cg:'local/tamaki-press-3.webp', cgAlt:''}],
  tamaki_press_4:[{text:'……', cg:'local/tamaki-press-4.webp', cgAlt:''}],
  tamaki_press_5:[{text:'……', cg:'local/tamaki-press-5.webp', cgAlt:''}],
  tamaki_press_6:[{text:'……', cg:'local/tamaki-press-6.webp', cgAlt:''}],
  tamaki_press_7:[{text:'……', cg:'local/tamaki-press-7.webp', cgAlt:''}],
  tamaki_press_8:[{text:'……', cg:'local/tamaki-press-8.webp', cgAlt:''}],

  // 【大家が主導】言うとおりに — 彼女が自分から続けると言ったあと。「続けて。今夜は、最後まで言うとおりにするから。」の続き
  // 前提：やめる合図は「お茶にしましょう」
  tamaki_command_night:[
    {text:'……', cg:'local/tamaki-command-1.webp', cgAlt:''}
  ]
};
