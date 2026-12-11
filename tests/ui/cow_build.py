# Call of War style building: construction cards, construction and production side by side, cancel with
# refund, works built without Engineers as cards, building icons on the map; and the Home page from the Menu.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8795'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8795/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { document.querySelector('#modal').className = 'hidden'; document.querySelector('#tour')?.remove(); }")
        cap = await pg.evaluate("() => { const {G, ui, map} = window.__im; const p = G.W.provinces.find(x => G.S.prov.o[x.id] === G.S.player && x.id !== G.S.nations[G.S.player].cap && G.W.edges[x.id].some(e => !e.sea && e.mv)).id; G.S.prov.q[p] = []; ui.openProvince(p); map.focus(p, 5); return p; }")
        await pg.wait_for_timeout(300)
        n = await pg.evaluate("() => document.querySelectorAll('#side .bcard').length")
        check('construction shows a card per building', n >= 6, n)
        m0 = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].money")
        await pg.evaluate("() => document.querySelector('#side [data-act=build][data-k=industry]').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("() => document.querySelector('#side [data-act=recruit][data-t=infantry]').click()"); await pg.wait_for_timeout(200)
        q = await pg.evaluate("() => { const {G} = window.__im; return G.S.prov.q[" + str(cap) + "].map(x => [x.k, x.left]); }")
        await pg.evaluate("async () => { const sim = await import('./js/sim.js'); sim.advance(window.__im.G, 2); window.__im.ui.refresh(); }")
        q2 = await pg.evaluate("() => window.__im.G.S.prov.q[" + str(cap) + "].map(x => [x.k, x.left])")
        check('construction and production run side by side', len(q) == 2 and len(q2) == 2 and q2[0][1] < q[0][1] and q2[1][1] < q[1][1], (q, q2))
        uw = await pg.evaluate("() => document.querySelector('#side').textContent.includes('Under way')")
        check('an Under way list with time left, rush and cancel', uw is True, uw)
        await pg.screenshot(path=os.path.join(OUT, 'cow_build.png'))
        m1 = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].money")
        await pg.evaluate("() => document.querySelector('#side [data-act=cancelI][data-i=\"0\"]').click()"); await pg.wait_for_timeout(200)
        m2 = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].money")
        check('cancelling refunds money', m2 > m1, (m1, m2))
        # works without engineers
        await pg.evaluate("() => { const d = document.querySelector('#side details.ulist'); if (d) d.open = true; }"); await pg.wait_for_timeout(100)
        wk = await pg.evaluate("() => [...document.querySelectorAll('#side [data-act=wbuild]')].map(x => [x.dataset.k, x.disabled, x.title])")
        check('roads and railways can be built without Engineers', any(not d for k, d, t in wk) and not any('Engineers' in t for k, d, t in wk), wk[:4])
        # icons on the map
        await pg.evaluate("() => { const {G} = window.__im; const st = window.__im; }"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=os.path.join(OUT, 'cow_build_map.png'))
        # Home
        await pg.evaluate("() => window.__im.ui.menu()"); await pg.wait_for_timeout(150)
        await pg.click('#modal [data-m=home]'); await pg.wait_for_timeout(1200)
        hm = await pg.evaluate("() => [document.querySelector('#home:not(.hidden)')?.textContent || '', document.querySelectorAll('#home .hmw').length]")
        check('Menu → Home shows the clock and your worlds', 'Your worlds' in hm[0] and 'Eastern time' in hm[0] and hm[1] >= 2, hm[0][:120])
        await pg.screenshot(path=os.path.join(OUT, 'home.png'))
        await pg.click('#home [data-h=back]'); await pg.wait_for_timeout(300)
        hid = await pg.evaluate("() => document.querySelector('#home').classList.contains('hidden')")
        check('back to the game', hid is True, hid)
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
