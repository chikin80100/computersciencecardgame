"""「プログラミングの先駆者」シリーズの3つめ（エドガー・ダイクストラ）を画面で確かめる：
NEW のしるし・パック開封・図鑑・★フルアート・対戦（セマフォ・ダイクストラ・銀行家のアルゴリズム・食事する哲学者・EWDノート）"""
import pathlib, time
from playwright.sync_api import sync_playwright
from _env import launch, route_fonts
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
OUT = ROOT / 'test' / 'shots'
OUT.mkdir(exist_ok=True)
errors, fails = [], []
def check(cond, msg):
    print(('OK  ' if cond else 'NG  ') + msg)
    if not cond: fails.append(msg)
def vis(page, sel):
    el = page.query_selector(sel); return el is not None and el.is_visible()
def click(page, sel):
    el = page.query_selector(sel)
    if el: el.click(force=True); return True
    return False
def my_turn(page):
    return page.query_selector('#actbar [data-act="end"]') is not None and not vis(page, '#coin') and not vis(page, '#choice')
def wait_my_turn(page, limit=90):
    t0 = time.time()
    while time.time() - t0 < limit:
        if vis(page, '#result'): return False
        if vis(page, '#choice'):
            page.click('#choice .copt', force=True); page.wait_for_timeout(200); continue
        if my_turn(page): return True
        page.wait_for_timeout(100)
    return False
def attack_sheet(page):
    click(page, '#actbar [data-act="attackmenu"]')
    page.wait_for_selector('#sheet .btn.atk', timeout=3000)
    return page.evaluate("""[...document.querySelectorAll('#sheet .btn.atk')].map(b => [b.querySelector('.ab').innerText.replace(/\\s+/g, ' '), !b.disabled, (b.querySelector('.why') || {}).innerText || ''])""")
def close_sheet(page):
    click(page, '#sheet [data-i="close"]'); page.wait_for_timeout(150)
    if vis(page, '#sheet'): page.keyboard.press('Escape'); page.wait_for_timeout(150)
def give(page, who, ids):
    return page.evaluate(f"""(() => {{ const p = UI.g.players[{who}]; return {ids!r}.map(id => {{ const c = {{ uid: nextUid(), id }}; p.hand.push(c); return c.uid; }}); }})()""")
def calm_cpu(page):
    page.evaluate("(() => { const c = UI.g.players[1]; c.hand = []; c.deck.unshift({ uid: nextUid(), id: 'transistor' }); return 1; })()")
def log_has(page, text):
    return page.evaluate(f"UI.g.log.some(l => String(l.msg || l).includes({text!r}))")
def use_card(page, uid):
    """手札のカードをタップして、シートの金のボタンを押す。ボタンが押せないときは、その注意書きを返す"""
    page.evaluate('renderBattle()')
    page.click(f'#hand .hbtn[data-uid="{uid}"]', force=True)
    page.wait_for_selector('#sheet .sheet-btns .btn', timeout=3000)
    btn = page.query_selector('#sheet .sheet-btns .btn.gold')
    if btn.is_disabled():
        note = page.inner_text('#sheet')
        close_sheet(page)
        return note
    btn.click(force=True); page.wait_for_timeout(300)
    return ''

