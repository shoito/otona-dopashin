# デザイントークン

見た目の値（色・余白・角丸・文字）は `src/engine/tokens.css` の1か所で決めます。教科の画面（`style.css`）と入口ページ（`site/index.html`）は、ビルドのときに同じ `tokens.css` を埋めこみます。

## 3つの層

| 層 | 例 | 使う場所 |
|---|---|---|
| 1. 元の値 | `--p-sumi-750`、`--p-brass-500`、`--space-4`、`--radius-m`、`--fs-base` | tokens.css の中と、絵（図やアイコン）の色 |
| 2. 役割 | `--color-bg`、`--color-text-muted`、`--color-accent`、`--color-danger-soft` | 部品のスタイル。ライトとダークの値を持つ |
| 3. 部品 | `--card-pad`、`--btn-primary-bg`、`--band-bg`、`--page-pad` | ボタン・カード・帯など |

- 色は「墨と生成り」、決定の色は真鍮、正解は緑青、不正解は弁柄
- 余白は4の倍数（`--space-1`＝4px 〜 `--space-12`＝48px）。画面の端は `--page-pad`（狭い画面では16px）
- 角丸は 6・10・14px（`--radius-s/m/l`）と丸（`--radius-pill`）
- ワールドの色は `--p-world-1`〜`6`（白地で4.4以上、暗地で3以上のコントラスト）
- キャラクター（`monsters.js`）の絵の色だけは、絵の一部としてトークンの外にあります

## チェック

`npm test` で `tests/tokens.mjs` も動きます。

- 直接の色コード（`#fff` など）が tokens.css 以外に残っていないか
- 使っている `var(--…)` がすべて tokens.css にあるか
- 主な文字と背景の組み合わせ（ライト・ダークで72組）が、WCAG のコントラスト（文字4.5、線や図形3）を満たすか
