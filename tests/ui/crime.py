# Phase 17: the Crime and drugs tab (numbers, routes, policies, action abroad) and the Crime map mode.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900}); await pg.add_init_script("try { localStorage.setItem('im-modes', 'open') } catch (e) {}")
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; G.S.nations[G.S.player].money += 50; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('[data-tab=crime]'); await pg.wait_for_timeout(300)
        txt = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('overdoses, homicides and routes shown', 'Overdose deaths' in txt and 'Homicides' in txt and 'Mexico' in txt, len(txt))
        await pg.click('#drawer [data-act=cpol][data-k=police][data-d="1"]'); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=cpol][data-k=law][data-v=decrim]'); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=cpol][data-k=aml]'); await pg.wait_for_timeout(150)
        pol = await pg.evaluate("() => { const c = window.__im.G.S.crime.nat[window.__im.G.S.player]; return [c.police, c.law, c.aml]; }")
        check('policies change', pol[0] == 2 and pol[1] == 'decrim', pol)
        mx = await pg.evaluate("() => window.__im.G.W.cidx.MEX")
        await pg.click(f'#drawer [data-act=cdesig][data-n="{mx}"]'); await pg.wait_for_timeout(150)
        des = await pg.evaluate(f"() => window.__im.G.S.crime.nat[window.__im.G.S.player].desig.includes({mx})")
        check('designating Mexico\'s cartels', des)
        strike_on = await pg.evaluate(f"() => !document.querySelector('#drawer [data-act=cstrike][data-n=\"{mx}\"]').disabled")
        check('strikes become possible after designation', strike_on)
        await pg.screenshot(path=os.path.join(OUT, 'crime_tab.png'))
        await pg.click('#modes [data-m=crime]'); await pg.wait_for_timeout(500)
        leg = await pg.evaluate("() => document.querySelector('#legend').textContent")
        check('crime map mode and legend', 'Organised crime' in leg, leg[:40])
        await pg.screenshot(path=os.path.join(OUT, 'crime_map.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
