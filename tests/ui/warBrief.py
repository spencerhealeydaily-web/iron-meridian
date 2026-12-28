"""Verify war aim selection and peace navigation at both desktop sizes."""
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
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(18000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("()=>{const {G,ui}=__im;G.S.paused=true;ui.openDiplo(G.W.cidx.MEX)}")
    page.click('[data-act=war]')
    page.select_option('#warAim',index=2)
    page.click('#modal [data-m=no]')
    assert not js('__im.G.atWar(__im.G.S.player,__im.G.W.cidx.MEX)')
    page.click('[data-act=war]')
    page.select_option('#warAim',index=2)
    page.click('#modal [data-m=ok]')
    for width,height in [(1366,768),(1920,1080)]:
        page.set_viewport_size(dict(width=width,height=height))
        js("__im.ui.openTab('brief')")
        page.wait_for_selector('[data-act=desk][data-envoy]')
        assert 'Territorial concessions' in page.inner_text('#drawer')
        page.get_by_text('Discuss peace and concessions',exact=False).first.click()
        page.wait_for_selector('[data-desk=diplo]')
    assert not errors,errors
    print('War aim cancellation, declaration and peace navigation passed at both desktop sizes')
