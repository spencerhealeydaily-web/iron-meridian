"""Province inspection, defense orders, objective targeting and small screens."""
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
    page.on('console',lambda msg: errors.append(msg.text[:500]) if msg.type=='error' and
            ('Shader Error' in msg.text or 'GL_INVALID' in msg.text) else None)
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    fallback=os.getenv('NO_WEBGL')=='1'
    if fallback:
        page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:original.call(this,type,...args);
          }""")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js("""async () => {
      const {G,map,ui}=__im,{S,W}=G;
      S.paused=true;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      const state=await import('./js/state.js');
      state.setB(S,p,'steelmill',1);
      map._siteTime=-1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='steelmill');
      ui.openTab(null);ui.openProvince(p);
    }""")
    page.click('#side [data-act=localcity]')
    page.wait_for_selector('.townscene .position')
    page.wait_for_selector('.threeCity')
    page.wait_for_timeout(1200)
    assert js('''() => [...document.querySelectorAll('.townscene button:not(.gate)')].every(b=>b.ariaLabel)''')
    page.wait_for_function('document.querySelector(".fromAir .survey")?.naturalWidth===1536')
    page.screenshot(path=out/'borough.png')
    if fallback:
        assert page.is_visible('.noGPU .survey')
    else:
        page.click('.cameraControls [aria-label="Inspect 3D model"]')
        page.click('.cameraControls [aria-label="Zoom in"]')
        assert js('document.querySelector(".borough").dataset.zoom==="1.30"')
        page.click('.cameraControls [aria-label="Rotate left"]')
        page.click('.cameraControls [aria-label="Change angle"]')
        page.mouse.move(560,450)
        page.mouse.down()
        page.mouse.move(620,460,steps=3)
        page.mouse.up()
        page.mouse.wheel(0,-310)
        page.wait_for_timeout(500)
        assert js('Number(document.querySelector(".borough").dataset.zoom)>1.4')
        page.screenshot(path=out/'street.png')
        page.mouse.wheel(0,-1800)
        page.wait_for_function('Number(document.querySelector(".borough").dataset.zoom)===7.5')
        page.screenshot(path=out/'facade.png')
        page.click('.cameraControls [aria-label="Reset camera"]')
        page.click('.cameraControls [aria-label="Aerial view"]')
    assert page.locator('.townscene .position').count()==13
    assert not page.locator('[data-build-plot], [data-cmd=build], .parcel').count()
    page.click('[data-plot="1"]')
    page.click('[data-action=works]')
    assert page.locator('[data-work]').count()==4
    page.click('[data-work=trap]')
    page.wait_for_selector('[data-plot="1"] .post')
    assert js('__im.G.S.boroughs[p].works.military.type==="trap"')
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(400)
    page.screenshot(path=out/'borough-touch.png')
    page.tap('[data-plot="6"]')
    page.tap('[data-action=works]')
    page.tap('[data-work=block]')
    page.wait_for_selector('[data-plot="6"] .post')
    page.tap('.borough [data-action=districts]')
    assert not page.locator('#localcity [data-lot]').count()
    page.tap('[data-cmd=city]')
    page.tap('.borough [data-action=back]')
    assert not errors,errors
    print('Province defenses and touch return OK')
    browser.close()
