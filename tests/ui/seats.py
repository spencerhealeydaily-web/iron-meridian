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
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js('__im.G.S.paused=true')
    for nation in ['USA','CHN','GBR','BRA']:
        js('''code=>{
            const {ui,G}=__im;
            G.S.player=G.W.cidx[code];
            ui.residence.show();
            ui.residence.act('operations');
        }''',nation)
        page.click('[data-sector="'+str(js('__im.ui.me.cap'))+'"]')
        page.wait_for_function('document.querySelector(".survey")?.naturalWidth===1536')
        assert 'Capital district' in page.locator('.townbar strong').inner_text()
        page.wait_for_selector('.fromAir .survey')
        assert not page.locator('.nationalCampus, .lotStructure').count()
        page.wait_for_timeout(900)
        page.screenshot(path=out/('seat-'+nation+'.png'))
        if nation=='USA':
            page.wait_for_selector('.borough.tactical [data-action=works]')
            page.click('.tactical [data-plot="0"]')
            page.click('[data-action=works]')
            page.click('[data-work=fortress]')
            page.wait_for_selector('[data-plot="0"] .post')
            assert 'Fortress' in page.locator('[data-plot="0"] .post').inner_text()
            page.screenshot(path=out/'seat-fortress.png')
        page.click('.borough [data-action=back]')
    assert not errors,errors
    print('Capital campuses, fortress construction and operations return OK')
    browser.close()
