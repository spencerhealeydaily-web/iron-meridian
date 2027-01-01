from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
root=Path(__file__).resolve().parents[1]/'docs/world-map'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/Laredo-movement.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width,height in [(1366,768),(1920,1080),(390,844)]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(12000)
        page.goto(url)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert 'Opposing' in page.inner_text('#forecast')
        page.select_option('#priority','B')
        page.click('#next')
        assert 'A queues' in page.inner_text('#record')
        page.click('#closure')
        assert 'closed' in page.inner_text('#forecast')
        page.click('#closure')
        page.select_option('#mode','orchard')
        for unit,target in [('A','D5'),('I','E4')]:
            page.select_option('#unit',unit)
            page.select_option('#node',target)
            page.click('#add')
            assert page.is_disabled('#next')
            page.click('#apply')
        page.click('#crew')
        before=page.evaluate('JSON.stringify(s)')
        page.check('#grid')
        assert page.evaluate('JSON.stringify(s)')==before
        assert page.locator('#board polyline').count()>108
        page.uncheck('#grid')
        page.click('#next')
        page.click('#next')
        page.reload()
        page.click('#next')
        page.click('#next')
        assert 'Side pressure active' in page.inner_text('#status')
        page.select_option('#unit','R')
        page.select_option('#node','E4')
        page.click('#add')
        page.click('#apply')
        page.click('#next')
        assert 'Side pressure ended' in page.inner_text('#record')
        page.select_option("#grove","D3")
        page.click("#ignite")
        assert "D3 warning" in page.inner_text("#ground")
        page.click("#next")
        page.reload()
        assert "D3 burning" in page.inner_text("#ground")
        assert not errors,errors
        print(width,'queue, closure, conditional movement, visible and hidden grid, reload, pressure and screen passed')
        page.close()
    browser.close()
server.shutdown()
