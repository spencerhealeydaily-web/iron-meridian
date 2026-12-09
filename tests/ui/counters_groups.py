import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 850}); await pg.add_init_script("try { localStorage.setItem('im-modes', 'open') } catch (e) {}")
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        await pg.evaluate("() => { const {G,map} = window.__im; const W = G.W; map.focus(W.provinces.find(p => p.n === 'Pennsylvania').id, 2.4); }")
        await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(OUT, f'counters.png'))
        box = await pg.locator('#map').bounding_box(); ox, oy = box['x'], box['y']
        # shift-drag box over the northeast
        await pg.keyboard.down('Shift'); await pg.mouse.move(ox + 380, oy + 250); await pg.mouse.down(); await pg.mouse.move(ox + 600, oy + 380, steps=5); await pg.mouse.move(ox + 900, oy + 560, steps=5)
        await pg.screenshot(path=os.path.join(OUT, f'boxing.png')); await pg.mouse.up(); await pg.keyboard.up('Shift'); await pg.wait_for_timeout(300)
        g = await pg.evaluate("() => { const v = window.__im.ui.view; return v && v.type + ':' + (v.list ? v.list.length : 1); }")
        # hover a destination to preview the group, then right-click
        dest = await pg.evaluate("() => { const {G,map} = window.__im; const p = G.W.provinces.find(p => p.n === 'Ohio'); return map.toScreen(p.x, p.y); }")
        await pg.mouse.move(ox + dest[0], oy + dest[1], steps=3); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, f'group_preview.png'))
        ids = await pg.evaluate("() => window.__im.ui.view.list.map(a => a.id)")
        await pg.mouse.click(ox + dest[0], oy + dest[1], button='right'); await pg.wait_for_timeout(150)
        moving = await pg.evaluate(f"() => window.__im.G.S.armies.filter(a => {ids}.includes(a.id) && a.path.length).length")
        cleared = await pg.evaluate("() => window.__im.ui.view == null")
        print('selection cleared after the order', cleared)
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent)")
        # open the biggest army, split by type via the panel, then merge back
        await pg.evaluate("() => { const {G,ui} = window.__im; const a = G.S.armies.filter(a => a.o === G.S.player && new Set(a.u.map(u=>u.t)).size > 1 && !a.path.length).sort((x,y)=>y.u.length-x.u.length)[0]; ui.openArmy(a); }")
        await pg.wait_for_timeout(200); await pg.screenshot(path=os.path.join(OUT, f'army_panel.png'))
        await pg.click('#side [data-act=take][data-d="1"] >> nth=0'); await pg.click('#side [data-act=split]'); await pg.wait_for_timeout(150)
        after_split = await pg.evaluate("() => { const v = window.__im.ui.view; return v.type + ':' + (v.list||[]).map(a=>a.u.length).join('+'); }")
        await pg.click('#side [data-act=gmerge]'); await pg.wait_for_timeout(150)
        after_merge = await pg.evaluate("() => { const v = window.__im.ui.view; return v.type + ':' + (v.a ? v.a.u.length : ''); }")
        await pg.click('#boxBtn'); on = await pg.evaluate("() => window.__im.map.boxMode")
        await pg.mouse.move(ox + 380, oy + 250); await pg.mouse.down(); await pg.mouse.move(ox + 900, oy + 560, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(150)
        off = await pg.evaluate("() => [window.__im.map.boxMode, window.__im.ui.view && window.__im.ui.view.type]")
        print('group', g, 'moving', moving, toasts[-1:], 'split', after_split, 'merge', after_merge, 'boxbtn', on, off, 'ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
