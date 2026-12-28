"""Desktop assault, neutral consent, intelligence and recall."""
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
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=False)
    page.emulate_media(reduced_motion='reduce')
    page.add_init_script('''const ctx=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith('webgl')?null:ctx.call(this,k,...a)}''')
    page.route('**/assets/**',lambda route:route.abort() if route.request.resource_type=='image' else route.continue_())
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(60000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async () => {
      const {G,map,ui}=__im, {S,W}=G;
      S.paused=true;
      window.o=S.player; window.mex=W.cidx.MEX;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      window.dest=W.edges[p].find(e=>S.prov.o[e.to]===mex).to;
      const {newArmy}=await import('./js/state.js');
      window.a=newArmy(S,o,p,['infantry']);
      ui.openArmy(a);map.setFlat(true);map.cam.k=1;map.focus(dest,3);
    }""")
    page.set_viewport_size(dict(width=1366,height=768))
    js("__im.ui.onMapClick({prov:dest},{})")
    assert 'Assault' in page.inner_text('.orderBrief header')
    for width,height in [(1366,768),(1920,1080)]:
        page.set_viewport_size(dict(width=width,height=height))
        assert 'Assault' in page.inner_text('.orderBrief header')
        assert page.locator('[data-m=advance]').inner_text().strip()
        page.locator('[data-m=advance]').focus()
        page.keyboard.press('Enter')
        page.locator('[data-m=no]').press('Enter')
        assert not js('__im.G.atWar(o,mex)||a.path.length||__im.G.S.assaults?.length')
        js("__im.ui.openArmy(a);__im.ui.onMapClick({prov:dest},{})")
    page.locator('[data-m=advance]').press('Enter')
    page.locator('[data-m=ok]').press('Enter')
    assert js('__im.G.atWar(o,mex)&&a.path.includes(dest)&&__im.G.S.assaults.length===1')
    assert not errors,errors
    print('Keyboard authorization and cancellation with reduced motion, no WebGL and unavailable assets passed')
    browser.close()
