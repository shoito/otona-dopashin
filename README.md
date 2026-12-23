# おとなのドパシン

大人の学び直しのための、ゲーム型ドリルです。[ドパシン](https://github.com/shoito/dopashin)（中学生向け）のしくみを使い、教材を「AI時代を読む・チームと仕事・考える道具・世界を読む・家族と人生・暮らしと楽しみ」の6コース31教科に入れかえています。見た目と言葉づかいは大人向けに変えています（白とグレーの面に群青1色、端末の標準書体、線のアイコン）。

- **今日のクエスト**：1日15問。忘れかけた問題を、思い出すのにちょうどいい日に出し直す（間隔反復）。単元をまぜて出す（インターリーブ）
- **今日の5分**：入口ページのボタン1つで、復習がたまっているテーマを最大3つ選んで合計15問。はじめての人は分野を選んで始められる。終わると次のテーマへそのまま進む
- **正解しても理由を読める**：短い解説を見て、自分のタイミングで次へ。まぐれ当たりは「勘で選んだ」で翌日もう一度、知らない問題は「わからない」。解説がいらなければ設定で自動送りにできる
- **4択でサクッと**：スマホで片手で答えられる。覚えてきた短い用語は、選択肢を消して自分で入力
- **図で確かめる**：全単元に図（SVG）。まちがえたら解説に図が出る。図を見てから答える「図を読む」問題もある
- **なぜちがう？**：多くの問題で、誤答ごとに「どこがまちがいか」の説明つき。間違えたら、自分が選んだ答えの説明が最初に出る
- **用語ガイド**：間違えたとき、その問題に出てくる専門用語の短い説明を「用語メモ」で表示。「ライブラリ」タブの用語集でテーマの用語を一覧・検索できる（`content/<コース>/<教科>/glossary.json`）
- **30秒レッスン**：単元ごとに要点3つ＋例題＋図
- **どこで使う？**：ワールドごとに、仕事や暮らしで使う場面を選べる
- **続けるしくみ**：レベルと称号、連続日数、今日のミッション、ワールドごとのまとめ問題（仕上げのテスト）
- **ライブラリ**：用語集・習得した単元・クリアしたまとめ問題をひとつのタブで見られる
- **全テーマの記録**：入口ページに、定着率・1週間以上覚えている問題・明日の復習・12週間のカレンダー。連続日数と設定（音・やさしめモードなど）も全テーマ共通
- **オフライン**：一度開いたページと、今日の5分のテーマは、つながらなくても開ける。ホーム画面に追加すればアプリのように使える（`site/sw.js`・`site/manifest.webmanifest`）
- **記録の引っ越し**：設定から、全テーマの記録をまとめてコードかファイルで書き出し・読み込み（会社のPCと家のスマホなど）。読み込むと今の記録と合わせるので、両方の端末で解いていても消えない

しくみの根拠は [docs/learning-science.md](docs/learning-science.md) にまとめています（学習法のカードつき）。

公開先（予定）：GitHub Pages（`https://shoito.github.io/otona-dopashin/`）

## コースと教科（全2736問）

| フォルダ | コース | 教科 |
|---|---|---|
| `content/ai/` | AI時代を読む | [AIと変化の構造](https://github.com/shoito/otona-dopashin/blob/main/dist/ai/aichange.html)（72問）・[AI・LLMのしくみ](https://github.com/shoito/otona-dopashin/blob/main/dist/ai/llm.html)（80問）・[AI時代のQA](https://github.com/shoito/otona-dopashin/blob/main/dist/ai/qa.html)（87問）・[ソフトウェア設計](https://github.com/shoito/otona-dopashin/blob/main/dist/ai/design.html)（80問）・[セキュリティと暗号](https://github.com/shoito/otona-dopashin/blob/main/dist/ai/security.html)（128問） |
| `content/shigoto/` | チームと仕事 | [英語](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/english.html)（208問）・[会議と対話](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/dialogue.html)（131問）・[プロジェクト管理](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/pm.html)（81問）・[プロダクトの勝ち筋と届け方](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/product.html)（84問）・[組織とチームの設計](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/team.html)（84問）・[作る人のための法律](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/makerlaw.html)（84問） |
| `content/kangaeru/` | 考える道具 | [認知科学と行動経済学](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/cogsci.html)（84問）・[学び方の科学](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/learnsci.html)（84問）・[統計とデータの読み方](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/stats.html)（80問）・[哲学と倫理](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/philosophy.html)（80問）・[経済学の基礎](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/economics.html)（80問） |
| `content/sekai/` | 世界を読む | [地政学](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/geopolitics.html)（85問）・[電気とエネルギーのしくみ](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/energy.html)（84問）・[近現代史](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/history.html)（82問）・[宗教学](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/religion.html)（72問） |
| `content/jinsei/` | 家族と人生 | [教育心理学](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/edupsych.html)（73問）・[AI時代の父親](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/father.html)（80問）・[思春期の脳と親子の対話](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/teen.html)（84問）・[死生学](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/thanatology.html)（80問）・[親の老いと介護・相続](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/care.html)（85問）・[健康と睡眠の科学](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/health.html)（80問） |
| `content/kurashi/` | 暮らしと楽しみ | [お金のリテラシー](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/money.html)（80問）・[暗号資産](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/cryptoasset.html)（80問）・[旅と地理](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/travel.html)（80問）・[つくばで知る科学](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/tsukuba.html)（84問）・[アートと音楽の見方](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/arts.html)（80問） |

各教科は1つのHTMLファイルにまとまっているので、`dist/<コース>/<教科>.html` をダウンロードすれば、インターネットにつながなくても動きます。記録はそのブラウザにだけ保存されます。

時事・制度・数字の問題は 2026年12月時点の内容です。投資・医療・法律・介護などの問題は、しくみを理解するためのもので、個別の助言ではありません。

## リポジトリの構成

```
otona-dopashin/
├─ src/engine/          ゲームエンジン（ドパシンから。tokens.css がデザイントークン。docs/design-tokens.md）
├─ content/<course>/
│  ├─ course.json       コース名・並び順・教科の一覧
│  ├─ why.json          ワールドごとの「どこで使う？」
│  └─ <subject>/
│     ├─ config.json    教科名・色・称号・ワールド構成（ワールド＝分野、スキル＝単元）
│     ├─ banks/*.txt    問題集（1単元1ファイル、1行1問）
│     ├─ lessons.js     単元ごとの30秒レッスン（全スキル必須）
│     ├─ visuals.js     図（OF：図の一覧、OU：単元の図、OQ：問題ごとの図）
│     └─ generators.js  解説の図の割り当てと、図を読む問題（zu）
├─ site/index.html      入口ページ
├─ scripts/             ビルド
├─ tests/check.mjs      全問題の自動チェック
├─ tests/nav_e2e.py     ブラウザでの自動テスト（出題の流れ・戻る／進む・記録・オフライン）
├─ tests/banks.mjs      問題の「くせ」の点検（正解だけ長い・穴うめの誤答の使い回し）
└─ dist/                ビルド結果（1ファイルHTML）
```

## 問題を足す・直す

`content/<course>/<subject>/banks/<単元>.txt` を編集します。1行が1問です。

```
問題文|正解|誤答1,誤答2,誤答3|解説（省略可。HTML可）
```

- 誤答は必ず3つ、半角カンマで区切る（選択肢の中で半角カンマを使うときは、後ろに空白を入れる。日本語は「、」を使う）
- 同じ教科の中で問題文が重複しないようにする（問題文が記憶カードのIDになる）
- 誤答を書き直したら、解説の「✕ 「誤答」：理由」も直す（どの誤答にも結びつかない説明があると `npm test` が失敗する）。3つの誤答は、それぞれ別の間違いにする
- 解説の図は、問題文が `visuals.js` の `OQ` にあればその図、なければ単元の図（`OU`）が出る

## 使い方（開発）

```sh
npm test        # 全問題のチェック（選択肢が4つで重複がないか、レッスン・図・「どこで使う？」がそろっているか）
                # ＋デザイントークン、問題のくせ（正解だけが極端に長くないか、穴うめの誤答が使い回しでないか）
npm run build   # dist/ に書き出し
npm run stale   # 「○年○月時点」の問題のうち、6か月以上前のものを一覧にする
python3 tests/nav_e2e.py   # ブラウザでの自動テスト（Playwright が必要。ビルドのあとに）
```

## 教材の元

教材はもともと Claude のアーティファクト版「おとなのドパシン」で作ったものですが、今は**このリポジトリの content/ が元**です。直すときは content/ を直接編集してください。

## 謝辞

ゲームエンジンは [ドパシン](https://github.com/shoito/dopashin) のものです。
