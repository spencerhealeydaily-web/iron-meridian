# Call of War empire features in the browser: the score ranking in the Statistics tab, the #rank badge in the top bar,
# and the daily newspaper (The Daily Dispatch) in the World news tab with its previous/next editions.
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
        hide = "() => { window.__im.G.S.paused = true; for (const id of ['#modal', '#tour']) { const e = document.querySelector(id); if (e) e.className = 'hidden'; } }"
        await J(hide)
        ok = True
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        # play three game days
        await J("async () => { const { G, ui } = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 24 * 3); ui.renderTop(); }")
        await J(hide); await pg.wait_for_timeout(200)
        badge = await J("() => { const e = document.querySelector('#rank'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, vis: r.width > 0 && r.height > 0 && r.top < 80, n: document.querySelectorAll('#rank').length }; }")
        check('the #rank badge sits in the top bar', badge and badge['vis'] and badge['n'] == 1, badge)
        rank = await J("async () => { const E = await import('./js/empire.js'); const { G } = window.__im; return E.rankOfNation(G, G.S.player); }")
        check('the badge shows the player\'s score rank', badge and badge['t'] == f'#{rank}', (badge and badge['t'], rank))
        # the badge opens the Statistics tab with the score ranking
        await pg.click('#rank'); await pg.wait_for_timeout(300)
        tab = await J("() => document.querySelector('.dock [data-tab].on')?.dataset.tab")
        check('clicking the badge opens Statistics', tab == 'stats', tab)
        tbl = await J("""() => { const s = document.querySelector('#scoreRank'); if (!s) return null; const rows = [...s.querySelectorAll('tr')].slice(1);
          const v = rows.map(r => +r.children[2].textContent.replace(/,/g, '')); return { n: rows.length, me: s.querySelector('tr.me')?.innerText.replace(/\\t/g, ' '), head: s.querySelector('h3').textContent, sorted: v.slice(0, 20).every((x, k) => !k || v[k - 1] >= x) }; }""")
        check('a score ranking table: top 20 and your place, sorted', tbl and 20 <= tbl['n'] <= 21 and tbl['me'] and tbl['sorted'], tbl)
        await pg.locator('#scoreRank').scroll_into_view_if_needed(); await pg.screenshot(path=os.path.join(OUT, 'empire_rank.png'))
        # the newspaper
        await J("() => window.__im.ui.openTab('news')"); await pg.wait_for_timeout(300)
        pap = await J("""() => { const p = document.querySelector('#paper'); if (!p) return null; const h = p.querySelector('.phead');
          return { mast: p.querySelector('.pmast')?.textContent, head: h?.textContent, font: h ? getComputedStyle(h).fontFamily : '', cols: getComputedStyle(p.querySelector('.pcols')).columnCount, nav: p.querySelector('.pnav span')?.textContent, num: p.querySelector('.pnum')?.textContent,
            prev: !p.querySelector('[data-act=papi]').disabled, next: !p.querySelectorAll('[data-act=papi]')[1].disabled, btn: !!document.querySelector('#drawer [data-act=paper]') }; }""")
        check('the News tab shows the newspaper with a headline in a serif face', pap and pap['mast'] == 'The Daily Dispatch' and pap['head'] and 'Georgia' in pap['font'], pap)
        check('laid out in columns, with the world in numbers', pap and pap['cols'] == '2' and 'nations standing' in (pap['num'] or ''), pap and pap['num'])
        check('the latest edition: previous enabled, next disabled; a "Today\'s paper" button', pap and pap['prev'] and not pap['next'] and pap['btn'])
        await pg.locator('#paper').scroll_into_view_if_needed(); await pg.screenshot(path=os.path.join(OUT, 'empire_paper.png'))
        n0 = pap and pap['nav']
        await J("() => document.querySelector('#paper [data-act=papi]').click()"); await pg.wait_for_timeout(200)
        n1 = await J("() => document.querySelector('#paper .pnav span')?.textContent")
        check('previous edition', n1 and n1 != n0, (n0, n1))
        await J("() => document.querySelector('#drawer [data-act=paper]').click()"); await pg.wait_for_timeout(200)
        n2 = await J("() => document.querySelector('#paper .pnav span')?.textContent")
        check("Today's paper returns to the latest edition", n2 == n0, n2)
        kept = await J("async () => { const { G } = window.__im; const sim = await import('./js/sim.js'); sim.advance(G, 24 * 8); return G.S.papers.length; }")
        check('seven editions are kept', kept == 7, kept)
        modal = await J("() => { const m = document.querySelector('#modal'); return !!m && !m.classList.contains('hidden') && /Dispatch/.test(m.textContent); }")
        check('no newspaper popup', not modal)
        errs2 = [e for e in errs if 'fonts.g' not in e]
        check('no page errors', not errs2, errs2)
        print('ALL OK' if ok else 'FAILURES'); await b.close()
asyncio.run(main()); srv.terminate()
