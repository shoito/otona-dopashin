"""画面の自動テスト（Playwright）。npm run build のあとに python3 tests/nav_e2e.py で動かす。
戻る／進む・出題の流れ・記録・入口ページ・オフラインを、実際のブラウザで確かめる。"""
import functools, http.server, json, os, threading
from playwright.sync_api import sync_playwright

DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=DIST))
threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{srv.server_port}/'
LLM = B + 'ai/llm.html'
fails = 0
def chk(name, cond, info=''):
    global fails
    print('✓' if cond else '✗', name, '' if cond else info); fails += not cond
scr = lambda pg: pg.evaluate("[...document.querySelectorAll('.scr.on')].map(s=>s.id)[0]")
hd = lambda pg: pg.evaluate('__dopa.HS.hd')
D = lambda pg, x: pg.evaluate('__dopa.D.' + x)
def clear(pg):
    for _ in range(6):
        if pg.is_visible('#mOk'): pg.click('#mOk')
        elif pg.is_visible('#lClose'): pg.click('#lClose')
        else: break
def ans(pg, ok=True):
    """いまの問題に答える（正解か不正解を選ぶ）。入力の問題は選択肢にしてから答える"""
    clear(pg)
    if pg.is_visible('[data-conf]'): pg.click('[data-conf=lo]')
    if pg.is_visible('[data-ih=mc]'): pg.click('[data-ih=mc]')
    if pg.is_visible('#kp') and not pg.is_visible('#ch'):
        pg.evaluate("v=>{document.querySelector('#ival').value=v}", pg.evaluate('__dopa.run.q.inp.val') if ok else '99999'); pg.click('#isub'); return
    k = pg.evaluate('__dopa.run.q.ok')
    pg.click(f'#ch button[data-i="{k if ok else (k + 1) % 4}"]')
def finish(pg, n=60):
    for _ in range(n):
        if pg.evaluate('__dopa.run.done'): return
        ans(pg); pg.click('#nx'); pg.wait_for_timeout(30)

