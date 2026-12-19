"""Exercise the map, air transport and saved strike outcomes in a throwaway campaign."""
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
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    page.set_default_timeout(15000)
    js('__im.G.S.paused=true;__im.ui.openTab(null);__im.ui.residence.show("civil")')
    page.hover('.roomScene [data-office=terminal]')
    assert not page.locator('.deskStandard').count()
    assert js('getComputedStyle(document.querySelector(".roomScene [data-office=terminal]"),"::before").content') in ('none','normal')
    page.screenshot(path=out/'office-clean.png')
    page.locator('[data-office=world]').last.click()
    page.click('#atlasNav [data-forces]')
    page.click('.forceDesk [data-m=air]')
    page.fill('.forceDesk input','fighter')
    page.wait_for_selector('.forceDesk [data-m=army]')
    page.screenshot(path=out/'flight-roster.png')
    page.click('.forceDesk [data-m=naval]')
    page.locator('.forceDesk [data-m=army]').first.click()
    assert js('__im.ui.view.type==="army"')
    js("""async()=>{
      const {G,ui}=__im;
      const {declareWar}=await import('./js/sim.js');
      declareWar(G,G.S.player,G.W.cidx.MEX,'test');
      ui.close();ui.forceDesk('missiles')
    }""")
    page.fill('.forceDesk input','Mexico')
    page.screenshot(path=out/'missile-picker.png')
    page.locator('.forceDesk [data-m=target]').first.click()
    assert page.is_visible('#side [data-act=msl]')
    js('__im.ui.close();__im.ui.forceDesk()')
    page.set_viewport_size(dict(width=390,height=800))
    page.click('.forceDesk [data-m=missiles]')
    page.screenshot(path=out/'mobile-forces.png')
    assert js('document.querySelector("#modalCard").scrollWidth <= document.querySelector("#modalCard").clientWidth+2')
    assert not errors,errors
    print('Office, air search, fleet selection, missile review, mobile OK')
    browser.close()
