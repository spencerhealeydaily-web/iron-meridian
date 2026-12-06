import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Unit upgrades: research raises the level; the army panel offers a refit; units show stars.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""async () => { const {G, ui} = window.__im; const st = await import('./js/state.js'); const n = G.S.nations[G.S.player]; for (const t of ['inf2', 'inf3']) if (!n.techs.includes(t)) n.techs.push(t);
          window.__a = st.newArmy(G.S, G.S.player, n.cap, ['infantry', 'infantry', 'mech']); ui.openArmy(window.__a); }"""); await pg.wait_for_timeout(300)
        btn = await pg.evaluate("() => document.querySelector('#side [data-act=upgrade]')?.innerText")
        await pg.click('#side [data-act=upgrade]'); await pg.wait_for_timeout(300)
        stars = await pg.evaluate("() => [...document.querySelectorAll('#side .unit small')].map(s => s.textContent).filter(t => t.includes('★'))")
        lv = await pg.evaluate("() => window.__a.u.map(u => u.lv || 0)")
        print('button', btn); print('stars', stars); print('levels', lv)
        print('OK' if btn and all(x >= 2 for x in lv) and stars else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
