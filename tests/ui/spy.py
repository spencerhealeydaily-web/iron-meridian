import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Espionage: unidentified foreign forces without satellites, the Intelligence section, recruiting agents and an operation.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        res = await pg.evaluate("""() => { const {G, ui, map} = window.__im; const me = G.S.nations[G.S.player]; me.techs = me.techs.filter(t => t !== 'sat1');
          const far = G.S.armies.find(a => a.o === G.W.cidx.CHN && a.loc < G.W.P); map.cam.k = 1; map.focus(far.loc, 3); ui.openArmy(far);
          return document.querySelector('#side .kick').textContent + ' | ' + document.querySelector('#side .note').innerText.slice(0, 80); }""")
        await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(OUT, 'spy_fog.png'))
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.close(); ui.openDiplo(G.W.cidx.CHN); }"); await pg.wait_for_timeout(300)
        sec = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Intelligence'))?.innerText.replace(/\\n/g, ' | ').slice(0, 300)")
        await pg.click('#drawer [data-act=spyfund]'); await pg.wait_for_timeout(200)
        await pg.evaluate("() => { const {G, ui} = window.__im; G.S.spy.net[G.S.player + ':' + G.W.cidx.CHN] = 45; ui._dh = null; ui.renderDrawer(); }"); await pg.wait_for_timeout(200)
        await pg.click('#drawer [data-act=spyop][data-k=industry]'); await pg.wait_for_timeout(300)
        toasts = await pg.evaluate("() => [...document.querySelectorAll('#toast div')].map(d => d.textContent).slice(-2)")
        print('fog', res); print('intel', sec); print('toasts', toasts)
        print('OK' if 'Unidentified' in res and sec and toasts else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
