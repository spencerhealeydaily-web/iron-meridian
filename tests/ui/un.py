import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# United Nations: the Council, table a condemnation, cast your vote, see it resolve.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.click('#dock [data-tab=un]'); await pg.wait_for_timeout(300)
        council = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')][0]?.innerText.slice(0, 160)")
        await pg.select_option('#drawer select[data-in=unk]', 'condemn'); await pg.wait_for_timeout(150)
        cub = await pg.evaluate("() => window.__im.G.W.cidx.PRK")
        await pg.select_option('#drawer select[data-in=una]', str(cub)); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=unprop]'); await pg.wait_for_timeout(300)
        voting = await pg.evaluate("() => [...document.querySelectorAll('#drawer .opcard')].map(c => c.innerText.replace(/\\n/g, ' | ')).slice(0, 2)")
        await pg.screenshot(path=os.path.join(OUT, 'un.png'))
        await pg.evaluate("async () => { const sim = await import('./js/sim.js'); sim.advance(window.__im.G, 73); window.__im.ui._dh = null; window.__im.ui.renderDrawer(); }"); await pg.wait_for_timeout(300)
        recent = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => s.textContent.includes('Recent votes'))?.textContent.split('Recent votes')[1]?.slice(0, 200)")
        print('council', council); print('voting', voting); print('recent', recent)
        print('OK' if voting and recent else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
