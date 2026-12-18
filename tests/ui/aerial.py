"""Foreign reconnaissance and orders across all four province environments."""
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
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=True)
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js('__im.G.S.paused=true;__im.ui.openTab(null)')
    for country,scene in [('CAN','river'),('EGY','arid'),('JPN','coast'),('CHE','valley')]:
        js("""async ([country,scene])=>{
          const {G,ui}=__im,{S,W}=G;
          const {terrainType}=await import('./js/aerialPlans.js');
          window.dest=W.provinces.slice(0,W.P).find(q=>q.c===country&&terrainType(q)===scene).id;
          window.saved=JSON.stringify(S.boroughs?.[dest]);
          ui.openLocalCity(dest);
        }""",[country,scene])
        page.wait_for_function(f'document.querySelector(".survey")?.src.endsWith("/{scene}.png") && document.querySelector(".survey").naturalWidth>0')
        assert not page.is_visible('.borough [data-action=defend]')
        assert not page.locator('.borough [data-build-plot]').count()
        assert page.locator('.townscene [data-plot]:visible').count()==13
        page.screenshot(path=out/f'recon-{scene}.png')
        page.click('.borough [data-plot="12"]')
        page.wait_for_selector('.district-order[data-kind=transport]')
        assert page.is_visible('[data-m=auto]')
        assert not page.locator('.site-management').count()
        page.click('[data-m=no]')
        page.click('.borough [data-action=districts]')
        page.click('[data-cmd=city]')
        page.click('.borough [data-action=back]')
        assert js('JSON.stringify(__im.G.S.boroughs?.[dest])===saved')
    assert not errors,errors
    print('All four aerial scenes, foreign orders and read-only city state OK')
    browser.close()
