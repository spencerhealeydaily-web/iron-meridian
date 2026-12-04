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
        await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js');
          const P = G.S.player, n = G.S.nations[P]; n.techs.push('crane1'); n.steel += 100; n.oil += 100; if (!sim.atWar(G, P, G.W.cidx.CHN)) sim.declareWar(G, P, G.W.cidx.CHN, 'test');
          const xj = G.W.provinces.find(p => p.n === 'Xinjiang'); G.S.prov.o[xj.id] = P; map.ownersChanged(); G.S.armies = G.S.armies.filter(x => !(x.loc === xj.id && x.o !== P)); // a quiet start of the line
          const a = st.newArmy(G.S, P, xj.id, ['armor', 'armor', 'mech', 'engineer', 'crane', 'heli']); window.__opArmy = a; map.cam.k = 1; map.focus(xj.id, 1.6); ui.openArmy(a); }""")
        await pg.wait_for_timeout(300)
        rows = await pg.evaluate("() => [...document.querySelectorAll('#side [data-act=opplan]')].map(b => b.closest('.urow').innerText.replace(/\\n/g, ' ') + (b.disabled ? ' [disabled]' : ''))")
        xz = await pg.evaluate("() => window.__im.G.W.provinces.find(p => p.n === 'Xizang').id")
        await pg.click(f'#side [data-act=opplan][data-to="{xz}"]'); await pg.wait_for_timeout(200)
        plan = await pg.evaluate("() => document.querySelector('#modalCard').innerText.slice(0, 500)")
        await pg.screenshot(path=os.path.join(OUT, 'op_plan.png'))
        await pg.click('[data-m=go]'); await pg.wait_for_timeout(200)
        await pg.evaluate("() => { const S = window.__im.G.S; S.speed = 120; S.paused = false; }")
        for i in range(30):
            await pg.wait_for_timeout(500)
            st = await pg.evaluate("() => { const o = window.__im.G.S.ops.find(o => !o.done); return o ? o.stage + ':' + o.moved : 'done'; }")
            if st.startswith('2:1') or st.startswith('2:2'): break
        await pg.evaluate("() => { window.__im.G.S.paused = true; window.__im.ui.openTab('military'); }"); await pg.wait_for_timeout(300)
        card = await pg.evaluate("() => document.querySelector('#drawer .opcard')?.innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'op_running.png'))
        print('roadless rows:', len(rows), [r for r in rows if 'Xizang' in r]); print('plan:', plan.replace('\n', ' | ')[:420]); print('card:', card); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
