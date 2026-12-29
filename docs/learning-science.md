# 学び方のしくみと根拠

おとなのドパシンは、忙しい大人が1日5分でも「学んだことが、必要なときに思い出せる」ようにするためのアプリです。このページでは、アプリのしくみ1つずつについて、どの研究にもとづいているか、どこまで確かで、どこからは確かでないかをまとめます。

> 効果がはっきり大きいのは **自分で思い出す** ことと **間をあける** ことの2つです。このアプリはこの2つを毎日の中心に置き、ほかは支えとして使っています。

## 1回の流れ

1. **復習**：忘れかけた問題から始める
2. **新しい単元**：図と3つの要点を読む → すぐ問題を解く
3. **残りの復習**：ちがうテーマをはさむ
4. **まちがえた問題**：ほかの問題をはさんで、もう一度
5. **まとめ**：今日学んだ要点と、まちがえた問題、次の復習の日

疲れている日は、かわりに「疲れている日は、軽めに」を選べます。前に学んだ問題を4問か1問だけ思い出すか、要点を見返しながら「なぞって」、終わりです。

## 使っている学習法

アプリの「学び方のしくみと根拠」に出しているカードです。中身は [scripts/method-cards.mjs](../scripts/method-cards.mjs) にあります。

<!-- cards -->
**記憶に残す**

<img src="img/methods/recall.svg" width="260" alt="想起練習（テスト効果）：読み返すより、自分で思い出すほうが残る。このアプリでは、すべてを「問題に答える」形で練習する。根拠：Dunlosky ら 2013">
<img src="img/methods/spaced.svg" width="260" alt="間隔反復（分散学習）：忘れかけたころにもう一度思い出す。このアプリでは、問題ごとに、忘れかける日を計算して出し直す。根拠：Cepeda ら 2006・Latimier ら 2021">
<img src="img/methods/relearn.svg" width="260" alt="成功するまで再学習（くり返しの習得）：正解できるまで解き直し、日を変えてくり返す。このアプリでは、まちがえた問題は少しあとでもう一度、次の日にも出す。根拠：Rawson と Dunlosky 2011, 2022">
<img src="img/methods/voice.svg" width="260" alt="声に出して思い出す（選択肢なしの練習）：頭の中で答えるより、声に出すほうが少し残りやすい。このアプリでは、覚えてきたら選択肢を消し、小さく声に出して答える。根拠：Yu ら 2025">

**まちがいを生かす**

<img src="img/methods/feedback.svg" width="260" alt="すぐに正す（即時フィードバック）：まちがいはその場で正しい答えに置きかえる。このアプリでは、正解でもまちがいでも、理由をその場で見せる。根拠：Butler と Roediger 2008">
<img src="img/methods/errex.svg" width="260" alt="まちがいから学ぶ（誤りの説明）：なぜちがうのかがわかると、同じまちがいをしにくい。このアプリでは、選んだ答えがどうちがうかを最初に見せる。根拠：Metcalfe 2017">
<img src="img/methods/unsure.svg" width="260" alt="自信のない正解（確かめ直し）：まぐれで当たった答えも、確かめ直すと残りやすい。このアプリでは、「勘だった」を押すと、次の日にもう一度出す。根拠：Butler ら 2008">

**わかるようにする**

<img src="img/methods/figure.svg" width="260" alt="言葉と図（マルチメディア学習）：説明と図をいっしょに見るとわかりやすい。このアプリでは、すべての単元に図をつけ、図を見て答える問題も出す。根拠：Mayer 2009">
<img src="img/methods/first.svg" width="260" alt="先に考える（事前テスト）：答えを見る前に考えると、まちがえても残りやすい。このアプリでは、例題は、考えてから答えを開く。根拠：Kornell ら 2009">

**続ける**

<img src="img/methods/use.svg" width="260" alt="何に使えるか（自分にとっての意味）：仕事や暮らしとのつながりに気づくと、やる気が続く。このアプリでは、章ごとの「どこで使う？」で使う場面を決めておく。根拠：Hulleman と Harackiewicz 2009">
<img src="img/methods/when.svg" width="260" alt="いつやるか決める（実行意図）：「いつ・どこで」を先に決めると実行しやすい。このアプリでは、「夕食のあと」のように決め、終わりの画面で確かめる。根拠：Gollwitzer と Sheeran 2006">
<img src="img/methods/rest.svg" width="260" alt="休んでもいい日（予備のある目標）：休んでよい日を少し用意した目標は続きやすい。このアプリでは、連続日数は、7日に1日までの休みなら途切れない。根拠：Sharif と Shu 2017">
<img src="img/methods/tired.svg" width="260" alt="疲れた日は軽く（新しいことは後日に）：寝不足のときは、新しいことが頭に入りにくい。このアプリでは、疲れた日は新しい単元を出さず、学んだことを少しだけなぞる。根拠：Newbury ら 2021">

