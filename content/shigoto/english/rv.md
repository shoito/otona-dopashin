# 設計・コードレビュー

- 意図を聞く形で質問：Could you walk me through ~?
- trade-offs と edge cases は頻出の語
- 人ではなく提案を言う。nit / non-blocking で重さを伝える

![レビューの指摘は「重さ」をつけて](fig/rv.svg)

例題：このやり方のトレードオフは何ですか？
→ What are the trade-offs of this approach?

## この部分について質問があります。 <!-- ubgpcl -->

- [x] I have a question about this part.
- [ ] I have a question for this part.
  - question for はたずねる相手に使います。内容には about を使います。
- [ ] I'm questioning this part.
  - question を動詞にすると「疑っている」の意味になります。
- [ ] I have a problem about this part.
  - problem は問題点の指摘になり、質問があるという意味からずれます。

about のあとに対象を置く。

## What are the （　　）-offs of this approach? <!-- cms6j -->

このやり方のトレードオフは何ですか？

- [x] trade
- [ ] pay
  - pay-off は「見返り・成果」の意味で、得るものと失うものの比較ではありません。
- [ ] cut
  - cut-off は「区切り・締め切り」の意味です。
- [ ] take
  - take-off は「離陸」の意味で、設計の議論とは関係ありません。

trade-off は設計の議論で必須の語。

## なぜこの設計にしたのか、説明してもらえますか？ <!-- 1y21fy1 -->

- [x] Could you walk me through why you chose this design?
- [ ] Could you explain me why you chose this design?
  - explain は人を直接目的語にとりません。explain to me の形です。
- [ ] Could you walk me through why did you choose this design?
  - 文の中の疑問は平叙の語順にします。why you chose が正しいです。
- [ ] Could you teach me why you chose this design?
  - teach は知識や技能を教えるときの語です。理由の説明には合いません。

walk me through ~ は「順を追って説明して」。

## 理由をたずねる。自然な英語はどれ？ <!-- lzy02p -->

- [x] Could you explain the reason?
- [ ] Please teach me the reason.
  - teach は、知識ややり方を身につけさせるときの語です。理由を伝えてもらうだけなら tell / explain を使います。
- [ ] Tell me the reason, please.
  - please がついていても命令の形なので、命令口調に聞こえやすいです。
- [ ] Why do you think so? Answer me.

explain で「説明する」。

「教えて」は teach ではなく tell / explain。

## これはエッジケースに対応していますか？ <!-- 18tu89r -->

- [x] Does this handle edge cases?
- [ ] Does this correspond to edge cases?
  - 対応するの直訳です。correspond は「一致する」の意味で、処理する意味ではありません。
- [ ] Does this handle edgy cases?
  - edgy は「尖った・とがった感じの」の意味です。edge cases が正しいです。
- [ ] Does this deal edge cases?
  - deal は deal with の形で使います。with が抜けています。

handle / cover で「対応する」。

## 人を責めずに、改善の提案として言い換えると？：「This code is bad.」 <!-- 1t7wa9k -->

- [x] I think this part could be simplified.
- [ ] I think this code is a little bad.
  - a little をつけても評価のままで、改善の提案になっていません。
- [ ] Who wrote this part? It's not good.
  - 書いた人を問題にしていて、人を責める言い方になります。
- [ ] You must simplify this part.
  - must は命令に聞こえ、提案のやわらかさがありません。

評価ではなく提案で言う。I wonder if ~ はやわらかい。

## ブロッカーではないですが、命名を見直してもいいかもしれません。 <!-- lh579l -->

- [x] This is non-blocking, but we might want to revisit the naming.
- [ ] This is a blocker, but we might want to revisit the naming.
  - blocker は「止めるべき指摘」で、ブロッカーではないとは逆です。
- [ ] This is non-blocking, so we must revisit the naming.
  - must は強い義務で、軽い指摘のやわらかさと合いません。
- [ ] This is non-blocking, but we might want to look back the naming.
  - 見直すの直訳です。look back は振り返る意味で、目的語には at が要ります。

