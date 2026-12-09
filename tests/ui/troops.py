# The troop filter: everyone, ours and enemies, or ours only.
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
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].money += 50; G.S.speed = 120; G.S.paused = false; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; const mx = G.W.cidx.MEX, us = G.S.player; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        J = lambda js: pg.evaluate(js)
        await J("() => { const { G, map } = window.__im; const P = G.S.player; const can = G.W.cidx.CAN, mex = G.W.cidx.MEX; G.declareWar(P, mex); for (const a of G.S.armies) if (a.o === can || a.o === mex) { G.intel = G.intel || {}; } map.cam.k = 1.2; map.invalidate?.(); }")
        await pg.wait_for_timeout(600)
        count = "() => { const { G, map } = window.__im; const P = G.S.player; const own = r => { const a = r.army || r.a || r; return a?.o ?? (r.list ? r.list[0].o : null); }; const rs = map.armyRects; return { n: rs.length, others: rs.filter(r => { const o = own(r); return o != null && o !== P; }).length, peace: rs.filter(r => { const o = own(r); return o != null && o !== P && !G.atWar(o, P); }).length }; }"
        a = await J(count)
        await pg.click('#troopBtn'); await pg.wait_for_timeout(500); b2 = await J(count); t1 = await J("() => document.querySelector('#troopBtn').textContent")
        await pg.click('#troopBtn'); await pg.wait_for_timeout(500); c = await J(count); t2 = await J("() => document.querySelector('#troopBtn').textContent")
        await pg.click('#troopBtn'); await pg.wait_for_timeout(300); t3 = await J("() => document.querySelector('#troopBtn').textContent"); st = await J("() => localStorage.getItem('war.troops')")
        check('ours + enemies hides forces of countries at peace with us', b2['peace'] == 0 and t1 == 'Troops: ours + enemies', [a, b2, t1])
        check('ours only hides every other force', c['others'] == 0 and t2 == 'Troops: ours', [c, t2])
        check('back to everyone, remembered', t3 == 'Troops: all' and st == 'all', [t3, st])
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
