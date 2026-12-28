"""Isolated, disposable test campaign. Never writes accounts or server saves."""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from pathlib import Path

handler=partial(SimpleHTTPRequestHandler,directory=Path(__file__).resolve().parents[2]/'game')
out=Path(__file__).parent/'out'
out.mkdir(exist_ok=True)
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    url=sys.argv[1] if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}/'
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'],executable_path=os.getenv('CHROME'))
    page=browser.new_page(viewport=dict(width=1024,height=640),has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(45000)
    page.goto(url,wait_until='domcontentloaded')
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js('__im.G.S.paused=true')
    page.click('[data-office=walk]')
    page.wait_for_selector('#officeWalk canvas')
    page.wait_for_timeout(1200)
    page.screenshot(path=out/'walk.png')
    page.click('#officeWalk [data-audio]')
    page.wait_for_function('document.querySelector("#officeWalk audio").currentTime>0')
    page.keyboard.down('w')
    page.wait_for_selector('#officeWalk [data-use]:visible')
    page.keyboard.up('w')
    page.screenshot(path=out/'walk-room.png')
    def walk(key,condition):
        page.keyboard.down(key)
        page.wait_for_function(condition)
        page.keyboard.up(key)
    for wing in ['Staff office','Situation room']:
        walk('s','!!document.querySelector("#officeWalk.corridor")')
        walk('d',f'document.querySelector("#officeWalk.aligned")?.dataset.wing==="{wing}"')
        walk('w',f'document.querySelector("#officeWalk strong").textContent==="{wing}"')
        walk('w','!document.querySelector("#officeWalk [data-use]").hidden')
    page.keyboard.press('e')
    page.wait_for_selector('#residence[data-room=military]')
    assert not page.locator('#officeWalk').count()
    assert not errors,errors
    browser.close()
