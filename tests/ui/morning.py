"""Daily briefing, save, touch and day rollover."""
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
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js('__im.G.S.paused=true')
    page.set_default_timeout(90000)
    page.tap('.roomScene [data-office=brief]')
    page.wait_for_selector('.morning-card')
    page.screenshot(path=out/'morning-card.png')
    page.click('[data-act=morning-later]')
    assert js('__im.G.S.morning.status==="postponed"')
    page.click('[data-act=morning-start]')
    page.fill('.conference input','What is the source?')
    page.press('.conference input','Enter')
    assert 'Report ' in page.inner_text('.conference .office:last-child')
    page.fill('.conference input','What should we do?')
    page.screenshot(path=out/'morning-meeting.png')
    code=js('__im.ui.hooks.exportSave()')
    page.reload()
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    assert js('code=>__im.ui.hooks.importSave(code)',code)
    js('__im.G.S.paused=true;__im.ui.residence.show("civil")')
    page.set_viewport_size(dict(width=390,height=844))
    page.tap('.roomScene [data-office=brief]')
    assert not page.locator('[data-act=morning-later]').count()
    page.tap('[data-act=morning-start]')
    assert page.input_value('.conference input')=='What should we do?'
    assert page.locator('.conference [role=log] p').count()==3
    page.tap('.conference form button')
    page.tap('.conference [data-m=leave]')
    page.tap('[data-act=morning-start]')
    page.tap('.conference [data-m=proceed]')
    assert not page.locator('[data-act=morning-start]').count()
    page.tap('[data-act=morning-log]')
    assert 'What should we do?' in page.inner_text('#modalCard')
    page.tap('#modalCard [data-m=close]')
    js("""async()=>{
      const {G,ui}=__im,{S}=G;
      const {newFront}=await import('./js/territory.js');
      const p=S.nations[S.player].cap;
      S.fronts[p]=newFront(G,p);S.prov.occ[p]=.42;
      S.t+=24;ui.renderDrawer()
    }""")
    page.tap('[data-act=morning-start]')
    assert '42%' in page.inner_text('.conference [role=log]')
    page.tap('.morning-source summary')
    page.screenshot(path=out/'morning-touch.png')
    js('__im.G.S.t+=24; __im.ui.refresh()')
    page.wait_for_selector('.conference',state='hidden')
    page.tap('[data-act=morning-log]')
    assert '42%' in page.inner_text('#modalCard')
    assert not errors,errors
    print('Morning meeting, postponement, real save reload, transcript, domestic front and touch OK')
    browser.close()
