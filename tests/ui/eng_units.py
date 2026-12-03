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
        rec = await pg.evaluate("""() => { const {G, ui} = window.__im; const n = G.S.nations[G.S.player]; n.techs.push('crane1', 'rope1'); ui.openProvince(n.cap);
          return [...document.querySelectorAll('#side [data-act=recruit]')].map(b => b.querySelector('b').textContent + (b.disabled ? ' (x)' : '')); }""")
        await pg.click('#side [data-act=recruit][data-t=engineer]'); await pg.wait_for_timeout(100)
        q = await pg.evaluate("() => { const {G} = window.__im; return G.S.prov.q[G.S.nations[G.S.player].cap].map(x => x.id); }")
        await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js'); const n = G.S.nations[G.S.player];
          const a = st.newArmy(G.S, G.S.player, n.cap, ['armor', 'armor', 'infantry', 'engineer', 'bridging', 'crane', 'ropeway', 'heli']); map.focus(n.cap, 3); ui.openArmy(a); }""")
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, 'eng_units_army.png'))
        print('recruit list:', rec, '| queued:', q, '| ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
