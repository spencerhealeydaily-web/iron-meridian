import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 850})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        # pick the largest player land army, center the camera on it, zoom in
        info = await pg.evaluate('''() => { const {G,map,ui} = window.__im; const P = G.S.player;
          const a = G.S.armies.filter(a => a.o === P && a.u.every(u => !['air','naval'].includes(window.__im.G.W && 'x'))).sort((x,y)=>y.u.length-x.u.length)[0];
          map.focus(a.loc, 6); map.draw(performance.now()); const [x,y] = map.toScreen(...map.armyPos(a));
          const W = G.W; const nb = W.provinces[a.loc].nb[0]; const [tx,ty] = map.toScreen(W.provinces[nb].x, W.provinces[nb].y);
          return {id:a.id, x, y, tx, ty, nb}; }''')
        await pg.wait_for_timeout(300)
        # armyRects are recomputed every frame; find the marker for that army
        r = await pg.evaluate(f'() => {{ const r = window.__im.map.armyRects.find(r => r.a.id === {info["id"]}); return r && [r.x + r.w/2, r.y + r.h/2]; }}')
        box = await pg.locator('#map').bounding_box()
        sx, sy = box['x'] + r[0], box['y'] + r[1]; tx, ty = box['x'] + info['tx'] + 60, box['y'] + info['ty'] + 40
        # as in Call of War: left-click selects, hovering previews the route, right-click orders the move
        await pg.mouse.click(sx, sy); await pg.wait_for_timeout(150); await pg.mouse.move(tx, ty, steps=8)
        await pg.wait_for_timeout(250); pv = await pg.evaluate('() => { const p = window.__im.map.preview; const it = p && p.items[0]; return p && {dest:p.dest, len: it.path && it.path.length, days: it.days}; }')
        await pg.screenshot(path=os.path.join(OUT, f'drag_preview.png'))
        await pg.mouse.click(tx, ty, button='right'); await pg.wait_for_timeout(300)
        moving = await pg.evaluate(f'() => {{ const a = window.__im.G.S.armies.find(a => a.id === {info["id"]}); return a && a.path.length; }}')
        # speed up and sample the marker position over time to confirm it glides
        await pg.evaluate('() => { window.__im.G.S.speed = 120; window.__im.G.S.paused = false; }')
        xs = []
        for i in range(6):
            await pg.wait_for_timeout(200)
            xs.append(await pg.evaluate(f'() => {{ const m = window.__im.map; const a = window.__im.G.S.armies.find(a => a.id === {info["id"]}); return a && m.armyPos(a).map(v => +v.toFixed(3)); }}'))
        await pg.screenshot(path=os.path.join(OUT, f'moving.png'))
        # hover preview + right-click shift waypoint
        await pg.mouse.move(tx + 120, ty + 60); await pg.wait_for_timeout(200)
        hov = await pg.evaluate('() => !!window.__im.map.preview')
        print('preview', pv, 'moving path len', moving, 'hover preview', hov)
        print('positions', xs)
        print('ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
