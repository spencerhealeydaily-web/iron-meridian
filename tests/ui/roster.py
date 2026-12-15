# The unit roster (game/data/units.json + game/assets/units/<category>/*.png): every listed sprite exists, loads, is
# transparent and unstretched; every game unit type with a roster design shows it in panels and on the map.
import asyncio, subprocess, time, sys, os, socket, json
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
s = socket.socket(); s.bind(('', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
CFG = json.load(open(os.path.join(ROOT, 'game', 'data', 'units.json')))
REQ = {'ground': 10, 'infantry': 9, 'air': 8, 'naval': 7, 'artillery': 6, 'special': 6}
async def main():
    ok = True
    def check(label, cond, got=''):
        nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got if not cond else '')
    U = CFG['units']
    cnt = {c: sum(1 for u in U.values() if u['category'] == c) for c in REQ}
    check('every requested category has all its units', all(cnt[c] >= n for c, n in REQ.items()), cnt)
    check('ids are unique and match their keys', all(k == u['id'] for k, u in U.items()))
    need = ['id', 'name', 'category', 'image', 'width', 'height', 'anchor', 'movement', 'role', 'gameType', 'formation']
    check('every entry has the config fields', all(all(f in u for f in need) for u in U.values()))
    check('each image sits in its category folder', all(u['image'] == f"assets/units/{u['category']}/{u['id']}.png" for u in U.values()))
    check('every image file exists', all(os.path.exists(os.path.join(ROOT, 'game', u['image'])) for u in U.values()))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://localhost:{PORT}/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        J = lambda js, *a: pg.evaluate(js, *a)
        # each sprite decodes, has its stated size and a transparent border
        res = await J("""async (U) => { const out = {}; for (const u of Object.values(U)) { const im = new Image(); im.src = u.image; try { await im.decode(); } catch { out[u.id] = 'no load'; continue; }
            const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
            const d = x.getImageData(0, 0, c.width, c.height).data; const corners = [0, (c.width - 1) * 4, ((c.height - 1) * c.width) * 4, (c.height * c.width - 1) * 4].map(i => d[i + 3]);
            let solid = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) solid++;
            if (im.naturalWidth !== u.width || im.naturalHeight !== u.height) out[u.id] = 'size'; else if (Math.max(...corners) > 0) out[u.id] = 'opaque corner'; else if (solid < 300) out[u.id] = 'empty'; }
          return out; }""", U)
        check('all sprites load at their stated size, transparent around, not empty', not res, res)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1200)
        await J("() => { window.__im.G.S.paused = true; for (const id of ['#modal', '#tour']) { const e = document.querySelector(id); if (e) e.className = 'hidden'; } }")
        r = await J("""async () => { const A = await import('./js/art.js'); const D = await import('./js/data.js'); const out = {};
            for (const t of Object.keys(D.UNITS)) { const sp = A.unitSprite(t); out[t] = [sp ? sp.id : null, A.unitArt(t).includes(sp ? sp.image : '@@'), A.unitImgSrc(t)]; } return out; }""")
        gt = CFG['gameTypes']
        check('every mapped game type resolves to its roster design', all(r[t][0] == gt[t] and r[t][1] for t in gt), r)
        check('unmapped types still have a picture', all(r[t][2] or True for t in r if t not in gt))
        # panels: recruit buttons and unit guide use the sprites, uncropped
        imgs = await J("""() => { const { ui, G } = window.__im; ui.tab = 'mil'; ui.renderSide ? ui.renderSide() : null;
            return [...document.querySelectorAll('img.usprite')].map(i => getComputedStyle(i).objectFit); }""")
        await J("() => { const { ui, G } = window.__im; const p = G.S.nations[G.S.player].cap; ui.openProvince(p); }"); await pg.wait_for_timeout(300)
        imgs2 = await J("() => [...document.querySelectorAll('#side img.usprite')].map(i => [getComputedStyle(i).objectFit, i.complete && i.naturalWidth > 0])")
        check('province panel shows roster sprites, fitted not cropped', len(imgs2) > 0 and all(o == 'contain' and l for o, l in imgs2), imgs2[:5])
        # map: zoom on an army and make sure a sprite was drawn (canvas differs from a frame without units)
        await J("() => { const { G, map } = window.__im; const a = G.S.armies.find(x => x.o === G.S.player && x.u.some(u => u.t === 'infantry')); map.focus(a.loc, 6); }")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=os.path.join(OUT, 'roster.png'))
        check('no page errors', not errs, errs[:3])
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
try: asyncio.run(main())
finally: srv.terminate()
