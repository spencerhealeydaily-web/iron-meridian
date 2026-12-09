# Phases 19-20: the Laws and society tab (law book, votes, courts, values, religion, movements).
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
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].money += 50; G.S.speed = 120; G.S.paused = false; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; const mx = G.W.cidx.MEX, us = G.S.player; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('#dock [data-tab=laws]'); await pg.wait_for_timeout(300)
        txt = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('law book, society and religion shown', 'The law book' in txt and 'Your society' in txt and 'Religion' in txt and 'Social movements' in txt, len(txt))
        await pg.click('#drawer [data-act=lcat][data-k=rights]'); await pg.wait_for_timeout(150)
        txt = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('rights category opens', 'Speech' in txt, '')
        btn = pg.locator('#drawer [data-act=lprop][data-k=speech]:not([disabled])').first
        await btn.click(); await pg.wait_for_timeout(150)
        pend = await pg.evaluate("() => window.__im.G.S.soc.nat[window.__im.G.S.player].pending.map(p => p.k)")
        txt = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('a proposal goes to Congress for a vote', 'speech' in pend and 'Vote in' in txt, pend)
        await pg.click('#drawer [data-act=lrel][data-k=fund][data-v="2"]'); await pg.wait_for_timeout(120)
        f = await pg.evaluate("() => window.__im.G.S.soc.nat[window.__im.G.S.player].fund")
        check('religious funding set', f == 2, f)
        await pg.evaluate("() => { const x = window.__im.G.S.soc.nat[window.__im.G.S.player]; x.moves.push({ id: 777, k: 'youth', str: 35 }); }")
        await pg.click('#drawer [data-act=lcat][data-k=social]'); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=lmove][data-id="777"][data-how=coopt]'); await pg.wait_for_timeout(150)
        mv = await pg.evaluate("() => (window.__im.G.S.soc.nat[window.__im.G.S.player].moves.find(m => m.id === 777) || {str: 0}).str")
        check('a movement is co-opted', mv < 35, mv)
        await pg.click('#drawer [data-act=lpack]'); await pg.wait_for_timeout(150)
        pk = await pg.evaluate("() => window.__im.G.S.soc.nat[window.__im.G.S.player].packed")
        check('courts packed', pk, pk)
        await pg.screenshot(path=os.path.join(OUT, 'laws_tab.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
