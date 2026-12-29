"""Run with Playwright Python and Chromium. Serves only the local exercise folder."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'docs/world-map'
server = ThreadingHTTPServer(('127.0.0.1', 0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    for width,height in [(1366,768),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.goto(f'http://127.0.0.1:{server.server_port}/Laredo.html')
        page.set_default_timeout(3000)
        for plan in range(3):
            page.select_option('#plan',str(plan))
            for side in ['a','d','both']:
                page.select_option('#side',side)
                for turn in range(8):
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    page.click('#go')
                    if side=='both':
                        assert not page.is_visible('#board')
                        page.click('#pass')
                        page.click('#go')
                    if turn==3:
                        before=page.inner_text('#history')
                        page.reload()
                        assert page.inner_text('#history')==before
                        page.click('#undo')
                        assert page.inner_text('#clock')=='TURN 4 / 8'
                        page.click('#go')
                        if side=='both':
                            page.click('#pass')
                            page.click('#go')
                        assert page.inner_text('#history')==before
                result=page.inner_text('#result')
                assert result.startswith(['Attacker','Attacker','Attacker'][plan])
                assert ('escaped' in result)==(plan!=1)
                assert page.is_visible('#swap')
        page.click('#swap')
        assert page.inner_text('#clock')=='TURN 1 / 8'
        page.select_option('#side','a')
        page.click('[data-k=reserve]')
        page.select_option('#exit','south')
        page.click('#go')
        assert page.is_disabled('[data-k=strike]') and page.is_disabled('[data-k=reserve]')
        with page.expect_download() as data:
            page.click('#export')
        assert 'south' in data.value.path().read_text()
        page.click('#grid')
        page.click('#rules')
        assert page.is_visible('#help')
        assert not errors,errors
        print(width,'all nine games passed')
        page.close()
server.shutdown()
