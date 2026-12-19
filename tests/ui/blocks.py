"""Check completed lots, mirrored art and every upgrade tier on the survey layer."""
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
            const blocks=layer.querySelectorAll('.blockPhoto');
            if(blocks.length!==9)throw Error(name+' missing completed block');
            for(const el of blocks){
              const frame=el.closest('.lotBuilding');
              if(frame.querySelectorAll('.annex').length!==level-1)
                throw Error(name+' wrong wing count at '+level);
              checked++;
            }
            for(const el of layer.querySelectorAll('.blockPhoto,.annex')){
              const css=getComputedStyle(el);
              if(!el.offsetWidth||!el.offsetHeight||!css.backgroundImage.startsWith('url('))
                throw Error(name+' missing art');
              urls.add(css.backgroundImage.split('"')[1]);
            }
          }
        }
      }
      for(const src of urls){
        const image=new Image(); image.src=src; await image.decode();
      }
      return [checked,urls.size];
    }""")
    assert result == [29*2*5*9,7], result
    print('All 2,610 completed lot renders and seven art sheets OK')
    browser.close()
