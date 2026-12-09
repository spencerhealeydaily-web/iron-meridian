# Audit: with every technology and plenty of money (so nearly every button is enabled), open every dock tab and
# click every enabled button in it, then do the same in every view of the Frontier; collect every page error.
# Destructive menu actions (new game, delete saves) are not in the drawers, so they are not clicked.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8771'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SKIP = ['nuke', 'launch', 'npt', 'surrender', 'abdicate', 'quit', 'delete', 'reset', 'restart']
async def run(p, code):
    b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'fonts.g' not in m.text and 'Failed to load resource' not in m.text else None)
    await pg.goto('http://localhost:8771/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
    await pg.evaluate(f"() => document.querySelector('[data-c={code}]').click()"); await pg.evaluate("() => document.querySelector('[data-act=start]').click()"); await pg.wait_for_timeout(1200)
    await pg.evaluate("""async () => { const { G } = window.__im; G.S.paused = true; const P = G.S.player; const n = G.S.nations[P]; const D = await import('./js/data.js'); for (const t of D.TECHS) if (!n.techs.includes(t.id) && !['brane'].includes(t.id)) n.techs.push(t.id);
      n.money += 5000; n.steel += 50000; n.oil += 50000; n.manpower += 1e6; const CO = await import('./js/cosmos.js'); CO.buildPort(G, P); CO.buildShips(G, P, 'warship', 3); CO.buildShips(G, P, 'lander', 3); CO.buildShips(G, P, 'transport', 2);
      const s = G.S.cos.sites.find(x => x.b === 'luna' && x.o === -1); Object.assign(s, { o: P, lvl: 2, pop: 20, def: 10, bl: { fab: 1, pad: 1, hab: 1 } }); G.S.cos.fres[P] = { mat: 5000, ice: 500 };
      const sim = await import('./js/sim.js'); const nb = G.W.provinces[n.cap].nb.map(q => G.S.prov.o[q]).find(o => o != null && o !== P && o >= 0); if (nb != null) sim.declareWar(G, P, nb, 'audit'); }""")
    await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m) m.className = 'hidden'; }")
    tabs = await pg.evaluate("() => [...document.querySelectorAll('[data-tab]')].map(b => b.dataset.tab)")
    clicks = 0
    for t in tabs:
        await pg.evaluate(f"() => window.__im.ui.openTab('{t}')"); await pg.wait_for_timeout(100)
        for i in range(60):
            n = await pg.evaluate(f"""(i) => {{ const skip = {SKIP!r}; const bs = [...document.querySelectorAll('#drawer button:not(:disabled), #drawer [data-act]:not(button)')].filter(b => b.offsetParent && !skip.some(s => (b.dataset.act || '').toLowerCase().includes(s) || (b.textContent || '').toLowerCase().includes(s)));
              if (i >= bs.length) return -1; bs[i].click(); return bs.length; }}""", i)
            if n == -1: break
            clicks += 1; await pg.wait_for_timeout(40)
            await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) { const no = m.querySelector('[data-m=no], [data-m=close], [data-m=cancel]'); if (no) no.click(); else window.__im.ui.closeModal?.(); } }")
            await pg.evaluate(f"() => {{ if (window.__im.ui.tab !== '{t}') window.__im.ui.openTab('{t}'); }}")
    await pg.evaluate("() => window.__im.ui.openTab(null)")
    # the Frontier: every view, every panel button, clicks on the map
    await pg.evaluate("() => document.querySelector('#frontBtn').click()"); await pg.wait_for_timeout(400)
    views = await pg.evaluate("async () => { const FM = await import('./js/frontmap.js'); return ['sys', ...FM.BODY_KEYS, 'deep']; }")
    for v in views:
        await pg.evaluate(f"() => window.__im.ui.front.setBody('{v}')"); await pg.wait_for_timeout(250)
        for (x, y) in [(300, 300), (500, 450), (700, 500), (200, 600), (600, 250)]:
            await pg.mouse.click(x, y); await pg.wait_for_timeout(60)
            for i in range(25):
                n = await pg.evaluate("(i) => { const bs = [...document.querySelectorAll('#fpanel [data-f]:not(:disabled)')].filter(b => b.offsetParent && b.dataset.f !== 'earth'); if (i >= bs.length) return -1; bs[i].click(); return bs.length; }", i)
                if n == -1: break
                clicks += 1; await pg.wait_for_timeout(40)
                await pg.evaluate("() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) { const no = m.querySelector('[data-m=no]'); if (no) no.click(); } }")
                await pg.evaluate(f"() => {{ const f = window.__im.ui.front; if (!f.on) f.toggle(true); if (f.body !== '{v}' && !f.body.startsWith('w') && !f.body.startsWith('u')) f.setBody('{v}'); }}")
            await pg.mouse.click(x + 40, y + 20, button='right'); await pg.wait_for_timeout(60)
        await pg.mouse.wheel(0, -500); await pg.wait_for_timeout(80); await pg.mouse.wheel(0, 900); await pg.wait_for_timeout(80)
    # the bar, and let a month pass with it all open
    for i in range(12):
        await pg.evaluate("(i) => { const bs = [...document.querySelectorAll('#fbar [data-f]:not(:disabled)')].filter(b => b.dataset.f !== 'earth'); bs[i % bs.length]?.click(); }", i); await pg.wait_for_timeout(60)
    await pg.evaluate("async () => { const sim = await import('./js/sim.js'); sim.advance(window.__im.G, 24 * 30); window.__im.ui.front.refresh(true); }"); await pg.wait_for_timeout(500)
    await pg.screenshot(path=os.path.join(OUT, f'clickall_{code}.png'))
    await pg.evaluate("() => window.__im.ui.front.toggle(false)"); await pg.wait_for_timeout(300)
    await b.close()
    return clicks, errs
async def main():
    async with async_playwright() as p:
        bad = 0
        for code in ['USA', 'NGA']:
            clicks, errs = await run(p, code)
            uniq = list(dict.fromkeys(errs)); print(code, 'clicks', clicks, 'errors', len(uniq))
            for e in uniq[:15]: print('   ', e[:400])
            bad += len(uniq)
        print('ALL OK' if bad == 0 else 'SOME FAILED'); print('ERRORS', [] if bad == 0 else ['see above'])
try: asyncio.run(main())
finally: srv.terminate()
