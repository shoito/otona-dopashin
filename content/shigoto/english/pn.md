# 意見・提案

- I think ~ / I'd go with ~ で言い切りすぎない
- 提案は Can I make a suggestion? / What if we ~?
- must は命令に聞こえるので I'd suggest ~ を使う

![提案の言い方は、強さで選ぶ](fig/pn.svg)

例題：まずは小さく試したらどうでしょう
→ What if we tried it on a small scale first?

## 私はA案のほうがいいと思います。 <!-- fi08h3 -->

- [x] I think option A is better.
- [ ] I think option A is more better.
  - better はすでに比較級なので more はつけません。
- [ ] I think A plan is better.
  - A案の語順の直訳です。英語では option A や plan A と言います。
- [ ] I prefer option A than B.
  - prefer と比べる相手は than ではなく to でつなぎます。

I'd go with ~ は「私なら~にする」。

## In my （　　）, we should cache the results. <!-- 1f6n7s -->

私の意見では、結果をキャッシュすべきです。

- [x] opinion
- [ ] idea
  - In my idea という形はありません。意見を言うなら In my opinion です。
- [ ] sense
  - In my sense とは言いません。opinion か view を使います。
- [ ] feeling
  - In my feeling は不自然です。My feeling is ~ の形なら使えます。

In my opinion は少し硬め。I think で十分なことも多い。

## 一つ提案してもいいですか？ <!-- 1frmahg -->

- [x] Can I make a suggestion?
- [ ] Can I do a suggestion?
  - suggestion と組むのは make です。do は合いません。
- [ ] Can I suggest you something?
  - suggest は人を直接目的語にとりません。suggest something to you です。
- [ ] Would you make a suggestion?
  - 相手に提案を頼む文になり、自分が提案したい意味になりません。

make a suggestion で「提案する」。

## 私だったら、まず小さく試します。 <!-- grg06j -->

- [x] If it were me, I'd start small.
- [ ] If it were me, I'll start small.
  - 仮定の If it were のあとは I'd で受けます。I'll では形が合いません。
- [ ] If it were me, I'd start smally.
  - start small の small は形容詞のまま使います。smally という語はありません。
- [ ] If it were me, I'd start from small.
  - 小さく始めるの直訳です。from は不要で start small と言います。

If it were me, I'd ~ は押しつけない提案。

## 強すぎる言い方を、提案の形に言い換えると？：「You must use Redis.」 <!-- yvcmc1 -->

- [x] Have you considered using Redis?
- [ ] Have you considered to use Redis?
  - consider のあとは ~ing です。to 不定詞はとりません。
- [ ] You had better use Redis.
  - had better は「しないと困るよ」という強い言い方で、提案になりません。
- [ ] Please use Redis by all means.
  - by all means は「どうぞどうぞ」の意味で、強くすすめる言い方ではありません。

must は命令に聞こえる。提案は What if / Have you considered。

## 別の見方をすると、これは技術的負債を減らすチャンスでもあります。 <!-- 9oi3sk -->

- [x] Looking at it another way, this is also a chance to reduce tech debt.
- [ ] Seeing from another way, this is also a chance to reduce tech debt.
  - 別の見方の直訳で不自然です。Looking at it another way と言います。
- [ ] On the contrary, this is also a chance to reduce tech debt.
  - On the contrary は前の内容を否定するときに使い、別の見方の意味ではありません。
- [ ] Looking at it another way, this is also a chance to increase tech debt.
  - increase は負債を増やす意味で、減らすとは逆です。

tech debt を pay down（返す）とも言う。

## 意見を言う。自然な英語はどれ？ <!-- 15e9e7v -->

- [x] I think it's better to use a queue.
- [ ] It is better using a queue, I think so.
  - 文末の I think so は不要。
- [ ] I think it's better that we will use a queue.
  - that 節に will を入れるのは不自然。
- [ ] In my opinion, using a queue is more better.

I think + 文 の素直な形。

I think so は相手の発言への返事。自分の意見の文末にはつけない。

## 聞こえた英語はどれ？ <!-- 18m1480 -->

音声：What if we just ran both versions in parallel for a week?
訳：1週間だけ、両方のバージョンを並行して動かしてみるのはどうでしょう？

- [x] What if we just ran both versions in parallel for a week?
- [ ] What if we just run both versions in parallel for a week?
  - 聞こえたのは過去形 ran で、控えめな提案の形です。run は聞き落としです。
- [ ] What if we just ruined both versions in parallel for a week?
  - ruined は「台無しにした」で、聞こえたのは ran（動かした）です。
- [ ] Why did we just run both versions in parallel for a week?
  - Why did は理由を聞く問いで、聞こえたのは提案の What if です。

What if we + 過去形 は控えめな提案。ran が run に聞こえやすい。

## 相手は何を優先したい？ そう考える理由は？ <!-- vkcxag -->

音声：I see where you're coming from, but honestly, I'd rather we fix the flaky tests first. Otherwise we're just building on sand.

- [x] 不安定なテストを先に直したい。そうしないと、もろい土台の上に積み上げることになるから
- [ ] 相手の案に賛成で、このまま新機能を作りたい。言いたいことがわかるから
  - I see where you're coming from は前置きで、本題は but のあとのテスト修正です。
- [ ] 不安定なテストは後回しにしたい。今は機能づくりを優先したいから
  - I'd rather we fix ~ first は「先に直したい」で、後回しではありません。
- [ ] 不安定なテストを削除したい。そうしないと、もろい土台の上に積み上げることになるから
  - fix は「直す」の意味で、テストを消す話ではありません。

I see where you're coming from は「言いたいことはわかる」。そのあとの but が本題。

## 全部書き直すのはリスクが高いので、まず一番問題のある部分から小さく始めることを提案する。 <!-- 12icort -->
相手（同僚）：Should we just rewrite the whole module from scratch?

- [x] That feels risky. What if we started with the worst part and went from there?
- [ ] That's a terrible idea. We should never rewrite anything.
  - 強く否定するだけで、小さく始める提案が入っていません。
- [ ] That feels risky. What if we started with the easiest part and went from there?
  - 始めるのは一番問題のある部分で、一番やさしい部分ではありません。
- [ ] That feels safe. What if we rewrote the whole thing at once?
  - 全部書き直すのはリスクが高いという意見と逆になっています。

go from there は「そこから様子を見て進める」。反対だけで終わらせない。
