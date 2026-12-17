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
    def hit(k):
        page.locator(f'[data-office="{k}"]:visible').first.click()
    def shot(k):
        page.wait_for_timeout(1100)
        page.screenshot(path=out/(k+'.png'))
    shot('office')
    hit('audience')
    shot('chief')
    page.click('[data-audience=next]')
    page.click('[data-audience=open]')
    page.click('#drawer [data-act=closeTab]')
    hit('laws')
    page.click('[data-leg=bills]')
    page.fill('[data-draft=title]','National Care Act')
    page.fill('[data-draft=body]','Extend universal healthcare to all residents.')
    page.select_option('[data-draft=policy]','health.universal')
    shot('laws-office')
    page.click('[data-leg=enact]')
    assert 'National Care Act' in page.inner_text('#drawer')
    assert js('!__im.G.S.integrity')
    assert js('''async () => {
      const {G}=__im, {socOf}=await import('./js/society.js');
      const {packState,unpackState}=await import('./js/state.js');
      const S=await unpackState(await packState(G.S));
      return socOf({...G,S},S.player).submissions[0].title==='National Care Act'
    }''')
    page.click('#drawer [data-act=closeTab]')
    hit('borders')
    page.wait_for_selector('[data-act=mpol]')
    shot('passports')
    page.click('#drawer [data-act=closeTab]')
    hit('terminal')
    page.fill('.agencyScreen input','research')
    page.press('.agencyScreen input','Enter')
    page.wait_for_selector('.rtabs')
    page.click('#drawer [data-act=closeTab]')
    hit('back')
    hit('militaryRoom')
    shot('war-office')
    hit('audience')
    shot('adviser')
    page.click('[data-audience=close]')
    hit('operations')
    page.fill('.agencyScreen input','Texas')
    page.click('[data-sector]')
    page.wait_for_selector('#localcity')
    shot('inside')
    page.click('#localcity [data-cmd=back]')
    # [Claude] Back returns to the Situation Room with the operations computer still open.
    page.wait_for_selector('#residence:not([hidden]) .agencyScreen')
    assert js("__im.ui.residence.room==='military' && document.querySelector('.agencyScreen input').value==='Texas'")
    hit('back')
    # [Claude] In the Situation Room the wall map opens the radar display; Full map leaves for the atlas.
    hit('world')
    page.click('.wallmap [data-wall=full]')
    page.click('#atlasNav [data-room]')
    page.set_viewport_size(dict(width=390,height=844))
    shot('office-mobile')
    hit('world')
    page.wait_for_selector('#atlasNav')
    assert not errors,errors
    print('Office, briefings, government network, military room, province entry and map return OK')
    browser.close()
