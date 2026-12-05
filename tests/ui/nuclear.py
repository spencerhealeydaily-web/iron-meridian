import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Nuclear: doctrine cards in the Nuclear tab, adopting one, and an early-warning false alarm answered by standing down.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.click('#dock [data-tab=nuclear]'); await pg.wait_for_timeout(300)
        cards = await pg.evaluate("() => [...document.querySelectorAll('#drawer .opcard b')].map(b => b.textContent)")
        ew = await pg.evaluate("() => [...document.querySelectorAll('#drawer .row')].find(r => r.innerText.startsWith('Early warning'))?.innerText.replace(/\\n/g, ' ')")
        await pg.click('#drawer [data-act=doctrine][data-k=nfu]'); await pg.wait_for_timeout(200)
        cur = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].doc")
        await pg.evaluate("() => { const {G} = window.__im; G.S.alarm = { from: G.W.cidx.RUS, t: G.S.t, n: 4, sats: true, due: G.S.t + 2 }; window.__im.ui.alarmModal(); }"); await pg.wait_for_timeout(300)
        modal = await pg.evaluate("() => document.querySelector('#modalCard')?.innerText.split('\\n').slice(0, 3)")
        await pg.screenshot(path=os.path.join(OUT, 'alarm.png'))
        await pg.click('#modalCard [data-m=wait]'); await pg.wait_for_timeout(200)
        left = await pg.evaluate("() => !!window.__im.G.S.alarm")
        print('doctrines', cards); print('early warning', ew); print('adopted', cur); print('alarm', modal); print('alarm cleared', not left)
        print('OK' if cur == 'nfu' and modal and not left else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
