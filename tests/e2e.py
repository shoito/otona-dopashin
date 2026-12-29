"""実際のブラウザーで動かして確かめる。使い方：npm run build のあとに python3 tests/e2e.py（Playwright が必要）"""
import datetime, json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('PORT', 8791)); URL = f'http://localhost:{PORT}/'
AXE = os.environ.get('AXE')  # axe-core の axe.min.js の場所を渡すと、読み上げなどの点検もする
fails, errs = [], []
def ok(name, cond, note=''):
    print(('✓ ' if cond else '✗ ') + name + ('' if cond else f'　{note}'))
    if not cond: fails.append(name)

# 画面に出ている問題の、正しい選択肢の番号
RIGHT = """async()=>{const C=await import('/app/content.js'),{state}=await import('/app/store.js');const s=state.cur.steps[state.cur.i],k=C.card(s.c),o=[...document.querySelectorAll('.opt-t')].map(x=>x.textContent.replace(/[\u200b\u2060]/g,""));
 if(k.m){const v=k.v.find(v=>v.s.length===o.length&&v.s.every((t,i)=>t===o[i]));return v.x[0]}return o.indexOf(k.a)}"""
STATE = "async()=>{const {state}=await import('/app/store.js');return JSON.parse(JSON.stringify(state))}"
def state(pg): return pg.evaluate(STATE)
def text(pg, q): return pg.inner_text(q).replace('\u200b', '').replace('\u2060', '')
def at(pg, h): pg.goto(URL + '#' + h) if URL not in pg.url else pg.evaluate("h=>{location.hash=h}", h); pg.wait_for_timeout(120)
def play(pg, wrong=(), upto=999):
    """セッションを最後まで（または upto 問まで）進める。wrong 番目の問題はわざとまちがえる"""
    n = 0; seen = []
    while n < upto:
        pg.wait_for_selector('.play')
        if pg.query_selector('.play.end'): break
        if pg.query_selector('.play ol.points'): seen.append('lesson'); pg.click('[data-act=next]'); continue
        again = text(pg, '.prog-n') == 'もう一度'
        if pg.query_selector('[data-act=reveal]'):
            seen.append('recall'); pg.click('[data-act=reveal]'); pg.click('[data-g="1"]' if n in wrong and not again else '[data-g="3"]')
        else:
            i = pg.evaluate(RIGHT); m = pg.locator('.opt').count(); seen.append('find' if pg.query_selector('.opts.find') else 'choice')
            pg.locator('.opt').nth((i + 1) % m if n in wrong and not again else i).click(); pg.click('[data-act=next]')
        if not again: n += 1
    return n, seen

def new(b, now=None, **k):
    c = b.new_context(viewport={'width': 390, 'height': 844}, locale='ja-JP', timezone_id='Asia/Tokyo', **k); pg = c.new_page()
    if now: pg.clock.install(time=now)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_INTERNET' not in m.text and 'Failed to load resource' not in m.text else None)
    return c, pg
def audit(pg, name):
    if not AXE: return
    pg.wait_for_timeout(500); pg.evaluate(open(AXE).read())
    v = pg.evaluate("async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']})).violations.map(v=>v.id+' '+v.nodes.length+' '+v.nodes[0].target+' '+(v.nodes[0].any[0]?.message||''))")
    ok(f'読み上げなどの点検：{name}', not v, v)

