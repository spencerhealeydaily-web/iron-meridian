import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 850})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=ITA]') if await pg.locator('[data-c=ITA]').count() else None
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        print('relief loaded', await pg.evaluate("() => !!window.__im.map.relief"), 'towns', await pg.evaluate("() => window.__im.G.W.towns.length"))
        shots = [('world', None, None), ('alps', 'Trentino-South Tyrol', 2.2), ('alps_close', 'Trentino-South Tyrol', 5), ('usa_east', 'Pennsylvania', 3.2), ('himalaya', None, None)]
        for name, prov, k in shots:
            if name == 'world': await pg.evaluate("() => { const m = window.__im.map; m.fitWorld(); m.clampCam(); m.invalidate(); }")
            elif name == 'himalaya': await pg.evaluate("() => { const {G,map} = window.__im; const p = G.W.provinces.find(p => p.c === 'NPL'); map.cam.k = 1; map.focus(p.id, 2.4); }")
            else: await pg.evaluate(f"() => {{ const {{G,map}} = window.__im; const p = G.W.provinces.find(p => p.n.includes('{prov.split('-')[0]}')) ; map.cam.k = 1; map.focus(p.id, {k}); }}")
            await pg.wait_for_timeout(500); await pg.screenshot(path=os.path.join(OUT, f'vis_{name}.png'))
        t0 = await pg.evaluate("() => { const m = window.__im.map; const t = performance.now(); for (let i = 0; i < 10; i++) { m.invalidate(); m.draw(performance.now()); } return (performance.now() - t) / 10; }")
        print('full redraw ms', round(t0, 1), 'ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
