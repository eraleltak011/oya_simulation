# 住人の会話アクション：縮尺統一（素材のみ）
起点: assets/resident-art a54e5f83f037bb6dc968b6a3a7f102eb4330e1e7
依頼: feat/resident-actions の docs/dot-action-scale-request.md

このZIPの assets/residents 以下の7ファイルを素材ブランチの同一パスへ上書き。
6種とも透過WebP（ロスレス）、4コマ横並び、全体1152×432、1コマ288×432、足元 [144,384]。環の頭幅148px前後、律145px前後（アルファ閾値128の包含幅では±1px、先頭の既存立ち絵は完全一致）。会釈の頭頂 y=48/53/58/48、その他 y=48、足元 y=384。時間・順序は既存のまま。最初のフレームは実際の通常立ち絵。最後にidleへ戻るものは最後も通常立ち絵。小物・個別表情・腕の動きは維持。元の144/288画像からの座標補正で、全コマ新規生成ではない。

## 組み込み側
feat/resident-actions の現行 dist/acts.js と対応するファイル:
- assets/residents/tamaki/actions/teacup-front.webp → dist/actions/tamaki/teacup.webp
- assets/residents/tamaki/actions/bow-front.webp → dist/actions/tamaki/bow.webp
- assets/residents/ritsu/actions/wave-front.webp → dist/actions/ritsu/wave.webp
- assets/residents/ritsu/actions/fold-arms-front.webp → dist/actions/ritsu/fold-arms.webp

封筒・鍵は将来使用用。今はゲーム側へ持ち込まない。
manifest.json は湯のみ・手振りの物理寸法と足元のみ変更。logical size が必要なら144×216/72,192のまま。その他4種の dialogue-reactions.json の寸法や時間は変更なし。ゲームコード・main・部屋のポーズは触らない。
会話枠で切替時に自然寸法からフレームを切り出すこと、表示スケール・時間が不変なことをプレビューで確認。
