"""Foreign reconnaissance and orders across the original and regional province environments."""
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
    js('__im.G.S.paused=true;__im.ui.openTab(null)')
    # Sample both legacy PNGs and regional WebPs without assuming which
    # country owns a particular scene. The Node test covers every route.
    samples=js("""async()=>{
      const {S,W}=__im.G;
      const {terrainType,surveyURL,distributeScenes}=await import('./js/aerialPlans.js');
      distributeScenes(W.provinces);
      const byScene=new Map();
      for(const q of W.provinces.slice(0,W.P)){
        if(S.prov.o[q.id]===S.player)continue;
        const scene=terrainType(q);
        if(!byScene.has(scene))byScene.set(scene,[q.id,scene,surveyURL(scene)]);
      }
      return ['.png','.webp'].flatMap(ext=>[...byScene.values()].filter(row=>row[2].endsWith(ext)).slice(0,4));
    }""")
    assert {Path(src).suffix for _,_,src in samples}=={'.png','.webp'}
    for dest,scene,src in samples:
        js("""id=>{
          const {G,ui}=__im,{S}=G;
          window.dest=id;
          window.saved=JSON.stringify(S.boroughs?.[dest]);
          ui.openLocalCity(dest);
        }""",dest)
        page.wait_for_function("""src=>{
          const img=document.querySelector('.survey');
          return img?.src===new URL(src,document.baseURI).href && img.naturalWidth===1536 && img.naturalHeight===1024;
        }""",arg=src)
        assert not page.is_visible('.borough [data-action=defend]')
        assert not page.locator('.borough [data-build-plot]').count()
        assert page.locator('.townscene [data-plot]:visible').count()==13
        page.screenshot(path=out/f'recon-{scene}.png')
        page.click('.borough [data-plot="12"]')
        page.wait_for_selector('.district-order[data-kind=transport]')
        assert page.is_visible('[data-m=auto]')
        assert not page.locator('.site-management').count()
        page.click('[data-m=no]')
        page.click('.borough [data-action=districts]')
        page.click('[data-cmd=city]')
        page.click('.borough [data-action=back]')
        assert js('JSON.stringify(__im.G.S.boroughs?.[dest])===saved')
    assert not errors,errors
    print('Regional aerial scenes, foreign orders and read-only city state OK')
    browser.close()
