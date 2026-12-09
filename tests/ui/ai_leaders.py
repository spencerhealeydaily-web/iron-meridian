# AI leaders: strategic reviews with a stand-in model (no network), the Diplomacy panel and a nation's intentions.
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
          window.__calls = 0; window.__prompts = [];
          window.claude = { site: true, async use(name) { if (name !== 'sample') { const e = new Error('no'); e.code = 'not_granted'; throw e; }
            return { async json(prompt) { window.__calls++; window.__prompts.push(prompt.length); await new Promise(r => setTimeout(r, 150));
              const start = prompt.indexOf('GOVERNMENTS'); const arr = JSON.parse(prompt.slice(prompt.indexOf('[', start), prompt.indexOf('\\n\\nReply with ONLY')));
              return arr.map((n, k) => ({ code: n.code, assessment: 'Test assessment for ' + n.name, goal: 'Keep ' + n.name + ' secure and growing', stance: {}, posture: 'steady', actions: k === 0 ? [{ do: 'economy', arg: 'subsidy_food:1', why: 'prices' }] : [], message_to_player: '' })); } }; } };
        """)

        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].money += 50; G.S.speed = 120; G.S.paused = false; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; const mx = G.W.cidx.MEX, us = G.S.player; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        J = lambda js: pg.evaluate(js)
        await J("() => { window.__im.G.S.paused = false; window.__im.G.S.speed = 120; }"); await pg.wait_for_timeout(4000)
        st = await J("() => [window.__calls, (window.__im.G.S.strat?.log || []).length, Math.max(...window.__prompts)]")
        check('a review runs on its own once the clock moves', st[0] >= 1 and st[1] >= 1 and st[2] < 60000, st)
        await J("() => { window.__im.G.S.paused = true; }")
        await pg.click('#dock [data-tab=diplo]'); await pg.wait_for_timeout(300)
        txt = await J("() => document.querySelector('#drawer').textContent")
        check('the AI leaders panel: status, budget and recent decisions', 'AI leaders' in txt and 'Reviews today' in txt and 'Recent decisions' in txt and 'Gemini' in txt, len(txt))
        await pg.click('#drawer [data-act=aion]'); await pg.wait_for_timeout(150)
        off = await J("() => JSON.parse(localStorage.getItem('war.ai.settings')).on")
        await pg.click('#drawer [data-act=aion]'); await pg.wait_for_timeout(150)
        on = await J("() => JSON.parse(localStorage.getItem('war.ai.settings')).on")
        check('reviews can be switched off and on', off is False and on is True, [off, on])
        await pg.click('#drawer [data-act=aibud][data-d="100"]'); await pg.wait_for_timeout(120)
        bud = await J("() => JSON.parse(localStorage.getItem('war.ai.settings')).budget")
        check('the daily budget can be raised', bud == 500, bud)
        c0 = await J("() => window.__calls")
        await pg.click('#drawer [data-act=airun]'); await pg.wait_for_timeout(1200)
        c1 = await J("() => window.__calls")
        check('a review can be run on demand', c1 == c0 + 1, [c0, c1])
        # an ally's intentions are visible in its panel
        i = await J("() => { const { G, ui } = window.__im; const l = G.S.strat.log.at(-1); const i = l.i; G.S.treaties.push({ a: G.S.player, b: i, type: 'alliance', t: G.S.t }); ui.dip = i; ui._dh = null; ui.renderDrawer(); return i; }")
        await pg.wait_for_timeout(300)
        txt = await J("() => document.querySelector('#drawer').textContent")
        check("an ally's intentions are visible", 'Their intentions' in txt and 'Keep ' in txt and 'Test assessment' in txt, txt[:80])
        await pg.screenshot(path=os.path.join(OUT, 'ai_leaders.png'))
        await J("() => { window.__im.ui.dip = null; window.__im.ui._dh = null; window.__im.ui.renderDrawer(); }"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT, 'ai_leaders_panel.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
