import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# World news: let two weeks pass, open the World news tab, check the feed, blocs and a briefing.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 24 * 15); }")
        await pg.wait_for_timeout(300)
        badge = await pg.evaluate("() => { window.__im.ui.renderBadges(); return document.querySelector('#dock [data-tab=news] .badge').textContent; }")
        await pg.evaluate("() => { const {G} = window.__im; G.S.ev = G.S.ev || { dis: [] }; G.S.ev.pan = { name: 'test flu', o: G.S.player, t: G.S.t, sev: 1, hit: [G.S.player], vac: G.S.t + 24 * 90 }; }")
        await pg.click('#dock [data-tab=news]'); await pg.wait_for_timeout(300)
        items = await pg.evaluate("() => [...document.querySelectorAll('#drawer .news b')].slice(0, 4).map(b => b.textContent)")
        blocs = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Blocs'))?.innerText.split('\\n').slice(0, 4)")
        await pg.click('#drawer [data-act=brief]'); await pg.wait_for_timeout(600)
        brief = await pg.evaluate("() => [...document.querySelectorAll('#drawer .brief b')].map(b => b.textContent)")
        await pg.click('#drawer [data-act=nf][data-k=cable]'); await pg.wait_for_timeout(200)
        cables = await pg.evaluate("() => document.querySelectorAll('#drawer .news.cable').length")
        await pg.screenshot(path=os.path.join(OUT, 'world_news.png'))
        evs = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('World events'))?.innerText.replace(/\\n/g, ' | ').slice(0, 200)"); print('events', evs)
        print('badge', badge); print('news', items); print('blocs', blocs); print('brief', brief); print('statements', cables)
        print('OK' if items and brief and blocs else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
