import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Handbook, guided tour and slow speeds: open the Handbook and search it, run the tour through its waiting steps,
# switch to Real speed and match the calendar.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.click('#dock [data-tab=help]'); await pg.wait_for_timeout(300)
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
        await pg.click('#speed button[data-s="0.041666666666666664"]'); await pg.wait_for_timeout(200)
        sp = await pg.evaluate("() => window.__im.G.S.speed")
        await pg.evaluate("() => window.__im.ui.hooks.syncCalendar()")
        cal = await pg.evaluate("() => { const {G} = window.__im; return Math.abs(G.S.start + G.S.t * 3600000 - (Date.now() - new Date().getTimezoneOffset() * 60000)) < 3700000; }")
        await pg.wait_for_timeout(800); date = await pg.evaluate("() => document.querySelector('#date').textContent")
        print('chapters', len(chapters), chapters[:4]); print('search pontoon ->', found); print('unit table rows', units)
        print('tour steps', len(steps), steps[:5], '... | closed', gone); print('speed', sp, '| calendar synced', cal, date)
        ok = len(chapters) >= 14 and found and units > 15 and len(steps) == 15 and gone and abs(sp - 1/24) < 1e-12 and cal
        print('OK' if ok else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
