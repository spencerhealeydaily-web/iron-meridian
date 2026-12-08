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
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        pts = await pg.evaluate('''() => { const {G,map,ui} = window.__im; const W = G.W, P = G.S.player;
          const a = G.S.armies.filter(a => a.o === P).sort((x,y)=>y.u.length-x.u.length)[0]; ui.openArmy(a); map.focus(a.loc, 2.2);
          const byName = n => W.provinces.find(p => p.n === n && p.c === 'USA');
          const f = p => map.toScreen(p.x, p.y); return {id: a.id, from: W.provinces[a.loc].n, t1: f(byName('Illinois')), t2: f(byName('Georgia'))}; }''')
        box = await pg.locator('#map').bounding_box(); ox, oy = box['x'], box['y']
        await pg.mouse.move(ox + pts['t1'][0], oy + pts['t1'][1], steps=4); await pg.wait_for_timeout(200)
        hov = await pg.evaluate('() => { const p = window.__im.map.preview; const it = p && p.items[0]; return it && {len: it.path && it.path.length, days: +it.days.toFixed(2)}; }')
        await pg.screenshot(path=os.path.join(OUT, f'hover.png'))
        await pg.mouse.click(ox + pts['t1'][0], oy + pts['t1'][1], button='right'); await pg.wait_for_timeout(100)
        l1 = await pg.evaluate(f'() => window.__im.G.S.armies.find(a => a.id === {pts["id"]}).path.length')
        # the order cleared the selection (as in Call of War): select the army again, then Shift adds a waypoint
        await pg.evaluate(f"() => {{ const {{G, ui}} = window.__im; ui.openArmy(G.S.armies.find(a => a.id === {pts['id']})); }}")
        await pg.keyboard.down('Shift'); await pg.mouse.move(ox + pts['t2'][0], oy + pts['t2'][1], steps=4); await pg.wait_for_timeout(150)
        await pg.screenshot(path=os.path.join(OUT, f'waypoint.png'))
        await pg.mouse.click(ox + pts['t2'][0], oy + pts['t2'][1], button='right'); await pg.keyboard.up('Shift'); await pg.wait_for_timeout(100)
        l2 = await pg.evaluate(f'() => {{ const a = window.__im.G.S.armies.find(a => a.id === {pts["id"]}); return [a.path.length, window.__im.G.W.provinces[a.path.at(-1)].n]; }}')
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent)")
        print('from', pts['from'], 'hover', hov, 'after right-click', l1, 'after shift', l2, toasts, 'ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
