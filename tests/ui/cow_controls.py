# Call of War-style controls: select an army, its route follows the mouse, a click sends it; the selected army again
# lets go; Earth and planet maps wrap east–west like a globe; short hops go by land, not by sea.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8774'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8774/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        J = lambda js: pg.evaluate(js)
        await J("() => { window.__im.G.S.paused = true; document.querySelector('#modal').className = 'hidden'; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        info = await J("""() => { const { G, ui } = window.__im; const m = ui.map; const a = G.S.armies.find(x => x.o === G.S.player && G.W.provinces[x.loc].c === 'USA' && !x.path.length && G.W.provinces[x.loc].nb.some(q => q < G.W.P && G.S.prov.o[q] === G.S.player));
          m.focus(a.loc, 6); const nb = G.W.provinces[a.loc].nb.find(q => q < G.W.P && G.S.prov.o[q] === G.S.player); const q = G.W.provinces[nb]; const [x, y] = m.toScreen(q.x, q.y); const r = m.armyRects.find(z => z.a === a) || null; return { id: a.id, loc: a.loc, nb, x, y }; }""")
        await pg.wait_for_timeout(400)
        ar = await J(f"() => {{ const r = window.__im.ui.map.armyRects.find(z => z.a.id === {info['id']}); return r && {{ x: r.x + r.w / 2, y: r.y + r.h / 2 }}; }}")
        await pg.mouse.click(ar['x'], ar['y'] + 54); await pg.wait_for_timeout(300)
        sel = await J(f"() => window.__im.ui.selected().map(a => a.id)")
        check('a click selects our army', sel == [info['id']], sel)
        await pg.mouse.move(info['x'], info['y'] + 54); await pg.wait_for_timeout(120); await pg.mouse.move(info['x'] + 2, info['y'] + 55); await pg.wait_for_timeout(200)
        pv = await J("() => { const p = window.__im.ui.map.preview; return p && p.dest; }")
        check('its route follows the mouse', pv == info['nb'], pv)
        await pg.mouse.click(info['x'] + 2, info['y'] + 55); await pg.wait_for_timeout(300)
        dest = await J(f"() => {{ const a = window.__im.G.S.armies.find(x => x.id === {info['id']}); return a.path.at(-1); }}")
        check('a click on the map sends it there', dest == info['nb'], dest)
        path = await J(f"async () => {{ const sim = await import('./js/sim.js'); const {{ G }} = window.__im; const a = G.S.armies.find(x => x.id === {info['id']}); return a.path.every(q => q < G.W.P); }}")
        check('a hop next door goes by land, not round by sea', path, path)
        sel = await J(f"() => {{ const {{ G, ui }} = window.__im; const a = G.S.armies.find(x => x.id === {info['id']}); ui.openArmy(a); ui.onMapClick({{ army: a }}, {{}}); return ui.selected().length; }}")
        check('clicking the selected army again lets go of it', sel == 0, sel)
        # the menu switch
        await J("() => { window.__im.ui.menu(); }"); await pg.wait_for_timeout(200); await pg.click('#modal [data-m=clickmove]'); await pg.wait_for_timeout(200)
        cm = await J("() => [window.__im.ui.clickMove, localStorage.getItem('im-clickmove')]")
        check('click-to-move can be switched off in the Menu', cm == [False, '0'], cm)
        await pg.click('#modal [data-m=clickmove]'); await pg.wait_for_timeout(100); await J("() => window.__im.ui.closeModal()")
        # Earth wraps: drag far east and back, the camera stays tidy and the map keeps drawing
        await J("() => { const m = window.__im.ui.map; m.cam.k = m.minK() * 1.6; m.clampCam(); m.camMoved(); }"); await pg.wait_for_timeout(300)
        for i in range(8):
            await pg.mouse.move(1200, 450); await pg.mouse.down(); await pg.mouse.move(200, 450, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(80)
        cx = await J("() => { const m = window.__im.ui.map; return [m.cam.x, m.G.W.w * m.cam.k, m.vw]; }")
        check('Earth turns like a globe: drag as far as you like', -cx[1] <= cx[0] <= cx[2], cx)
        hit = await J("() => { const { G, ui } = window.__im; const m = ui.map; const q = G.W.provinces[G.S.nations[G.S.player].cap]; const mw = G.W.w * m.cam.k; let x = q.x * m.cam.k + m.cam.x; while (x < 0) x += mw; while (x > m.vw) x -= mw; m.cam.y = m.vh / 2 - q.y * m.cam.k; m.clampCam(); const y = q.y * m.cam.k + m.cam.y; return x >= 0 && x <= m.vw ? m.pick(x, y).prov === G.S.nations[G.S.player].cap : 'offscreen'; }")
        check('clicks still find provinces after going round', hit is True, hit)
        # planet maps wrap inside their frame
        await J("() => document.querySelector('#frontBtn').click()"); await pg.wait_for_timeout(300)
        await J("() => window.__im.ui.front.setBody('mars')"); await pg.wait_for_timeout(500)
        l0 = await J("() => window.__im.ui.front.view.lon0")
        for i in range(5):
            await pg.mouse.move(800, 450); await pg.mouse.down(); await pg.mouse.move(300, 450, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(80)
        l1 = await J("() => window.__im.ui.front.view.lon0")
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(100)
        l2 = await J("() => window.__im.ui.front.view.lon0")
        st = await J("() => { const f = window.__im.ui.front; const o = f.gview(); return [Math.round(o.r), f.hit(o.cx, o.cy)?.region]; }")
        check('a planet is a globe you turn by dragging and with the arrow keys', l1 != l0 and l2 != l1 and st[1] is not None and st[1] >= 0, (l0, l1, l2, st))
        check('the planet globe is large', st[0] > 400, st[0])
        # the Earth's globe view
        await J("() => window.__im.ui.front.toggle(false)"); await pg.wait_for_timeout(200)
        await pg.click('#globeBtn'); await pg.wait_for_timeout(1200)
        g0 = await J("() => [window.__im.ui.map.globeOn, window.__im.ui.map.gv.lon0]")
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(100)
        g1 = await J("() => window.__im.ui.map.gv.lon0")
        await pg.mouse.click(700, 480); await pg.wait_for_timeout(500)
        g2 = await J("() => [window.__im.ui.map.globeOn, window.__im.ui.map.cam.k >= 3]")
        check('the Earth globe: open it, turn it with the arrow keys, click to go down to the map', g0[0] is True and g1 != g0[1] and g2 == [False, True], (g0, g1, g2))
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
