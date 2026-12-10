import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        cdp = await ctx.new_cdp_session(pg)
        async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.screenshot(path=os.path.join(OUT, 'm_start.png'))
        await pg.tap('[data-c=USA]'); await pg.tap('[data-act=start]'); await pg.wait_for_timeout(1500)
        res = {}
        res['coarse'] = await pg.evaluate("() => window.__im.map.coarse")
        cv = await pg.locator('#map').bounding_box(); cx, cy = cv['x'] + cv['width'] / 2, cv['y'] + cv['height'] / 2
        # pinch out around the centre
        k0 = await pg.evaluate("() => window.__im.map.cam.k"); w0 = await pg.evaluate(f"() => window.__im.map.toWorld({cv['width']/2}, {cv['height']/2})")
        await touch('touchStart', [(cx - 40, cy), (cx + 40, cy)])
        for i in range(1, 11): await touch('touchMove', [(cx - 40 - i * 8 + 3 * i, cy), (cx + 40 + i * 8 + 3 * i, cy)]); await pg.wait_for_timeout(16)
        await touch('touchEnd', []); await pg.wait_for_timeout(100)
        k1 = await pg.evaluate("() => window.__im.map.cam.k"); w1 = await pg.evaluate(f"() => window.__im.map.toWorld({cv['width']/2 + 30}, {cv['height']/2})")
        res['pinch'] = [round(k0, 2), round(k1, 2), 'anchor drift', round(abs(w1[0] - w0[0]) + abs(w1[1] - w0[1]), 2)]
        # flick
        x0 = await pg.evaluate("() => window.__im.map.globeMain ? window.__im.map.gv.lon0 : window.__im.map.cam.x")
        await touch('touchStart', [(cx, cy)])
        for i in range(1, 7): await touch('touchMove', [(cx - i * 25, cy)]); await pg.wait_for_timeout(12)
        await touch('touchEnd', []); x1 = await pg.evaluate("() => window.__im.map.globeMain ? window.__im.map.gv.lon0 : window.__im.map.cam.x"); await pg.wait_for_timeout(400); x2 = await pg.evaluate("() => window.__im.map.globeMain ? window.__im.map.gv.lon0 : window.__im.map.cam.x")
        res['flick'] = ['released at', round(x1 - x0), 'glided further', round(x2 - x1)]
        # double tap
        k2 = await pg.evaluate("() => window.__im.map.cam.k")
        for _ in range(2): await touch('touchStart', [(cx, cy + 60)]); await touch('touchEnd', []); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(100); k3 = await pg.evaluate("() => window.__im.map.cam.k"); res['double tap k'] = [round(k2, 2), round(k3, 2)]
        # (the double tap's first tap opened a province sheet; close it so it doesn't cover the army)
        await pg.evaluate("() => { const {G,map,ui} = window.__im; ui.close(); map.cam.k = 1; map.focus(G.S.nations[G.S.player].cap, 3); }"); await pg.wait_for_timeout(300)
        # select an army by tap, then long-press a province for the menu
        r = await pg.evaluate("() => { const m = window.__im.map; const r = m.armyRects.find(r => r.a.o === window.__im.G.S.player && r.cx > 30 && r.cx < 360 && r.cy > 120 && r.cy < 650); return r && [r.cx, r.cy, r.a.id]; }")
        await touch('touchStart', [(cv['x'] + r[0], cv['y'] + r[1])]); await touch('touchEnd', []); await pg.wait_for_timeout(350)
        res['tap army'] = await pg.evaluate("() => window.__im.ui.view?.type")
        res['army visible above sheet'] = await pg.evaluate("() => { const {map} = window.__im; const [x, y] = map.toScreen(...map.armyPos(map.selArmy)); const top = document.querySelector('#side').getBoundingClientRect().top - map.cv.getBoundingClientRect().top; return [Math.round(y), Math.round(top), y < top]; }")
        await pg.screenshot(path=os.path.join(OUT, 'm_army_sheet.png'))
        # drag the sheet handle up, then swipe it down to close
        sb = await pg.locator('#side').bounding_box(); hx, hy = sb['x'] + sb['width'] / 2, sb['y'] + 10
        await touch('touchStart', [(hx, hy)])
        for i in range(1, 9): await touch('touchMove', [(hx, hy - i * 30)]); await pg.wait_for_timeout(12)
        await touch('touchEnd', []); await pg.wait_for_timeout(300); h_up = (await pg.locator('#side').bounding_box())['height']
        sb = await pg.locator('#side').bounding_box(); hy = sb['y'] + 10
        await touch('touchStart', [(hx, hy)])
        for i in range(1, 16): await touch('touchMove', [(hx, hy + i * 45)]); await pg.wait_for_timeout(12)
        res['dbg mid-swipe h'] = (await pg.locator('#side').bounding_box())['height']
        await touch('touchEnd', []); await pg.wait_for_timeout(300)
        res['dbg after h'] = await pg.evaluate("() => [document.querySelector('#side').style.height, document.querySelector('#side').className]")
        res['sheet'] = ['before', round(sb['height']), 'after drag up', round(h_up), 'closed by swipe', await pg.evaluate("() => document.querySelector('#side').classList.contains('hidden')")]
        # reselect the army and long-press a nearby province
        await pg.evaluate(f"() => {{ const {{G, ui}} = window.__im; ui.openArmy(G.S.armies.find(a => a.id === {r[2]})); }}"); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { const {map} = window.__im; const a = map.selArmy; const [x, y] = map.toScreen(...map.armyPos(a)); map.cam.y += 170 - y; map.clampCam(); map.camMoved(); }"); await pg.wait_for_timeout(200)
        tgt = await pg.evaluate("() => { const {G,map} = window.__im; const a = map.selArmy; const nb = G.W.provinces[a.loc].nb.find(q => G.S.prov.o[q] === G.S.player); const p = G.W.provinces[nb]; return [...map.toScreen(p.x, p.y), p.n]; }")
        await pg.evaluate("() => { window.__lp = []; const m = window.__im.map; const f = m.onLongPress; m.onLongPress = (...a) => { window.__lp.push(a[0]); f(...a); }; }")
        res['dbg target'] = tgt
        await touch('touchStart', [(cv['x'] + tgt[0], cv['y'] + tgt[1])]); await pg.wait_for_timeout(650); res['dbg lp fired'] = await pg.evaluate('() => JSON.stringify(window.__lp)'); res['dbg ctx'] = await pg.evaluate("() => document.querySelector('#ctx').className"); await touch('touchEnd', []); await pg.wait_for_timeout(150)
        menu = await pg.evaluate("() => { const el = document.querySelector('#ctx'); return el.classList.contains('hidden') ? null : [...el.querySelectorAll('button')].map(b => b.textContent); }")
        await pg.screenshot(path=os.path.join(OUT, 'm_longpress.png'))
        res['long-press menu on ' + tgt[2]] = menu
        if menu: await pg.tap('#ctx button.pri'); await pg.wait_for_timeout(200); res['after Move here'] = await pg.evaluate(f"() => window.__im.G.S.armies.find(a => a.id === {r[2]}).path.length")
        for k, v in res.items(): print(k, v)
        print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
