"""The city photograph is the only building art at every tier."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

game = Path(__file__).resolve().parents[2] / 'game'
handler = partial(SimpleHTTPRequestHandler, directory=game)
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/js/')
    page.evaluate("""document.head.innerHTML='<base href="/">';
        document.body.innerHTML='<div class="cityLots"></div>'""")
    page.add_style_tag(url='/localcity.css')
    result = page.evaluate("""async () => {
      const {lotArt,sampleScene}=await import('/js/lotArt.js');
      const {aerialTypes,aerialPlan,surveyURL}=await import('/js/aerialPlans.js');
      const layer=document.querySelector('.cityLots'),urls=new Set();
      let checked=0;
      for(const [id,name] of aerialTypes.entries()){
        const photo=new Image();
        photo.src=surveyURL(name);
        await photo.decode();
        const pixels=sampleScene(photo);
        for(const mirror of [false,true]){
          const plan=aerialPlan(name,mirror);
          for(let level=1;level<=5;level++){
            const plots=[0,1,2,8,3,4,5,6,7,4,5,3].map(id=>({id,level}));
            lotArt(layer,{plots},{id,name},plan,pixels,0);
            if(layer.childElementCount)throw Error(name+' has a building overlay');
            checked++;
          }
        }
      }
      return checked;
    }""")
    assert result == 29*2*5, result
    print('All 290 aerial views free of building overlays')
    browser.close()
