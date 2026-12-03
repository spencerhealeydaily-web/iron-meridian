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
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        out = {}
        for kind in ['armor', 'infantry']:
            out[kind] = await pg.evaluate(f"""async () => {{ const {{G, map, ui}} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js');
              const P = G.S.player, chn = G.W.cidx.CHN; if (!sim.atWar(G, P, chn)) sim.declareWar(G, P, chn, 'test');
              const xj = G.W.provinces.find(p => p.n === 'Xinjiang'), xz = G.W.provinces.find(p => p.n === 'Xizang');
              const a = st.newArmy(G.S, P, xj.id, ['{kind}', '{kind}']); map.cam.k = 1; map.focus(xz.id, 1.3); ui.openArmy(a); map.setPreview([a], xz.id, false);
              const it = map.preview.items[0]; return {{ steps: it.path && it.path.length, days: +it.days.toFixed(1), why: it.why && it.why.short }}; }}""")
            await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, f'traverse_{kind}.png'))
        msg = await pg.evaluate("""async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); const st = await import('./js/state.js');
          const nz = G.W.provinces.find(p => p.n === 'Kabardin-Balkar'), ge = G.W.provinces.find(p => p.n === 'Samegrelo-Zemo Svaneti'); const P = G.S.player;
          for (const c of ['RUS','GEO']) if (!sim.atWar(G, P, G.W.cidx[c])) sim.declareWar(G, P, G.W.cidx[c], 'test');
          const a = st.newArmy(G.S, P, nz.id, ['armor']); const e = G.W.edges[nz.id].find(e => e.to === ge.id); return [e.mv.v, e.mv.why]; }""")
        print(out, '| Caucasus edge:', msg, '| ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