with sync_playwright() as p:
    b = launch(p)
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' and 'ERR_' not in m.text else None)
    route_fonts(page)
    page.goto(URL); page.wait_for_timeout(1000)
    check('プログラミングの先駆者' in page.inner_text('.screen:not([hidden]) .m-new'), 'タイトルに新しいパックの知らせ（NEW）')
    click(page, '.screen:not([hidden]) [data-nav="packs"]'); page.wait_for_timeout(300)
    heads = page.evaluate("[...document.querySelectorAll('.screen:not([hidden]) section.series')].map(s => s.querySelector('.ser-h').innerText)")
    check(heads and 'プログラミングの先駆者' in heads[0] and 'NEW' in heads[0], f'「プログラミングの先駆者」がいちばん上で NEW {heads[:2]}')
    first = page.evaluate("document.querySelector('.screen:not([hidden]) section.series .pack-btn').dataset.open")
    check(first == 'dijkstra', f'シリーズの中でダイクストラのパックが先頭 ({first})')
    check(page.query_selector('.pack-btn[data-open="dijkstra"] .pk-new') is not None, 'ダイクストラのパックに NEW')
    check(all(page.query_selector(f'.pack-btn[data-open="{k}"] .pk-new') is None for k in ['ada', 'hopper', 'weiser', 'tron', 'ochiai']), 'ほかのパックの NEW は消えた')
    page.screenshot(path=str(OUT / 'd_packs.png'))
    # ダイクストラのパック（中身を決めておく。5枚目はダイクストラの★フルアート）
    page.evaluate("""(() => { rollPack = pk => [{ id: 'gotostmt' }, { id: 'semaphore' }, { id: 'banker' }, { id: 'philo' }, { id: 'edsger', full: true }].map(x => Object.assign({ holo: false, god: false }, x)); return 1; })()""")
    click(page, '.screen:not([hidden]) .btn[data-open="dijkstra"]'); page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / 'd_open.png'))
    click(page, '#packov .po-pack'); page.wait_for_timeout(1200)
    click(page, '#packov [data-po="all"]'); page.wait_for_timeout(600)
    page.screenshot(path=str(OUT / 'd_open_done.png'))
    check(page.evaluate("STORE.full.edsger === 1 && STORE.coll.philo >= 1"), 'ダイクストラの★フルアートと食事する哲学者が入った')
    click(page, '#packov [data-po-info="edsger"]'); page.wait_for_timeout(400)
    body = page.inner_text('body')
    check('アムステルダム' in body and 'プログラミングの先駆者' in body, 'カードの説明にシリーズ名と、ダイクストラの説明')
    page.screenshot(path=str(OUT / 'd_card_edsger.png'))
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    click(page, '#packov [data-po="dex"]'); page.wait_for_timeout(300)
    click(page, '.screen:not([hidden]) [data-df="pioneer"]'); page.wait_for_timeout(300)
    n = page.evaluate("document.querySelectorAll('.screen:not([hidden]) [data-info]').length")
    check(n == 24, f'シリーズのカードは24種 ({n})')
    page.screenshot(path=str(OUT / 'd_dex.png'), full_page=True)
    click(page, '.screen:not([hidden]) [data-info="semaphore"]'); page.wait_for_timeout(400)
    check('1つずつ通す' in page.inner_text('body'), 'セマフォの特性が見える')
    page.keyboard.press('Escape')

    # 対戦：構造化プログラミング班 vs アルゴリズム研究室
    page.goto('about:blank'); page.goto(URL + '#select'); page.wait_for_timeout(800)
    check(page.query_selector('[data-pick="me"][data-id="p_dijkstra"]') is not None, 'デッキ選択に「構造化プログラミング班」')
    click(page, '[data-pick="me"][data-id="p_dijkstra"]'); click(page, '[data-pick="opp"][data-id="p_algo"]')
    click(page, '#startBtn'); page.evaluate('UI.fast = true')
    page.wait_for_selector('#actbar [data-act="ready"]', timeout=15000); page.wait_for_timeout(200)
    for _ in range(3):
        h = page.query_selector('#hand .hbtn.ok')
        if not h: break
        h.click(force=True); page.wait_for_timeout(80)
    click(page, '#actbar [data-act="ready"]')
    check(wait_my_turn(page) is True, '自分の番になった')
    # セマフォ：相手のバトル場にいると、グッズは1番に1枚まで
    page.evaluate("""(() => { const g = UI.g, me = g.players[0], cpu = g.players[1];
      const mk = id => mkMon({ uid: nextUid(), id }, g.turn - 2);
      cpu.active = mk('semaphore'); cpu.bench = [mk('cpu')]; cpu.points = 0; me.points = 0; me.turns = Math.max(me.turns, 2);
      me.active = mk('gotostmt'); me.bench = [mk('stack')]; me.hand = []; me.t.itemsUsed = 0; me.t.supporterDone = false;
      me.deck.push({ uid: nextUid(), id: 'structured' }, { uid: nextUid(), id: 'shunting' }); renderBattle(); return 1; })()""")
    a1, a2 = give(page, 0, ['alttab', 'alttab'])
    check(use_card(page, a1) == '', 'セマフォ：1枚目のグッズは使える')
    note = use_card(page, a2)
    page.screenshot(path=str(OUT / 'd_semaphore.png'))
    check('セマフォ' in note, f'セマフォ：2枚目のグッズは使えない（理由が出る）')
    # ダイクストラ：山札から進化（goto文とスタックのどちらかを選ぶ）
    [ed] = give(page, 0, ['edsger'])
    note = use_card(page, ed)
    check(page.query_selector('.mslot.tgt') is not None, f'ダイクストラ：進化させるユニットを選ぶ {note[-40:]}')
    page.screenshot(path=str(OUT / 'd_edsger_target.png'))
    uid = page.evaluate('UI.g.players[0].active.uid')
    page.click(f'.mslot.tgt[data-uid="{uid}"]', force=True); page.wait_for_timeout(500)
    check(page.evaluate("UI.g.players[0].active.id === 'structured'"), 'ダイクストラ：goto文が山札の構造化プログラミングに進化')
    page.screenshot(path=str(OUT / 'd_edsger_done.png'))
    # EWDノート：トラッシュのダイクストラは選べない。ペアプログラミングをもどす
    page.evaluate("(() => { const me = UI.g.players[0]; me.discard.push({ uid: nextUid(), id: 'pair' }); me.t.itemsUsed = 0; return 1; })()")
    [ew] = give(page, 0, ['ewd'])
    use_card(page, ew)
    if vis(page, '#choice'):
        labels = page.evaluate("[...document.querySelectorAll('#choice .copt')].map(b => b.innerText)")
        check(not any('ダイクストラ' in l for l in labels), f'EWDノート：人物カードは選べない {labels}')
        page.click('#choice .copt', force=True); page.wait_for_timeout(300)
    check(page.evaluate("UI.g.players[0].hand.some(c => c.id === 'pair')"), 'EWDノート：ペアプログラミングを手札にもどした')
    # 次の番：銀行家のアルゴリズムで、哲学者にあと1個のエネルギー。そして「左のフォークをとる」
    calm_cpu(page)
    t0 = page.evaluate('UI.g.turn')
    click(page, '#actbar [data-act="end"]'); page.wait_for_timeout(200)
    if vis(page, '#sheet'): page.click('#sheet .sheet-btns .btn.gold', force=True)  # エネルギーをつけずに終わる
    for _ in range(100):
        if page.evaluate(f'UI.g.turn > {t0}'): break
        page.wait_for_timeout(100)
    check(wait_my_turn(page) is True, 'もう一度、自分の番')
    page.evaluate("""(() => { const g = UI.g, me = g.players[0], cpu = g.players[1];
      const mk = id => mkMon({ uid: nextUid(), id }, g.turn - 2);
      const ph = mk('philo'); ph.energy = ['algo']; me.active = ph; window._ph = ph; me.bench = [mk('stack')]; me.hand = [];
      cpu.active = mk('cpu'); cpu.bench = [mk('transistor')]; cpu.points = 0; me.points = 0; window._foe = cpu.active; renderBattle(); return 1; })()""")
    rows = attack_sheet(page)
    check(not rows[0][1], f'銀行家の前：左のフォークをとるは使えない {rows[0]}')
    close_sheet(page)
    [bk] = give(page, 0, ['banker'])
    use_card(page, bk)
    if page.query_selector('.mslot.tgt'):
        page.click(f'.mslot.tgt[data-uid="{page.evaluate("window._ph.uid")}"]', force=True); page.wait_for_timeout(400)
    check(page.evaluate('window._ph.energy.length === 2'), '銀行家：哲学者にエネルギーを1個つけた')
    rows = attack_sheet(page)
    check(rows[0][1], f'銀行家のあと：左のフォークをとるが使える {rows[0]}')
    calm_cpu(page)
    page.click('#sheet .btn.atk >> nth=0', force=True)
    for _ in range(40):
        if page.evaluate('window._ph.status.freeze === true'): break
        page.wait_for_timeout(100)
    page.screenshot(path=str(OUT / 'd_philo.png'))
    check(log_has(page, 'CPUはフリーズになった') and log_has(page, '食事する哲学者はフリーズになった'), '食事する哲学者：相手も自分もフリーズ（デッドロック）')
    check(wait_my_turn(page) is True, 'もう一度、自分の番')
    rows = attack_sheet(page)
    page.screenshot(path=str(OUT / 'd_philo_frozen.png'))
    check(not rows[1][1] and 'フリーズ' in rows[1][2], f'哲学者は自分の次の番もフリーズ {rows[1]}')
    close_sheet(page)
    ctx.close(); b.close()
print('errors:', errors[:8])
print('fails:', len(fails))
