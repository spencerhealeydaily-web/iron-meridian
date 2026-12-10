import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Handbook, guided tour and slow speeds: open the Handbook and search it, run the tour through its waiting steps,
# and the clock locked to real Eastern time (no speed buttons).
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.click('[data-tab=help]'); await pg.wait_for_timeout(300)
        chapters = await pg.evaluate("() => [...document.querySelectorAll('#drawer details.hbc summary')].map(s => s.textContent)")
        await pg.fill('#hbq', 'pontoon'); await pg.wait_for_timeout(300)
        found = await pg.evaluate("() => [...document.querySelectorAll('#drawer details.hbc')].map(d => d.querySelector('summary').textContent + (d.open ? ' (open)' : ''))")
        units = await pg.evaluate("() => { document.querySelector('#hbq').value = ''; window.__im.ui._hbq = ''; window.__im.ui._hbOpen = 'military'; window.__im.ui._dh = null; window.__im.ui.renderDrawer(); return document.querySelectorAll('#drawer details.hbc[open] table.hbt tr').length; }")
        await pg.screenshot(path=os.path.join(OUT, 'handbook.png'))
        await pg.click('#drawer [data-act=tour]'); await pg.wait_for_timeout(400)
        steps = []
        for k in range(20):
            t = await pg.evaluate("() => document.querySelector('#tour h3')?.textContent")
            if not t: break
            steps.append(t)
            if k == 2: await pg.screenshot(path=os.path.join(OUT, 'tour.png'))
            if t == 'Your capital':
                await pg.evaluate("() => { const {G, ui} = window.__im; ui.openProvince(G.S.nations[G.S.player].cap); }"); await pg.wait_for_timeout(900); continue
            if t == 'Your armies':
                await pg.evaluate("() => { const {G, ui} = window.__im; ui.openArmy(G.S.armies.find(a => a.o === G.S.player)); }"); await pg.wait_for_timeout(900); continue
            await pg.click('#tour [data-tour=next]'); await pg.wait_for_timeout(250)
        gone = await pg.evaluate("() => !document.querySelector('#tour') && localStorage.getItem('im-tour') === 'done'")
        sp = await pg.evaluate("() => document.querySelector('#speed') === null && !!document.querySelector('#rtclock')")
        cal = await pg.evaluate("async () => { const {G} = window.__im; const st = await import('./js/state.js'); const q = st.etParts(); const d = new Date(G.S.start + G.S.t * 3600000); return d.getUTCMonth() === q.mo && d.getUTCDate() === q.d && d.getUTCHours() === q.h && Math.abs(st.realTarget(G.S) - G.S.t) <= 1; }")
        await pg.wait_for_timeout(800); date = await pg.evaluate("() => document.querySelector('#date').textContent")
        print('chapters', len(chapters), chapters[:4]); print('search pontoon ->', found); print('unit table rows', units)
        print('tour steps', len(steps), steps[:5], '... | closed', gone); print('no speed buttons', sp, '| locked to the real ET clock', cal, date)
        ok = len(chapters) >= 14 and found and units > 15 and len(steps) == 16 and gone and sp and cal and 'ET' in date
        print('OK' if ok else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
