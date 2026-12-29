# おとなのドパシン

**1日5分、忘れかけたころに思い出す。** 大人の学び直しのためのアプリです。

公開ページ：https://shoito.github.io/otona-dopashin/ （登録なし・無料・オフラインでも使えます）

![今日の画面、問題、答えたあと、記録の画面](docs/img/screens.png)

AI・英語・会議・お金・経営・歴史・健康など32テーマ、2,970問の中から、その日にちょうどよい問題を選んで出します。

- **今日の5分**：全テーマの復習と新しい単元を、1回にまとめて出します。3分（6問）・5分（10問）・10分（20問）から選べます
- **疲れた日は軽めに**：前に学んだ問題を4問か1問だけ思い出すか、要点を見ながらなぞって終わります。途中でやめても、その日の分になります
- **忘れかけたころに出し直す**：問題ごとの忘れやすさから、次に出す日を計算します（FSRS）
- **はじめは4択、覚えてきたら選択肢なし**：どちらもタップだけで、文字の入力はありません
- **なぜちがうかがわかる**：選んだ誤答がどうちがうかを、その場で説明します
- **英語は声で**：相手の言葉を聞いて声で答え、お手本と比べられます
- **調べる**：1,400の用語と全部の問題を、まとめて検索できます
- **経営とお金は、動かして学ぶ**：値段や売る数を動かす図が44、架空のパン屋を12か月続ける「店を1年やってみる」、決算書の数字を入れると読み方が出る「自分の数字を読む」があります
- **記憶の濃さ**：1問を1マスで表し、覚えるほど青が濃くなります

しくみの根拠は [docs/learning-science.md](docs/learning-science.md) にまとめています。

## テーマ

