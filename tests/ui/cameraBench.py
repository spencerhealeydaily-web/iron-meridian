"""Repeat on the baseline checkout with GAME_ROOT pointing at its game directory."""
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
    for w,h in [(1366,768),(390,844)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<500,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(90000)
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.click('[data-c=USA]')
        page.click('[data-act=start]')
        page.wait_for_function('!!window.__im?.G?.S')
        result=page.evaluate("""async()=>{
          const {G,map}=__im;
          G.S.paused=true;
          performance.setResourceTimingBufferSize(2000);
          map.setFlat(true);
          map.focus(994,3);
          const frame=()=>new Promise(requestAnimationFrame);
          for(let i=0;i<8;i++)await frame();
          const readyMs=performance.now(),transferMB=performance.getEntriesByType("resource").reduce((s,r)=>s+r.transferSize,0)/1e6;
          let peak=0;
          const times=[],before=map.stats.redraws;
          let last=await frame();
          for(let i=0;i<60;i++){
            map.cam.x+=i<30?2:-2;
            map.camMoved();
            const end=await frame();
            peak=Math.max(peak,performance.memory.usedJSHeapSize);times.push(end-last);last=end;
          }
          times.sort((a,b)=>a-b);
          return {readyMs,transferMB,peakMB:peak/1e6,median:times[30],p95:times[56],redraws:map.stats.redraws-before,
            heapMB:performance.memory.usedJSHeapSize/1e6};
        }""")
        print(w,h,json.dumps(result),flush=True)
        assert not errors,errors
        page.close()
    browser.close()
    server.shutdown()
