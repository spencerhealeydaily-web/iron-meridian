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
    def check_props():
        assert js('''() => [...document.querySelectorAll('.roomScene button')].every(b=>{
            const r=b.getBoundingClientRect();
            const clear=[...document.querySelectorAll('.roomScene button')].every(other=>{
              if(b===other)return true;
              const q=other.getBoundingClientRect();
              return Math.min(q.right,r.right)<=Math.max(q.left,r.left)+.1 ||
                 Math.min(q.bottom,r.bottom)<=Math.max(q.top,r.top)+.1;
            });
            return clear && r.width>=43.9 && r.height>=43.9 && b.ariaLabel && !b.innerText && !b.title &&
              document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
        })''')
    js('window.originalNation=__im.G.S.player')
    for code in ['CHN','FRA','GBR','RUS','JPN','IND','BRA','EGY','KEN','DEU','THA','GRC','CAN','USA']:
        js('(code)=>{const {G,ui}=__im;G.S.player=G.W.cidx[code];ui.residence.show()}',code)
        check_props()
        js('''async()=>{const img=new Image();img.src=getComputedStyle(document.querySelector('.roomScene')).backgroundImage.split('url("')[1].split('"')[0];await img.decode()}''')
        if code in ['CHN','USA']:
            hit('window')
            assert page.is_visible('.outlook')
            hit('skyline')
            assert page.is_visible('.outlook.skyline')
            assert ('White House' if code=='USA' else 'Zhongnanhai') in page.text_content('.outlook strong')
            hit('skyline')
            hit('back')
        if code in ['CHN','GBR','CAN']:
            shot('office-'+code)
    js('__im.G.S.player=originalNation;__im.ui.residence.show()')
    shot('office')
    check_props()
    page.focus('.roomScene [data-office=brief]')
    page.keyboard.press('Enter')
    page.wait_for_selector('#drawer:not(.hidden)')
    page.keyboard.press('Escape')
    page.wait_for_selector('#residence[data-room=civil]:visible')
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
    page.locator('.roomScene').click(position=dict(x=380,y=210))
    assert page.is_visible('#residence[data-room=military]') and not page.is_visible('.agencyScreen')
    check_props()
    hit('audience')
    shot('adviser')
    page.click('[data-audience=close]')
    hit('operations')
    page.fill('.agencyScreen input','Texas')
    page.click('[data-sector]')
    page.wait_for_selector('#localcity')
    shot('inside')
    page.click('.borough [data-action=back]' if page.is_visible('.borough') else '#localcity [data-cmd=back]')
    assert page.input_value('.agencyScreen input')=='Texas'
    hit('back')
    hit('monitor')
    assert page.locator('.signals strong').count()==6
    hit('incidents')
    page.keyboard.press('Escape')
    assert page.is_visible('.signals')
    page.keyboard.press('Escape')
    hit('radar')
    page.wait_for_selector('body.radar-mode #map')
    shot('radar')
    page.click('#atlasNav [data-room]')
    assert page.is_visible('#residence[data-room=military]')
    hit('civilRoom')
    page.set_viewport_size(dict(width=390,height=844))
    shot('office-mobile')
    hit('world')
    page.wait_for_selector('#atlasNav')
    assert not errors,errors
    print('Office, briefings, government network, military room, province entry and map return OK')
    browser.close()
