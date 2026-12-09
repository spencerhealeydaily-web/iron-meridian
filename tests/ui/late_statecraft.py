# Phases 22-25: Incidents, Interventions, Security and Economy tabs.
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
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1000)
        await pg.evaluate("() => { const {G} = window.__im; G.S.nations[G.S.player].money += 50; G.S.speed = 120; G.S.paused = false; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const {G} = window.__im; G.S.paused = true; const mx = G.W.cidx.MEX, us = G.S.player; }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        J = lambda js: pg.evaluate(js)
        async def tab(t):
            await pg.click(f'#dock [data-tab={t}]'); await pg.wait_for_timeout(250); return await J("() => document.querySelector('#drawer').textContent")
        # dock: all twenty tabs reachable
        n = await J("() => document.querySelectorAll('#dock [data-tab]').length"); vis = await J("() => { const d = document.querySelector('#dock'); return d.scrollHeight <= d.clientHeight + 2 || getComputedStyle(d).overflowY === 'auto'; }")
        check('twenty tabs in the dock, all reachable', n >= 20 and vis, n)
        # Phase 22: a report arrives; investigate one, act on another; stage a false flag
        await J("() => { const { G } = window.__im; const I = window.__im.mods?.INC; }")
        ids = await J("""async () => { const { G } = window.__im; const m = await import('./js/incidents.js'); const P = G.S.player; const irn = G.W.cidx.IRN, cub = G.W.cidx.CUB;
          const a = m.addIncident(G, { kind: 'chem', acc: irn, vic: P, truth: 'rogue', by: P, fac: 'military' }); const b = m.addIncident(G, { kind: 'missile', acc: cub, vic: P, truth: 'real', by: cub }); return [a.id, b.id]; }""")
        txt = await tab('incidents')
        check('reports listed with confidence', 'Chemical attack' in txt and 'confidence' in txt and 'Stage an incident' in txt, len(txt))
        await pg.click(f'#drawer [data-act=iinv][data-id="{ids[0]}"]'); await pg.wait_for_timeout(150)
        await pg.click(f'#drawer [data-act=iact][data-id="{ids[1]}"][data-k=condemn]'); await pg.wait_for_timeout(150)
        st = await J(f"() => {{ const l = window.__im.G.S.inc.list; return [!!l.find(x => x.id === {ids[0]}).inv, l.find(x => x.id === {ids[1]}).acted]; }}")
        check('an inquiry opens and a condemnation is issued', st == [True, 'condemn'], st)
        await pg.select_option('#drawer select[data-in=ffk]', 'sabotage'); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=iff]'); await pg.wait_for_timeout(150)
        ff = await J("() => window.__im.G.S.inc.list.filter(x => x.truth === 'staged').length")
        check('a false flag is staged', ff == 1, ff)
        await pg.screenshot(path=os.path.join(OUT, 'incidents_tab.png'))
        # Phase 23: cut a country off from the banks, back a proxy
        txt = await tab('interv')
        check('interventions tab', 'Regime change' in txt and 'Strangling a state' in txt and 'Proxy' in txt, len(txt))
        tgt = await J("() => +document.querySelector('#drawer select[data-in=vtgt]').value")
        await pg.click('#drawer [data-act=vswift]'); await pg.wait_for_timeout(150)
        await pg.click('#drawer [data-act=vproxy][data-k=opposition]'); await pg.wait_for_timeout(150)
        st = await J(f"() => {{ const K = window.__im.G.S.interv; return [K.swift.some(s => s[1] === {tgt}), K.proxies.some(p => p.t === {tgt} && p.k === 'opposition')]; }}")
        check('banks cut off and the opposition funded', st == [True, True], st)
        await pg.screenshot(path=os.path.join(OUT, 'interv_tab.png'))
        # Phase 24: watch lists and screening
        txt = await tab('security')
        check('security tab: threat and groups', 'Threat' in txt and 'Armed groups' in txt and 'Watch lists' in txt, len(txt))
        await pg.click('#drawer [data-act=tset][data-k=watch][data-d="1"]'); await pg.wait_for_timeout(100)
        await pg.click('#drawer [data-act=tset][data-k=screen][data-d="1"]'); await pg.wait_for_timeout(100)
        w = await J("() => { const x = window.__im.G.S.terror.nat[window.__im.G.S.player]; return [x.watch, x.screen]; }")
        check('watch lists and screening raised', w == [1, 1], w)
        await pg.screenshot(path=os.path.join(OUT, 'security_tab.png'))
        # Phase 25: the central bank, subsidies, a corruption drive
        txt = await tab('econ')
        check('economy tab: inflation, prices, health, corruption', 'Inflation' in txt and 'Prices people pay' in txt and 'Public health' in txt and 'Corruption' in txt, len(txt))
        await pg.click('#drawer [data-act=eset][data-k=cb][data-v=captured]'); await pg.wait_for_timeout(120)
        r0 = await J("() => window.__im.G.S.econ.nat[window.__im.G.S.player].rate")
        await pg.click('#drawer [data-act=eset][data-k=rate][data-d="-1"]'); await pg.wait_for_timeout(120)
        await pg.click('#drawer [data-act=eset][data-k=subF][data-d="1"]'); await pg.wait_for_timeout(120)
        await pg.click('#drawer [data-act=edrive][data-k=genuine]'); await pg.wait_for_timeout(120)
        e = await J("() => { const e = window.__im.G.S.econ.nat[window.__im.G.S.player]; return [e.cb, e.rate, e.subs.food, e.drive && e.drive.k]; }")
        check('rate cut under a captured bank, food subsidies, a genuine drive', e[0] == 'captured' and e[1] < r0 and e[2] == 1 and e[3] == 'genuine', e)
        await pg.screenshot(path=os.path.join(OUT, 'econ_tab.png'))
        check('no page errors', not errs, errs)
        await b.close(); print('ALL OK' if ok else 'FAILURES')
asyncio.run(main()); srv.terminate()
