"""Campaign art and playable atlas camera presets."""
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
    # Select the actual textured flat-map rendering path, not satellite or globe mode.
    page.add_init_script("localStorage.setItem('im-mapview','flat');localStorage.setItem('im-relief','0')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.screenshot(path=out/"atlas-start.png")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js('__im.G.S.paused=true')
    js("""() => {
        const {map,G,ui}=__im;
        window.tex=G.W.provinces.find(p=>p.n==='Texas').id;
        ui.close();map.sel=tex;
        window.ordersBefore=JSON.stringify(G.S.armies);
    }""")
    page.click('#atlasNav [data-level="1"]')
    page.wait_for_function('__im.map._atlas?.length===4 && __im.map.cam.k>=4 && document.querySelector("#atlasNav [data-level=1]").getAttribute("aria-pressed")==="true"')
    page.wait_for_timeout(1350)
    page.screenshot(path=out/'atlas-region.png')
    page.click('#atlasNav [data-level="2"]')
    page.wait_for_selector('#localcity')
    page.wait_for_timeout(1800)
    page.screenshot(path=out/'atlas-city.png')
    page.click('.borough [data-action=back]' if page.is_visible('.borough') else '#localcity [data-cmd=back]')
    js('__im.ui.close()')
    page.click('#atlasNav [data-level="0"]')
    assert js('__im.map.cam.k<4 && ordersBefore===JSON.stringify(__im.G.S.armies)')
    page.click('#atlasNav [data-room]')
    page.wait_for_selector('#residence:not([hidden])')
    js("__im.ui.openTab(null); __im.ui.openProvince(tex)")
    page.screenshot(path=out/'atlas-province.png')
    print('Atlas and camera checks complete',errors)
    assert not errors
    browser.close()
