# 感情・記憶・イベントの使い方

[依頼書](claude-relationships.md) の実装メモです。イベントの足し方、サンプルの出し方、本体との接続箇所をまとめています。

## ファイル

| ファイル | 内容 |
| --- | --- |
| `dist/relationships.js` | `Relationships`。感情、記憶、約束、誰が何を知っているか、交際と合意。性格データ `personas` もここ |
| `dist/events.js` | `Events`。条件判定、優先順、選択肢、結果の反映、データ検証 |
| `dist/relationship-scenes.js` | `relationshipEvents`。イベントと台詞のデータ |
| `dist/relationship-ui.js` | 会話ダイアログとの接続（選択肢ボタン、保存、お知らせ） |
| `tests/relationships.test.cjs` `tests/events.test.cjs` | 自動テスト |

三つのロジックは DOM にも保存にも触れません。状態はセーブ `evening-room.world.v1` の `relations` に入り、親しさは今までどおり `bonds[id].points` を使います。`relations` のない旧セーブは読込時にその日付から補完され、ほかの項目は変更しません。

## サンプルの出し方

1. **環「昨日のお茶」**　平日の 8:00〜9:09 に喫茶店で働き始めると（ゲーム開始直後の 8:00 でよい）環が来店します。翌日、廊下・商店街・201号室のどこかで環に話しかけると始まり、返事で続きが変わります。翌日に話せなかった場合は、もう一度働けば翌日にまた起きます。
2. **律「小さなおねだり」**　平日の 7:11〜12:09 にコンビニで働き始めると律が来店し、勤務後におねだりされます（1 の勤務を終えた 12:00 からでも間に合います）。聞いても断っても、次に律へ話しかけたとき「おねだりの続き」でその選択に触れます。
3. **三人のお茶**　1 と 2 の続きまで見たあと環に話しかけると、翌日の夜のお茶に誘われます。「行きます」を選ぶと約束になり、「予定・休む」に表示されます。翌日の 20:30〜22:00 に201号室をノックすると三人の会話になります。環はお茶の返事、律はおねだりの結果と、それぞれ自分が知っていることだけを話し、話者ごとに名前と立ち絵が切り替わります。行かなかった場合は翌朝に約束を破った扱いになり（環のほうが強く気にします）、環にまた誘われます。

二人が同じ場所にそろうのはこの会話の中だけで、通勤ルートや歩行は変更していません。

## イベントを1本追加する

`dist/relationship-scenes.js` の配列にオブジェクトを足すだけです。

```js
{
  id: 'ritsu_midnight_visit',          // 英小文字・数字・_
  title: '真夜中の訪問',                // 会話の見出し
  cast: ['ritsu'],                     // character: 'ritsu' とも書ける。複数人なら全員
  conditions: {
    trigger: 'door',                   // talk（話しかける）/ door（ノック）/ shift（勤務後）
    location: 'hall',                  // hall / street / room（201）/ ritsu（202）、勤務は cafe / mart
    time: '22:00-24:00',
    affection: 40,                     // 数値は「以上」。{min, max} で範囲
    trust: 30
  },
  cg: 'events/ritsu-midnight-01.webp', // 任意。dist からのパス。制作済みの画像だけ
  repeatable: false,
  scene: [
    '起きてた？',                                       // 文字列は cast の先頭が話す
    ['大家', 'どうしたんですか'],                        // 大家の台詞
    {text: '眠れなくて。一曲だけ付き合って？', portrait: 'portraits/ritsu-sleepy.webp', choices: [
      {key: 'yes', label: '一曲だけなら', effects: [{type: 'moment'}], scene: ['やった。']},
      {key: 'no', label: '明日にしましょう', effects: [{type: 'refusal'}], scene: ['……けち。']}
    ]}
  ],
  effects: [{type: 'kindness'}]        // 任意。完了（または最初の選択）時に一度だけ
}
```

