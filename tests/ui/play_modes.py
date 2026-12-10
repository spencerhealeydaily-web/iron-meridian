# v0.86 play modes: the start screen's Pace / Balance / Challenge, the session clock, the operations board,
# decision cards, the battle panel with orders, generals, the news band, and the session recap.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8793'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8793/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.select_option('#scc', 'taiwan'); await pg.wait_for_timeout(100)
        await pg.select_option('#scb', '1'); await pg.wait_for_timeout(100)
        bar = await pg.evaluate("() => [document.querySelector('.startbar').textContent, document.querySelector('#scp').value]")
        check('a challenge picks its nation and session pace', 'Taiwan' in bar[0] and bar[1] == 'session' and 'Fair' in bar[0], bar)
        await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { document.querySelector('#modal').className = 'hidden'; document.querySelector('#tour')?.remove(); }")
        st = await pg.evaluate("() => { const {G} = window.__im; return [G.S.scn.pace, G.S.rate, document.querySelector('#rtclock').textContent, G.S.chal?.id, !!G.S.nations[G.S.player].fair]; }")
        check('a session world: fast clock, SESSION badge, challenge on, fair', st[0] == 'session' and st[1] == 288 and st[2] == 'SESSION' and st[3] == 'taiwan' and st[4], st)
        # a decision card floats in
        await pg.evaluate("() => { const {G} = window.__im; const C = G.S.cards; C.next = G.S.t; }")
        await pg.evaluate("async () => { const {G} = window.__im; const c = await import('./js/cards.js'); c.cardsTick(G, null); window.__im.ui.refresh(); }"); await pg.wait_for_timeout(300)
        d = await pg.evaluate("() => document.querySelector('#dispatch:not(.hidden)')?.textContent || ''")
        check('a decision card shows on the map', 'Decision' in d, d[:100])
        n0 = await pg.evaluate("() => window.__im.G.S.cards.open.length")
        await pg.click('#dispatch [data-act=cardGo]'); await pg.wait_for_timeout(200)
        n1 = await pg.evaluate("() => window.__im.G.S.cards.open.length")
        check('choosing an option settles it', n1 == n0 - 1, (n0, n1))
        # the operations board
        await pg.evaluate("() => window.__im.ui.openTab('ops')"); await pg.wait_for_timeout(300)
        t = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('the Operations tab: challenge, session, missions, covert, generals', 'Hold the Strait' in t and 'This session' in t and 'Offered today' in t and 'Covert missions' in t, t[:160])
        await pg.click('#drawer [data-act=opsTake]'); await pg.wait_for_timeout(200)
        na = await pg.evaluate("() => window.__im.G.S.board.active.length")
        check('a mission can be accepted from the board', na == 1, na)
        await pg.evaluate("() => { const n = window.__im.G.S.nations[window.__im.G.S.player]; n.money += 500; }")
        await pg.evaluate("() => document.querySelector('#drawer [data-act=cvGo][data-k=unrest]').click()"); await pg.wait_for_timeout(200)
        nc = await pg.evaluate("() => window.__im.G.S.board.covert.length")
        check('a covert mission can be launched', nc == 1, nc)
        await pg.screenshot(path=os.path.join(OUT, 'play_ops.png'))
        await pg.evaluate("() => window.__im.ui.openTab(null)")
        # a battle: the panel with orders
        await pg.evaluate("""async () => { const {G, map} = window.__im; const sim = await import('./js/sim.js'); const P = G.S.player; const a = G.S.armies.find(x => x.o === P && G.W.provinces[x.loc] && x.loc < G.W.P);
          const st = await import('./js/state.js'); st.newArmy(G.S, G.W.cidx.CHN, a.loc, ['infantry', 'infantry']); sim.advance(G, 1); window.__im.ui.refresh(); map.focus(a.loc, 4); }""")
        await pg.wait_for_timeout(400)
        bp = await pg.evaluate("() => document.querySelector('#bpanel:not(.hidden)')?.textContent || ''")
        check('the battle panel appears with orders', 'Your battles' in bp and 'Artillery barrage' in bp, bp[:120])
        await pg.evaluate("() => { window.__im.G.S.nations[window.__im.G.S.player].ammo = 1e4; }")
        await pg.click('#bpanel [data-k=barrage]'); await pg.wait_for_timeout(200)
        bc = await pg.evaluate("() => Object.values(window.__im.G.S.bcmd || {}).some(c => c.barrage > window.__im.G.S.t)")
        check('ordering a barrage works', bc is True, bc)
        await pg.evaluate("() => { const {G} = window.__im; window.__im.ui.toast('x'); }")
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'play_battle.png'))
        # the news band
        await pg.evaluate("async () => { const st = await import('./js/state.js'); const {G} = window.__im; st.addNews(G.S, { kind: 'x', head: 'Test headline for the news band' }); window.__im.ui.refresh(); }"); await pg.wait_for_timeout(200)
        nb = await pg.evaluate("() => document.querySelector('#newsband:not(.hidden)')?.textContent || ''")
        check('the news band scrolls headlines', 'Test headline' in nb, nb[:80])
        # army panel: the general
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openArmy(G.S.armies.find(a => a.o === G.S.player)); }"); await pg.wait_for_timeout(200)
        sd = await pg.evaluate("() => document.querySelector('#side').textContent")
        check('every army has a named general', 'Commander:' in sd and 'xp' in sd, sd[sd.find('Commander'):][:80])
        # session recap
        await pg.evaluate("() => window.__im.ui.endSession()"); await pg.wait_for_timeout(200)
        rc = await pg.evaluate("() => document.querySelector('#modal').textContent")
        check('ending a session shows a recap and a next goal', 'Session recap' in rc and 'Next time' in rc, rc[:160])
        await pg.click('#modal [data-m=ok]')
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
