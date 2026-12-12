# おとなのドパシン

大人の学び直しのための、ゲーム型ドリルです。[ドパシン](https://github.com/shoito/dopashin)（中学生向け）のしくみをそのまま使い、教材を「仕事に効く・考える道具・世界を読む・家族と人生・暮らしと楽しみ」の25教科に入れかえています。

- **今日のクエスト**：1日15問。忘れかけた問題を、思い出すのにちょうどいい日に出し直す（間隔反復）。単元をまぜて出す（インターリーブ）
- **4択でサクッと**：スマホで片手で答えられる。覚えてきた短い用語は、選択肢を消して自分で入力
- **図で確かめる**：全単元に図（SVG）。まちがえたら解説に図が出る。図を見てから答える「図を読む」問題もある
- **なぜちがう？**：誤答ごとに「どこがまちがいか」の説明つき
- **30秒レッスン**：単元ごとに要点3つ＋例題＋図
- **どこで使う？**：ワールドごとに、仕事や暮らしで使う場面を選べる
- **ゲーム要素**：レベルで進化する相棒、ワールドごとのボス戦、1日1回の宝箱、モンスター図鑑

しくみの根拠は [docs/learning-science.md](docs/learning-science.md) にまとめています（ドパシンと共通）。

公開先（予定）：GitHub Pages（`https://shoito.github.io/otona-dopashin/`）

## コースと教科（全1789問）

| フォルダ | コース | 教科 |
|---|---|---|
| `content/shigoto/` | 仕事に効く | [英語](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/english.html)（208問）・[ファシリテーション](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/facilitation.html)（83問）・[交渉と対話](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/negotiation.html)（48問）・[プロジェクト管理](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/pm.html)（81問）・[AI時代のQA](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/qa.html)（87問）・[ソフトウェア設計](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/design.html)（48問）・[AI・LLMのしくみ](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/llm.html)（48問）・[セキュリティとサイバー攻撃](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/security.html)（48問）・[暗号技術](https://github.com/shoito/otona-dopashin/blob/main/dist/shigoto/crypto.html)（80問） |
| `content/kangaeru/` | 考える道具 | [AIと変化の構造](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/aichange.html)（72問）・[認知科学と行動経済学](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/cogsci.html)（84問）・[統計とデータの読み方](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/stats.html)（80問）・[哲学と倫理](https://github.com/shoito/otona-dopashin/blob/main/dist/kangaeru/philosophy.html)（80問） |
| `content/sekai/` | 世界を読む | [地政学](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/geopolitics.html)（85問）・[近現代史](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/history.html)（82問）・[宗教学](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/religion.html)（72問）・[経済学の基礎](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/economics.html)（48問）・[暗号資産](https://github.com/shoito/otona-dopashin/blob/main/dist/sekai/cryptoasset.html)（80問） |
| `content/jinsei/` | 家族と人生 | [教育心理学](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/edupsych.html)（73問）・[AI時代の父親](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/father.html)（48問）・[死生学](https://github.com/shoito/otona-dopashin/blob/main/dist/jinsei/thanatology.html)（48問） |
| `content/kurashi/` | 暮らしと楽しみ | [お金のリテラシー](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/money.html)（48問）・[健康と睡眠の科学](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/health.html)（48問）・[旅と地理](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/travel.html)（48問）・[アートと音楽の見方](https://github.com/shoito/otona-dopashin/blob/main/dist/kurashi/arts.html)（48問） |

各教科は1つのHTMLファイルにまとまっているので、`dist/<コース>/<教科>.html` をダウンロードすれば、インターネットにつながなくても動きます。記録はそのブラウザにだけ保存されます。

時事・制度・数字の問題は 2026年12月時点の内容です。投資・医療などの問題は、しくみを理解するためのもので、個別の助言ではありません。

## リポジトリの構成

```
otona-dopashin/
├─ src/engine/          ゲームエンジン（ドパシンと同じ。ブランド名だけ変更）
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
├─ tools/from-artifact/ Claude のアーティファクト版からの書き出しスクリプト
└─ dist/                ビルド結果（1ファイルHTML）
```

## 問題を足す・直す

`content/<course>/<subject>/banks/<単元>.txt` を編集します。1行が1問です。

```
問題文|正解|誤答1,誤答2,誤答3|解説（省略可。HTML可）
```

- 誤答は必ず3つ、半角カンマで区切る（選択肢の中で半角カンマを使うときは、後ろに空白を入れる。日本語は「、」を使う）
- 同じ教科の中で問題文が重複しないようにする（問題文が記憶カードのIDになる）
- 解説の図は、問題文が `visuals.js` の `OQ` にあればその図、なければ単元の図（`OU`）が出る

## 使い方（開発）

```sh
npm test        # 全問題のチェック（選択肢が4つで重複がないか、レッスン・図・「どこで使う？」がそろっているか）
npm run build   # dist/ に書き出し
```

## アーティファクト版から作り直す

この教材は、Claude のアーティファクト「おとなのドパシン」（1ファイルのアプリ）で作ったものです。アーティファクト側で問題を直したときは、そのHTMLを保存して次のように書き出し直せます。

```sh
node tools/from-artifact/extract.cjs artifact.html   # data.json を作る
node tools/from-artifact/convert.cjs data.json .     # content/ を作り直す（手で直した content/ は上書きされるので注意）
```

- 誤答：アーティファクトで問題ごとに作った誤答（よくある勘違い）を使う。ないものは、同じ単元のほかの問題の答えから、意味の近い・長さの近いものを選ぶ
- 「罠を見破る」問題は選択肢が3つなので、同じ単元のほかの問題の誤答から1つ足して4択にしている
- `overrides.json`：自動では良い誤答が作れない問題の手書きの誤答
- `why_src.cjs`：ワールドごとの「どこで使う？」

## 謝辞

ゲームエンジン・キャラクターは [ドパシン](https://github.com/shoito/dopashin) のものです。キャラクターデザイン：ドッペルさん（[Doppel Travel](https://doppeltravel.halito.dev/)）
