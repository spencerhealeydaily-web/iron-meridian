"""Exercise the command desk, wide tree and diplomatic channel."""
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
    page.click('[data-tab=brief]')
    page.wait_for_selector('.chamber')
    page.wait_for_timeout(650)
    page.screenshot(path=out/'situation-room.png')
    page.click('.stations [data-dest=research]')
    page.click('[data-act=rview][data-k=tree]')
    assert page.locator('#techtree').bounding_box()['width']>1000
    page.screenshot(path=out/'science.png')
    page.select_option('#techBranch','1')
    assert js('__im.ui._tt.y<0')
    page.click('.deskNav [data-act=desk]')
    page.click('.stations [data-dest=gov]')
    page.select_option('.deskNav select','2')
    assert js("document.querySelector('#drawer').scrollTop>0")
    js("""() => {
      const {ui,G}=__im, {W,S}=G, i=W.cidx.CAN;
      S.op[i*W.N+S.player]=85;
      for (const j of [i,S.player]) Object.assign(S.nations[j],{oil:1000,money:500});
      S.unread={CAN:1}; S.offers=[]; ui.openTab('brief');
    }""")
    page.click('.stations [data-dest=diplo]')
    page.click('[data-text="Buy 20 oil"]')
    assert page.input_value('#msgBox')=='Buy 20 oil'
    page.click('[data-act=send]')
    page.click('[data-act=counterDispatch]')
    assert js('JSON.stringify(__im.ui._deal.d).includes("oil")')
    js("__im.ui.closeModal()")
    page.set_viewport_size(dict(width=390,height=810))
    js("__im.ui.openTab('brief')")
    page.wait_for_timeout(500)
    assert js("document.querySelector('#drawer').scrollWidth<=390")
    page.screenshot(path=out/'pocket-brief.png')
    assert not errors,errors
    print('Command room, research tree, section navigation, counteroffer and mobile OK')
    browser.close()
