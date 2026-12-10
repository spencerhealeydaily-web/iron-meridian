import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# The World Chronicle: run past the 1st of the month, open the World tab, check the review, paging and datelines.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js'); st.setCal({ rt0: Date.now() - G.S.t * 3600000, rate: 1, yoff: 0 }); /* a game day per real day here, so 62 days cross two month ends */ sim.advance(G, 24 * 62); }")
        await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m) m.className = 'hidden'; }")
        await pg.click('[data-tab=news]'); await pg.wait_for_timeout(300)
        head = await pg.evaluate("() => document.querySelector('#drawer .chron .chh')?.textContent")
        month = await pg.evaluate("() => document.querySelector('#drawer .chm span')?.textContent")
        paras = await pg.evaluate("() => document.querySelectorAll('#drawer .chron .chp').length")
        await pg.evaluate("() => document.querySelector('#drawer [data-act=chi]:not([disabled])')?.click()"); await pg.wait_for_timeout(200)
        month2 = await pg.evaluate("() => document.querySelector('#drawer .chm span')?.textContent")
        dl = await pg.evaluate("() => [...document.querySelectorAll('#drawer .news .dl')].slice(0, 3).map(x => x.textContent)")
        await pg.screenshot(path=os.path.join(OUT, 'chronicle.png'))
        print('chronicle', month, '|', head, '|', paras, 'paragraphs | paged to', month2); print('datelines', dl)
        print('OK' if head and paras >= 2 and month2 and month2 != month and dl else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
