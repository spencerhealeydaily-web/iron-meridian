import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Negotiation: open a deal with Canada, add money and a trade agreement, see their advisers' view, propose.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G, ui} = window.__im; ui.openTab('diplo'); ui.openDiplo(G.W.cidx.CAN); }"); await pg.wait_for_timeout(400)
        lead = await pg.evaluate("() => [...document.querySelectorAll('#drawer .sec')].find(s => (s.querySelector('h3')?.textContent || s.innerText).startsWith('Leadership'))?.innerText.replace(/\\n/g, ' | ')"); print('leader', lead)
        await pg.click('#drawer [data-act=deal]'); await pg.wait_for_timeout(300)
        await pg.fill('#giveAmt', '2'); await pg.click('[data-m=addres][data-side=give]'); await pg.wait_for_timeout(150)
        term = await pg.evaluate("() => document.querySelector('[data-m=term]')?.dataset.t"); await pg.click(f'[data-m=term][data-t={term}]'); await pg.wait_for_timeout(150)
        view = await pg.evaluate("() => [...document.querySelectorAll('#modalCard .row')].find(r => r.innerText.startsWith('Their advisers'))?.innerText.replace(/\\n/g, ' ')")
        await pg.screenshot(path=os.path.join(OUT, 'negotiate.png'))
        await pg.click('[data-m=propose]'); await pg.wait_for_timeout(800)
        resp = await pg.evaluate("() => document.querySelector('#modalCard .dresp')?.innerText.replace(/\\n/g, ' | ')")
        tr = await pg.evaluate("async () => { const sim = await import('./js/sim.js'); const {G} = window.__im; return ['nap','trade','access','alliance'].filter(t => sim.hasTreaty(G, G.S.player, G.W.cidx.CAN, t)); }")
        print('advisers', view); print('response', resp); print('treaties now', tr, 'proposed', term)
        print('OK' if resp and (term in tr or 'Counter' in resp or 'Refused' in resp) else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
