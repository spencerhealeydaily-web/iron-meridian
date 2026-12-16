# The Call of War-style bottom unit panel: it appears when one of our armies is selected, shows hitpoints and a card
# per unit type, the arrows cycle through our armies, and it hides on close, for provinces and in the Frontier view.
import asyncio, subprocess, time, sys, os, socket
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
s = socket.socket(); s.bind(('', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://localhost:{PORT}/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        J = lambda js: pg.evaluate(js)
        await J("() => { window.__im.G.S.paused = true; for (const id of ['#modal', '#tour']) { const e = document.querySelector(id); if (e) e.className = 'hidden'; } }")
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        vis = "() => { const e = document.querySelector('#unitbar'); return !!e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none' && e.offsetHeight > 0; }"
        check('no panel before anything is selected', not await J(vis))
        info = await J("""() => { const { G, ui } = window.__im; const P = G.S.player; const l = G.S.armies.filter(a => a.o === P).sort((x, y) => x.id - y.id);
          const a = l.find(x => new Set(x.u.map(u => u.t)).size > 1) || l[0]; ui.openArmy(a); return { id: a.id, types: new Set(a.u.map(u => u.t)).size, n: l.length }; }""")
        await pg.wait_for_timeout(200)
        check('the panel appears when one of our armies is selected', await J(vis))
        r = await J("() => { const e = document.querySelector('#unitbar'); const b = e.getBoundingClientRect(); return { w: b.width, h: b.height, cx: b.left + b.width / 2, bot: innerHeight - b.bottom, side: !document.querySelector('#side').classList.contains('hidden') }; }")
        check('docked at the bottom centre, about 1000 x 180', abs(r['cx'] - 700) < 2 and 900 <= r['w'] <= 1000 and 160 <= r['h'] <= 200 and r['bot'] < 20, r)
        check('the left dossier stays open beside it', r['side'])
        hp = await J("""() => { const e = document.querySelector('#unitbar'); const t = e.querySelector('.ub-hp').textContent; const w = parseFloat(e.querySelector('.ub-bar i').style.width); return { t, w }; }""")
        exp = await J(f"""async () => {{ const sim = await import('./js/sim.js'); const {{ G }} = window.__im; const a = G.S.armies.find(x => x.id === {info['id']}); const n = G.S.nations[a.o];
          return a.u.reduce((s, u) => s + u.hp, 0) / a.u.reduce((s, u) => s + sim.maxHP(n, u.t), 0) * 100; }}""")
        check('shows hitpoints (sum of hp over sum of max hp)', 'Hitpoints' in hp['t'] and abs(hp['w'] - exp) < 0.2, (hp, exp))
        cards = await J("() => [...document.querySelectorAll('#unitbar .ub-card')].map(c => [c.querySelector('.ub-cn').textContent, c.querySelectorAll('.ub-pips i').length, !!c.querySelector('.ub-ce svg'), !!c.querySelector('.ub-ca svg,.ub-ca img')])")
        expected = await J(f"""async () => {{
          const {{ badge }} = await import('./js/forces.js');
          const u = __im.G.S.armies.find(a => a.id === {info['id']}).u;
          return [...new Set(u.map(x=>x.t))].map(t=>badge(u.filter(x=>x.t===t))).sort();
        }}""")
        check('one unit card per type, each with count, pips, emblem and portrait', len(cards) == info['types'] and sorted(c[0] for c in cards) == expected and all(c[1] > 0 and c[2] and c[3] for c in cards), cards)
        txt = await J("() => document.querySelector('#unitbar').textContent")
        g = await J(f"async () => {{ const C = await import('./js/command.js'); const {{ G }} = window.__im; const a = G.S.armies.find(x => x.id === {info['id']}); return C.genTitle(C.genOf(G, a)); }}")
        check('title names the commander and the nation', g in txt and 'United States' in txt, g)
        check('status and activity are shown', all(k in txt for k in ['Status', 'vs Infantry', 'vs Armor', 'vs Air', 'vs Ships', 'Toughness', 'Speed', 'Activity', 'Holding']), txt[:200])
        await pg.screenshot(path=os.path.join(OUT, 'unitbar.png'))
        # activity follows orders: moving shows the destination and the real time left
        mv = await J(f"""async () => {{ const sim = await import('./js/sim.js'); const {{ G, ui }} = window.__im; const a = G.S.armies.find(x => x.id === {info['id']});
          const q = G.W.provinces[a.loc].nb.find(q => q < G.W.P && G.S.prov.o[q] === G.S.player); if (q == null) return 'skip'; sim.moveArmy(G, a, q); ui.refresh(); return document.querySelector('#unitbar .ub-do').textContent; }}""")
        check('activity shows moving to X with the real time left', mv == 'skip' or ('Moving to' in mv and ('min' in mv or ' h' in mv or 'days' in mv)), mv)
        await pg.screenshot(path=os.path.join(OUT, 'unitbar_move.png'))
        # the Move button enters move mode as the dossier's does
        await pg.click('#unitbar [data-act=move]'); await pg.wait_for_timeout(100)
        check('Move enters move mode', await J("() => window.__im.ui.moveMode"))
        await J("() => window.__im.ui.setMove(false)")
        # the arrows cycle through our armies
        await pg.click('#unitbar [data-ub=next]'); await pg.wait_for_timeout(150)
        nx = await J("() => { const { G, ui } = window.__im; return ui.view?.a?.id; }")
        exp2 = await J(f"() => {{ const {{ G }} = window.__im; const l = G.S.armies.filter(a => a.o === G.S.player).sort((x, y) => x.id - y.id); const i = l.findIndex(a => a.id === {info['id']}); return l[(i + 1) % l.length].id; }}")
        check('the next arrow selects our next army', info['n'] > 1 and nx == exp2 and await J(vis), (nx, exp2))
        await pg.click('#unitbar [data-ub=prev]'); await pg.wait_for_timeout(150)
        check('the previous arrow goes back', await J("() => window.__im.ui.view?.a?.id") == info['id'])
        # it hides on close, for a province, for foreign armies and in the Frontier view
        await pg.click('#unitbar [data-act=close]'); await pg.wait_for_timeout(100)
        check('it hides on close', not await J(vis) and await J("() => !window.__im.ui.view"))
        await J(f"() => {{ const {{ G, ui }} = window.__im; ui.openArmy(G.S.armies.find(x => x.id === {info['id']})); ui.openProvince(G.S.nations[G.S.player].cap); }}"); await pg.wait_for_timeout(100)
        check('it hides when a province is shown', not await J(vis))
        await J("() => { const { G, ui } = window.__im; ui.openArmy(G.S.armies.find(a => a.o !== G.S.player)); }"); await pg.wait_for_timeout(100)
        check('it does not show for a foreign army', not await J(vis))
        await J(f"() => {{ const {{ G, ui }} = window.__im; ui.openArmy(G.S.armies.find(x => x.id === {info['id']})); document.body.classList.add('frontier'); }}"); await pg.wait_for_timeout(100)
        check('hidden in the Frontier view', not await J(vis))
        await J("() => document.body.classList.remove('frontier')")
        await J("() => { const { G, ui } = window.__im; const l = G.S.armies.filter(a => a.o === G.S.player); ui.openGroup(l.slice(0, 2)); }"); await pg.wait_for_timeout(100)
        check('hidden for a group of armies', not await J(vis))
        await pg.set_viewport_size({'width': 700, 'height': 900})
        await J(f"() => {{ const {{ G, ui }} = window.__im; ui.openArmy(G.S.armies.find(x => x.id === {info['id']})); }}"); await pg.wait_for_timeout(150)
        check('hidden on narrow screens', not await J(vis))
        check('no page errors', not errs, errs[:3])
        await b.close()
        print('ALL OK' if ok else 'SOME FAILED')
try: asyncio.run(main())
finally: srv.terminate()
