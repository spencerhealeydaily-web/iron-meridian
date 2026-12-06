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
        await pg.evaluate("() => { window.__im.G.S.nations[window.__im.G.S.player].rp = 500; window.__im.ui._rv = 'list'; window.__im.ui.openTab('research'); }"); await pg.wait_for_timeout(300)
        branch = await pg.evaluate("() => { const b = [...document.querySelectorAll('#drawer .branch')].find(b => b.querySelector('h4').textContent === 'Engineering'); return b ? [...b.querySelectorAll('.tech')].map(t => (t.classList.contains('own') ? '✓ ' : '· ') + t.querySelector('b').textContent) : null; }")
        await pg.evaluate("() => document.querySelector('#drawer [data-id=crane1]').scrollIntoView()"); await pg.click('#drawer [data-id=crane1]'); await pg.wait_for_timeout(300)
        bought = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].techs.includes('crane1')")
        await pg.screenshot(path=os.path.join(OUT, 'research_engineering.png'))
        print('Engineering:', branch, '| bought crane1:', bought, '| ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
