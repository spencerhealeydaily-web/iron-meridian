# Menu → Map: the flat map, centred on the player's country (China here), wrapping east–west; and back to the globe.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8792'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8792/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('[data-c=CHN]') if await pg.query_selector('[data-c=CHN]') else await pg.evaluate("() => { const i = document.querySelector('.start input'); }")
        if not await pg.query_selector('[data-c=CHN]'):
            await pg.fill('.start input[type=search], .start input', 'China'); await pg.wait_for_timeout(300); await pg.click('[data-c=CHN]')
        await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { document.querySelector('#modal').className = 'hidden'; document.querySelector('#tour')?.remove(); }")
        await pg.evaluate("() => window.__im.ui.menu()"); await pg.wait_for_timeout(150)
        await pg.click('#modal [data-m=mapview]'); await pg.wait_for_timeout(150)
        await pg.evaluate("() => window.__im.ui.closeModal()"); await pg.wait_for_timeout(800)
        st = await pg.evaluate("""() => { const { G, map } = window.__im; const cap = G.W.provinces[G.S.nations[G.S.player].cap]; const [x] = map.toScreen(cap.x, cap.y);
          const usa = G.W.provinces[G.S.nations[G.W.cidx.USA].cap]; const vis = map.wrapOffs(map.cam.x, map.vw).some(o => { const sx = usa.x * map.cam.k + map.cam.x + o; return sx > 0 && sx < map.vw; });
          return [map.globeMain, Math.round(x), map.vw / 2, getComputedStyle(document.querySelector('#gearth') || document.body).display, localStorage.getItem('im-mapview'), vis]; }""")
        await pg.screenshot(path=os.path.join(OUT, 'flat_china.png'))
        check('the flat map is on and centred on China', st[0] is False and abs(st[1] - st[2]) < 3 and st[4] == 'flat', st)
        check('the globe canvas is hidden', st[3] == 'none' or st[3] == 'block' and False, st[3])
        check('Washington is on screen too (the map wraps)', st[5] is True, st[5])
        await pg.evaluate("() => window.__im.ui.menu()"); await pg.wait_for_timeout(150)
        await pg.click('#modal [data-m=mapview]'); await pg.evaluate("() => window.__im.ui.closeModal()"); await pg.wait_for_timeout(600)
        g = await pg.evaluate("() => [window.__im.map.globeMain, localStorage.getItem('im-mapview')]")
        check('and back to the globe', g[0] is True and g[1] == 'globe', g)
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
