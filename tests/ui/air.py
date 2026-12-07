import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Air missions: choose Strike in the wing's panel, tap an enemy province, see the range ring and mission line.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        t = await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js'); const sim = await import('./js/sim.js');
          const P = n => G.W.provinces.find(p => p.n === n).id; const mex = G.W.cidx.MEX; if (!sim.atWar(G, G.S.player, mex)) sim.declareWar(G, G.S.player, mex, 'test');
          window.__w = st.newArmy(G.S, G.S.player, P('Texas'), ['bomber', 'bomber']); st.newArmy(G.S, mex, P('Nuevo León'), ['infantry']);
          map.cam.k = 1; map.focus(P('Texas'), 2.2); ui.openArmy(window.__w); const q = G.W.provinces[P('Nuevo León')]; return map.toScreen(q.x, q.y); }""")
        await pg.wait_for_timeout(300)
        btns = await pg.evaluate("() => [...document.querySelectorAll('#side [data-act=mission]')].map(b => b.textContent)")
        await pg.click('#side [data-act=mission][data-k=strike]'); await pg.wait_for_timeout(150)
        hint = await pg.evaluate("() => document.querySelector('#movehint').innerText")
        await pg.mouse.click(t[0], t[1]); await pg.wait_for_timeout(400)
        mis = await pg.evaluate("() => JSON.stringify(window.__w.mis)")
        note = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Air missions'))?.innerText.replace(/\\n/g, ' | ')")
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        await pg.screenshot(path=os.path.join(OUT, 'air_mission.png'))
        print('buttons', btns); print('hint', hint); print('mission', mis, toasts); print('panel', note)
        print('OK' if mis and 'strike' in mis else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