- **条件**　時と場所は `trigger` `location` `time` `weekend` `day`。人物は `affection` `trust` `love` `jealousy` `clingy` `stress` `dating` `consent` `mood` `stage` `away`（会っていない日数）。記憶は `memory` / `noMemory`（例 `{type:'served', ago:1}`、`within`、`count`）、`knows` / `unaware`（事実を知っているか）、`promise` / `noPromise`。進行は `seen` / `unseen`、`flags`、`route`、`friendship`。人物の条件は cast 全員に掛かり、特定の一人だけに掛けるときは `per: {tamaki: {...}}`。
- **順番**　`priority` の大きい順、同じなら配列の上から。`repeatable: true` は `cooldown` 日（既定1日）空けて再発します。
- **台詞**　`{who, text}` で話者を指定。`when` に条件を書くと、その話者について成り立つときだけ表示します。`{player: '大家', text, when}` は条件付きの大家の台詞。`portrait` `alt` `cg` `cgAlt` は台詞ごとに指定できます。
- **選択肢**　選んだ `key` はイベント id（または台詞の `id`）の名前で事実として残り、その場にいた cast が知っている扱いになります。後のイベントから `knows: {fact: 'イベントid', value: 'key'}` で参照します。
- **結果**　`effects` の `type` は出来事（`moment` `kindness` `refusal` `honesty` `evasion` `date` `remembered` `comforted` `group` `seen_with` `rumor` など）と、関係の明示的な手続き（`promise` `keep` `break` `fact` `tell` `bond` `date_start` `date_end` `consent`）。`who` を省くと cast 全員に適用します。

書き間違いは `Events.validate(relationshipEvents, {people, files})` が日本語で列挙します。テストは dist にない画像の参照も検出するので、未制作の絵を指したまま公開されません。未知の条件は「成り立たない」扱いになり、誤ってイベントが開くことはありません。

## 決めたルール

- **反映は一度だけ**　条件の判定や再描画ではセーブを変更しません。選択肢を確定した時点、または最後の台詞で「会話を終える」を押した時点で、既読・結果・親しさを一度だけ反映して保存します。
- **途中で閉じた場合**　確定前に閉じると何も記録されず、条件が合えばまた最初から起きます。選択後に閉じた場合、その選択は反映済みです。
- **親しさ**　イベントの完了は通常の会話1回と同じ扱いで、一人につき一日一回だけ `bonds` に加算します。勤務中の来店は `World.work` が加算済みなので増えません。勤務後の会話は勤務を始めた日付・時刻の出来事として記録します（24時をまたいでも前日扱い）。
- **対象外のとき**　該当するイベントがなければ今までの会話をそのまま使います。家賃の用件、衣装の話、部屋に入るボタンは通常の会話で今までどおり使えます。
- **気分と関係**　信頼と恋愛感情は出来事でしか動きません。嫉妬・甘えたい気分・ストレスは日ごとに変化します。日付の処理は一日ずつ追いつくので、まとめて眠っても一晩ずつ進めても同じ結果になります。
- **記憶**　よく起きる出来事は人物ごとに回数・初回・最後の日を集計（`relations.tally`）。選択や交際などの重要な事実は、日付・関係者・知っている人と一緒に残します（`relations.facts`）。その場にいなかった住人は反応せず、知りません。律のように話好きな性格は翌朝デートの話を友人にしますが、噂（嫉妬が少し動くだけ）にとどまり、事実を知ったことにはなりません。
- **交際と合意**　好感度では自動成立しません。`date_start`（交際）と `consent`（複数交際への合意）は各人物のイベントから明示的に記録します。`Relationships.route(game)` は `none` / `single` / `secret`（知らない相手がいる）/ `known`（全員知っているが合意前）/ `harem`（全員が知っていて全員が合意）を返します。大家が自分から伝えた場合（`tell`）と、目撃して知った場合とで信頼の動きが変わります。交際・ハーレムの本編イベントは未収録で、仕組みは仮の5人を使ったテストで確認しています。
- **性格の調整**　`Relationships.personas` の `gain`（上がりやすさ）、`cool`（気分が一日に冷める量）、`lonelyAfter`（寂しくなるまでの日数）、`on`（出来事ごとの上書き）、`tones`（反応の種類）を変えます。未設定の住人には標準値が使われるので、住人を増やすときは `World.people` に id を足すだけで動きます。

## 本体から呼んでいる箇所

- `life.js`　読込時に `Relationships.load` と `daily`、日付が変わったときに `daily`、勤務時に来店の記録、「予定・休む」に約束を表示。
- `index.html`　スクリプトの読込、選択肢の表示欄 `#talk-choices`、`sceneLines` / `updateTalk` / `talkResident` / `finishFirstHello` のイベント分岐。話者の切替は既存の `setTalkImage` を使っています。
- `life.css`　選択肢ボタンの見た目（末尾に3行）。

## 確認

```sh
node --test tests/*.test.cjs
python3 tests/portrait.py   # Playwright が必要
```
