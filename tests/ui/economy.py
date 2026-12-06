import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Economy: the World market in the Nation tab (prices, sparklines, buying).
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("async () => { const sim = await import('./js/sim.js'); sim.advance(window.__im.G, 24 * 10); window.__im.ui.openTab('nation'); }"); await pg.wait_for_timeout(400)
        mk = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => s.innerText.startsWith('World market'))?.innerText.replace(/\\n/g, ' | ').slice(0, 300)")
        spark = await pg.evaluate("() => document.querySelectorAll('#drawer polyline').length")
        await pg.click('#drawer [data-act=mkt][data-k=oil][data-q=\"10\"]'); await pg.wait_for_timeout(200)
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-1)")
        await pg.screenshot(path=os.path.join(OUT, 'economy.png'))
        dp = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => s.innerText.startsWith('Development path'))?.innerText.split('\\n').slice(0, 3)")
        await pg.click('#drawer [data-act=devpath][data-k=techhub]'); await pg.wait_for_timeout(200)
        cur = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].dev?.k"); print('dev path', dp, '->', cur)
        debt = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => s.innerText.startsWith('Debt and credit'))?.innerText.split('\\n').slice(0, 4)")
        await pg.evaluate("() => window.__im.ui.openTab('nation')"); await pg.wait_for_timeout(200)
        await pg.click('#drawer [data-act=borrow]'); await pg.wait_for_timeout(200)
        owed = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].debt || 0"); print('debt', debt, 'borrowed', round(owed, 1))
        print('market', mk); print('sparklines', spark); print('toast', toasts)
        print('OK' if mk and spark and toasts and cur == 'techhub' and owed > 0 else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
