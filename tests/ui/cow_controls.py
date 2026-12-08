# Call of War-style controls: left-click selects, left-drag pans, right-drag lassos, right-click orders,
# Shift-click adds to the selection, Attack mode only takes enemy targets, attack routes are marked red.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 850})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'ERR_TUNNEL' not in m.text and errs.append(m.text))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; }")
        box = await pg.locator('#map').bounding_box(); ox, oy = box['x'], box['y']
        async def marks():
            return await pg.evaluate("() => { const {G,map} = window.__im; map.draw(performance.now()); return map.armyRects.filter(r => r.a.o === G.S.player && r.cx > 200 && r.cx < 1200 && r.cy > 120 && r.cy < 700).map(r => ({id: r.a.id, x: r.cx, y: r.cy})); }")
        await pg.evaluate("() => { const {G,map} = window.__im; map.focus(G.W.cidx && G.S.nations[G.S.player].cap, 3.2); }"); await pg.wait_for_timeout(300)
        ms = await marks(); ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        check('armies on screen', len(ms) >= 3, len(ms))
        a0 = ms[0]
        await pg.mouse.click(ox + a0['x'], oy + a0['y']); await pg.wait_for_timeout(150)
        v = await pg.evaluate("() => { const v = window.__im.ui.view; return v && [v.type, v.a?.id]; }")
        check('left-click selects the army', v and v[0] == 'army', v)
        bar = await pg.evaluate("() => [...document.querySelectorAll('#side .orders .ord')].map(b => b.dataset.act)")
        check('order bar', bar[:2] == ['move', 'attack'] and 'stop' in bar and 'half' in bar, bar)
        check('panel docks bottom-left', await pg.evaluate("() => document.querySelector('#side').classList.contains('unitpanel')"))
        # left-drag pans, and does not move the army
        cam0 = await pg.evaluate("() => [window.__im.map.cam.x, window.__im.map.cam.y]")
        await pg.mouse.move(ox + a0['x'], oy + a0['y']); await pg.mouse.down(); await pg.mouse.move(ox + a0['x'] + 120, oy + a0['y'] + 40, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(150)
        cam1 = await pg.evaluate("() => [window.__im.map.cam.x, window.__im.map.cam.y]")
        moved = await pg.evaluate(f"() => window.__im.G.S.armies.find(a => a.id === {a0['id']}).path.length")
        check('left-drag pans the map', abs(cam1[0] - cam0[0]) > 80, (cam0, cam1)); check('left-drag gives no order', moved == 0, moved)
        # right-drag lasso round everything in the middle of the screen
        ms = await marks()
        pts = [(260, 160), (1180, 150), (1190, 690), (250, 700)]
        await pg.mouse.move(ox + pts[0][0], oy + pts[0][1]); await pg.mouse.down(button='right')
        for x, y in pts[1:] + [pts[0]]: await pg.mouse.move(ox + x, oy + y, steps=8)
        await pg.screenshot(path=os.path.join(OUT, 'lasso.png'))
        await pg.mouse.up(button='right'); await pg.wait_for_timeout(200)
        g = await pg.evaluate("() => { const v = window.__im.ui.view; return v && v.type === 'group' ? v.list.length : v && v.type; }")
        check('right-drag lasso selects a group', isinstance(g, int) and g >= min(3, len(ms)), (g, len(ms)))
        check('lasso order bar', await pg.evaluate("() => !!document.querySelector('#side .orders [data-act=gstop]')"))
        # Shift-click takes one out of the group
        ms = await marks(); one = ms[0]
        await pg.keyboard.down('Shift'); await pg.mouse.click(ox + one['x'], oy + one['y']); await pg.keyboard.up('Shift'); await pg.wait_for_timeout(150)
        g2 = await pg.evaluate("() => { const v = window.__im.ui.view; return v && v.type === 'group' ? v.list.length : v && v.type === 'army' ? 1 : 0; }")
        check('Shift-click removes from the selection', g2 == g - 1, (g, g2))
        # attack: go to war with Mexico, select an army, hover a Mexican province, see a red route
        res = await pg.evaluate("""() => { const {G,map,ui} = window.__im; const P = G.S.player; const M = G.W.cidx.MEX; window.__im.hooks?.declareWar?.(M);
          if (!G.warSet.has(P * G.W.N + M)) { G.warSet.add(P * G.W.N + M); G.warSet.add(M * G.W.N + P); }
          const a = G.S.armies.filter(a => a.o === P && !a.u.some(u => ['fighter','bomber','drone','destroyer','carrier','sub','heli'].includes(u.t))).sort((x, y) => G.W.provinces[y.loc].y - G.W.provinces[x.loc].y)[0];
          let t = null; for (let p = 0; p < G.W.P; p++) if (G.S.prov.o[p] === M) { t = p; break; }
          ui.openArmy(a); map.setPreview([a], t); const pv = map.preview; const usp = (() => { for (let p = 0; p < G.W.P; p++) if (G.S.prov.o[p] === P && p !== a.loc) return p; })();
          map.setPreview([a], usp); const pv2 = map.preview; return { atk: pv && pv.attack, own: pv2 && pv2.attack, t, usp, id: a.id }; }""")
        check('enemy target previews as an attack', res['atk'] is True, res); check('own ground previews as a move', res['own'] is False, res)
        await pg.click('#side .orders [data-act=attack]'); hint = await pg.inner_text('#movehint')
        check('attack mode hint', 'attack' in hint.lower(), hint)
        r = await pg.evaluate(f"() => {{ const ui = window.__im.ui; ui.onMapClick({{prov: {res['usp']}}}, {{}}); return [ui.moveMode, window.__im.G.S.armies.find(a => a.id === {res['id']}).path.length]; }}")
        check('attack mode refuses a friendly target', r[0] is True and r[1] == 0, r)
        r = await pg.evaluate(f"() => {{ const ui = window.__im.ui; ui.onMapClick({{prov: {res['t']}}}, {{}}); return [ui.moveMode, window.__im.G.S.armies.find(a => a.id === {res['id']}).path.length]; }}")
        check('attack mode sends the army at the enemy', r[0] is False and r[1] > 0, r)
        check('the order clears the selection', await pg.evaluate("() => window.__im.ui.view == null"))
        await pg.evaluate(f"() => {{ const {{G,map}} = window.__im; map.focus({res['t']}, 3); map.setPreview([G.S.armies.find(a => a.id === {res['id']})], {res['t']}); }}"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, 'attack_preview.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