def first_run(b):
    print('\n— はじめて使う'); d0 = datetime.datetime(2026, 12, 24, 9, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9))); c, pg = new(b, d0, service_workers='block')
    pg.goto(URL); pg.wait_for_selector('.intro'); ok('説明とテーマの一覧が出る', pg.locator('.pick input').count() == 32); audit(pg, 'テーマを選ぶ')
    ok('選ぶまで、始めるボタンは出ない', not pg.is_visible('.pick-foot'))
    for t in ['LLM', '英語']: pg.locator('.pick label', has_text=t).first.click()
    ok('選んだ数が出る', text(pg, '.pick-foot .btn') == '2つのテーマではじめる'); pg.click('.pick-foot .btn'); pg.wait_for_selector('.play .points')
    ok('最初は要点から', pg.locator('.play .points li').count() == 3 and pg.locator('.play .fig svg').count() == 1); audit(pg, '要点'); pg.click('[data-act=next]')
    # 途中でやめて、続きから
    pg.wait_for_selector('.opt'); audit(pg, '問題'); play(pg, upto=2); before = state(pg)['cur']['i']; pg.click('[aria-label="中断する"]'); pg.wait_for_selector('.hero')
    ok('途中でやめると「続きから」が出る', text(pg, '.hero h1') == '続きから' and 'あと' in text(pg, '.hero p')); pg.click('[data-act=resume]'); pg.wait_for_selector('.play'); ok('同じところから続く', state(pg)['cur']['i'] == before)
    # まちがえる → もう一度出る
    i = pg.evaluate(RIGHT); cid = state(pg)['cur']['steps'][before]['c']; pg.locator('.opt').nth((i + 1) % pg.locator('.opt').count()).click(); s = state(pg)
    ok('まちがえると、正解と自分の答えだけが残る', pg.locator('.opts li:visible').count() <= 3 and 'ちがいます' in text(pg, '.fb-v')); audit(pg, '答えたあと')
    ok('まちがえた問題は、あとでもう一度入る', [x for x in s['cur']['steps'][before + 1:] if x.get('c') == cid and x['k'] == 'again'] != [] and s['cards'][cid][3] - s['cards'][cid][2] == 1)
    pg.click('[data-act=slip]'); s = state(pg); ok('「押しまちがえた」で、正解として数え直す', all(x.get('c') != cid for x in s['cur']['steps'][before + 1:]) and s['cards'][cid][3] - s['cards'][cid][2] == 2 and s['cur']['res'][-1][1] == 1)
    pg.click('[data-act=slip]'); s2 = state(pg); ok('もう一度押すと、元に戻る', s2['cards'][cid][3] - s2['cards'][cid][2] == 1); pg.click('[data-act=next]')
    pg.wait_for_selector('.opts:not(.done)'); i = pg.evaluate(RIGHT); pg.locator('.opt').nth(i).click(); cid = state(pg)['cur']['steps'][before + 1]['c']
    pg.click('[data-act=guess]'); s = state(pg); ok('「勘だった」で、明日また出る', s['cards'][cid][3] - s['cards'][cid][2] == 1); pg.click('[data-act=easy]'); s = state(pg); ok('「余裕だった」で、間隔が長くなる', s['cards'][cid][3] - s['cards'][cid][2] >= 7)
    dev = s['dev']; day = s['cards'][cid][2]; ok('押しなおしても、数は1問のまま', s['log'][dev][str(day)][0] == len(s['cards']))
    pg.click('[data-act=save]'); ok('保存できる', cid in state(pg)['saved']); pg.click('[data-act=next]'); play(pg); s = state(pg)
    ok('最後にまとめが出る', text(pg, '.end-t') == '今日の5分、終わり' and '問に正解' in text(pg, '.end-s')); ok('学んだ単元と、まちがえた問題が出る', '今日学んだ単元' in text(pg, '.end') and 'まちがえた問題' in text(pg, '.end')); audit(pg, '終わり')
    pg.locator('[data-act=when]').nth(4).click(); ok('いつやるかを決められる', state(pg)['set']['when'] == '寝る前に'); pg.click('.end .btn.primary'); pg.wait_for_selector('.hero')
    ok('今日の分が終わったとわかる', text(pg, '.hero h1') == '今日の分、終わり' and s['done'] == day); audit(pg, '今日'); ok('解いた数が残る', state(pg)['log'][dev][str(day)][0] == 10)
    # 次の日から2週間、毎日つづける
    modes = set()
    for i in range(1, 15):
        pg.clock.set_fixed_time(d0 + datetime.timedelta(days=i)); pg.goto('about:blank'); pg.goto(URL); pg.wait_for_selector('.hero'); 
        if i == 1: ok('次の日は、復習と新しい単元が出る', '復習' in text(pg, '.hero p') and '新しい単元' in text(pg, '.hero p'), text(pg, '.hero p'))
        pg.click('[data-act=start]'); n, seen = play(pg, wrong=(3,)); modes |= set(seen)
    s = state(pg); ok('2週間で、選択肢なしの「思い出す」が出てくる', 'recall' in modes, modes); at(pg, 'today'); ok('15日連続になる', '15' in text(pg, '.week p')); ok('記録と画面の数が合う', len(s['cards']) == sum(r[5] for l in s['log'].values() for r in l.values()))
    at(pg, 'records'); ok('記録の画面が出る', pg.locator('.cal-g i').count() == 84 and pg.locator('.bar').count() == 14 and pg.locator('.map a').count() == 32); audit(pg, '記録'); c.close()

