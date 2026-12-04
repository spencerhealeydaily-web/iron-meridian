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
        await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js'); const ops = await import('./js/ops.js');
          const P = G.S.player, n = G.S.nations[P]; n.techs.push('crane1'); n.steel += 300; n.oil += 300; n.money += 50; const chn = G.W.cidx.CHN; if (!sim.atWar(G, P, chn)) sim.declareWar(G, P, chn, 'test');
          const xj = G.W.provinces.find(p => p.n === 'Xinjiang'), xz = G.W.provinces.find(p => p.n === 'Xizang'); G.S.prov.o[xj.id] = P; map.ownersChanged();
          G.S.armies = G.S.armies.filter(x => !(x.loc === xj.id && x.o !== P));
          const a = st.newArmy(G.S, P, xj.id, ['armor', 'armor', 'armor', 'armor', 'engineer', 'crane']); window.__a = a; const r = ops.startOp(G, a, xz.id); window.__op = r.op;
          st.newArmy(G.S, chn, G.W.provinces.find(p => p.n === 'Qinghai').id, Array(3).fill('bomber'));
          map.cam.k = 1; map.focus(xj.id, 1.6); ui.openArmy(a); }""")
        await pg.evaluate("""async () => { const {G} = window.__im; G.S.paused = true; const sim = await import('./js/sim.js'); let g = 0;
          while (!((window.__op.events || []).some(e => e.kind === 'strike') && window.__op.cargo.length > 0) && g++ < 24 * 30) sim.advance(G, 1); }""")
        await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { const {G, ui} = window.__im; G.S.paused = true; ui.openArmy(window.__a); }"); await pg.wait_for_timeout(300)
        card = await pg.evaluate("() => document.querySelector('#side .opcard')?.innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=os.path.join(OUT, 'op_threat.png'))
        has_push = await pg.locator('#side [data-act=oppush]').count()
        if has_push:
            await pg.click('#side [data-act=oppush]'); await pg.wait_for_timeout(200)
        res = await pg.evaluate("() => [window.__op.res, window.__op.done, window.__im.G.S.armies.find(a => a.id === window.__op.farArmy)?.u.length]")
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-3)")
        print('card:', (card or '')[:600]); print('push button', has_push, 'after push', res); print('toasts', toasts); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
