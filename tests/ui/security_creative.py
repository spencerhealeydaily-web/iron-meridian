# Creative mode (start screen option: unlimited resources, instant building) and the security commander
# (an ultimatum prompt with a real-time deadline, the commander section in Military, the alarm note).
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8791/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        await pg.click('[data-c=FRA]'); await pg.select_option('#scm', '1'); await pg.wait_for_timeout(100)
        bar = await pg.evaluate("() => document.querySelector('.startbar').textContent")
        check('the start screen offers creative mode', 'Creative' in bar, bar[:80])
        await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { document.querySelector('#modal').className = 'hidden'; document.querySelector('#tour')?.remove(); }")
        st = await pg.evaluate("() => { const {G} = window.__im; const n = G.S.nations[G.S.player]; return [G.S.scn.creative, n.money, n.steel, n.rp, n.ammo]; }")
        check('a creative world: stocks are full', st[0] is True and st[1] >= 1e5 and st[2] >= 1e6 and st[3] >= 1e6, st)
        chips = await pg.evaluate("() => document.querySelector('#res').textContent")
        check('munitions show in the top bar', 'Munitions' in chips, chips[:120])
        await pg.click('#menuBtn') if await pg.query_selector('#menuBtn') else await pg.evaluate("() => window.__im.ui.menu()")
        await pg.wait_for_timeout(200); mt = await pg.evaluate("() => document.querySelector('#modal').textContent")
        check('the menu shows the creative options', 'instant building' in mt and 'Creative' in mt, mt[-160:])
        await pg.evaluate("() => window.__im.ui.closeModal()")
        # an ultimatum: a prompt with a real-time deadline
        r = await pg.evaluate("""async () => { const SEC = await import('./js/security.js'); const sim = await import('./js/sim.js'); const { G } = window.__im; const foe = G.W.cidx.DEU;
          const u = SEC.issueUltimatum(G, foe, 2, sim.secCtx(G)); return !!u; }""")
        await pg.wait_for_timeout(300)
        mt = await pg.evaluate("() => document.querySelector('#modal').className.includes('hidden') ? '' : document.querySelector('#modal').textContent")
        check('an ultimatum opens a prompt with the time left', r and 'Ultimatum' in mt and ('h ' in mt or 'min' in mt) and 'security commander' in mt, mt[:200])
        await pg.click('#modal [data-m=talk]'); await pg.wait_for_timeout(200)
        talks = await pg.evaluate("() => window.__im.G.S.ult[0]?.talks")
        check('asking for more time extends the deadline', talks == 1, talks)
        await pg.evaluate("() => window.__im.ui.openTab('military')"); await pg.wait_for_timeout(400)
        dt = await pg.evaluate("() => document.querySelector('#drawer').textContent")
        check('Military shows the security commander and the open ultimatum', 'Security commander' in dt and 'demands' in dt, dt[:160])
        await pg.click('#drawer [data-act=secOn]'); await pg.wait_for_timeout(200)
        on = await pg.evaluate("() => window.__im.G.S.sec.on")
        check('the commander can be switched off', on is False, on)
        await pg.click('#drawer [data-act=secOn]'); await pg.wait_for_timeout(100)
        # an early-warning alarm notes the commander
        await pg.evaluate("() => { const {G, ui} = window.__im; G.S.alarm = { from: G.W.cidx.RUS, t: G.S.t, n: 3, sats: false, due: G.S.t + 2 }; ui.alarmModal(); }"); await pg.wait_for_timeout(200)
        mt = await pg.evaluate("() => document.querySelector('#modal').textContent")
        check('the alarm says what the commander will do', 'holds fire' in mt and 'Time to answer' in mt, mt[-200:])
        await pg.click('#modal [data-m=wait]'); await pg.wait_for_timeout(100)
        print('ERRORS', errs); print('ALL OK' if ok and not errs else 'SOME FAILED')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
