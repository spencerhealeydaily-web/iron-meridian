import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Peace deal: at war with Mexico after a rout, demand puppet status and reparations.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""async () => { const {G, ui} = window.__im; const sim = await import('./js/sim.js'); const mex = G.W.cidx.MEX; if (!sim.atWar(G, G.S.player, mex)) sim.declareWar(G, G.S.player, mex, 'test');
          for (const p of G.W.coreProvs[mex]) if (p !== G.S.nations[mex].cap) G.S.prov.o[p] = G.S.player; window.__im.map.ownersChanged(); ui.openTab('diplo'); ui.openDiplo(mex); }""")
        await pg.wait_for_timeout(300); await pg.click('#drawer [data-act=deal]'); await pg.wait_for_timeout(300)
        await pg.click('[data-m=addpup][data-side=get]'); await pg.wait_for_timeout(150)
        await pg.select_option('#getRep', '0.2'); await pg.click('[data-m=addrep][data-side=get]'); await pg.wait_for_timeout(150)
        view = await pg.evaluate("() => [...document.querySelectorAll('#modalCard .row')].find(r => r.innerText.startsWith('Their advisers'))?.innerText.replace(/\\n/g, ' ')")
        items = await pg.evaluate("() => [...document.querySelectorAll('#modalCard .dcol')][1].innerText.split('\\n').slice(0, 4)")
        await pg.screenshot(path=os.path.join(OUT, 'peace_deal.png'))
        await pg.click('[data-m=propose]'); await pg.wait_for_timeout(800)
        resp = await pg.evaluate("() => document.querySelector('#modalCard .dresp')?.innerText.replace(/\\n/g, ' | ')")
        st = await pg.evaluate("async () => { const pc = await import('./js/peace.js'); const sim = await import('./js/sim.js'); const {G} = window.__im; return [pc.masterOf(G, G.W.cidx.MEX), G.S.player, sim.atWar(G, G.S.player, G.W.cidx.MEX)]; }")
        print('advisers', view); print('they give', items); print('response', resp); print('master, player, at war', st)
        print('OK' if st[0] == st[1] and not st[2] else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
