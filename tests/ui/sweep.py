import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Bug bash sweep: for several nations (big, tiny, landlocked, at war, fallen) and on desktop and phone sizes,
# open every dock tab, every map mode, a province, an army, a foreign nation, the menu and saved worlds,
# with the world at war, and collect every page error and console error.
NATIONS = [('USA', 'desktop'), ('HTI', 'phone'), ('CHE', 'desktop'), ('UKR', 'desktop'), ('PRK', 'phone')]
async def sweep(p, code, size):
    vp = {'width': 1400, 'height': 900} if size == 'desktop' else {'width': 390, 'height': 844}
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vp, is_mobile=size == 'phone', has_touch=size == 'phone'); await pg.add_init_script("try { localStorage.setItem('im-modes', 'open') } catch (e) {}")
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'fonts.g' not in m.text and 'Failed to load resource' not in m.text else None)
    await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
    await pg.evaluate(f"() => document.querySelector('[data-c={code}]').click()"); await pg.evaluate("() => document.querySelector('[data-act=start]').click()"); await pg.wait_for_timeout(1200)
    # a war, a few weeks of it, then everything
    await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); const P = G.S.player; const nb = sim.enemiesOf(G, P).length ? null : G.W.provinces[G.S.nations[P].cap].nb.map(q => G.S.prov.o[q]).find(o => o != null && o !== P); if (nb != null) sim.declareWar(G, P, nb, 'sweep'); sim.advance(G, 24 * 20); }")
    await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m) m.className = 'hidden'; }")
    tabs = await pg.evaluate("() => [...document.querySelectorAll('[data-tab]')].map(b => b.dataset.tab)")
    for t in tabs:
        await pg.evaluate(f"() => window.__im.ui.openTab('{t}')"); await pg.wait_for_timeout(120)
        await pg.evaluate("() => { const d = document.querySelector('#drawer'); d.scrollTop = d.scrollHeight; }"); await pg.wait_for_timeout(60)
    await pg.evaluate("() => window.__im.ui.openTab(null)")
    modes = await pg.evaluate("() => [...document.querySelectorAll('#modes [data-m]')].map(b => b.dataset.m)")
    for m in modes:
        await pg.evaluate(f"() => document.querySelector('#modes [data-m={m}]').click()"); await pg.wait_for_timeout(150)
    await pg.evaluate("() => document.querySelector('#modes [data-m]').click()")
    await pg.evaluate("() => { const {G, ui} = window.__im; ui.openProvince(G.S.nations[G.S.player].cap); }"); await pg.wait_for_timeout(150)
    await pg.evaluate("() => { const {G, ui} = window.__im; const a = G.S.armies.find(a => a.o === G.S.player); if (a) ui.openArmy(a); }"); await pg.wait_for_timeout(150)
    await pg.evaluate("() => { const {G, ui} = window.__im; const j = G.W.cidx.CHN === G.S.player ? G.W.cidx.USA : G.W.cidx.CHN; ui.openDiplo?.(j); }"); await pg.wait_for_timeout(150)
    await pg.evaluate("() => window.__im.ui.menu()"); await pg.wait_for_timeout(100)
    await pg.evaluate("() => document.querySelector('#modal [data-m=slots]')?.click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("() => window.__im.ui.closeModal()")
    # play on at speed for a moment, then lose everything and look again
    await pg.evaluate("async () => { const {G} = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 24 * 10); }"); await pg.wait_for_timeout(600)
    await pg.evaluate("async () => { const {G, ui} = window.__im; const P = G.S.player; const foe = G.W.cidx.CHN === P ? G.W.cidx.USA : G.W.cidx.CHN; const sim = await import('./js/sim.js'); for (let p = 0; p < G.W.P; p++) if (G.S.prov.o[p] === P) sim.transfer(G, p, foe); sim.advance(G, 24); ui.refresh(); }"); await pg.wait_for_timeout(800)
    await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m) m.className = 'hidden'; }")
    for t in tabs:
        await pg.evaluate(f"() => window.__im.ui.openTab('{t}')"); await pg.wait_for_timeout(80)
    fallen = await pg.evaluate("() => !window.__im.G.S.nations[window.__im.G.S.player].alive")
    await pg.screenshot(path=os.path.join(OUT, f'sweep_{code}.png'))
    await b.close()
    return len(tabs), len(modes), fallen, errs
async def main():
    async with async_playwright() as p:
        bad = 0
        for code, size in NATIONS:
            nt, nm, fallen, errs = await sweep(p, code, size)
            print(code, size, 'tabs', nt, 'modes', nm, 'fallen', fallen, 'errors', len(errs))
            for e in errs[:6]: print('   ', e[:300])
            bad += len(errs)
        print('OK' if bad == 0 else 'MISMATCH'); print('ERRORS', [] if bad == 0 else ['see above'])
asyncio.run(main()); srv.terminate()
