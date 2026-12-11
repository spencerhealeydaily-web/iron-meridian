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
        ids = await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js');
          const co = G.W.provinces.find(p => p.n === 'Colorado'), ks = G.W.provinces.find(p => p.n === 'Kansas');
          st.newArmy(G.S, G.S.player, co.id, ['engineer', 'engineer']); map.cam.k = 1; map.focus(co.id, 3); ui.openProvince(co.id); return [co.id, ks.id]; }""")
        await pg.wait_for_timeout(300)
        rows = await pg.evaluate("() => [...document.querySelectorAll('#side .wborder')].map(r => r.innerText.replace(/\\n/g, ' '))")
        btn = pg.locator(f'#side [data-act=wbuild][data-to="{ids[1]}"][data-k=rail]'); title = await btn.get_attribute('title')
        await btn.click(); await pg.wait_for_timeout(300)
        card = await pg.evaluate("() => document.querySelector('#side .qcard')?.innerText.replace(/\\n/g, ' | ')")
        await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 48); }"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=os.path.join(OUT, 'works_building.png'))
        await pg.evaluate("async () => { const {G, ui} = window.__im; const sim = await import('./js/sim.js'); G.S.builds.find(c => !c.done).left = 1; sim.advance(G, 2); ui.renderSide(); }"); await pg.wait_for_timeout(500)
        built = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Roads, bridges'))?.innerText.split('\\n').slice(0, 3).join(' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'works_built.png'))
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        print('build rows:', rows[:5]); print('rail tooltip:', title); print('card:', card); print('after:', built); print('toasts', toasts); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
