"""Render all land districts or pass comma-separated PROVINCES for a focused rerun."""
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
    page=browser.new_page()
    page.route('**/audit.html',lambda r:r.fulfill(content_type='text/html',body='<canvas width="120" height="80"></canvas>'))
    page.goto(f'http://127.0.0.1:{server.server_port}/audit.html')
    ids=sorted(set(int(x) for x in os.getenv("PROVINCES","").split(",") if x))
    page.on("console",lambda msg:print(msg.text,flush=True))
    result=page.evaluate("""async ids=>{
      const {districtModel,renderDistrict}=await import('/js/miniature.js');
      const {distributeScenes,terrainType}=await import('/js/regionArt.js');
      const {provinces}=await (await fetch('/data/world.json')).json();
      distributeScenes(provinces);
      const c=document.querySelector('canvas').getContext('2d',{willReadFrequently:true});
      const scenes={},failures=[];
      for(const q of provinces){
        if(ids.length&&!ids.includes(q.id))continue;
        if(q.id%250===0)console.log("Rendering",q.id);
        const {plan,lanes}=districtModel(q),kind=terrainType(q);
        scenes[kind]=(scenes[kind]||0)+1;
        c.setTransform(120/1536,0,0,80/1024,0,0);
        c.clearRect(0,0,1536,1024);
        renderDistrict(c,q,plan,lanes,[0,0,1536,1024],1);
        const data=c.getImageData(0,0,120,80).data;
        if(!lanes.roads.length||new Set(new Uint32Array(data.buffer)).size<10||
           data.some((x,i)=>i%4===3&&!x))failures.push(q.id);
      }
      return {total:Object.values(scenes).reduce((a,b)=>a+b,0),scenes,failures};
    }""",ids)
    print(json.dumps(result))
    assert result['total']==(len(ids) or 2788) and not result['failures']
    browser.close()
    server.shutdown()
