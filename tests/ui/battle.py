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
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        # stage: war with Mexico, a US army and a Mexican army in a border province
        loc = await pg.evaluate("""async () => { const {G,map} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js');
          const P = G.S.player, mx = G.W.cidx.MEX; sim.declareWar(G, P, mx, 'test');
          const p = G.W.provinces.find(p => p.c === 'MEX' && p.nb.some(q => G.W.provinces[q].c === 'USA'));
          st.newArmy(G.S, P, p.id, ['armor','armor','infantry','infantry','artillery','mech']); st.newArmy(G.S, mx, p.id, ['infantry','infantry','infantry','militia','artillery']);
          map.ownersChanged(); map.cam.k = 1; map.focus(p.id, 4); G.S.speed = 120; G.S.paused = false; return p.id; }""")
        await pg.wait_for_timeout(3000); await pg.screenshot(path=os.path.join(OUT, f'battle_map.png'))
        fl = await pg.evaluate("() => window.__im.map.floats.length")
        # click the battle marker
        r = await pg.evaluate(f"() => {{ const r = window.__im.map.battleRects.find(r => r.p === {loc}); return r && [r.x, r.y]; }}")
        box = await pg.locator('#map').bounding_box(); await pg.mouse.click(box['x'] + r[0], box['y'] + r[1]); await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, f'battle_report.png'))
        rep = await pg.evaluate("() => document.querySelector('#modalCard')?.innerText.slice(0, 300)")
        await pg.click('[data-m=no]')
        # let it finish at high speed
        await pg.evaluate("() => { window.__im.G.S.speed = 120; }")
        for i in range(40):
            await pg.wait_for_timeout(500)
            if await pg.evaluate(f"() => !window.__im.G.S.battles?.[{loc}]"): break
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent)")
        await pg.screenshot(path=os.path.join(OUT, f'battle_end.png'))
        link = pg.locator('#toast div.link')
        if await link.count(): await link.first.click(); await pg.wait_for_timeout(200); print('end report:', (await pg.evaluate("() => document.querySelector('#modalCard')?.innerText.slice(0, 200)")).replace('\n', ' | '))
        print('floats', fl, '| report:', rep.replace('\n', ' | ')[:250]); print('toasts', toasts, 'ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
