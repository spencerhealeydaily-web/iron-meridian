"""Scenario investigations and constitutional vote."""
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
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js('__im.G.S.paused=true')
    page.click('[data-tab=laws]')
    page.click('[data-leg=start]')
    assert js('__im.G.S.integrity.actors[0].code==="ISR"')
    page.click('[data-leg=investigate][data-code=ISR]')
    assert js('__im.G.S.integrity.actors[0].status==="investigating"')
    page.screenshot(path=out/'influence.png')
    page.click('[data-leg=bills]')
    page.fill('[data-draft=title]','Executive term reform <test>')
    page.fill('[data-draft=body]','Replace the elected presidency with an executive constitution.')
    page.select_option('[data-draft=policy]','executive')
    js("""() => {
      const {ui,G}=__im;
      const g=G.S.nations[G.S.player].gov;
      g.approval=30; g.blocs.military=90;ui.renderDrawer()
    }""")
    assert page.is_disabled('[data-leg=enact]')
    js('__im.G.S.nations[__im.G.S.player].gov.approval=90;__im.ui.renderDrawer()')
    assert page.input_value('[data-draft=title]')=='Executive term reform <test>'
    page.locator('[data-leg=enact]').scroll_into_view_if_needed()
    page.screenshot(path=out/'write-law.png')
    page.click('[data-leg=enact]')
    assert js('__im.G.S.nations[__im.G.S.player].gov.regime==="autocracy"')
    assert not page.locator('#drawer test').count()
    assert 'Executive term reform <test>' in page.text_content('#drawer')
    js("""async () => {
      const {ui,G}=__im, {tick}=await import('./js/sim.js');
      for(let i=0;i<48;i++) tick(G);
      ui.renderDrawer()
    }""")
    assert js("['documented','cleared'].includes(__im.G.S.integrity.actors[0].status)")
    page.set_viewport_size(dict(width=390,height=844))
    page.click('[data-leg=bills]')
    assert js("document.querySelector('.legislation').scrollWidth <= document.querySelector('.legislation').clientWidth+1")
    assert not errors,errors
    print('Fictional investigations, support gate, drafting, vote and daily integration OK')
    browser.close()
    server.shutdown()