<!-- /cards -->

## しくみと根拠の対応

| このアプリのしくみ | 学習法 | 根拠 | 確かさ |
|---|---|---|---|
| すべてが「問題に答える」形 | 思い出す練習（テスト効果） | Dunlosky ら（2013）が10の学習法を比べ、「練習テスト」と「分散学習」の2つだけを「有用性が高い」と評価。読み直しと比べたメタ分析（Rowland 2014、Adesope ら 2017）でも一貫して有利 | 高い |
| 忘れかけたころに出し直す | 間をあけて思い出す（分散学習） | Cepeda ら（2006）、Latimier ら（2021）。続けて思い出すより、間をあけたほうが大きく有利（g = 0.74） | 高い |
| 復習の日を、問題ごとの忘れやすさから決める | FSRS（公開されている計算方法） | Ye ら（2022）から発展し、公開データで改良が続いている。間隔を広げていくこと自体が記憶に有利とは言えない（Latimier ら 2021 で差なし、g = 0.03）。広げるのは、少ない回数で覚えておくため | 中くらい |
| まちがえた問題は、正解するまで出し直し、次の日にも出す | 成功するまでの再学習 | Rawson と Dunlosky（2011, 2022） | 高い |
| 覚えてきたら、選択肢なしで思い出す | 頭の中で思い出す練習 | 声や文字にするのと同じくらい効くという実験（Smith ら 2013）と、用語の定義では声や文字にするほうが効くという実験（Tauber ら 2018）がある。まとめた分析では、頭の中だけでも小さな効果があり（g = 0.23）、声や文字にするほうが少し強い（差は g = 0.17、Yu ら 2025） | 中くらい |
| はじめは4択 | 多肢選択の練習 | もっともらしい誤答があれば、誤答についても思い出す助けになる（Little ら 2012）。記述式とどちらが効くかは、メタ分析でも結果が分かれる（Rowland 2014 と Adesope ら 2017） | 中くらい |
| 答えたらすぐに理由を見せる。選んだ誤答がどうちがうかを先に出す | 訂正のフィードバック、誤りから学ぶ | Butler と Roediger（2008）、Metcalfe（2017） | 高い |
| 「勘だった」を押すと、次の日にもう一度 | 自信のない正解の確かめ直し | Butler ら（2008）。自信のない正解は、フィードバックがあると残りやすい | 中くらい |
| まちがい探し：説明の中の、まちがっている文を選ぶ | 誤解を示して正す文章（反駁文） | 誤解を示し、なぜちがうかを説明する文章は、ふつうの説明文より学びが大きい（g = 0.41、Schroeder と Kucera 2022）。ただし、これは読む場合の研究で、「文を選ぶ」形を直接確かめたものではない | 参考 |
| 単元の最初に、図と3つの要点 | 言葉と図の組み合わせ | Mayer（2009） | 高い |
| 例題は、考えてから答えを開く | 先に自分で答えを作ってみる | Kornell ら（2009） | 中くらい |
| 「どこで使う？」を選ぶか、自分の言葉で書く | 自分にとっての意味づけ | Hulleman と Harackiewicz（2009）、Canning と Harackiewicz（2015）。人に言われるより、自分で書くほうが効きやすい | 中くらい |
| 「いつやるか」を先に決める | 実行意図 | Gollwitzer と Sheeran（2006） | 高い |
| 連続日数は、7日に1日までの休みなら途切れない | 少しの予備がある目標 | Sharif と Shu（2017）。予備のない目標より好まれ、続きやすい | 中くらい |
| 疲れた日は、新しい単元を出さない | 新しいことは、頭が休まってから | 学ぶ前に眠らないでいると、覚える力が落ちる（g = 0.62、Newbury ら 2021 のメタ分析。都合のよい結果にかたよっている可能性あり）。ただし徹夜などの研究で、仕事のあとの疲れを直接調べたものではない | 参考 |
| 疲れた日も、4問か1問は思い出す | 思い出す練習を、量だけ減らす | 思い出す練習そのものの根拠は上のとおり。疲れた日に何問がちょうどよいかを確かめた研究はなく、続けやすさを考えて決めた数 | 参考 |
| なぞる：要点を見返してから、見ながら解く | 解説を見ながらの解き直し | 頭が疲れた状態のほうが、並びや音のパターンを無意識に覚えやすいという小さな実験がある（Borragán ら 2016、Smalle ら 2022）。ただし、用語や知識を覚える学習で確かめたものではない。残りやすさでは思い出す練習が上なので、選んだときだけ出す | 参考 |
| 疲れた日の終わりに、続きではなく休むことをすすめる | 学んだあとの静かな休み | 学んだあとに静かに休むと、別のことをするより残りやすい（51の研究で g = 0.34）。健康な若い人や中年では小さい（g = 0.20、Parra ら 2026） | 中くらい |

