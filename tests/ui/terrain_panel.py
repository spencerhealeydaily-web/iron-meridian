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
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        for n in ['Tirol', 'Matruh']:
            txt = await pg.evaluate(f"() => {{ const {{G, ui, map}} = window.__im; const p = G.W.provinces.find(p => p.n === '{n}'); map.cam.k = 1; map.focus(p.id, 4); ui.openProvince(p.id); const s = document.querySelector('#side .sec:has(.lcbar)'); return s ? s.innerText : null; }}")
            await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, f'terrain_{n}.png'))
            print(n, '|', (txt or 'NO TERRAIN SECTION').replace('\n', ' | ')[:300])
        print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
