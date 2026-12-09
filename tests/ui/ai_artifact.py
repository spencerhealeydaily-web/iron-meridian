# Inside Claude (no website AI): no Claude permission prompt at start; the panel points to the website; Claude only on request.
import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("""
          window.__uses = [];
          window.claude = { async use(name) { window.__uses.push(name); if (name !== 'sample') { const e = new Error('no'); e.code = 'not_granted'; throw e; }
            return { async json() { return { reply: 'Claude reply', accept: null, opinion_change: 0, action: 'none' }; } }; } };
        """)

        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].money += 50; G.S.speed = 120; G.S.paused = false; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; const mx = G.W.cidx.MEX, us = G.S.player; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        J = lambda js: pg.evaluate(js)
        uses = await J("() => window.__uses")
        check('no request for Claude access at start', 'sample' not in uses, uses)
        await pg.click('#dock [data-tab=diplo]'); await pg.wait_for_timeout(300)
        txt = await J("() => document.querySelector('#drawer').textContent")
        href = await J("() => document.querySelector('#drawer a[href*=\"pages.dev\"]')?.href || ''")
        check('the panel points to the website for the Gemini-powered leaders', 'Gemini' in txt and 'pages.dev' in href, href)
        await pg.click('#drawer [data-act=claudeon]'); await pg.wait_for_timeout(300)
        uses = await J("() => window.__uses")
        check('Claude is asked for only when the player chooses it', uses.count('sample') == 1, uses)
        # a message gets a real written reply even without an AI (built-in writer)
        await pg.screenshot(path=os.path.join(OUT, 'ai_artifact.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
