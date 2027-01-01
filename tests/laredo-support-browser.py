"""Standalone B3 pilot. Run with CHROME=/usr/bin/chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
handler=partial(SimpleHTTPRequestHandler,directory=Path(__file__).resolve().parents[1]/'docs/world-map')
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/Laredo-support.html'
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for w,h in [(1366,768),(1920,1080),(390,844)]:
        p=browser.new_page(viewport=dict(width=w,height=h))
        errors=[]
        p.on('pageerror',lambda x:errors.append(str(x)))
        p.goto(url)
        p.set_default_timeout(15000)
        p.click("#delegate")
        assert p.input_value("#order")=="patrol"
        assert "Window 1 " in p.inner_text("#clock")
        p.select_option("#order","wait")
        p.click('[data-zone=south]')
        assert p.input_value('#zone')=='south'
        p.click('[data-zone=north]')
        p.select_option('#order','strike')
        assert p.is_disabled('#go')
        p.select_option('#order','patrol')
        assert p.is_hidden('#approval')
        p.click('#go')
        p.reload()
        if os.getenv('SHOT'):p.screenshot(path=os.getenv('SHOT')+str(w)+'.png')
        p.click("#delegate")
        assert "Arriving" in p.inner_text("#status")
        assert 'Arriving' in p.inner_text('#status')
        p.select_option('#order','abort')
        p.click('#go')
        assert 'Returning' in p.inner_text('#status')
        p.select_option('#mode','both')
        def pair(a,d):
            p.select_option('#order',a)
            if a=='strike':
                assert p.is_disabled('#go')
                p.check('#confirm')
            p.click('#go')
            assert p.is_visible('#curtain')
            p.click('#take')
            p.select_option('#order',d)
            p.click('#go')
            if p.is_visible('#curtain'):
                p.click('#take')
        pair('wait','move')
        pair('strike','move')
        pair('wait','move')
        pair('wait','rescue')
        pair('wait','wait')
        assert 'Evacuated' in p.inner_text('#note')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.select_option("#mode","d")
        p.click("#run")
        assert "Review the reserve" in p.inner_text("#note")
        assert p.input_value("#order")=="escort"
        p.reload()
        assert "1 escort" in p.inner_text("#status")
        assert not errors,errors
        print('B3 browser',w,h,'passed')
        p.close()
    browser.close()