def screens(b):
    print('\n— 画面と操作'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); pg.click('[data-act=quick]'); pg.wait_for_selector('.play'); s = state(pg)
    ok('「迷ったら」で3テーマが始まる', sorted(s['themes']) == ['health', 'llm', 'money'] and all(v[0] == 2 for v in s['themes'].values())); play(pg, upto=3); pg.click('[aria-label="中断する"]')
    at(pg, 'themes'); ok('テーマが32個並ぶ', pg.locator('.rows a').count() == 32); audit(pg, 'テーマの一覧'); pg.locator('.row', has_text='近現代史').click(); pg.wait_for_selector('.terms'); ok('テーマのページが開く', text(pg, 'h1') == '近現代史')
    pg.click('[data-act=follow]'); ok('「学ぶ」にできる', state(pg)['themes']['history'][0] == 2); pg.locator('[data-act=mode]', has_text='休む').click(); ok('「休む」にできる', state(pg)['themes']['history'][0] == 0); audit(pg, 'テーマのページ')
    pg.locator('.use summary').first.click(); pg.locator('.use .chip').first.click(); pg.wait_for_timeout(50); ok('どこで使うかを選べて、開いたまま', pg.locator('.use[open] .chip[aria-pressed=true]').count() == 1); pg.fill('.use[open] input', '子どもと話すとき'); pg.press('.use[open] input', 'Enter'); ok('自分の言葉でも書ける', '子どもと話すとき' in text(pg, '.use >> nth=0'))
    pg.locator('.row.unit').nth(1).click(); pg.wait_for_selector('.unit-body'); ok('単元のページが開く', pg.locator('.unit-body .points li').count() == 3 and pg.locator('.qa details').count() >= 5); audit(pg, '単元のページ')
    pg.locator('.qa summary').first.click(); ok('問題を開くと、答えが見える', pg.locator('.qa details[open] .qa-a').is_visible()); pg.locator('.term').first.click(); ok('用語を押すと、説明が出る', pg.locator('#sheet[open] h2').is_visible()); audit(pg, '用語の説明'); pg.keyboard.press('Escape'); ok('Escで閉じる', not pg.locator('#sheet[open]').count())
    u = pg.url; pg.locator('.back').click(); pg.wait_for_timeout(200); ok('上の画面へ戻る', text(pg, 'h1') == '近現代史'); pg.evaluate('window.scrollTo(0,700)'); pg.wait_for_timeout(150); pg.evaluate("[...document.querySelectorAll('.row.unit')].find(a=>a.getBoundingClientRect().top>200).click()"); pg.wait_for_timeout(200); y = pg.evaluate('scrollY'); pg.go_back(); pg.wait_for_timeout(250); ok('次の画面は上から始まり、ブラウザーの「戻る」で、見ていた位置に戻る', y == 0 and abs(pg.evaluate('scrollY') - 700) < 5, (y, pg.evaluate('scrollY'))); pg.goto(u); pg.wait_for_selector('.unit-body')
    pg.click('[data-act=practice]'); pg.wait_for_selector('.play'); play(pg, wrong=(1,)); ok('単元の練習が終わる', '練習' in text(pg, '.end-t')); pg.click('.end .btn.primary'); pg.wait_for_selector('.unit-body'); ok('終わると、単元のページに戻る', pg.url == u); ok('休むテーマのまま、記録は残る', state(pg)['themes']['history'][0] == 0)
    at(pg, 'theme-llm'); pg.wait_for_selector('.terms'); pg.locator('[data-act=test]').first.click(); pg.wait_for_selector('.play'); n, seen = play(pg, wrong=(0,)); ok('まとめテストは10問で、くり返さない', n == 10 and '合格' in text(pg, '.end-t'), (n, text(pg, '.end-t'))); ok('最高点が残る', state(pg)['tests']['llm/base'][0] == 9)
    at(pg, 'search'); pg.fill('#q', 'ﾄｰｸﾝ'); pg.wait_for_function("document.querySelectorAll('.hits dt mark').length>0 && !document.querySelector('#found').innerText.replaceAll('\u200b','').includes('まだ読みこんでいます')"); ok('半角カナでも見つかる', 'トークン' in text(pg, '.hits dt >> nth=0')); audit(pg, '調べる'); pg.locator('.rows .row').first.click(); pg.wait_for_timeout(200); pg.go_back(); pg.wait_for_timeout(300); ok('戻っても、調べた言葉が残る', pg.input_value('#q') == 'ﾄｰｸﾝ')
    pg.fill('#q', '<img src=x onerror=alert(1)>'); pg.wait_for_timeout(200); ok('入力した記号で画面がこわれない', '見つかりませんでした' in text(pg, '#found') and pg.locator('#found img').count() == 0)
    # 設定
    at(pg, 'settings'); audit(pg, '設定'); pg.locator('[data-k=look][data-v=dark]').click(); ok('暗い画面にできる', pg.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(0, 0, 0)'); audit(pg, '設定（暗い画面）'); pg.locator('[data-k=size][data-v="2"]').click(); ok('文字を大きくできる', pg.evaluate("getComputedStyle(document.documentElement).fontSize") == '20px'); ok('大きな文字でも、横にはみ出さない', pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    pg.reload(); pg.wait_for_selector('.sets'); ok('見た目の設定が残る', pg.evaluate("document.documentElement.dataset.look+document.documentElement.dataset.size") == 'dark2'); pg.locator('[data-k=min][data-v="3"]').click(); ok('1回の長さを変えられる', state(pg)['set']['min'] == 3); pg.locator('.switch').first.click(); ok('選択肢なしの出題を止められる', state(pg)['set']['recall'] == 0)
    s = state(pg); code = pg.evaluate("async()=>{const {encode}=await import('/app/backup.js'),{state}=await import('/app/store.js');return encode(state)}"); pg.click('[data-act=reset]'); audit(pg, '確かめる画面'); pg.locator('[data-do=reset]').click(); pg.wait_for_selector('.intro'); ok('すべて消すと、はじめの画面に戻る', state(pg)['cards'] == {} and state(pg)['set']['look'] == 'dark')
    pg.locator('.quick .link').click(); pg.click('[data-act=in]'); pg.fill('#in-code', 'まちがったコード'); pg.click('[data-do=code]'); pg.wait_for_timeout(150); ok('読めないコードは、理由を伝える', '読みこめませんでした' in text(pg, '.err')); pg.fill('#in-code', code); pg.click('[data-do=code]'); pg.wait_for_timeout(400); r = state(pg); ok('コードから記録が戻る', r['cards'] == s['cards'] and r['themes'] == s['themes'] and r['tests'] == s['tests'] and r['saved'] == s['saved'])
    pg.set_input_files('#in-file', []) if pg.query_selector('#sheet[open]') else None; at(pg, 'about'); audit(pg, '学び方の根拠'); ok('学び方の説明に図とカードがある', pg.locator('.curve').count() == 1 and pg.locator('.mcard').count() == 13); pg.click('[data-act=deck][data-d="1"]'); pg.wait_for_timeout(600); ok('カードをめくれる', pg.evaluate("document.querySelector('.deck').scrollLeft") > 200); at(pg, 'theme-nothing'); pg.wait_for_timeout(200); ok('ない住所を開いても、テーマの一覧が出る', text(pg, 'h1') == 'テーマ'); at(pg, 'play'); pg.wait_for_timeout(250); ok('出題中でないときに出題の住所を開くと、今日の画面', pg.locator('.hero').count() == 1); c.close()

# 覚えてきた問題（n 問）と、聞き取りの問題1つで始める
SETUP = """async n=>{const C=await import('/app/content.js'),S=await import('/app/session.js'),{state,save}=await import('/app/store.js'),{dayOf}=await import('/app/state.js');await C.loadTheme('llm');await C.loadTheme('english');const D=dayOf();
 const L=C.theme('llm').cards.filter(i=>C.card(i).r&&!C.card(i).m).slice(0,n),E=C.theme('english').cards.find(i=>C.card(i).say);L.forEach(i=>{state.cards[i]=[12,5,D-12,D,3,0]});state.themes.llm=[2,1];S.begin('cards',[...L.map(c=>({t:'q',c,k:'review'})),{t:'q',c:E,k:'new'}]);save();return L}"""
def extras(b):
    print('\n— 思い出す形式と、聞き取り'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); ids = pg.evaluate(SETUP, 2); pg.wait_for_selector('[data-act=reveal]')
    ok('覚えてきた問題は、選択肢なしで出る', pg.locator('.opt').count() == 0 and '言い切ってから' in text(pg, '.think')); audit(pg, '思い出す'); before = state(pg); pg.click('[data-act=reveal]'); ok('答えと、3つの選び方と、次の日が出る', pg.locator('.grades .btn').count() == 3 and '明日' in text(pg, '.grades') and pg.locator('.ans').is_visible()); audit(pg, '答えを見たあと')
    pg.click('[data-g="1"]'); s = state(pg); ok('「忘れていた」で、あとでもう一度入る', s['cards'][ids[0]][5] == 1 and any(x.get('c') == ids[0] and x['k'] == 'again' for x in s['cur']['steps'][1:])); pg.click('[data-act=undo]'); s = state(pg); ok('押しまちがいを取り消せる', s['cards'] == before['cards'] and s['cur']['i'] == 0 and len(s['cur']['steps']) == 3 and s['cur']['res'] == [])
    pg.click('[data-act=choices]'); ok('選択肢を出せる', pg.locator('.opt').count() == 4); i = pg.evaluate(RIGHT); pg.locator('.opt').nth(i).click(); pg.click('[data-act=next]'); pg.wait_for_selector('[data-act=reveal]'); pg.keyboard.press('Space'); pg.keyboard.press('3'); pg.wait_for_selector('.hear'); s = state(pg); ok('キーボードでも、思い出して答えられる', s['cards'][ids[1]][0] > 12)
    ok('聞き取りの問題が出る', pg.locator('[data-act=say]').is_visible()); pg.click('[data-act=mute]'); ok('「いまは聞けない」で、文字の問題になる', pg.locator('.hear').count() == 0 and '音声のかわりに' in text(pg, '.q-ctx')); audit(pg, '聞けないとき'); play(pg); ok('最後まで進む', pg.locator('.end-t').is_visible()); pg.click('.end .btn.primary')
    at(pg, 'theme-english'); pg.wait_for_selector('.terms'); ok('練習したテーマは「復習だけ」になる', state(pg)['themes']['english'][0] == 1); pg.click('[data-act=solo]'); pg.wait_for_selector('.play'); ok('1つのテーマだけで始められる', all((x.get('c') or x['u']).startswith('english/') for x in state(pg)['cur']['steps'])); c.close()

def leave_after_answer(b):
    print('\n— 答えたあと「次へ」を押さずに離れる'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); pg.click('[data-act=quick]'); pg.wait_for_selector('.points'); pg.click('[data-act=next]'); pg.wait_for_selector('.opt')
    qs = [x['c'] for x in state(pg)['cur']['steps'] if x['t'] == 'q']; n = len(qs); pg.locator('.opt').nth(pg.evaluate(RIGHT)).click(); pg.wait_for_selector('.fb-v'); pg.reload(); pg.wait_for_selector('.opts:not(.done)'); s = state(pg)
    ok('開きなおすと、次の問題から続く', s['cur']['steps'][s['cur']['i']]['c'] == qs[1] and len(s['cur']['res']) == 1 and text(pg, '.prog-n') == f'2/{n}')
    i = pg.evaluate(RIGHT); pg.locator('.opt').nth((i + 1) % 4).click(); pg.click('[aria-label="中断する"]'); pg.wait_for_selector('.hero'); s = state(pg); ok('中断しても、残りの数が合う', f'あと{n - 1}問' in text(pg, '.hero p') and sum(x['c'] == qs[1] and x['k'] == 'again' for x in s['cur']['steps'] if x['t'] == 'q') == 1)
    pg.click('[data-act=resume]'); pg.wait_for_selector('.opts:not(.done)'); play(pg, upto=n - 3); pg.wait_for_selector('.play'); s = state(pg); ok('同じ問題を二重に数えない', len(s['cur']['res']) == len({r[0] for r in s['cur']['res']}))
    while True:
        s = state(pg)['cur']
        if s['i'] == len(s['steps']) - 1: break
        pg.locator('.opt').nth(pg.evaluate(RIGHT)).click(); pg.click('[data-act=next]')
    pg.locator('.opt').nth(pg.evaluate(RIGHT)).click(); pg.click('[aria-label="中断する"]'); pg.wait_for_selector('.hero'); ok('最後の問題のあとで離れても、まとめが見られる', 'まとめ' in text(pg, '.hero p')); pg.click('[data-act=resume]'); pg.wait_for_selector('.end-t'); s = state(pg)
    ok('最後まで数が合う', f'{n}問中{n - 1}問に正解' in text(pg, '.end-s') and sum(d[0] for log in s['log'].values() for d in log.values()) == n and s['done'] > 0); c.close()

SIZE = """async a=>{const S=await import('/app/session.js'),{state}=await import('/app/store.js'),{dayOf}=await import('/app/state.js'),D=dayOf();state.log={};if(a.old)state.log.v1={[D-3]:[90,70,0,0,0,0]};if(a.sec)state.log[state.dev]={[D-1]:[40,30,0,0,40*a.sec,0]};return [3,5,10].map(S.sizeOf)}"""
def length(b):
    print('\n— 1回の長さ'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); size = lambda **a: pg.evaluate(SIZE, a)
    ok('3分は6問、5分は10問、10分は20問', size() == [6, 10, 20]); ok('速くなっても増えない', size(sec=12) == [6, 10, 20]); ok('時間がかかる人には減らす', size(sec=45) == [5, 7, 13]); ok('時間のない記録を引き継いでも変わらない', size(old=1) == [6, 10, 20] and size(old=1, sec=45) == [5, 7, 13])
    size(); pg.click('[data-act=quick]'); pg.wait_for_selector('.play'); ok('はじめての日も10問', sum(x['t'] == 'q' for x in state(pg)['cur']['steps']) == 10); c.close()

def tired(b):
    print('\n— 疲れた日'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); pg.click('[data-act=quick]'); pg.wait_for_selector('.points'); pg.click('[aria-label="中断する"]'); pg.wait_for_selector('.hero')
    ok('学んだ問題がないうちは、疲れた日の分を出さない', pg.locator('[data-act=tired]').count() == 0)
    seed = """async()=>{const C=await import('/app/content.js'),{state,save}=await import('/app/store.js'),{dayOf}=await import('/app/state.js'),D=dayOf();state.cur=null;state.done=0;state.log={};state.cards={};const all=C.theme('llm').cards,long=all.filter(C.book.long).slice(0,2);[...long,...all.filter(i=>!C.book.long(i)).slice(0,8)].forEach(i=>{state.cards[i]=[3,5,D-3,D,1,0]});save();window.dispatchEvent(new CustomEvent('otona:redraw'));return long}"""
    long = pg.evaluate(seed); pg.wait_for_selector('[data-act=tired]'); audit(pg, '今日（疲れた日の入口）'); pg.click('[data-act=tired]'); pg.wait_for_selector('#sheet[open]'); ok('4問・1問・なぞるから選べる', [x.split('\n')[0] for x in [x.replace('\u200b', '') for x in pg.locator('.way').all_inner_texts()]] == ['4問だけ思い出す', '1問だけ思い出す', 'なぞる（要点と3問）'], [x.replace('\u200b', '') for x in pg.locator('.way').all_inner_texts()]); audit(pg, '疲れた日の選び方')
    pg.click('[data-do=some]'); pg.wait_for_selector('.opt'); s = state(pg)['cur']; ok('復習だけが4問', len(s['steps']) == 4 and all(x['t'] == 'q' and x['k'] == 'review' for x in s['steps'])); ok('長い説明を読む問題は出ない', long and not {x['c'] for x in s['steps']} & set(long))
    n, _ = play(pg, wrong=(1,)); s = state(pg); ok('まちがえても増えず、次の日に出る', n == 4 and len(s['cur']['steps']) == 4 and sum(r[1] for r in s['cur']['res']) == 3 and [s['cards'][r[0]][3] - s['cards'][r[0]][2] for r in s['cur']['res'] if not r[1]] == [1])
    ok('終わりは休むことをすすめ、続きは出さない', '今日はここまで' == text(pg, '.end-t') and '3分は、スマホを見ない' in text(pg, '.end-sec') and pg.locator('.end [data-act=more]').count() == 0); audit(pg, '疲れた日の終わり')
    pg.click('.end .btn.primary'); pg.wait_for_selector('.hero.done'); ok('その日の分が終わり、連続日数にも数える', s['done'] > 0 and '4問に答えました' in text(pg, '.hero p') and pg.locator('.week .now .c0').count() == 0)
    pg.evaluate(seed); pg.click('[data-act=tired]'); pg.click('[data-do=some]'); pg.wait_for_selector('.opt'); play(pg, upto=1); pg.wait_for_selector('.opts:not(.done)'); pg.locator('.opt').nth(pg.evaluate(RIGHT)).click(); pg.click('.play-foot [data-act=quit]'); pg.wait_for_selector('.end-t'); s = state(pg); ok('途中で「ここで終わる」を押しても、その日の分になる', s['done'] > 0 and s['cur']['done'] == 1 and len(s['cur']['res']) == 2 and '2問中2問' in text(pg, '.end-s')); pg.keyboard.press('Escape'); pg.wait_for_selector('.hero.done')
    pg.evaluate(seed); pg.click('[data-act=tired]'); pg.click('[data-do=some]'); pg.wait_for_selector('.opt'); pg.click('[aria-label="中断する"]'); pg.wait_for_selector('.hero'); ok('1問も答えずにやめたら、終わりにしない', state(pg)['done'] == 0 and text(pg, '.hero h1') == '続きから')
    pg.evaluate(seed); pg.click('[data-act=tired]'); pg.click('[data-do=one]'); pg.wait_for_selector('.opt'); n, _ = play(pg); ok('1問だけでも、その日の分になる', n == 1 and state(pg)['done'] > 0 and text(pg, '.end-t') == '今日はここまで')
    pg.evaluate(seed); at(pg, 'today'); pg.wait_for_selector('[data-act=tired]'); before = state(pg); pg.click('[data-act=tired]'); pg.click('[data-do=trace]'); pg.wait_for_selector('.points'); audit(pg, 'なぞる：要点'); pg.click('[data-act=next]'); pg.wait_for_selector('.opt'); pg.click('.whole summary'); ok('なぞるときは、要点を見ながら解ける', pg.locator('.whole[open] li').count() == 3); audit(pg, 'なぞる：問題')
    pg.locator('.opt').nth(pg.evaluate(RIGHT)).click(); s = state(pg); cid = s['cur']['res'][0][0]; ok('見てからの正解では、復習の日を変えない', s['cards'][cid] == before['cards'][cid] and '復習の日は変えません' in text(pg, '.fb-n') and pg.locator('[data-act=easy]').count() == 0)
    pg.click('[data-act=guess]'); s = state(pg); ok('「勘だった」なら、次の日に出す', s['cards'][cid][3] - s['cards'][cid][2] == 1 and '明日' in text(pg, '.fb-n')); pg.click('[data-act=guess]'); ok('取り消すと、元の復習の日に戻る', state(pg)['cards'][cid] == before['cards'][cid]); pg.click('[data-act=next]')
    pg.wait_for_selector('.opts:not(.done)'); play(pg, wrong=(0,)); s = state(pg); r = s['cur']['res']; ok('まちがえた問題だけ、次の日に出す', [x[1] for x in r] == [1, 0, 1] and s['cards'][r[1][0]][3] - s['cards'][r[1][0]][2] == 1 and s['cards'][r[2][0]] == before['cards'][r[2][0]]); ok('思い出せた割合には数えない', sum(d[2] for l in s['log'].values() for d in l.values()) == 0 and sum(d[0] for l in s['log'].values() for d in l.values()) == 3); ok('要点を読んだ日は、はじめの日のまま', s['lessons'] == {**{s['cur']['steps'][0]['u']: s['cur']['day']}, **before['lessons']}); c.close()

def keys_and_wide(b):
    print('\n— キーボードと広い画面'); c = b.new_context(viewport={'width': 1280, 'height': 800}, locale='ja-JP', service_workers='block'); pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(URL); pg.wait_for_selector('.intro'); pg.click('[data-act=quick]'); pg.wait_for_selector('.points'); pg.keyboard.press('Enter'); pg.wait_for_selector('.opt')
    i = pg.evaluate(RIGHT); pg.keyboard.press(str(i + 1)); ok('数字のキーで答えられる', pg.locator('.fb-v.ok').count() == 1); pg.keyboard.press('Enter'); pg.wait_for_selector('.opts:not(.done)'); pg.keyboard.press('0'); ok('0で「わからない」', '答えはこちら' in text(pg, '.fb-v')); pg.keyboard.press('Escape'); pg.wait_for_selector('.hero'); ok('Escで中断する', True)
    ok('左に項目が並ぶ', pg.locator('.nav').bounding_box()['width'] < 260 and pg.locator('.nav .only-wide').is_visible()); pg.keyboard.press('/'); pg.wait_for_timeout(120); ok('「/」で検索に移る', pg.evaluate("document.activeElement.id") == 'q'); audit(pg, '広い画面')
    for w in (320, 390, 768, 1280):
        pg.set_viewport_size({'width': w, 'height': 800}); bad = []
        for h in ['today', 'themes', 'theme-english', 'unit-history-w1', 'theme-keiei', 'unit-keiei-link', 'unit-keiei-bep', 'extra-keiei-year', 'extra-keiei-mine', 'search', 'records', 'settings', 'about', 'pick']:
            at(pg, h); pg.wait_for_timeout(150)
            if pg.evaluate('document.documentElement.scrollWidth>innerWidth'): bad.append(h)
        ok(f'幅{w}で、横にはみ出さない', not bad, bad)
    c.close()

def keiei(b):
    print('\n— 経営とお金：動かす図・店を1年・自分の数字'); c, pg = new(b, service_workers='block'); pg.goto(URL); pg.wait_for_selector('.intro'); at(pg, 'unit-keiei-bep'); pg.wait_for_selector('.k-lab input'); ok('単元のページで、動かす図が開いている', pg.locator('.lab[open] svg.k-g').count() == 1); audit(pg, '動かす図')
    move = lambda k, v: pg.eval_on_selector(f'#r-{k}', "(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}", str(v)); before = text(pg, '.k-big'); move('unit', 50); ok('つまみを動かすと、答えとめあてが変わる', text(pg, '.k-big') != before and pg.locator('.k-aims .ok').count() == 1, text(pg, '.k-aims')); pg.locator('[data-hint]').first.click(); ok('ヒントが出る', pg.locator('.k-aims .note').count() == 1)
    pg.locator('.more summary').click(); ok('くわしい説明と出典が出る', pg.locator('.more[open] .src a').count() >= 1 and pg.locator('.more[open] p').count() >= 3); audit(pg, 'くわしく')
    at(pg, 'unit-keiei-link'); pg.wait_for_selector('.k-trio'); pg.locator('.k-trio button').nth(0).click(); ok('押したボタンに、キーボードの位置が残る', pg.evaluate("document.activeElement.dataset.set") == 'p:bs'); pg.click('[data-set=open]'); ok('予想の答えが出る', pg.locator('.k-trio .ok').count() >= 1); audit(pg, '取引の予想')
    at(pg, 'theme-keiei'); pg.wait_for_selector('.extras'); pg.locator('.extras a').first.click(); pg.wait_for_selector('.k-page'); audit(pg, '店を1年：はじめ'); pg.click('[data-go]')
    for i in range(12):
        pg.locator('.k-opt').nth(i % 3).click(); pg.wait_for_selector('.k-told')
        if i == 3: audit(pg, '店を1年：結果'); pg.reload(); pg.wait_for_selector('.k-opt'); ok('途中で閉じても、次の月から続く', len(state(pg)['year']['c']) == 4); continue
        pg.click('[data-go]')
    ok('1年の決算が出る', text(pg, 'h1') == '1年の決算' and pg.locator('.k-ifs details').count() == 12 and state(pg)['year']['n'] == 1); audit(pg, '店を1年：決算'); pg.locator('.k-ifs summary').first.click(); pg.locator('.k-ifs a').first.click(); pg.wait_for_selector('.unit-body'); ok('決算から、単元へ移れる', '#unit-keiei-' in pg.url)
    at(pg, 'extra-keiei-mine'); pg.wait_for_selector('[data-n]'); pg.click('[data-fill]'); ok('例を入れると、読み方が出る', pg.locator('.k-read').count() == 7); audit(pg, '自分の数字'); pg.fill('#n-sales', '２，０００'); ok('全角の数字も読める', state(pg)['mine']['sales'] == 2000); pg.fill('#n-sales', 'abc'); ok('数でない入力は、そう知らせる', pg.get_attribute('#n-sales', 'aria-invalid') == 'true' and 'sales' not in state(pg)['mine']); pg.click('[data-wipe]'); ok('入れた数字を消せる', state(pg)['mine'] == {})
    at(pg, 'extra-keiei-nothing'); pg.wait_for_timeout(300); ok('ない画面を開くと、テーマに戻る', text(pg, 'h1') == '経営とお金')
    pg.evaluate("async()=>{const C=await import('/app/content.js'),S=await import('/app/session.js'),{state}=await import('/app/store.js');await C.loadTheme('keiei');const u=C.unit('keiei/dep');S.begin('unit',[{t:'lesson',u:u.id},{t:'q',c:u.cards[0],k:'new'}])}"); pg.wait_for_selector('.play .lab'); ok('学習中は、動かす図を閉じておく', pg.locator('.lab[open]').count() == 0); pg.click('.lab summary'); pg.wait_for_selector('.k-lab input'); ok('学習中でも、押せば動かせる', True); audit(pg, '学習中の動かす図'); c.close()

def moved(b):
    print('\n— 以前の版からの引き継ぎ'); c, pg = new(b, service_workers='block'); pg.goto(URL + 'manifest.webmanifest'); T = pg.evaluate("Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/864e5)")
    old = {'otona-llm-v1': {'xp': 500, 'first': T - 30, 'snd': True, 'log': {str(T - 1): {'n': 15, 'c': 12}}, 'rv': {str(T - 1): {'n': 9, 'c': 8}}, 'boss': {'base': 2}, 'myuse': {'base': '技術選定'}, 'lseen': {'tk': 1}, 'cards': {'tk#1i2s5hp': {'b': 4, 'due': T, 'r': 5, 'l': 1, 'last': T - 7}, 'zu#xx:qf1': {'b': 2, 'due': T + 1, 'r': 2, 'l': 0, 'last': T - 1}}}, 'otona-prefs': {'snd': False, 'when': '通勤の電車で'}}
    pg.evaluate("o=>{for(const k in o)localStorage.setItem(k,JSON.stringify(o[k]))}", old); pg.goto(URL + 'ai/llm.html'); pg.wait_for_selector('.page-h h1'); pg.wait_for_timeout(300); ok('以前の住所から、テーマのページへ移る', pg.url.endswith('/#theme-llm') and text(pg, 'h1') == 'AI・LLMのしくみ', pg.url)
    s = state(pg); ok('記録が引き継がれる', len(s['cards']) == 2 and s['cards']['llm/1i2s5hp'][3] == T and s['themes'] == {'llm': [2, 0]} and s['set']['when'] == '通勤の電車で', s['cards']); at(pg, 'today'); ok('引き継いだことを知らせる', '1つのアプリに作り直しました' in text(pg, '.notice')); pg.click('[data-id=from]'); pg.reload(); pg.wait_for_selector('.hero'); ok('閉じると、もう出ない', pg.locator('.notice').count() == 0); ok('元の記録は消さない', json.loads(pg.evaluate("localStorage.getItem('otona-llm-v1')"))['xp'] == 500); c.close()

def offline(b):
    print('\n— オフライン'); c, pg = new(b); pg.goto(URL); pg.wait_for_selector('.intro'); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_function("navigator.serviceWorker.controller!==null"); names = pg.evaluate("caches.keys()"); ok('保存用の入れ物は1つだけ', len(names) == 1 and names[0].startswith('otona-dopashin-'), names)
    c.set_offline(True); pg.goto('about:blank'); pg.goto(URL); pg.wait_for_selector('.intro'); ok('つながらなくても開く', True); pg.click('[data-act=quick]'); pg.wait_for_selector('.points'); ok('つながらなくても出題できる', True); play(pg, upto=2); pg.click('[aria-label="中断する"]'); bad = []
    for t in pg.evaluate("async()=>(await import('/app/content.js')).themes()"):
        at(pg, f'theme-{t}'); pg.wait_for_timeout(60)
        if not pg.query_selector('.terms'): bad.append(t)
    ok('つながらなくても、全テーマが開く', not bad, bad); at(pg, 'unit-keiei-kuri'); pg.wait_for_selector('.k-lab svg'); ok('つながらなくても、動かす図が動く', True); pg.goto(URL + 'sekai/history.html'); pg.wait_for_selector('.terms'); ok('つながらないときに以前の住所を開いても、移れる', pg.url.endswith('#theme-history')); c.close()

def no_storage(b):
    print('\n— 記録を残せない環境'); c, pg = new(b, service_workers='block'); pg.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})"); pg.goto(URL); pg.wait_for_selector('.intro'); ok('残せないことを知らせる', '記録が残りません' in text(pg, '.notice')); pg.click('[data-act=quick]'); pg.wait_for_selector('.play'); play(pg, upto=2); pg.click('[aria-label="中断する"]'); ok('それでも使える', text(pg, '.hero h1') == '続きから'); c.close()

srv = subprocess.Popen(['node', os.path.join(ROOT, 'scripts/serve.mjs'), '--no-build'], env={**os.environ, 'PORT': str(PORT)}, stdout=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pick = sys.argv[1:]
        for f in (first_run, screens, extras, leave_after_answer, length, tired, keys_and_wide, keiei, moved, offline, no_storage):
            if not pick or f.__name__ in pick: f(b)
        ok('画面のエラーが出ていない', not errs, errs[:5]); b.close()
finally: srv.terminate()
print(f'\n{len(fails)}件の失敗：' + '、'.join(fails) if fails else '\nすべてOK'); sys.exit(bool(fails))
