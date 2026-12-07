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
        await pg.click('[data-c=RUS]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""async () => { const {G, ui, map} = window.__im; const st = await import('./js/state.js'); const sim = await import('./js/sim.js');
          const P = n => G.W.provinces.find(p => p.n === n).id; const rus = G.S.player, ukr = G.W.cidx.UKR;
          for (const n of ['Kharkiv', 'Poltava', 'Cherkasy', 'Kirovohrad']) G.S.prov.o[P(n)] = rus; G.S.prov.o[P('Poltava')] = ukr; if (!sim.atWar(G, rus, ukr)) sim.declareWar(G, rus, ukr, 'test');
          for (const a of G.S.armies) if (a.loc === P('Cherkasy') && a.o !== rus) a.u = []; G.S.armies = G.S.armies.filter(a => a.u.length);
          window.__a = st.newArmy(G.S, rus, P('Cherkasy'), ['armor', 'armor', 'infantry']); map.ownersChanged();
          G.S.t = Math.ceil(G.S.t / 24) * 24 - 1; sim.advance(G, 1); map.cam.k = 1; map.focus(P('Cherkasy'), 3.2); ui.openArmy(window.__a); }""")
        await pg.wait_for_timeout(500)
        row = await pg.evaluate("() => { const r = [...document.querySelectorAll('#side .row')].find(r => r.innerText.startsWith('Supply')); return r ? r.innerText.replace(/\\n/g, ' ') + ' | ' + r.nextElementSibling.innerText : null; }")
        await pg.screenshot(path=os.path.join(OUT, 'supply_cut.png'))
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openProvince(G.W.provinces.find(p => p.n === 'Kirovohrad').id); }"); await pg.wait_for_timeout(200)
        has = await pg.locator('#side [data-act=depot]').count(); en = has and await pg.locator('#side [data-act=depot]').is_enabled()
        if en: await pg.click('#side [data-act=depot]'); await pg.wait_for_timeout(200)
        dep = await pg.evaluate("() => [...document.querySelectorAll('#side .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Forward supply'))?.innerText.replace(/\\n/g, ' | ')")
        print('supply row:', (row or 'NONE')[:400]); print('toasts:', toasts); print('depot button', has, en, '->', dep); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
