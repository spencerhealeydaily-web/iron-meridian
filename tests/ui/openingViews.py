"""Four map scales, two viewports. Pass --all for the 22,304-frame art review."""
import os,json
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
root=os.getenv('GAME_ROOT',Path(__file__).resolve().parents[2]/'game')
handler=partial(SimpleHTTPRequestHandler,directory=root)
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-precise-memory-info'])
    import sys
    pilot=Path(__file__).resolve().parents[2]/'docs/world-map/pilot/pilot-scenes-manifest.json'
    ids=[994]+[row['provinceId'] for row in json.loads(pilot.read_text())['scenes']]
    if '--all' in sys.argv:
        ids=range(2788)
    if os.getenv('PROVINCES'):
        ids=[int(p) for p in os.environ['PROVINCES'].split(',')]
    out=Path(os.environ['CAPTURE_DIR'])
    out.mkdir(exist_ok=True,parents=True)
    for w,h in [(1366,768),(390,844)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<500,reduced_motion='reduce')
        page.set_default_timeout(90000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("localStorage.setItem('im-mapview','flat')")
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.click('[data-c=USA]')
        page.click('[data-act=start]')
        page.wait_for_function('!!window.__im?.G?.S')
        page.evaluate('''()=>{
          const {G,ui,map}=__im;
          G.S.paused=true;ui.close();ui.openTab(null);
          window.snapshot=()=>JSON.stringify([G.S.t,G.S.prov.o,G.S.armies.map(a=>[a.id,a.loc,a.path])]);
          window.before=snapshot();
        }''')
        for p in ids:
            for k in [3,12,48,150]:
                target=out/f'{w}-{p:04}-{k:03}.jpg'
                if target.exists() and '--resume' in sys.argv:
                    continue
                info=page.evaluate("""async ([p,k])=>{
                  const {G,map}=__im,q=G.W.provinces[p];
                  if(!q?.n||p>=G.W.P)throw Error('Invalid land record '+p);
                  map.cam.k=k;map.focus(p,k);map.invalidate();
                  await new Promise(requestAnimationFrame);
                  map.draw(performance.now());
                  const {x,y}=map.anchors[p]||q;
                  const [u,v]=map.toScreen(x,y);
                  if(!(u>=0&&u<=map.vw&&v>=0&&v<=map.vh))throw Error('Anchor outside view '+p);
                  const c=map.ctx,cv=c.canvas;
                  const pixels=c.getImageData(0,0,cv.width,cv.height).data;
                  const sample=new Set();
                  for(let i=0;i<pixels.length;i+=4*137)sample.add(pixels[i]*256+pixels[i+1]);
                  if(sample.size<10)throw Error('Empty view '+p);
                  if(snapshot()!==before)throw Error('Campaign changed during zoom '+p);
                  return [q.n,map.cam.k,sample.size];
                }""",[p,k])
                assert not errors,errors
                data=page.locator('#map').screenshot(type='jpeg',quality=85)
                tmp=target.with_suffix('.part')
                tmp.write_bytes(data)
                tmp.replace(target)
                print(target.name,info,flush=True)
        page.close()
    browser.close()
    server.shutdown()
