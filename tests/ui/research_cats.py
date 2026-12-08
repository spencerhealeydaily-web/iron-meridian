# Research by category, as in Call of War: tabs, tier columns, every tech in exactly one category, research from a card.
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
        await pg.click('[data-c=HTI]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].rp = 5000; }")
        await pg.click('#dock [data-tab=research]'); await pg.wait_for_timeout(400)
        tabs = await pg.evaluate("() => [...document.querySelectorAll('.rtab')].map(b => b.dataset.k)")
        total = 0; seen = set(); dup = 0
        for k in tabs:
            await pg.click(f'.rtab[data-k={k}]'); await pg.wait_for_timeout(120)
            ids = await pg.evaluate("() => [...document.querySelectorAll('.rcard')].map(c => c.querySelector('[data-id]')?.dataset.id || c.querySelector('b').textContent)")
            for i in ids: dup += i in seen; seen.add(i)
            total += len(ids)
        ntech = await pg.evaluate("async () => (await import('./js/data.js')).TECHS.length")
        await pg.click('.rtab[data-k=infantry]'); await pg.wait_for_timeout(150)
        cols = await pg.evaluate("() => [...document.querySelectorAll('.rtier')].map(x => x.textContent)")
        tid = None
        for k in tabs:
            await pg.click(f'.rtab[data-k={k}]'); await pg.wait_for_timeout(100)
            tid = await pg.evaluate("() => document.querySelector('.rcard.buy [data-act=tech]')?.dataset.id")
            if tid: break
        await pg.screenshot(path=os.path.join(OUT, 'research_cats.png'))
        if tid: await pg.click(f'.rcard [data-id={tid}]'); await pg.wait_for_timeout(200)
        got = await pg.evaluate(f"() => window.__im.G.S.nations[window.__im.G.S.player].techs.includes('{tid}')")
        print('tabs', tabs); print('cards', total, 'techs', ntech, 'duplicates', dup); print('infantry tiers', cols); print('researched', tid, got)
        print('OK' if len(tabs) >= 8 and total == ntech and dup == 0 and len(cols) >= 2 and got else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
