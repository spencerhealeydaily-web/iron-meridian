import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Sea zones: click open water to get the zone panel, send a fleet there by right-click, and watch a convoy cross.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        z = await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js');
          const ny = G.W.provinces.find(p => p.n === 'New York').id; window.__f = st.newArmy(G.S, G.S.player, ny, ['navy', 'navy']);
          const z = G.W.edges[ny].find(e => e.to >= G.W.P).to; let far = z; for (const e of G.W.edges[z]) if (e.to >= G.W.P && G.W.provinces[e.to].x > G.W.provinces[far].x) far = e.to;
          map.cam.k = 1; map.focus(far, 4); return { far, name: G.W.provinces[far].n, sx: map.toScreen(G.W.provinces[far].x, G.W.provinces[far].y) }; }""")
        await pg.wait_for_timeout(300)
        x, y = z['sx']
        await pg.mouse.click(x, y); await pg.wait_for_timeout(300)
        panel = await pg.evaluate("() => document.querySelector('#side .kick')?.innerText + ' | ' + document.querySelector('#side .ttl')?.innerText + ' | ' + [...document.querySelectorAll('#side .row')].map(r => r.innerText.replace(/\\n/g, ': ')).join(' / ')")
        await pg.screenshot(path=os.path.join(OUT, 'sea_zone_panel.png'))
        await pg.evaluate("() => { const {ui} = window.__im; ui.openArmy(window.__f); }"); await pg.wait_for_timeout(200)
        await pg.mouse.click(x, y, button='right'); await pg.wait_for_timeout(300)
        order = await pg.evaluate("() => { const f = window.__f; const {G} = window.__im; return { path: f.path.length, dest: f.path.length ? f.path[f.path.length - 1] : null, sea: f.path.every(p => p >= G.W.P) }; }")
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); for (let h = 0; h < 96 && window.__f.path.length; h++) sim.advance(G, 1); }")
        await pg.wait_for_timeout(300)
        at = await pg.evaluate("() => window.__f.loc")
        await pg.evaluate("() => { const {ui} = window.__im; ui.openArmy(window.__f); }"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, 'sea_zone_fleet.png'))
        title = await pg.evaluate("() => document.querySelector('#side .ttl')?.innerText")
        print('zone', z['far'], z['name']); print('panel:', panel); print('order:', order, toasts); print('fleet at', at, 'target', z['far'], '->', title)
        print('OK' if order['dest'] == z['far'] and order['sea'] and at == z['far'] and 'sea zone' in panel.lower() else 'MISMATCH')
        print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
