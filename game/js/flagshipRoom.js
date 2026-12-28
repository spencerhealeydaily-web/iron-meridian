// Original walkable flagship bridge. Room coordinates are local to the view,
// not campaign orders. Only the existing command panels issue game orders.
export const bridgeStations = [
  { id:'sys', name:'Solar command', x:176, y:114, approach:[176,196] },
  { id:'deep', name:'Long-range charts', x:624, y:114, approach:[624,196] },
  { id:'space', name:'Fleet dispatch', x:176, y:395, approach:[176,318] },
  { id:'brief', name:'Ship status', x:624, y:395, approach:[624,318] },
];
const obstacles = [[300,162,500,338], [116,82,236,150], [564,82,684,150], [116,366,236,432], [564,366,684,432]];
const R=11;
export const startBridge = () => ({ x:400, y:433 });
function valid(x,y) {
  return x>=70 && x<=730 && y>=60 && y<=460 && !obstacles.some(([l,t,r,b])=>x>=l-R && x<=r+R && y>=t-R && y<=b+R);
}
export function walkBridge(pos, dx, dy) {
  const d=Math.hypot(dx,dy); if(!d || !Number.isFinite(d))return pos;
  const steps=Math.ceil(d/5); const sx=dx/steps,sy=dy/steps; let {x,y}=pos;
  for(let i=0;i<steps;i++){if(valid(x+sx,y))x+=sx;if(valid(x,y+sy))y+=sy;}
  return {x,y};
}
export function nearbyStation(pos) {
  return bridgeStations.find(s=>Math.hypot(pos.x-s.approach[0],pos.y-s.approach[1])<42) || null;
}
export class FlagshipRoom {
  constructor(front) { this.front=front; this.position=startBridge(); }
  get open(){ return !!this.dialog?.open; }
  show() {
    if(this.open)return;
    if(!this.dialog)this.mount();
    this.position=startBridge(); this.dialog.showModal(); this.render(); this.dialog.querySelector('canvas').focus();
  }
  close(){if(this.open)this.dialog.close();}
  mount(){
    const d=document.createElement('dialog'); this.dialog=d;
    d.setAttribute('aria-label','Flagship command deck');
    d.style.cssText='width:min(920px,94vw);max-height:90vh;background:#091c2a;border:1px solid #5692a4;color:#d6ecf5;border-radius:8px;padding:16px;box-shadow:0 20px 100px #000;overflow:auto;z-index:10000';
    d.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h2 style="margin:0;font-size:20px">Flagship command deck</h2><button data-room="close">Return to command map</button></div><p data-room-status aria-live="polite" style="color:#98bccc"></p><canvas width="800" height="520" tabindex="0" role="img" aria-label="Walkable ship command deck. Use arrow keys or WASD to move." style="display:block;width:100%;max-height:58vh;object-fit:contain;background:#06131d;border:1px solid #345566;touch-action:none"></canvas><div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:12px"><button data-room="left" aria-label="Walk left">←</button><button data-room="up" aria-label="Walk forward">↑</button><button data-room="down" aria-label="Walk back">↓</button><button data-room="right" aria-label="Walk right">→</button><button data-room="use">Use nearby console</button></div><p style="margin-bottom:0;color:#a8c4d3">Walk around the table with arrow keys, WASD or the on-screen controls. Select a nearby console with Enter.</p>';
    document.body.appendChild(d);
    d.addEventListener('click',e=>{const b=e.target.closest('[data-room]');if(!b)return;const k=b.dataset.room;if(k==='close')this.close();else if(k==='use')this.use();else this.step(k);});
    d.addEventListener('keydown',e=>{const key=e.key.toLowerCase();const movement={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',arrowdown:'down',s:'down'}[key];if(movement){e.preventDefault();e.stopPropagation();this.step(movement);}else if(key==='enter'&&e.target.tagName==='CANVAS'){e.preventDefault();this.use();}});
  }
  step(k){
    const delta={left:[-18,0],right:[18,0],up:[0,-18],down:[0,18]}[k];if(!delta)return;
    this.position=walkBridge(this.position,...delta);this.render();
  }
  use(){
    const station=nearbyStation(this.position);if(!station)return;
    if(station.id==='brief'){this.front.ui.toast('Flagship status: '+this.front.warRoom());return;}
    this.close();
    if(station.id==='space'){this.front.toggle(false);this.front.ui.openTab('space');}
    else this.front.setBody(station.id);
  }
  render(){
    const ctx=this.dialog.querySelector('canvas').getContext('2d');
    ctx.clearRect(0,0,800,520);
    const grd=ctx.createLinearGradient(0,0,0,520);grd.addColorStop(0,'#102a3c');grd.addColorStop(1,'#07111a');ctx.fillStyle=grd;ctx.fillRect(0,0,800,520);
    ctx.fillStyle='#182c39';ctx.fillRect(56,48,688,428);ctx.strokeStyle='#678b9e';ctx.lineWidth=3;ctx.strokeRect(56,48,688,428);
    // Deck plating, perimeter lights, port and starboard viewports.
    ctx.strokeStyle='#28404e';ctx.lineWidth=1;
    for(let x=70;x<740;x+=32){ctx.beginPath();ctx.moveTo(x,49);ctx.lineTo(x,475);ctx.stroke();}
    for(let y=60;y<476;y+=32){ctx.beginPath();ctx.moveTo(56,y);ctx.lineTo(744,y);ctx.stroke();}
    ctx.fillStyle='#07111b';ctx.fillRect(240,52,320,46);ctx.strokeStyle='#486d80';ctx.strokeRect(240,52,320,46);
    for(let i=0;i<52;i++){const x=246+(i*67)%305,y=57+(i*23)%35;ctx.fillStyle=i%5?'#8ebcda':'#f8df9c';ctx.fillRect(x,y,i%5?1:2,i%5?1:2);}
    ctx.fillStyle='#284c61';ctx.fillRect(300,162,200,176);ctx.strokeStyle='#79c7df';ctx.lineWidth=2;ctx.strokeRect(300,162,200,176);
    ctx.fillStyle='#0c2333';ctx.fillRect(311,174,178,152);
    ctx.strokeStyle='#3a98b1';for(let r=18;r<=65;r+=16){ctx.beginPath();ctx.ellipse(400,250,r,r*.8,0,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle='#ffda89';ctx.beginPath();ctx.arc(400,250,5,0,Math.PI*2);ctx.fill();
    for(let p=0;p<5;p++){ctx.fillStyle='#85d7f4';ctx.beginPath();ctx.arc(400+Math.cos(p*2.3)*(18+p*10),250+Math.sin(p*2.3)*(14+p*8),3,0,Math.PI*2);ctx.fill();}
    ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillStyle='#bcefff';ctx.fillText('TACTICAL HOLOGRAM',400,312);
    const near=nearbyStation(this.position);
    for(const station of bridgeStations){
      const {x,y}=station;
      ctx.fillStyle='#283d49';ctx.fillRect(x-60,y-31,120,65);ctx.strokeStyle=near===station?'#fbd58b':'#4f8ba6';ctx.strokeRect(x-60,y-31,120,65);
      ctx.fillStyle='#071d28';ctx.fillRect(x-49,y-23,98,28);
      ctx.strokeStyle='#86cadb';ctx.beginPath();ctx.moveTo(x-40,y-14);ctx.lineTo(x-25,y-4);ctx.lineTo(x-14,y-18);ctx.lineTo(x+15,y-9);ctx.lineTo(x+36,y-16);ctx.stroke();
      ctx.fillStyle='#b8dbe6';ctx.font='12px sans-serif';ctx.fillText(station.name,x,y+23);
      ctx.strokeStyle=near===station?'#fbd58b':'#4a6372';ctx.beginPath();ctx.arc(...station.approach,18,0,Math.PI*2);ctx.stroke();
    }
    const {x,y}=this.position;ctx.fillStyle='#10151b';ctx.beginPath();ctx.ellipse(x,y+8,13,7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d9b66c';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff3bb';ctx.stroke();
    ctx.fillStyle='#dfefff';ctx.font='bold 11px sans-serif';ctx.fillText('YOU',x,y+25);
    this.dialog.querySelector('[data-room-status]').textContent=near?'Ready: '+near.name:'Walk to a marked console.';
    this.dialog.querySelector('[data-room="use"]').disabled=!near;
  }
}
