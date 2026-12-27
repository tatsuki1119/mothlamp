# pages/data の書き方メモ

## setlist-data.json（セットリスト）
楽曲データ（/?p=song-stats）と曲ページの披露記録は、このファイルから自動で作られる。

**置き場所（2026-12〜）**: サイト内ではなく tatsu-pi5 の app_main（`data/setlist/setlist-data.json`）。
- 編集: https://tatsu-pi5.mothlamp.info/app/tatsu/setlist（tatsu ロールのみの GUI。保存するとサイトにすぐ出る、git 不要）
- サイト（setlist / song-stats / discography）は https://tatsu-pi5.mothlamp.info/app/api/setlist から読む
- 以下は書き方の決まり（GUI もこの形で保存する）

### 公演
```json
{
    "id": "phantomland",
    "title": "ファントムシータ Zepp Tour 2026「ふぁんとむ❤︎らんど」",
    "sections": [
        {
            "schedule": ["2026.07.11 福岡", "2026.07.19 札幌"],
            "songs": [ ... ]
        }
    ]
}
```
- `schedule`: `年.月.日` + 空白 + 会場。2 日続きは `2024.07.14,15`、月またぎは `2024.08.31,09.01`
- 1 つのセクションの曲は、そのセクションの全日付で歌ったとして数える。日によって曲が違うならセクションを分ける
- 中止の公演は `title` を `【中止】` で始める（数えない）
- 今日より後の日付は数えない（曲ページに【予定】で出る）

### 自分たちの曲
```json
{ "id": "horror-queen" }
{ "id": "hanabami", "display": "花喰み（Band arrange ver.）" }
{ "id": "mo-ii-kai", "display": "[リハ]もーいーかい？（ワンコーラス）" }
```
- 曲 ID は discography-data.json の `songs` のキー。新曲は先にそちらへ足す（`title` と `group` だけでも可）
- リハ・アレンジ・コラボ・【新曲】などの表記は `display` に書く（回数には入り、曲ページに補足として出る）

### カバー曲（文字列で書く）
```json
"夏祭り（JITTERIN'JINN）"
"少女A / <span style=\"color: var(--color-rinka);\">凛花</span>（中森明菜）"
"[リハ]Tot Musica（Ado）"
"[リハ]Tot Musica（Ado）（演出リハ別、フル）"
```
- 形は `曲名（アーティスト）`。カッコは全角
- ソロは曲名の後ろに ` / メンバー`。色の span はなくても可（同じメンバーの色を他の行から拾う）
  - 色: もな `mona` / 美雨 `miu` / 凛花 `rinka` / 百花 `moka` / 灯翠 `hisui`
- リハは先頭に `[リハ]`。補足は後ろに `（…）` を足す（元の曲にまとまり、補足として出る）
- **同じ曲としてまとまるのは、メンバー部分と `[リハ]` を除いた「曲名（アーティスト）」が完全に同じとき**。表記ゆれがあると別の曲になるので、過去の行をコピーして書くのが確実

### 曲として扱わない行
- `[` で始まる行: `[MC]` `[アンコール]` `[ムービー]` など（`[リハ]` は除く）
- `<1部>` `<2部>` `<映画撮影>` のような `<…>` だけの行（区切り。後ろの曲に「1部」などが付く）
- `<br>`、`???`、「中止」を含む行

## discography-data.json（ディスコグラフィ）
- `songs.<曲ID>`: `title, group, artwork, release, credit, appleMusic, media`。一覧の並び = 書いた順
- `release` がない曲 = 未リリース。`artwork` がない曲 = 灰色 + 音符の代わり画像
- 詳しい運用（情報源・選定基準）は管理用メモ（docs/discography.md）
