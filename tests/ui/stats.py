import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Statistics: play five weeks, open the Statistics tab, check rank tiles, the history graph and its hover, switch metric, check the table.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 24 * 35); }")
        await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m) m.className = 'hidden'; }")
        await pg.click('#dock [data-tab=stats]'); await pg.wait_for_timeout(300)
        tiles = await pg.evaluate("() => [...document.querySelectorAll('#drawer .tile')].map(t => t.innerText.replace(/\\n/g, ' '))")
        lines = await pg.evaluate("() => document.querySelectorAll('#sgraph .sln').length")
        box = await pg.locator('#sgraph').bounding_box()
        await pg.mouse.move(box['x'] + box['width'] * 0.6, box['y'] + box['height'] * 0.5); await pg.wait_for_timeout(150)
        tip = await pg.evaluate("() => { const t = document.querySelector('#sgtip'); return t && !t.classList.contains('hidden') ? t.innerText.replace(/\\n/g, ' | ') : null; }")
        await pg.screenshot(path=os.path.join(OUT, 'stats.png'))
        await pg.evaluate("() => document.querySelector('#drawer [data-act=sk][data-k=mil]').click()"); await pg.wait_for_timeout(200)
        h3 = await pg.evaluate("() => [...document.querySelectorAll('#drawer h3')].map(h => h.textContent)")
        rows = await pg.evaluate("() => [...document.querySelectorAll('#drawer .stab tr')].slice(1, 4).map(r => r.innerText.replace(/\\t/g, ' '))")
        me = await pg.evaluate("() => document.querySelector('#drawer .stab tr.me')?.innerText.replace(/\\t/g, ' ')")
        print('tiles', tiles); print('lines', lines, 'tip', tip); print('headings', h3); print('rows', rows, 'me', me)
        print('OK' if len(tiles) == 4 and lines == 6 and tip and 'Military power over time' in h3 and rows and me else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
