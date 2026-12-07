import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Cyber warfare: the Cyber operations section, an attack, and the Cyber defense section in the Nation tab.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openDiplo(G.W.cidx.IRN); }"); await pg.wait_for_timeout(300)
        sec = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Cyber operations'))?.innerText.replace(/\\n/g, ' | ').slice(0, 260)")
        await pg.click('#drawer [data-act=cyb][data-k=grid]'); await pg.wait_for_timeout(300)
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-1)")
        await pg.evaluate("() => window.__im.ui.openTab('nation')"); await pg.wait_for_timeout(300)
        dfn = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Cyber defense'))?.innerText.replace(/\\n/g, ' | ').slice(0, 200)")
        await pg.click('#drawer [data-act=cydef]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, 'cyber.png'))
        print('ops', sec); print('toast', toasts); print('defense', dfn)
        print('OK' if sec and toasts and dfn else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
