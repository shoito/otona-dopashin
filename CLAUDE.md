# このリポジトリで作業するとき

## コミットの作者は shoito にする（Claude 名義にしない）

コミットの前に、このリポジトリで一度だけ次を実行する。

```sh
git config user.name shoito
git config user.email shoito@users.noreply.github.com
```

- push の前に `git log -5 --format='%h %an <%ae>'` で作者が shoito になっているか確かめる。
- CI（`.github/workflows/ci.yml`）でも作者を確かめていて、shoito 以外のコミットがあると失敗する。
- まちがえて別の名義で push してしまったら、勝手に直さず本人に伝える（直すには履歴の書き換えと強制 push が要るため）。
- コミットメッセージの末尾の `Co-Authored-By:` などの行は、作者とは別なのでそのまま書いてよい。

## そのほかの約束

- 変更したら `npm test` と `npm run build` を通し、`dist/` もコミットする（CI で dist が最新か確かめている）。画面の動きを変えたら `npm run e2e` も通す。
- 色・余白・角丸・文字は `src/styles/tokens.css` のトークンだけを使う（`tests/tokens.test.mjs` で確かめている）。
- 見た目と言葉づかいは大人向け（ドパシンの子ども向けの表現をそのまま持ちこまない）。
- 教材は `content/README.md` の書式で書く。**問題のID（`<!-- … -->`）は学習の記録と結びついているので、問題文を直しても変えない。**
- 記録の形（`src/app/state.js` の `State`）を変えるときは、すでに保存されている記録が読めることをテストで確かめる。以前の版からの引き継ぎ（`src/app/legacy.js`）は残す。
- `docs/learning-science.md` は追記ではなく、このアプリにあるしくみに合わせて全体を書き直す。参考文献は実在を確かめたものだけ載せる。アプリの「学び方のしくみと根拠」（`src/app/about.js`）も同じ内容にそろえる。図は `node scripts/figures.mjs` で作る。
- 学習法のカード（`docs/img/methods/`、アプリの「学び方のしくみと根拠」）は `scripts/method-cards.mjs` から作る。文言はそこで直し、`node scripts/method-cards.mjs` と `npm run build` を実行する。
