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
        await pg.click('[data-c=IND]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        date = await pg.evaluate("() => document.querySelector('#date').textContent")
        await pg.evaluate("() => { const {G, ui, map} = window.__im; const p = G.W.provinces.find(p => p.n === 'Valais'); map.cam.k = 1; map.focus(p.id, 2.6); ui.openProvince(p.id); }")
        await pg.wait_for_timeout(500)
        terr = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Terrain'))?.innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'seasons_alps_winter.png'))
        r = await pg.evaluate("""async () => { const {G} = window.__im; const st = await import('./js/state.js'); const sim = await import('./js/sim.js');
          const la = G.W.provinces.find(p => p.n === 'Ladakh'), jk = G.W.provinces.find(p => p.n === 'Jammu and Kashmir');
          const a = st.newArmy(G.S, G.S.player, la.id, ['armor']); const e = G.W.edges[la.id].find(e => e.to === jk.id);
          const res = sim.moveArmy(G, a, jk.id); return [e.sn?.closed, res.ok, res.terrain?.short || null, (res.msg || '').slice(0, 120)]; }""")
        print('date:', date); print('Valais terrain:', (terr or '')[:420]); print('armor Ladakh -> Jammu and Kashmir in December:', r); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
