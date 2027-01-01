"""Check local terrain on flat and globe maps with stale imagery in cache."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
out = Path(__file__).parent / 'out'
out.mkdir(exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[2] / 'game')
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'],executable_path=os.getenv('CHROME'))
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=True)
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.on('request',lambda r: errors.append(r.url) if 'gibs.' in r.url or 'earth.webp' in r.url else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js("""async()=>{const cache=await caches.open('legacy');await cache.put('/data/earth.webp',new Response('obsolete'));localStorage.setItem('im-satellite','1')}""")
    page.reload()
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.context.set_offline(True)
    js("""()=>{const {G,ui,map}=__im;G.S.paused=true;ui.openTab(null);map.setFlat(false);map.initGlobe();map.cam.k=.55;map.camMoved()}""")
    page.wait_for_function('__im.map.globeMain && __im.map._gtex && !__im.map._det')
    page.wait_for_timeout(1200)
    page.screenshot(path=out/'globe-world.png')
    js('__im.map.setFlat(true)')
    js("""()=>{const {G,ui,map}=__im;G.S.paused=true;ui.openTab(null);window.p=G.W.provinces.find(q=>q.n==='Massachusetts').id;map.focus(p,9)}""")
    page.wait_for_timeout(1500)
    page.screenshot(path=out/'orbit.png')
    js('__im.map.focus(p,130)')
    page.wait_for_timeout(3000)
    page.screenshot(path=out/'district.png')
    js('''()=>{const m=__im.map;m.setFlat(false);m.initGlobe();m.focus(p,80)}''')
    page.wait_for_function('__im.map.globeMain && !!__im.map._det',timeout=30000)
    page.wait_for_timeout(2200)
    page.screenshot(path=out/'globe-detail.png')
    assert not errors,errors
    print('Offline local globe and flat detail with stale cache passed')
    browser.close()
