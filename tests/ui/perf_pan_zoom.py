import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { const {G,map} = window.__im; map.cam.k = 1; map.focus(G.W.provinces.find(p => p.n === 'Bayern').id, 3); }")
        await pg.wait_for_timeout(500)
        await pg.evaluate("() => { const m = window.__im.map; m.stats.redraws = 0; window.__ft = []; let last = performance.now(); const f = t => { window.__ft.push(t - last); last = t; if (window.__ft.length < 2000) requestAnimationFrame(f); }; requestAnimationFrame(f); }")
        box = await pg.locator('#map').bounding_box(); x, y = box['x'] + 700, box['y'] + 450
        await pg.mouse.move(x, y); await pg.mouse.down()
        for i in range(60): await pg.mouse.move(x - i * 14, y - i * 5); await pg.wait_for_timeout(16)
        await pg.screenshot(path=os.path.join(OUT, f'pan_mid.png'))
        await pg.mouse.up(); await pg.wait_for_timeout(400)
        mid = await pg.evaluate("() => window.__im.map.stats.redraws")
        await pg.mouse.move(x, y); r0 = await pg.evaluate('() => window.__im.map.stats.redraws'); k0 = await pg.evaluate('() => window.__im.map.cam.k')
        for i in range(25): await pg.mouse.wheel(0, -60); await pg.wait_for_timeout(16)
        k1 = await pg.evaluate('() => window.__im.map.cam.k'); r1 = await pg.evaluate('() => window.__im.map.stats.redraws'); print('zoom k', round(k0,2), '->', round(k1,2), 'redraws during zoom', r1 - r0)
        await pg.screenshot(path=os.path.join(OUT, f'zoom_mid.png')); await pg.wait_for_timeout(400)
        await pg.screenshot(path=os.path.join(OUT, f'zoom_settled.png'))
        r = await pg.evaluate("() => { const ft = window.__ft.slice(5).sort((a,b)=>a-b); return { frames: ft.length, median: +ft[ft.length>>1].toFixed(1), p95: +ft[Math.floor(ft.length*0.95)].toFixed(1), redraws: window.__im.map.stats.redraws }; }")
        print('redraws after pan', mid, r, 'ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