## くわしいしくみ

### 復習の間隔（FSRS-6）

問題ごとに2つの数を持ちます。

- **安定度**：思い出せる見込みが90%まで下がるのにかかる日数
- **難しさ**：1〜10

答えるたびに、この2つを更新します。計算式と係数は、公開されている FSRS-6 の既定値です（[src/app/fsrs.js](../src/app/fsrs.js)。公式の実装と同じ値になることを [tests/fsrs.test.mjs](../tests/fsrs.test.mjs) で確かめています）。

![復習しない場合と、9割に下がるたびに思い出した場合の、思い出せる見込みの変化](img/forgetting.svg)

ずっと思い出せた問題は、2日後 → 11日後 → 46日後 → 163日後のように間隔がのびます。忘れると、翌日に戻ります。

| 答え | 計算での扱い |
|---|---|
| 4択で正解、「思い出せた」 | 思い出せた（Good） |
| 「余裕だった」 | 余裕（Easy） |
| 「あやふや」 | あやふや（Hard） |
| 不正解、「わからない」「勘だった」「忘れていた」 | 出てこなかった（Again） |

- 間隔が変わるのは、その日はじめて解いたときだけです。同じ日に何度解いても変わりません。
- 目標の割合は、設定で 85%・90%・95% から選べます。
- FSRS には、利用者の記録に合わせて係数を調整する方法もありますが、使っていません。1人分の記録では少なく、記録をどこにも送らない方針だからです。そのため、見込みは「多くの人の平均」での値です。
- 記録の画面で、目標と実際に思い出せた割合を比べられます。

### 今日の分の選び方

- **問題の数**：3分は6問、5分は10問、10分は20問です。1問30秒の計算で、要点を読む時間と、まちがえた問題をもう一度解く時間も含みます（4択1問で読む文字は、問題・選択肢・解説を合わせて平均148文字）。もっと時間がかかっている人には、その分減らします。速くなっても増やしません。
- **新しい問題**：いつも2割は入れます。復習がたまっている日も同じです。1日10問で1年続けた場合を計算すると、復習が片づくまで新しい問題を止める方法より、1年後に思い出せる問題が約1.5倍になりました（[scripts/simulate.mjs](../scripts/simulate.mjs)。FSRS の平均的な忘れ方を仮定した計算で、実際の人で確かめたものではありません）。
- **復習が入りきらない日**：まだ思い出せる見込みの高いものを先にします。忘れきる前に間に合わせるほうが、覚えている問題の数が多くなるためです。前の日と同じ問題は2問までにします。平均的な忘れ方を仮定した計算では、前の日と同じ問題が約35%から20%に減り、思い出せる問題の数はほとんど変わりませんでした。
- **新しい単元**：学んでいるテーマのうち、新しい問題を出してからいちばん日がたっているものを選びます。テーマが2つ以上あれば、毎日替わります。1単元から一度に出すのは7問までで、残りは次の日にまわします。

### 疲れた日の分

疲れた日は量を減らし、休むことも学びのうちに入れます。しくみは上の表の研究と、このアプリの考え方から決めています。

疲れ具合に合わせて、3つから選びます。

| 選び方 | 出すもの |
|---|---|
| 4問だけ思い出す | 復習の時期が来たもののうち、まだ思い出せる見込みの高いもの。足りないときは、忘れかけているものを足す。前の日と同じ問題は、ほかに出せるものがあれば1問まで |
| 1問だけ思い出す | 同じ選び方で1問 |
| なぞる | 前に学んだ単元1つの要点と、その単元の問題を3問まで。要点を見ながら解ける |

