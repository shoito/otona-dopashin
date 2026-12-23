# 障害報告

- 起きたこと → 影響 → 今の状態 → 対策 の順に話す
- root cause / roll back / affected / mitigate
- 人を責めない（blameless）言い方を選ぶ

![障害報告は4つの順番](fig/ic.svg)

例題：約5%のユーザーに影響がありました
→ About 5% of users were affected.

## 昨夜、障害が発生しました。 <!-- 1a04m57 -->

- [x] We had an outage last night.
- [ ] An outage was happened last night.
  - happen は自動詞なので受け身にできません。
- [ ] We had an outrage last night.
  - outrage は「激しい怒り」です。サービス停止は outage です。
- [ ] We had an outage yesterday night.
  - yesterday night とは言いません。昨夜は last night です。

outage は「サービス停止」。incident はより広い。

## The （　　） cause was a misconfigured load balancer. <!-- 1vtdjpj -->

根本原因は、ロードバランサーの設定ミスでした。

- [x] root
- [ ] base
  - base cause という言い方はありません。根本原因は root cause です。
- [ ] route
  - route は「経路」で、root と音が似ているだけの別の語です。
- [ ] origin
  - origin は名詞で、cause の前に置いて根本原因の意味にはなりません。

root cause は「根本原因」。

## 影響を受けたのは約5%のユーザーです。 <!-- bh970l -->

- [x] About 5% of users were affected.
- [ ] About 5% of users were effected.
  - effect は「生じさせる」の意味です。影響を受けたは affected です。
- [ ] About 5% of users affected.
  - were がないと、ユーザーが何かに影響を与えた意味になります。
- [ ] About 5% of users were influenced.
  - influence は考えや行動への影響に使い、障害の影響には合いません。

affected / impacted で「影響を受けた」。

## 現在は復旧しています。 <!-- mkazwk -->

- [x] It's been resolved now.
- [ ] It's been fixing now.
  - 現在完了進行形だとまだ直している途中の意味になり、形も不自然です。
- [ ] It's still down now.
  - still down は「まだ止まっている」で、復旧とは逆です。
- [ ] It's resolved yet.
  - yet は否定文や疑問文で使います。肯定文では now を使います。

restored / back to normal で「復旧」。

## We （　　） back the deployment to mitigate the issue. <!-- ux5qlh -->

デプロイを切り戻して、影響を抑えました。

- [x] rolled
- [ ] turned
  - turn back は「引き返す」の意味で、デプロイの切り戻しには使いません。
- [ ] cut
  - cut back は「減らす」の意味です。切り戻しは roll back です。
- [ ] went
  - go back は自動詞なので、目的語の the deployment をとれません。

roll back は「切り戻す」。mitigate は「影響を抑える」。

## 今まさに調査中だと伝える。自然な英語はどれ？ <!-- 96irga -->

- [x] We're still investigating the cause.
- [ ] We investigate the cause now.
  - 現在形だと「ふだん調べている」という習慣に聞こえる。
- [ ] We are investigating the cause now still.
  - still の位置が不自然。
- [ ] We have investigated the cause now.

進行中は現在進行形。

still は be動詞のあと、一般動詞の前。

## 再発防止策として、監視アラートを追加します。 <!-- rdv8x5 -->

- [x] To prevent this from happening again, we'll add monitoring alerts.
- [ ] To prevent this from happen again, we'll add monitoring alerts.
  - from のあとは動名詞です。happening にします。
- [ ] To avoid this from happening again, we'll add monitoring alerts.
  - avoid は from をとりません。prevent ~ from が再発防止の型です。
- [ ] For not happening again, we'll add monitoring alerts.
  - 直訳で文の形になっていません。To prevent this from happening again です。

prevent ~ from happening again は再発防止の型。

## 責任追及にならない言い方にすると？：「It's not my fault. The other team broke it.」 <!-- gum8c7 -->

- [x] Let's focus on what happened, not who.
- [ ] Let's focus on who did it, not what.
  - 誰がやったかに注目すると、責任追及になり逆です。
- [ ] The other team broke it, but let's move on.
  - 相手のチームを責める部分が残っていて、blameless になりません。
- [ ] I'm sorry, it was all my fault.
  - 自分を責めるのも責任追及です。起きたことと再発防止に注目します。

ポストモーテムは blameless（誰も責めない）が原則。

## 詳細はポストモーテムにまとめて、後で共有します。 <!-- 13dlmbp -->

- [x] I'll write up the details in a postmortem and share it later.
- [ ] I'll write up the details in a postmortem and share it lately.
  - lately は「最近」の意味です。後では later です。
- [ ] I'll summary the details in a postmortem and share it later.
  - summary は名詞です。動詞なら summarize を使います。
- [ ] I'll write up the details in an autopsy and share it later.
  - autopsy は人の検死のことで、障害の振り返り文書には使いません。

write up で「文書にまとめる」。

## 聞こえた英語はどれ？ <!-- sxofv3 -->

音声：We rolled back the deploy, and error rates are back to normal.
訳：デプロイを元に戻したので、エラー率は平常に戻っています。

- [x] We rolled back the deploy, and error rates are back to normal.
- [ ] We roll back the deploy, and error rates are back to normal.
  - 聞こえたのは過去形 rolled back で、-ed の音を聞き落としています。
- [ ] We rolled out the deploy, and error rates are back to normal.
  - rolled out は「展開した」で、聞こえたのは rolled back（元に戻した）です。
- [ ] We rolled back the deploy, and error rates are not back to normal.
  - 聞こえたのは are back to normal で、not は入っていません。

rolled back の -ed は弱く聞こえる。back to normal で「平常に戻った」。

## 何が起きていて、何をしないでほしいと言っている？ <!-- 1iaktrd -->

音声：Heads-up: checkout is failing for some users on Android. We're still looking into it, so hold off on any deploys for now.

- [x] Androidの一部ユーザーで決済が失敗している。調査中なので、今はデプロイを控えてほしい
- [ ] Androidの全ユーザーで決済が失敗している。調査中なので、今はデプロイを控えてほしい
  - some users は「一部のユーザー」の意味で、全員ではありません。
- [ ] Androidの一部ユーザーでログアウトが失敗している。調査中なので、今はデプロイを控えてほしい
  - checkout は「決済・購入手続き」で、ログアウトのことではありません。
- [ ] Androidの一部ユーザーで決済が失敗している。原因がわかったので、すぐにデプロイしてほしい
  - still looking into it は調査中の意味で、hold off on は「控える」です。

Heads-up は「先に知らせておくね」。hold off on ~ で「~を控える」。

## まだ根本原因はわかっていないが、直前の設定変更が怪しいので調べている、と返す。 <!-- 1766vbt -->
相手（上司）：Do we know what caused it yet?

- [x] Not yet, but we suspect the config change that went out right before. We're looking into it now.
- [ ] Yes, it was the config change that went out right before. We're looking into it now.
  - 根本原因はまだわかっていないので、断定するのは誤りです。
- [ ] Not yet, but we doubt the config change that went out right before. We're looking into it now.
  - doubt は「~ではないと思う」で、「怪しいと思う」は suspect です。
- [ ] Not yet, and we have no idea at all. We'll look into it next week.
  - 設定変更が怪しいことも、今調べていることも伝わりません。

わかっていないことと、疑っていることを分けて言う。suspect で「怪しいと思う」。
