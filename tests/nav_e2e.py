from playwright.sync_api import sync_playwright
import os
F='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','dist','chu1','math.html'))
def st(pg): return pg.evaluate("({scr:[...document.querySelectorAll('.scr.on')].map(s=>s.id)[0],les:!document.querySelector('#lesson').hidden,mod:!document.querySelector('#modal').hidden,sh:!document.querySelector('#shortS').hidden,hd:__dopa.HS.hd,st:__dopa.HS.st.join('>'),len:history.length,url:location.protocol})")
def clear(pg):
    for _ in range(5):
        if pg.evaluate("!document.querySelector('#modal').hidden"): pg.click('#mOk');pg.wait_for_timeout(100)
ok=True
def chk(name,cond,s):
    global ok
    print(('✓' if cond else '✗'),name,s); ok&=bool(cond)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    dialogs=[]
    pg.goto('about:blank');pg.goto(F);pg.wait_for_timeout(300);clear(pg)
    s=st(pg);chk('起動時 home・深さ0',s['scr']=='home' and s['hd']==0,s)
    pg.click('[data-w]');pg.wait_for_timeout(150);s=st(pg);chk('ワールドで深さ1',s['scr']=='world' and s['hd']==1,s)
    pg.go_back();pg.wait_for_timeout(200);s=st(pg);chk('戻る→home',s['scr']=='home' and s['hd']==0,s)
    pg.go_forward();pg.wait_for_timeout(200);s=st(pg);chk('進む→world',s['scr']=='world' and s['hd']==1,s)
    pg.click('.skill button[data-sk]');pg.wait_for_timeout(200);clear(pg)
    if pg.evaluate("!document.querySelector('#lesson').hidden"): pg.click('#lClose');pg.wait_for_timeout(150)
    s=st(pg);chk('クエスト開始で深さ2',s['scr']=='play' and s['hd']==2,s)
    pg.once('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
    pg.go_back();pg.wait_for_timeout(300);s=st(pg);chk('戻る→確認でキャンセル→playのまま',s['scr']=='play' and s['hd']==2 and len(dialogs)==1,s)
    pg.once('dialog',lambda d:(dialogs.append(d.message),d.accept()))
    pg.go_back();pg.wait_for_timeout(300);s=st(pg);chk('戻る→OK→world',s['scr']=='world' and s['hd']==1 and pg.evaluate("__dopa.run.done"),s)
    pg.click('#tHome');pg.wait_for_timeout(300);s=st(pg);chk('ホームボタン→深さ0に戻す',s['scr']=='home' and s['hd']==0,s)
    pg.click('#tPit');pg.wait_for_timeout(200);s=st(pg);chk('図鑑パネルで深さ1',s['les'] and s['hd']==1,s)
    pg.go_back();pg.wait_for_timeout(200);s=st(pg);chk('戻る→パネルが閉じる',(not s['les']) and s['scr']=='home' and s['hd']==0,s)
    pg.click('#tPit');pg.wait_for_timeout(150);pg.click('#lClose');pg.wait_for_timeout(300);s=st(pg);chk('閉じるボタンでも深さ0',s['hd']==0,s)
    pg.click('#mDex');pg.wait_for_timeout(150);pg.click('#mSt');pg.wait_for_timeout(150);s=st(pg);chk('タブ2つで深さ2',s['scr']=='stats' and s['hd']==2,s)
    pg.go_back();pg.wait_for_timeout(200);s=st(pg);chk('戻る→図鑑',s['scr']=='dex' and s['hd']==1,s)
    pg.go_back();pg.wait_for_timeout(200);s=st(pg);chk('戻る→home',s['scr']=='home',s)
    # ショート
    pg.click('#tShort');pg.wait_for_timeout(150);pg.click('[data-short]') if pg.query_selector('[data-short]') else None;pg.wait_for_timeout(200);s=st(pg);print('  ショート状態',s)
    if s['sh']:
        pg.go_back();pg.wait_for_timeout(300);s=st(pg);chk('戻る→ショートが閉じる',(not s['sh']) and s['scr']=='home' and s['hd']==0,s)
    pg.go_back();pg.wait_for_timeout(400);chk('homeで戻る→アプリを出る',pg.url=='about:blank',pg.url)
    chk('エラーなし',not errs,errs)
    b.close()
print('ALL OK' if ok else 'FAILED')