- **出さないもの**：新しい単元と、長い説明を読む問題（まちがい探しなど）。
- **まちがえたとき**：その日はくり返さず、次の日からの復習に入れます。
- **途中で終わる**：1問でも答えれば、「ここで終わる」でその日の分が終わります。連続日数にも数えます。
- **なぞるときの復習の日**：要点を見た直後に正解しても、覚えているかはわかりません。そのため復習の日は変えず、「思い出せた割合」にも数えません。まちがえたときと「勘だった」ときだけ、次の日からの復習に入れます。
- **終わりの休み方**：3分ほどスマホを見ずに、目を閉じて休むことをすすめます。「3分」は続けやすさを考えて決めた長さです。研究では10分ほど休む実験がよく使われるので、3分で同じ効果があるとは言えません。
- **眺めるだけにはしない**：読み直すだけより思い出すほうが残るため（Rowland 2014）、どの選び方でも1問は答えます。
- **引きかえになること**：選んだ日は新しい単元が進まず、残りの復習は次の日からに回ります。毎日使うための形ではありません。

「がまんや集中で心のエネルギーを使い果たす」という説明（自我消耗）は、根拠にしていません。36の研究室で確かめた実験で、効果がほとんど見られなかったためです（d = 0.06、Vohs ら 2021）。

### テーマをまぜることについて

復習ではちがうテーマを交互に出しますが、これは**間をあけるため**です。まぜること自体の効果（インターリーブ）は、絵や数学では確かめられている一方、文章では差がはっきりせず、単語ではまとめたほうがよいという結果もあります（Brunmair と Richter 2019）。そのため、新しい単元の問題はまぜずに続けて出します。

### 「覚えた」の数え方

安定度が21日以上の問題を「覚えた」、90日以上を「しっかり覚えた」と数えます。画面の青の濃さは、この安定度を表しています。復習の時期が来た問題は、1段薄くなります。

## 使っていないもの

- **レベル・XP・ミッション・タイムアタック**：ゲームのしかけの効果は小さいか中くらいです（Sailer と Homner 2020）。点数や時間を競う形は、じっくり思い出す時間を減らすおそれがあるため、外しました。かわりに、覚えた数と記憶の濃さを見せます。
- **学習スタイル（視覚型・聴覚型など）**：型に合わせると伸びるという証拠はありません。
- **ダニング・クルーガー効果の「自信の山と谷」の曲線**、**70:20:10の法則**：もとの研究にない図や、裏づけの乏しい経験則です。

## 限界と注意

- ここに挙げた研究の多くは、学生や生徒が対象です。働いている大人に同じ大きさの効果があるとはかぎりません。
- このアプリそのものの効果を、比べる実験で確かめたわけではありません。
- 自分で「思い出せた」と判断する方法は、甘くなりがちです。あやしいときは「あやふや」を選ぶほうが、結果としてよく残ります。
- 教材の時事・制度・数字は2026年12月時点の内容です。投資・医療・法律・介護の問題は、しくみを理解するためのもので、個別の助言ではありません。

## 参考文献

