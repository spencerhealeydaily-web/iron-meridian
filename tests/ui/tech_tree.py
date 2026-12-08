import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
# Research tree: the zoomable graph view, zoom, pan, and researching a tech from the graph.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].rp = 500; }")
        await pg.evaluate("() => { window.__im.ui._rv = 'tree'; }")
        await pg.click('#dock [data-tab=research]'); await pg.wait_for_timeout(400)
        nodes = await pg.evaluate("() => [document.querySelectorAll('#techtree .tn').length, document.querySelectorAll('#techtree .tn.buy').length, document.querySelectorAll('#techtree .te').length]")
        box = await pg.evaluate("() => { const r = document.querySelector('#techtree').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
        await pg.mouse.move(box[0], box[1]); await pg.mouse.wheel(0, -300); await pg.wait_for_timeout(200)
        await pg.mouse.down(); await pg.mouse.move(box[0] - 120, box[1] - 40, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(200)
        tr = await pg.evaluate("() => document.querySelector('#ttg').getAttribute('transform')")
        await pg.evaluate("() => { window.__im.ui._tt = { x: 10, y: 10, k: 0.7 }; window.__im.ui._ttMoved = false; window.__im.ui._dh = null; window.__im.ui.renderDrawer(); }"); await pg.wait_for_timeout(200)
        tid = await pg.evaluate("() => document.querySelector('#techtree .tn.buy')?.dataset.id")
        await pg.screenshot(path=os.path.join(OUT, 'tech_tree.png'))
        await pg.evaluate(f"() => document.querySelector('#techtree .tn[data-id={tid}]').dispatchEvent(new MouseEvent('click', {{ bubbles: true }}))"); await pg.wait_for_timeout(300)
        got = await pg.evaluate(f"() => window.__im.G.S.nations[window.__im.G.S.player].techs.includes('{tid}')")
        print('nodes, affordable, edges', nodes); print('after zoom/pan', tr); print('researched', tid, got)
        print('OK' if nodes[0] > 140 and got and tr != 'translate(10,10) scale(0.7)' else 'MISMATCH'); print('ERRORS', errs); await b.close()
asyncio.run(main()); srv.terminate()
