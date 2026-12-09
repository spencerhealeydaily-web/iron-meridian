import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Missiles: the Air defense map mode, an enemy province's missile panel, firing from the arsenal.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900}); await pg.add_init_script("try { localStorage.setItem('im-modes', 'open') } catch (e) {}")
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js'); const sim = await import('./js/sim.js'); const ms = await import('./js/missiles.js');
          const P = n => G.W.provinces.find(p => p.n === n).id; const mex = G.W.cidx.MEX; if (!sim.atWar(G, G.S.player, mex)) sim.declareWar(G, G.S.player, mex, 'test');
          st.newArmy(G.S, mex, P('Nuevo León'), ['airdef', 'airdef', 'airdef', 'infantry']); ms.buyMissiles(G, G.S.player, 'cruise', 5);
          map.cam.k = 1; map.focus(P('Nuevo León'), 2.4); ui.openProvince(P('Nuevo León')); }""")
        await pg.click('#modes [data-m=airdef]'); await pg.wait_for_timeout(500)
        legend = await pg.evaluate("() => document.querySelector('#legend').innerText.split('\\n')[0]")
        sec = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Missile defense'))?.innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'missiles_airdef.png'))
        await pg.click('#side [data-act=msl][data-k=cruise][data-n="3"]'); await pg.wait_for_timeout(300)
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        left = await pg.evaluate("() => window.__im.G.S.nations[window.__im.G.S.player].msl.cruise")
        await pg.evaluate("async () => { const sim = await import('./js/sim.js'); sim.advance(window.__im.G, 3); }")
        log = await pg.evaluate("() => window.__im.G.S.log.filter(l => /cruise/.test(l.msg)).map(l => l.msg).slice(-1)")
        await pg.click('[data-tab]:last-child') if False else None
        print('legend', legend); print('panel', sec); print('fired', toasts, 'left', left); print('log', log)
        print('OK' if left == 2 and log else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