- Adesope, O. O., Trevisan, D. A., & Sundararajan, N. (2017). Rethinking the use of tests: A meta-analysis of practice testing. *Review of Educational Research*, 87(3), 659–701. https://doi.org/10.3102/0034654316689306
- Borragán, G., Slama, H., Destrebecqz, A., & Peigneux, P. (2016). Cognitive fatigue facilitates procedural sequence learning. *Frontiers in Human Neuroscience*, 10, 86. https://doi.org/10.3389/fnhum.2016.00086
- Brunmair, M., & Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators. *Psychological Bulletin*, 145(11), 1029–1052. https://doi.org/10.1037/bul0000209
- Butler, A. C., Karpicke, J. D., & Roediger, H. L. (2008). Correcting a metacognitive error: Feedback increases retention of low-confidence correct responses. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 34(4), 918–928.
- Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. *Memory & Cognition*, 36(3), 604–616.
- Canning, E. A., & Harackiewicz, J. M. (2015). Teach it, don't preach it: The differential effects of directly-communicated and self-generated utility value information. *Motivation Science*, 1(1), 47–71.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Gollwitzer, P. M., & Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis of effects and processes. *Advances in Experimental Social Psychology*, 38, 69–119.
- Hulleman, C. S., & Harackiewicz, J. M. (2009). Promoting interest and performance in high school science classes. *Science*, 326(5958), 1410–1412.
- Kornell, N., Hays, M. J., & Bjork, R. A. (2009). Unsuccessful retrieval attempts enhance subsequent learning. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 35(4), 989–998.
- Latimier, A., Peyre, H., & Ramus, F. (2021). A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention. *Educational Psychology Review*. https://doi.org/10.1007/s10648-020-09572-8
- Little, J. L., Bjork, E. L., Bjork, R. A., & Angello, G. (2012). Multiple-choice tests exonerated, at least of some charges: Fostering test-induced learning and avoiding test-induced forgetting. *Psychological Science*, 23(11), 1337–1344. https://doi.org/10.1177/0956797612443370
- Mayer, R. E. (2009). *Multimedia learning* (2nd ed.). Cambridge University Press.
- Metcalfe, J. (2017). Learning from errors. *Annual Review of Psychology*, 68, 465–489.
- Newbury, C. R., Crowley, R., Rastle, K., & Tamminen, J. (2021). Sleep deprivation and memory: Meta-analytic reviews of studies on sleep deprivation before and after learning. *Psychological Bulletin*, 147(11), 1215–1240. https://doi.org/10.1037/bul0000348
- Parra, D., Zhang, Z., & Radvansky, G. (2026). Should we all just take 10? A meta-analysis of wakeful rest. *Psychonomic Bulletin & Review*, 33(1), 49. https://doi.org/10.3758/s13423-025-02778-3
- Rawson, K. A., & Dunlosky, J. (2011). Optimizing schedules of retrieval practice for durable and efficient learning. *Journal of Experimental Psychology: General*, 140(3), 283–302.
- Rawson, K. A., & Dunlosky, J. (2022). Successive relearning: An underexplored but potent technique for obtaining and maintaining knowledge. *Current Directions in Psychological Science*. https://doi.org/10.1177/09637214221100484
- Rowland, C. A. (2014). The effect of testing versus restudy on retention: A meta-analytic review of the testing effect. *Psychological Bulletin*, 140(6), 1432–1463. https://doi.org/10.1037/a0037559
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review*, 32(1), 77–112.
- Schroeder, N. L., & Kucera, A. C. (2022). Refutation text facilitates learning: A meta-analysis of between-subjects experiments. *Educational Psychology Review*, 34(2), 957–987. https://doi.org/10.1007/s10648-021-09656-z
- Sharif, M. A., & Shu, S. B. (2017). The benefits of emergency reserves: Greater preference and persistence for goals that have slack with a cost. *Journal of Marketing Research*, 54(3), 495–509.
- Smalle, E. H. M., Daikoku, T., Szmalec, A., Duyck, W., & Möttönen, R. (2022). Unlocking adults' implicit statistical learning by cognitive depletion. *PNAS*, 119(2), e2026011119. https://doi.org/10.1073/pnas.2026011119
- Smith, M. A., Roediger, H. L., & Karpicke, J. D. (2013). Covert retrieval practice benefits retention as much as overt retrieval practice. *Journal of Experimental Psychology: Learning, Memory, and Cognition*. [PDF](https://pcllab.github.io/downloads/2013/2013_Smith_Roediger_Karpicke_JEPLMC.pdf)
- Tauber, S. K., Witherby, A. E., Dunlosky, J., Rawson, K. A., Putnam, A. L., & Roediger, H. L. (2018). Does covert retrieval benefit learning of key-term definitions? *Journal of Applied Research in Memory and Cognition*, 7(1), 106–115.
- Vohs, K. D., Schmeichel, B. J., Lohmann, S., ほか (2021). A multisite preregistered paradigmatic test of the ego-depletion effect. *Psychological Science*, 32(10), 1566–1581.
- Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of the 28th ACM SIGKDD Conference on Knowledge Discovery and Data Mining*, 4381–4390. https://doi.org/10.1145/3534678.3539081
- Yu, Y., Zhao, W., Li, A., Shanks, D. R., Hu, X., Luo, L., & Yang, C. (2025). Is covert retrieval an effective learning strategy? Is it as effective as overt retrieval? Answers from a meta-analytic review. *Educational Psychology Review*, 37, 52. https://doi.org/10.1007/s10648-025-10024-4
- FSRS の計算方法：https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm
