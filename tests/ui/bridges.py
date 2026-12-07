import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        ids = await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js');
          const ia = G.W.provinces.find(p => p.n === 'Iowa'), il = G.W.provinces.find(p => p.n === 'Illinois');
          window.__tank = st.newArmy(G.S, G.S.player, ia.id, ['armor', 'armor']); map.cam.k = 1; map.focus(ia.id, 3.5); ui.openProvince(ia.id); return [ia.id, il.id]; }""")
        await pg.wait_for_timeout(300)
        sec = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Rivers'))?.innerText.replace(/\\n/g, ' | ')")
        btn = pg.locator(f'#side [data-act=blow][data-to="{ids[1]}"]')
        n = await btn.count(); en = n and await btn.is_enabled()
        if en: await btn.click(); await pg.wait_for_timeout(300)
        after = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Rivers'))?.innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'bridge_blown.png'))
        r = await pg.evaluate(f"async () => {{ const sim = await import('./js/sim.js'); const {{G}} = window.__im; const res = sim.moveArmy(G, window.__tank, {ids[1]}); return [res.ok, res.terrain?.short || null, (res.msg || '').slice(0, 160), window.__tank.path.length]; }}")
        print('section before:', (sec or 'NONE')[:300]); print('blow button', n, en); print('section after:', (after or '')[:300]); print('tank order to Illinois:', r); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
