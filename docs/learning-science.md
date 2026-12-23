# おとなのドパシンの学習のしくみと科学的根拠

おとなのドパシンは、忙しい大人が1日数分でも「続けた時間がちゃんと記憶に残る」ことをねらった学び直しのドリルです。しくみは中学生向けの[ドパシン](https://github.com/shoito/dopashin)と同じ研究にもとづいていますが、大人向けに機能をしぼっています。
このページでは、使っている学習法をカードで紹介し、そのあとで各しくみがどの研究にもとづいているかを対応表にまとめています。

> 正直な前提：どの方法も「これだけで成績が何倍」という魔法ではありません。
> 下の研究で効果が大きいのは **想起練習（自分で思い出す）** と **間隔をあけた復習** の2つで、
> このアプリはこの2つを毎日の中心にすえ、ほかの方法を重ねています。

## ひと目でわかる学習法

<!-- カードは scripts/method-cards.mjs で作る（文言を直したら node scripts/method-cards.mjs。アプリの「学び方の根拠」にも同じカードが出る） -->

使っている学習法を15枚のカードにしました。「効果大」の2つ（想起練習・間隔反復）が毎日の中心で、ほかの13はそれを支えるしかけです。同じカードは、アプリの「学び方の根拠」でも1枚ずつめくって見られます。研究との細かい対応は下の[対応表](#対応表)、効果の大きさや注意点は[限界と注意](#限界と注意)にあります。

**記憶に残す**

<p>
<img src="img/methods/recall.svg" width="300" alt="想起練習（テスト効果）：見直すより、自分で思い出すほうが残る。このアプリでは、すべてを「問題に答える」形で練習する">
<img src="img/methods/spaced.svg" width="300" alt="間隔反復（分散学習）：忘れかけた頃にもう一度思い出す。このアプリでは、今日のクエストがちょうどいい日に出し直す">
<img src="img/methods/relearn.svg" width="300" alt="成功するまで再学習：正解できるまで解き直し、日を変えてくり返す。このアプリでは、まちがえた問題は少しあとでもう一度、翌日以降も">
<img src="img/methods/interleave.svg" width="300" alt="インターリーブ（交互練習）：単元をまぜて解くと、解き方を選ぶ力がつく。このアプリでは、今日のクエストと今日の5分は単元やテーマをまぜて出す">
<img src="img/methods/produce.svg" width="300" alt="自分で書く（再生）：選ぶより、自分で書いて答えるほうが覚える。このアプリでは、覚えてきた短い用語は選択肢を消して入力">
</p>

**間違いから学ぶ**

<p>
<img src="img/methods/feedback.svg" width="300" alt="すぐに正す（即時フィードバック）：まちがいはその場で正しい答えにおきかえる。このアプリでは、正解しても間違えても、理由をその場で表示">
<img src="img/methods/errex.svg" width="300" alt="まちがいから学ぶ：なぜちがうのかがわかると同じミスをしにくい。このアプリでは、選んだ誤答のどこがちがうかを最初に表示">
<img src="img/methods/hyper.svg" width="300" alt="自信ありのミス（ハイパーコレクション）：自信があったのに外すと、正解が強く記憶に残る。このアプリでは、答える前に「自信は？」、自信ありのミスは翌日も">
</p>

**わかるようにする**

<p>
<img src="img/methods/dual.svg" width="300" alt="ことばと図（二重符号化）：説明と図をいっしょに見るとわかりやすい。このアプリでは、全単元に図、図を見て答える問題">
<img src="img/methods/fading.svg" width="300" alt="例題から学ぶ（例題効果）：はじめは解き方の手本を見てから解く。このアプリでは、単元ごとの30秒レッスン（要点・例題・図）">
</p>

**続ける・やる気**

<p>
<img src="img/methods/difficulty.svg" width="300" alt="ちょうどいい難しさ（望ましい困難）：少し手ごたえがあるほうが記憶に残る。このアプリでは、正答率に合わせて新しい問題と復習の量を調整">
<img src="img/methods/utility.svg" width="300" alt="何に使えるか（有用性の気づき）：仕事や暮らしとのつながりに気づくとやる気が続く。このアプリでは、ワールドごとの「どこで使う？」">
<img src="img/methods/plan.svg" width="300" alt="いつやるか決める（実行意図）：「いつ・どこで」を先に決めると実行しやすい。このアプリでは、「いつやる？」の約束">
<img src="img/methods/growth.svg" width="300" alt="のびると知る（グロースマインドセット）：能力は練習でのびる、と知ると挑戦しやすい。このアプリでは、間違いのあった日の終わりのひとこと">
<img src="img/methods/game.svg" width="300" alt="ゲームのしかけ（ゲーミフィケーション）：レベルや達成の記録で続けやすくなる。このアプリでは、レベルと称号、連続日数、ミッション、まとめ問題">
</p>

## 対応表

### 記憶に残す

| このアプリのしくみ | 学習法 | 主な根拠 |
|---|---|---|
| すべてが「問題に答える」形式 | 想起練習（テスト効果） | Dunlosky ら（2013）が10の学習法を比べ、「練習テスト」と「分散学習」の2つだけを最も有用（high utility）と評価 |
| 今日のクエスト（忘れかけた日に出し直す） | 間隔反復（分散学習） | 同上。Cepeda ら（2006）のメタ分析 |
| 間違えた問題は同じセッションの少しあとで解き直し、翌日以降もくり返す | 成功するまでの再学習（successive relearning） | Rawson & Dunlosky（2011, 2022） |
| 今日のクエストは単元をまぜ、今日の5分はテーマもまたいで出す | インターリーブ（交互練習） | Rohrer ら（2014, 2020） |
| 覚えてきた短い用語は選択肢を消して自分で入力 | 再認より再生（短答式の練習） | Kang, McDermott & Roediger（2007）、Butler & Roediger（2007） |

### 間違いから学ぶ

| このアプリのしくみ | 学習法 | 主な根拠 |
|---|---|---|
| 正解しても間違えても、すぐに理由を表示。次へ進むタイミングは自分で決める | 即時の訂正フィードバック、言葉と図の二重符号化 | Butler & Roediger（2008）、Mayer（2009） |
| 正解でも「勘で選んだ」を押すと、翌日もう一度。「わからない」も選べる | 自信のない正解へのフィードバック | Butler, Karpicke & Roediger（2008）：自信のない正解は、フィードバックがあると保持が約2倍 |
| 選んだ誤答のどこがちがうかを、解説の最初に表示（説明のある問題）。専門用語は「用語メモ」で短く補う | 誤りからの学習 | Metcalfe（2017） |
| 答える前にときどき「自信は？」。自信ありで間違えた問題は翌日もう一度 | ハイパーコレクション効果、キャリブレーション | Butterfield & Metcalfe（2001） |

### わかるようにする

| このアプリのしくみ | 学習法 | 主な根拠 |
|---|---|---|
| 30秒レッスン（要点3つ＋例題＋図）。新しい単元の最初に出し、同じ単元で2回間違えたら解説にボタンを出す。ワールド画面の「まなぶ」からも見られる | 例題（解き方の手本）から学ぶ・初心者には説明を先に | Sweller & Cooper（1985）、Atkinson ら（2000） |
| 例題の答えは「まず考えてから」タップで表示 | 自分で答えを作ろうとしてから正解を見る | Kornell, Hays & Bjork（2009） |
| 全単元に図。まちがえたら解説に図、図を見て答える問題もある | 言葉と図の二重符号化 | Mayer（2009） |

### 続ける・やる気

| このアプリのしくみ | 学習法 | 主な根拠 |
|---|---|---|
| 難しさの自動調整（正答率に合わせて新しい問題と復習の量を変える） | 望ましい困難、最適な正答率 | Bjork & Bjork（2011）、Wilson ら（2019）、Rosenshine（2012） |
| 「どこで使う？」と、まとめ問題を初めてクリアしたときの「何に使えそう？」 | 有用性の気づき（utility value） | Hulleman & Harackiewicz（2009）、Canning & Harackiewicz（2015） |
| 「いつやる？」の約束 | 実行意図 | Gollwitzer & Sheeran（2006） |
| 間違いのあった日の、終わりのひとこと | グロースマインドセット | Yeager ら（2019）、Sisk ら（2018） |
| 学び方の根拠（忘却曲線・分散学習・想起練習・自己効力感・グロースマインドセットの図と、15の学び方カード） | 学び方そのものを知る | Murre & Dros（2015）、Bandura（1997）ほか上記 |
| レベルと称号、連続日数、今日のミッション、まとめ問題、ライブラリ | ゲーミフィケーション | Sailer & Homner（2020） |
| 1日15問（5問×3ラウンド）、今日の5分、25分で休憩のすすめ | やりすぎない・毎日少しずつ | 分散学習の考え方（一度に詰めこむより、日を分けたほうが残る） |

## しくみの詳細

### 記憶カードと間隔反復
- 問題集の1問が、それぞれ1枚の「記憶カード」です。
- カードには「箱」（0〜8）があり、正解するたびに1つ進みます。次に出すのは 1・2・4・7・14・30・60・120 日後です。
- すばやく正解した（よく覚えている）ときは2つ進みます。間違えたら箱1に戻り、翌日にまた出ます。
- **同じ日に何度正解しても、箱が進むのは1回だけ**です。日をあけて思い出せたときだけ記憶が強くなる、という研究に合わせています。
- ★（0〜5）は箱の平均で、「どれくらい先まで覚えていられそうか」の目安です。
- 4択では、知らなくても4回に1回は当たります。「勘で選んだ」を押すと、箱を進めずに翌日もう一度出します。
- 記録画面の「定着率」は、復習の日が来た問題をどれだけ覚えていたかの割合です。

### 今日のクエストと今日の5分
今日のクエスト（1教科15問）は、次の順に問題を集めます。
1. 期限が来た復習カード（古いもの・弱いもの優先）
2. まだ解いていないカード（全単元から順番に少しずつ）
3. 足りなければ、弱いカードで補う

これをシャッフルして、同じ単元が続かないように並べます（インターリーブ）。15問は5問ずつの「ラウンド」に区切り、ラウンドの区切りは画面の上に短く知らせます。途中でやめたときは、次に開くと残りの数だけ出ます。

入口ページの**今日の5分**は、復習がたまっているテーマを最大3つ選んで合計15問にします。1つのテーマが終わると次のテーマへそのまま進むので、テーマをまたいだインターリーブにもなります。何を勉強するかを毎回選ばずに始められることも、続けやすさのためです。はじめての人は、分野を1つ選んで始めます。終わったあとも、復習が残っていれば「もう5分」を選べます。

### テンポ（読ませすぎない）
すきま時間に片手で答えられることを優先し、読む量は必要なときだけにしています。
- はじめて開いたら、説明なしですぐ1問目へ。30秒レッスンは3問目以降に出します。
- 正解したときは理由を短く出し、図とほかの選択肢の説明はたたんでおきます。解説がいらない人は、設定で「すぐ次へ進む」にできます。
- 間違えたときは、正解・選んだ答えのどこがちがうか・理由・図の順に見せます。ほかの選択肢の説明は「くわしく」の中です。専門用語の説明（用語メモ）はたたんでおき、必要なときだけ開きます。
- 25分続けたら、休憩をすすめます。

### 難しさの自動調整
- 最近7日の正答率が9割を超えたら、新しい問題を増やし、入力の出題を早めます（箱1から）。
- 7割を切ったら、復習を増やします。
- 少し難しいくらいの課題が最も伸びます（望ましい困難）。最適な正答率はおよそ85%前後という理論研究もあります（Wilson ら, 2019）。成功率の高い練習を十分にとることも大切です（Rosenshine, 2012）。

### 入力モード
箱2以上（日をあけて2回以上正解した）のカードは、答えが短い用語なら選択肢を消して入力させます。正解すると XP が2倍です。選択肢から選ぶより、自分で思い出すほうが記憶に残りやすいためです。
ひらがな・カタカナ・全角半角のちがいは同じとみなし、1文字ちがいは「おしい」で正解にします。ヒントと「選択肢にする」で、手が止まったままにしません。

### 自信の確認
約4問に1問、答える前に「自信ある／ない」を選びます。自信があったのに間違えた問題は、訂正すると特に記憶に残りやすい（ハイパーコレクション効果）ので、翌日にもう一度出します。
記録画面に「自信あり／なし別の正答率」を出し、自分の実力を見積もる力（メタ認知）を育てます。

### 解説・図・用語メモ
- 全単元に図（SVG）があり、まちがえたときの解説にも図が出ます。図を見てから答える「図を読む」問題もあります。
- 半分以上の問題に、誤答ごとの説明があります。間違えたときは、自分が選んだ答えの説明を最初に出します。なぜちがうかがわかると、同じまちがいをしにくくなります（Metcalfe, 2017）。
- 間違えたとき、その問題に出てくる専門用語の短い説明を「用語メモ」で出します。ライブラリの用語集では、テーマの用語を一覧・検索できます。

### 学ぶ意味とやる気
- **どこで使う？**：ワールドを初めて開いたとき、その分野が仕事や暮らしのどこで使われるかを見せます。まとめ問題を初めてクリアしたら「何に使えそう？」を自分で選ぶか書きます。一方的に伝えるより、自分とのつながりを考えるほうが効きます（Canning & Harackiewicz, 2015）。
- **いつやる？**：「通勤の電車で」など、勉強する時間を先に決めておきます（実行意図）。
- **ひとこと**：間違いのあった日は、終わりに「間違いは直せば記憶に残る」と短く伝えます。効果は全体では小さいものの、成績が下がり気味の人で大きく出ています（Yeager ら, 2019; Sisk ら, 2018）。
- **学び方の根拠**：根拠の強い5つ（忘却曲線と復習、分散学習、想起練習、自己効力感、グロースマインドセット）を図で説明し、その下で15の学び方カードを1枚ずつめくって見られます。学び方を知ること自体が、続ける理由になります。

### 続けるしくみ
レベルと称号、連続日数（どのテーマでも、1問解けば1日）、今日のミッション、ワールドごとのまとめ問題（仕上げのテスト）を用意しています。習得した単元とクリアしたまとめ問題はライブラリに残り、「何が身についたか」が見えるようにしています。

## ドパシンとのちがい
中学生向けのドパシンにあって、このアプリでは使っていないものです。
- **キャラクター・宝箱・モンスター図鑑**：大人向けでは、収集より「何が身についたか」が見えることを重視し、ライブラリに記録します。
- **つまずき診断・自動さかのぼり・苦手教科モード**：学年の積み上げがある中学の教科向けのしくみです。大人の教材はテーマごとに独立しているので入れていません。
- **ショート・ハマりポイント・教科の性格の説明**：中学の教科に合わせて作った教材のため、入れていません。
- **英語の読み上げとスピーキング**：今は使っていません。

## 採用しなかったもの
- **ダニング・クルーガー効果の「自信の山と谷」の曲線**：もとの研究の図ではなく、根拠が弱い通俗的な図です。自信の確認は、実際の正答率とくらべる形にしています。
- **70:20:10の法則**：企業研修の経験則で、実証データが乏しいものです。
- **シグモイド成長曲線**：「伸びは急に来る」という比喩としてはわかりやすいものの、学習の伸び方の法則ではありません。

## 限界と注意
- **研究の対象**：ここで挙げた研究の多くは、学生や生徒を対象にしたものです。想起練習や間隔反復は大人でも確かめられていますが、効果の大きさは対象や教材によって変わります。
- **インターリーブ**：中学数学の大規模な試験では効果が大きく出ていますが、短期的なテストでは伸びても、学年末の総合テストでは差が出なかった研究もあります。
- **選択式と記述式**：実験室では記述式の練習のほうが強いことが多い一方、教室での研究では差が出ないこともあります。このアプリは「最初は選択式、慣れたら入力」と段階をつけています。
- **ゲーミフィケーション**：効果は「小〜中程度」です（認知面 g = .49、意欲面 g = .36、行動面 g = .25）。内発的動機づけへの影響は研究によって結果がまちまちです。
- **教材の内容**：時事・制度・数字の問題は2026年12月時点の内容です。投資・医療・法律・介護などの問題は、しくみを理解するためのもので、個別の助言ではありません。
- **用語メモ**は短い要約です。正確な定義は、それぞれの分野の資料で確かめてください。

## 参考文献
- Atkinson, R. K., Derry, S. J., Renkl, A., & Wortham, D. (2000). Learning from examples: Instructional principles from the worked examples research. *Review of Educational Research*, 70(2), 181–214.
- Bandura, A. (1997). *Self-efficacy: The exercise of control*. W. H. Freeman.
- Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. In M. A. Gernsbacher et al. (Eds.), *Psychology and the real world* (pp. 56–64). Worth.
- Butler, A. C., & Roediger, H. L. (2007). Testing improves long-term retention in a simulated classroom setting. *European Journal of Cognitive Psychology*, 19(4–5), 514–527.
- Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. *Memory & Cognition*, 36(3), 604–616.
- Butler, A. C., Karpicke, J. D., & Roediger, H. L. (2008). Correcting a metacognitive error: Feedback increases retention of low-confidence correct responses. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 34(4), 918–928.
- Butterfield, B., & Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 27(6), 1491–1494.
- Canning, E. A., & Harackiewicz, J. M. (2015). Teach it, don't preach it: The differential effects of directly-communicated and self-generated utility value information. *Motivation Science*, 1(1), 47–71.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Gollwitzer, P. M., & Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis of effects and processes. *Advances in Experimental Social Psychology*, 38, 69–119.
- Hulleman, C. S., & Harackiewicz, J. M. (2009). Promoting interest and performance in high school science classes. *Science*, 326(5958), 1410–1412.
- Kang, S. H. K., McDermott, K. B., & Roediger, H. L. (2007). Test format and corrective feedback modify the effect of testing on long-term retention. *European Journal of Cognitive Psychology*, 19(4–5), 528–558.
- Kornell, N., Hays, M. J., & Bjork, R. A. (2009). Unsuccessful retrieval attempts enhance subsequent learning. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 35(4), 989–998.
- Mayer, R. E. (2009). *Multimedia learning* (2nd ed.). Cambridge University Press.
- Metcalfe, J. (2017). Learning from errors. *Annual Review of Psychology*, 68, 465–489.
- Murre, J. M. J., & Dros, J. (2015). Replication and analysis of Ebbinghaus' forgetting curve. *PLOS ONE*, 10(7), e0120644.
- Rawson, K. A., & Dunlosky, J. (2011). Optimizing schedules of retrieval practice for durable and efficient learning. *Journal of Experimental Psychology: General*, 140(3), 283–302.
- Rawson, K. A., & Dunlosky, J. (2022). Successive relearning: An underexplored but potent technique for obtaining and maintaining knowledge. *Current Directions in Psychological Science*. https://doi.org/10.1177/09637214221100484
- Rohrer, D., Dedrick, R. F., & Burgess, K. (2014). The benefit of interleaved mathematics practice is not limited to superficially similar kinds of problems. *Psychonomic Bulletin & Review*, 21(5), 1323–1330.
- Rohrer, D., Dedrick, R. F., Hartwig, M. K., & Cheung, C.-N. (2020). A randomized controlled trial of interleaved mathematics practice. *Journal of Educational Psychology*, 112(1), 40–52.
- Rosenshine, B. (2012). Principles of instruction: Research-based strategies that all teachers should know. *American Educator*, 36(1), 12–19.
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review*, 32(1), 77–112.
- Sisk, V. F., Burgoyne, A. P., Sun, J., Butler, J. L., & Macnamara, B. N. (2018). To what extent and under which circumstances are growth mind-sets important to academic achievement? Two meta-analyses. *Psychological Science*, 29(4), 549–571.
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction*, 2(1), 59–89.
- Wilson, R. C., Shenhav, A., Straccia, M., & Cohen, J. D. (2019). The Eighty Five Percent Rule for optimal learning. *Nature Communications*, 10, 4646.
- Yeager, D. S., et al. (2019). A national experiment reveals where a growth mindset improves achievement. *Nature*, 573, 364–369.