nit / non-blocking で指摘の重さを伝える。

## This change looks good （　　） me. <!-- 4xscug -->

この変更、良いと思います。

- [x] to
- [ ] at
  - look good at は使いません。good at は「得意」の意味です。
- [ ] on
  - look good on me は服などが「似合う」の意味になります。
- [ ] with
  - looks good with me という言い方はしません。LGTM は to です。

LGTM = Looks good to me.

## Let's not over-（　　） this for now. <!-- 1fngr1e -->

今は作り込みすぎないようにしましょう。

- [x] engineer
- [ ] make
  - 作り込むの直訳です。over-make という語はありません。
- [ ] create
  - over-create という言い方はしません。決まった語は over-engineer です。
- [ ] produce
  - over-produce は量を作りすぎる意味で、設計の作り込みではありません。

over-engineer は「必要以上に作り込む」。

## 指摘の重さと、全体の評価は？ <!-- 8zrxuz -->

音声：This is just a nit, but could you rename this variable? Other than that, it looks good to me.

- [x] 変数名を変えてほしいという小さな指摘だけ。ほかは問題なし
- [ ] 変数名を変えないとマージできない、重大な指摘。ほかは問題なし
  - just a nit は「細かい指摘」で、重大な問題ではありません。
- [ ] 変数名を変えてほしいという小さな指摘だけ。ほかにも直す点が多い
  - Other than that, it looks good は「それ以外は問題ない」という意味です。
- [ ] 変数の型を変えてほしいという小さな指摘だけ。ほかは問題なし
  - rename は「名前を変える」の意味で、型を変える話ではありません。

nit は「細かい指摘」。直したほうがよいけれど、全体への影響は小さい、という重さです。

## 聞こえた英語はどれ？ <!-- 1rrkygk -->

音声：Could you walk me through how this handles a timeout from the payment API?
訳：決済APIがタイムアウトしたとき、これがどう処理するのか、順を追って説明してもらえますか？

- [x] Could you walk me through how this handles a timeout from the payment API?
- [ ] Could you work me through how this handles a timeout from the payment API?
  - 聞こえたのは walk me through（順を追って説明して）で、work ではありません。
- [ ] Could you walk me through how this handled a timeout from the payment API?
  - 聞こえたのは現在形 handles で、過去形 handled ではありません。
- [ ] Could you walk me through how this handles a timeout from the payment app?
  - 聞こえたのは API で、app（アプリ）ではありません。

walk me through ~ は「順を追って説明して」。レビューで一番よく聞く頼み方。

## 相手のサービスが落ちてもリクエストを失わないため、と理由を返す。 <!-- 1wp1f6i -->
相手（レビュアー）：Why did you go with a queue here instead of calling the service directly?

- [x] So we don't lose requests if the other service goes down.
- [ ] So we don't lose requests if the other service goes up.
  - goes up は「上がる」の意味で、落ちるは goes down です。
- [ ] So we lose requests if the other service goes down.
  - don't がないと、リクエストを失うためという逆の理由になります。
- [ ] Because calling the service directly is slower.
  - 理由は障害のときにリクエストを失わないことで、速さの話ではありません。

理由は So (that) ~ や Mainly for ~ で短く先に言う。

## 了解したうえで、どのケースを想定しているか具体的に聞き返す。 <!-- 19wux3g -->
相手（レビュアー）：Could you add some tests for the edge cases before we merge?

- [x] Sure. Which edge cases did you have in mind?
- [ ] No. Which edge cases did you have in mind?
  - 了解したうえで聞き返す場面なので、No と断るのは合いません。
- [ ] Sure. Which edge cases did I have in mind?
  - I だと「私が想定していたのは」になり、相手に聞く形になりません。
- [ ] Sure. I'll add tests for all the cases.
  - 了解はしていますが、どのケースか具体的に聞き返していません。

have in mind で「想定している」。Good call. は「いい判断だね」で、相手の提案に乗るときに使えます。