| コース | テーマ |
|---|---|
| AI時代を読む | [AIと変化の構造](https://shoito.github.io/otona-dopashin/#theme-aichange)（73問）、[AI・LLMのしくみ](https://shoito.github.io/otona-dopashin/#theme-llm)（81問）、[AI時代のQA](https://shoito.github.io/otona-dopashin/#theme-qa)（88問）、[ソフトウェア設計](https://shoito.github.io/otona-dopashin/#theme-design)（81問）、[セキュリティと暗号](https://shoito.github.io/otona-dopashin/#theme-security)（129問） |
| チームと仕事 | [英語](https://shoito.github.io/otona-dopashin/#theme-english)（208問）、[会議と対話](https://shoito.github.io/otona-dopashin/#theme-dialogue)（132問）、[プロジェクト管理](https://shoito.github.io/otona-dopashin/#theme-pm)（82問）、[プロダクトの勝ち筋と届け方](https://shoito.github.io/otona-dopashin/#theme-product)（84問）、[組織とチームの設計](https://shoito.github.io/otona-dopashin/#theme-team)（84問）、[作る人のための法律](https://shoito.github.io/otona-dopashin/#theme-makerlaw)（84問）、[経営とお金](https://shoito.github.io/otona-dopashin/#theme-keiei)（220問） |
| 考える道具 | [認知科学と行動経済学](https://shoito.github.io/otona-dopashin/#theme-cogsci)（85問）、[学び方の科学](https://shoito.github.io/otona-dopashin/#theme-learnsci)（84問）、[統計とデータの読み方](https://shoito.github.io/otona-dopashin/#theme-stats)（82問）、[哲学と倫理](https://shoito.github.io/otona-dopashin/#theme-philosophy)（80問）、[経済学の基礎](https://shoito.github.io/otona-dopashin/#theme-economics)（81問） |
| 世界を読む | [地政学](https://shoito.github.io/otona-dopashin/#theme-geopolitics)（85問）、[電気とエネルギーのしくみ](https://shoito.github.io/otona-dopashin/#theme-energy)（84問）、[近現代史](https://shoito.github.io/otona-dopashin/#theme-history)（82問）、[宗教学](https://shoito.github.io/otona-dopashin/#theme-religion)（72問） |
| 家族と人生 | [教育心理学](https://shoito.github.io/otona-dopashin/#theme-edupsych)（73問）、[AI時代の父親](https://shoito.github.io/otona-dopashin/#theme-father)（80問）、[思春期の脳と親子の対話](https://shoito.github.io/otona-dopashin/#theme-teen)（84問）、[死生学](https://shoito.github.io/otona-dopashin/#theme-thanatology)（80問）、[親の老いと介護・相続](https://shoito.github.io/otona-dopashin/#theme-care)（85問）、[健康と睡眠の科学](https://shoito.github.io/otona-dopashin/#theme-health)（81問） |
| 暮らしと楽しみ | [お金のリテラシー](https://shoito.github.io/otona-dopashin/#theme-money)（81問）、[暗号資産](https://shoito.github.io/otona-dopashin/#theme-cryptoasset)（80問）、[旅と地理](https://shoito.github.io/otona-dopashin/#theme-travel)（81問）、[つくばで知る科学](https://shoito.github.io/otona-dopashin/#theme-tsukuba)（84問）、[アートと音楽の見方](https://shoito.github.io/otona-dopashin/#theme-arts)（80問） |

時事・制度・数字の問題は2026年12月時点の内容です。投資・医療・法律・介護などの問題は、しくみを理解するためのもので、個別の助言ではありません。

## 記録の扱い

学習の記録は、使っている端末のブラウザーの中だけに残り、どこにも送りません。「自分の数字を読む」に入れた数字も同じで、書き出しにも入れません。別の端末に移すときは「設定」の「書き出す」「読みこむ」を使います。読みこむと、いまの記録と合わせます。

## 開発

必要なのは Node.js 26 だけです。外部のパッケージは使っていません。

```sh
npm run dev     # http://localhost:8000/ で見る（読みこみ直すと、変更が反映される）
npm test        # 教材の点検と、計算・記録・見た目の決まりのテスト
npm run build   # dist/ に書き出す（dist/ もコミットする）
npm run stale   # 「○年○月時点」の問題のうち6か月以上前のものと、見直す日が来た制度の数字を一覧にする
npm run e2e     # 実際のブラウザーでのテスト（Playwright が必要。build のあとに）
```

main に push すると、GitHub Actions がテストをして GitHub Pages に公開します。

### ファイルの構成

```
├─ content/            教材（書き方は content/README.md）
├─ src/
│  ├─ app/             画面とプログラム（ブラウザーがそのまま読む JavaScript）
│  │  ├─ fsrs.js         復習の間隔の計算
│  │  ├─ state.js        学習の記録、連続日数、2台の記録を合わせる
│  │  ├─ plan.js         今日の分を組み立てる
│  │  ├─ legacy.js       以前の版の記録を引き継ぐ
│  │  ├─ session.js      出題の画面
│  │  ├─ home / themes / search / records / settings / about.js   ほかの画面
│  │  └─ keiei/          テーマ「経営とお金」だけの、動かす図と特別な画面（開いたときに読みこむ）
│  ├─ styles/          tokens.css（色や余白の決まり）と app.css
│  ├─ index.html、sw.js（オフライン）、moved.html（以前の住所からの案内）
├─ scripts/            教材の読みこみ、ビルド、点検の道具
├─ tests/              テスト
├─ docs/               学習の根拠、見た目の決まり
└─ dist/               ビルドした結果（GitHub Pages に公開するもの）
```

対応しているブラウザー：Safari 17.5、Chrome 123、Firefox 120 より新しいもの。

## 使わせてもらっているもの

- [FSRS](https://github.com/open-spaced-repetition/awesome-fsrs)：復習の間隔の計算方法
- [BudouX](https://github.com/google/budoux)（Apache License 2.0）：日本語の文節の切れ目を見つけるモデル
- [ドパシン](https://github.com/shoito/dopashin)：このアプリのもとになった、中学生向けのドリル
