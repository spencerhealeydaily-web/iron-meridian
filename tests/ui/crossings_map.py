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
        txt = await pg.evaluate("() => { const {G, ui, map} = window.__im; const p = G.W.provinces.find(p => p.n === 'Tirol'); map.cam.k = 1; map.focus(p.id, 4.5); ui.openProvince(p.id); return [...document.querySelectorAll('#side ul.borders')].map(u => u.innerText).join(' || '); }")
        await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(OUT, 'crossings_alps.png'))
        print('Tirol panel:', txt.replace('\n', ' | ')[:400]); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