with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def page(**kw):
        c = b.new_context(viewport={'width': 390, 'height': 844}, **kw); pg = c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e))); return c, pg

    print('— 戻る／進む'); c, pg = page(); pg.goto('about:blank'); pg.goto(LLM)
    chk('起動時はホーム・深さ0', scr(pg) == 'home' and hd(pg) == 0)
    pg.click('[data-w]'); pg.wait_for_timeout(100); chk('単元で深さ1', scr(pg) == 'world' and hd(pg) == 1)
    pg.go_back(); pg.wait_for_timeout(150); chk('戻る → ホーム', scr(pg) == 'home')
    pg.go_forward(); pg.wait_for_timeout(150); chk('進む → 単元', scr(pg) == 'world')
    pg.click('.skill button[data-sk]'); pg.wait_for_timeout(150); clear(pg); chk('練習で深さ2', scr(pg) == 'play' and hd(pg) == 2)
    pg.once('dialog', lambda d: d.dismiss()); pg.go_back(); pg.wait_for_timeout(200); chk('戻る → やめない', scr(pg) == 'play' and hd(pg) == 2)
    pg.once('dialog', lambda d: d.accept()); pg.go_back(); pg.wait_for_timeout(200); chk('戻る → やめる', scr(pg) == 'world')
    pg.click('#mSecret') if pg.is_visible('#mSecret') else (pg.click('#tHome'), pg.wait_for_timeout(150), pg.click('#mSecret'))
    pg.wait_for_timeout(100); pg.go_back(); pg.wait_for_timeout(150); chk('戻る → パネルが閉じる', scr(pg) == 'home' and not pg.is_visible('#lesson')); c.close()

    print('— 今日のクエスト'); c, pg = page(); pg.goto(LLM); pg.click('#daily')
    chk('はじめは 0/15', pg.inner_text('#cnt') == '0/15', pg.inner_text('#cnt'))
    ans(pg); pg.wait_for_timeout(900); chk('正解しても、自分で進むまで次へ行かない', pg.is_visible('#fb.okay') and pg.is_visible('#nx'))
    chk('正解の理由が読める', len(pg.inner_text('#fbE')) > 15, pg.inner_text('#fbE'))
    k = pg.evaluate('__dopa.run.card.k'); pg.click('#guess'); cd = D(pg, f'cards[{json.dumps(k)}]')
    chk('「勘で選んだ」は翌日にもう一度', cd['b'] == 1 and cd['due'] - cd['last'] == 1, cd)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(100); chk('Enter で次へ', not pg.is_visible('#fb'))
    clear(pg); pg.click('#dunno'); chk('「わからない」で答えと解説', '正解は' in pg.inner_text('#fbE') and '覚えましょう' in pg.inner_text('#fbH')); pg.click('#nx')
    hit = 0
    for _ in range(8):
        ans(pg, False); hit += pg.is_visible('#fbE .mine')
        if hit: chk('選んだ誤答の理由が先に出る', pg.evaluate("(()=>{const a=document.querySelector('#fbE .mine b').textContent;return a.includes(__dopa.run.pick||'')||a.length>6})()")); break
        pg.click('#nx')
    chk('誤答の理由が1回以上出た', hit > 0)
    n = D(pg, 'dq.n'); pg.click('#nx') if pg.is_visible('#nx') else None
    clear(pg); pg.click('#quit'); chk('途中でやめると残りの数を表示', f'あと {15 - n} 問' in pg.inner_text('#dSub'), pg.inner_text('#dSub'))
    pg.click('#daily'); chk('続きは残りの数だけ', pg.inner_text('#cnt') == f'0/{15 - n}', pg.inner_text('#cnt'))
    finish(pg); clear(pg); chk('終わると結果', scr(pg) == 'result'); pg.click('#home2'); clear(pg); chk('今日の分は完了', '完了' in pg.inner_text('#dTitle'))
    print('— 設定と記録'); pg.click('#mVoice'); pg.click('#autoTg'); pg.click('#snd2')
    pg.goto(B + 'ai/qa.html'); chk('音と進み方の設定は全テーマ共通', D(pg, 'auto') is True and D(pg, 'snd') is False)
    chk('連続日数は全テーマで数える', pg.inner_text('#stk') == '1', pg.inner_text('#stk'))
    pg.click('#daily'); ans(pg); pg.wait_for_timeout(1000); chk('「すぐ次へ」なら自動で進む', pg.evaluate('__dopa.run.answered') == 1 and not pg.evaluate('__dopa.run.lock'))
    pg.goto(LLM); pg.click('#mSt'); pg.click('#reset'); pg.click('#reset'); pg.wait_for_timeout(400)
    chk('リセット後もホームが開く', scr(pg) == 'home' and D(pg, 'total') == 0); pg.click('#daily'); ans(pg); chk('リセット後も解ける', D(pg, 'total') == 1); c.close()

    print('— 記録を合わせる（引っ越し）'); c1, a = page(); a.goto(LLM); a.click('#daily'); ans(a); ka = a.evaluate('__dopa.run.card.k'); a.click('#nx'); clear(a); a.click('#quit'); a.click('#mVoice'); a.click('#bOut'); a.wait_for_function("document.querySelector('#bCode').value.startsWith('OTONA2')"); code = a.input_value('#bCode'); c1.close()
    c, pg = page(); pg.goto(LLM); pg.click('#daily')
    while pg.evaluate('__dopa.run.card.k') == ka: ans(pg); pg.click('#nx'); clear(pg)
    kb = pg.evaluate('__dopa.run.card.k'); ans(pg); pg.click('#nx'); clear(pg); pg.click('#quit')
    pg.on('dialog', lambda d: d.accept())
    for i in range(2):
        pg.click('#mVoice'); pg.fill('#bCode', code); pg.click('#bLoad'); pg.wait_for_timeout(1300)
        cards = D(pg, 'cards'); chk(f'両方の端末の記録が残る（{i + 1}回目）', ka in cards and kb in cards, list(cards)); n1 = D(pg, 'total') if i == 0 else n1
    chk('2回読み込んでも増えない', D(pg, 'total') == n1); c.close()

    print('— キーボード'); c, pg = page(); pg.goto(LLM); pg.focus('#mSecret'); pg.keyboard.press('Enter'); pg.wait_for_timeout(100)
    chk('パネルは上から表示', pg.evaluate("document.querySelector('#lesson').scrollTop") == 0)
    for _ in range(12): pg.keyboard.press('Tab')
    chk('Tab はパネルの中を回る', pg.evaluate("!!document.activeElement.closest('#lesson')"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100); chk('Esc で閉じて、元のボタンへ戻る', not pg.is_visible('#lesson') and pg.evaluate('document.activeElement.id') == 'mSecret', pg.evaluate('document.activeElement.id')); c.close()

    print('— 2つのタブ'); c, pg = page(); pg.goto(LLM); p2 = c.new_page(); p2.goto(LLM); p2.click('#daily'); ans(p2); pg.wait_for_timeout(500); chk('別のタブの記録に追いつく', D(pg, 'total') == 1); c.close()

    print('— 使われなくなったカード'); c, pg = page(); pg.goto(LLM); pg.click('#daily'); ans(pg); key = pg.evaluate("Object.keys(localStorage).find(k=>k.startsWith('otona-')&&k!=='otona-prefs')")
    pg.evaluate("k=>{const d=JSON.parse(localStorage[k]);d.cards['old#1']={b:1,due:1,r:1,l:0};localStorage[k]=JSON.stringify(d)}", key); pg.goto(LLM); pg.goto(B)
    chk('入口の復習の数に入れない', pg.locator('.st.due').count() == 0); c.close()

    print('— 入口ページ'); c, pg = page(); pg.goto(B)
    chk('はじめての人は分野を選べる', pg.locator('.picks button').count() == 6); pg.click('.picks button:nth-child(4)')
    chk('選んだ分野に変わる', '地政学' in pg.inner_text('#relay'), pg.inner_text('#relay'))
    pg.fill('#find', '睡眠'); chk('テーマを探せる', pg.locator('.room').count() >= 1 and '健康と睡眠' in pg.inner_text('#rooms')); pg.fill('#find', '')
    pg.click('#rgo')
    for i in range(3):
        pg.wait_for_function('globalThis.__dopa&&__dopa.run'); chk(f'リレー{i + 1}つ目は5問', pg.inner_text('#cnt') == '0/5', pg.inner_text('#cnt')); finish(pg); clear(pg); u = pg.url; pg.click('#again'); pg.wait_for_url(lambda x: x != u)
    chk('終わると入口に「もう5分」', pg.is_visible('#rmore')); chk('全テーマの記録が出る', pg.is_visible('#sum')); chk('取り組み中が一番上', pg.inner_text('.grp >> nth=0') == '取り組み中'); c.close()

    print('— オフライン'); c, pg = page(); pg.goto(B); pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pg.wait_for_timeout(1500)
    href = pg.get_attribute('#rgo', 'href'); c.set_offline(True); pg.reload(); chk('入口がオフラインで開く', pg.is_visible('#rgo'))
    pg.goto(B + href); chk('今日の5分のテーマもオフラインで開く', pg.evaluate('!!globalThis.__dopa')); c.close()
    chk('ページのエラーなし', not errs, errs); b.close()
print('ALL OK' if not fails else f'{fails} FAILED'); raise SystemExit(bool(fails))
