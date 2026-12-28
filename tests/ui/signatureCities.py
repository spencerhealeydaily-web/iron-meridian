"""Capture three unlabeled city scenes in Chromium."""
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
    for name in ('Texas','Pennsylvania','Massachusetts'):
        js("""name=>{
          const {ui,G:{S,W}}=__im; S.paused=true;
          ui.localCity?.close();
          window.p=W.provinces.find(q=>q.n===name).id;
          ui.openTab(null);ui.openLocalCity(p);
        }""",name)
        page.click('[aria-label="Inspect 3D model"]')
        page.wait_for_selector('.threeCity')
        page.wait_for_timeout(1300)
        assert not errors,errors
        page.locator('.threeCity').first.screenshot(path=out/(name+'.png'))
        print(name,'rendered',flush=True)
    browser.close()
