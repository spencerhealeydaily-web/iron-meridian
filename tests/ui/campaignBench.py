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
    page=browser.new_page(viewport=dict(width=1366,height=768))
    page.set_default_timeout(90000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    result=page.evaluate('''async()=>{
      const {G,ui,map}=__im,{S,W}=G;
      S.paused=true;
      const {makeG,declareWar,advance}=await import('./js/sim.js');
      const {newArmy,createGame,packState,unpackState}=await import('./js/state.js');
      const {newFront}=await import('./js/territory.js');
      const result={},now=()=>performance.now();
      const states=['Texas','Pennsylvania','Massachusetts','California'].map(name=>W.provinces.find(q=>q.n===name).id);
      map.setFlat(true);map.focus(states[0],3);
      let t=now();
      for(let i=0;i<15;i++){map.cam.x+=2;map.invalidate();map.draw(now());}
      result.panMs=(now()-t)/15;
      result.heapBeforeMB=performance.memory.usedJSHeapSize/1e6;
      t=now();ui.openLocalCity(states[0]);
      while(!document.querySelector('.survey'))await new Promise(r=>setTimeout(r,30));
      while(document.querySelector('.survey').width<=300)await new Promise(requestAnimationFrame);
      result.cityEntryMs=now()-t;
      result.heapCityMB=performance.memory.usedJSHeapSize/1e6;
      ui.localCity.close();
      const C=createGame(W,'USA',678),game=makeG(W,C),o=C.player,m=W.cidx.MEX;
      declareWar(game,o,m);
      for(const p of states){
        const f=C.fronts[p]=newFront(game,p);C.prov.occBy[p]=m;
        for(const side of [o,m]){
          const a=newArmy(C,side,p,['infantry','infantry']);a.site=0;a.priority={p,i:0};
        }
      }
      // A deterministic high-entropy history forces several real 190k chunks.
      let seed=678;
      const history=Array.from({length:40000},()=>seed=Math.imul(1664525,seed)+1013904223>>>0);
      t=now();const encoded=await packState({...C,benchHistory:history}),parts=[];
      for(let i=0;i<encoded.length;i+=190000)parts.push(encoded.slice(i,i+190000));
      const copy=await unpackState(parts.join(''));
      if(copy.benchHistory.some((x,i)=>x!==history[i])||copy.fronts[states[0]].sites.length!==C.fronts[states[0]].sites.length)throw Error('save mismatch');
      result.chunkRoundTripMs=now()-t;result.chunks=parts.length;
      t=now();advance(game,24);result.fourFronts24hMs=now()-t;
      t=now();advance(game,168);result.catchupWeekMs=now()-t;
      result.endHour=C.t;
      return result;
    }''')
    assert result['endHour']==192 and result['chunks']>1,result
    print(json.dumps(result))
    browser.close()
