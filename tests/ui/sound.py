import asyncio, subprocess, time, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tests', 'ui', 'out'); os.makedirs(OUT, exist_ok=True)
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=os.path.join(ROOT, 'game'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); pg = await b.new_page(viewport={'width': 1400, 'height': 850})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type in ('error', 'warning') and 'ERR_TUNNEL' not in m.text and errs.append(m.text))
        await pg.add_init_script("window.__acCount = 0; const _AC = window.AudioContext; window.AudioContext = class extends _AC { constructor(...a) { super(...a); window.__acCount++; } };")
        await pg.goto('http://localhost:8765/'); await pg.wait_for_selector('[data-act=start]', timeout=60000)
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(800)
        await pg.click('#dock [data-tab=nation]') if await pg.locator('#dock [data-tab=nation]').count() else None
        before = await pg.evaluate("() => window.__acCount")
        await pg.click('text=Menu'); await pg.wait_for_timeout(200)
        await pg.click('[data-m=snd]'); await pg.wait_for_timeout(200)
        menu = await pg.evaluate("() => [document.querySelector('[data-m=snd]').textContent, !!document.querySelector('#vol')]")
        await pg.fill('#vol', '30'); await pg.dispatch_event('#vol', 'input')
        after = await pg.evaluate("() => window.__acCount")
        res = await pg.evaluate("""async () => { const m = await import('./js/sound.js'); const names = ['click','order','build','error','battle','gunfire','shelling','victory','defeat','war','capture','alert','siren','nuke'];
          const out = []; for (const n of names) { m.sfx(n); await new Promise(r => setTimeout(r, 30)); out.push(n); } return [out.length, m.sound.vol, JSON.parse(localStorage.getItem('im-sound'))]; }""")
        await pg.click('[data-m=no]'); await pg.keyboard.press('m'); await pg.wait_for_timeout(100)
        muted = await pg.evaluate("async () => (await import('./js/sound.js')).sound.on")
        print('ctx before', before, 'after', after, 'menu', menu, 'played', res, 'on after M', muted, 'ERRORS', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
