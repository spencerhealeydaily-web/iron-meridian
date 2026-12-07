import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Save slots and scenarios: start the US, save it, start Haiti in a 2033 brink-of-war world (new slot), then load the US world back; reload the page and check both worlds are listed.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => window.__im.ui.menu()"); await pg.click('#modal [data-m=slots]'); await pg.wait_for_timeout(200)
        await pg.fill('#slotName', 'My USA'); await pg.click('#modal [data-m=saveas]'); await pg.wait_for_timeout(800)
        n1 = await pg.evaluate("() => document.querySelectorAll('#modal .slot').length")
        await pg.evaluate("() => window.__im.ui.closeModal()")
        # a new world from the menu
        await pg.evaluate("() => window.__im.ui.hooks.newGame()"); await pg.wait_for_timeout(300)
        await pg.click('#modal [data-c=HTI]'); await pg.select_option('#scy', '2033'); await pg.click('#modal [data-ten=brink]')
        bar = await pg.evaluate("() => document.querySelector('.startbar .note').textContent")
        await pg.click('#modal [data-act=start]'); await pg.wait_for_timeout(1500)
        info = await pg.evaluate("() => { const {G} = window.__im; return { p: G.W.codes[G.S.player], date: document.querySelector('#top')?.innerText.match(/[A-Z][a-z]{2} \\d+, \\d{4}/)?.[0], wars: G.S.wars.length, scn: G.S.scn }; }")
        await pg.evaluate("() => window.__im.ui.menu()"); await pg.click('#modal [data-m=slots]'); await pg.wait_for_timeout(300)
        names = await pg.evaluate("() => [...document.querySelectorAll('#modal .slot b')].map(b => b.textContent)")
        usa = await pg.evaluate("() => [...document.querySelectorAll('#modal .slot')].find(s => s.textContent.includes('United States'))?.querySelector('[data-m^=load]')?.dataset.m")
        await pg.click(f'#modal [data-m="{usa}"]'); await pg.wait_for_timeout(1500)
        back = await pg.evaluate("() => { const {G} = window.__im; return G.W.codes[G.S.player] + ' ' + G.S.scn.year; }")
        await pg.evaluate("() => window.__im.ui.closeModal && window.__im.ui.closeModal()")
        await pg.reload(); await pg.wait_for_selector('[data-act=start]', timeout=60000); await pg.wait_for_timeout(300)
        listed = await pg.evaluate("() => [...document.querySelectorAll('.start .slot')].map(s => s.innerText.split('\\n')[0])")
        await pg.screenshot(path=os.path.join(OUT, 'slots.png'))
        await pg.click('.start [data-slot]'); await pg.wait_for_timeout(1500)
        cont = await pg.evaluate("() => { const {G} = window.__im; return G.W.codes[G.S.player]; }")
        print('slots after save-as', n1, '| bar', bar); print('new world', info); print('slots', names, '| loaded back', back); print('after reload', listed, '| continued', cont)
        ok = n1 == 2 and info['p'] == 'HTI' and info['wars'] >= 3 and info['scn']['year'] == 2033 and len(names) == 3 and back.startswith('USA 2026') and len(listed) == 3 and cont
        print('OK' if ok else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
