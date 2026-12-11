# Unit infographics (recruit buttons, the Military unit guide, an army's firepower) and the session clock on real ET.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8794'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8794/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('[data-c=USA]'); await pg.select_option('#scp', 'session'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { document.querySelector('#modal').className = 'hidden'; document.querySelector('#tour')?.remove(); }")
        ck = await pg.evaluate("""async () => { const st = await import('./js/state.js'); const q = st.etParts(); const t = document.querySelector('#date').textContent; const d = new Date(Date.UTC(q.y, q.mo, q.d));
          return [t, t.includes(d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })) && t.includes(String(q.h).padStart(2, '0') + ':') && t.includes('ET'), document.querySelector('#rtclock').textContent]; }""")
        check('a session world still shows the real Eastern date and time', ck[1] and ck[2] == 'SESSION', ck)
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openProvince(G.S.nations[G.S.player].cap); }"); await pg.wait_for_timeout(300)
        nb = await pg.evaluate("() => document.querySelectorAll('#side .unitbtn .ubars').length")
        check('every recruit button shows damage and toughness bars', nb >= 5, nb)
        await pg.evaluate("() => document.querySelector('#side .unitbtn')?.scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(200); await pg.screenshot(path=os.path.join(OUT, 'unit_recruit.png'))
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openArmy(G.S.armies.find(a => a.o === G.S.player && a.u.length > 2)); }"); await pg.wait_for_timeout(300)
        fp = await pg.evaluate("() => document.querySelector('#side').textContent")
        check("an army's firepower by target", 'Firepower' in fp and 'vs Air' in fp and 'Strongest' in fp, fp[fp.find('Firepower'):][:90])
        await pg.evaluate("() => { window.__im.ui.close?.(); window.__im.ui.openTab('military'); }"); await pg.wait_for_timeout(300)
        await pg.evaluate("() => document.querySelector('#drawer .ugrid')?.scrollIntoView()"); await pg.wait_for_timeout(200)
        ug = await pg.evaluate("() => [document.querySelectorAll('#drawer .ug').length, document.querySelector('#drawer').textContent.includes('Unit guide')]")
        check('the Military tab has a unit guide', ug[1] and ug[0] >= 5, ug)
        await pg.screenshot(path=os.path.join(OUT, 'unit_guide.png'))
        await pg.evaluate("() => document.querySelector('#drawer [data-act=ugAll]').click()"); await pg.wait_for_timeout(300)
        ua = await pg.evaluate("() => document.querySelectorAll('#drawer .ug').length")
        check('show all units, locked ones dimmed', ua > ug[0], (ug[0], ua))
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
