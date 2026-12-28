// Immutable plan of the entire district, including future facilities. The
// campaign saves site keys, never canvas coordinates or decorative scenery.
import {transportNetwork} from './districts.js';
import {facilitySiteKind} from './facilityCatalog.js';

const blocks={
  depot:[-2,2],city:[0,0], transport:[-1,0], economy:[-1,-1], town:[1,0],
  hospital:[0,1],fort:[-2,0],port:[2,-1],lab:[1,-1],airbase:[-2,1],
  silo:[-2,-1],renew:[-1,2],resource:[0,-2],military:[1,1],
  steelmill:[0,-1],munitions:[-1,1]
};
const suburbs=[[0,2],[1,-2],[2,0],[-1,-2],[2,1],[1,2],[-2,-2],[2,-2]];
export function cityPlan(q) {
  const port=q.n==='Massachusetts', brick=q.n==='Pennsylvania', rail=q.n==='Texas';
  const dry=rail||q.t?.lc?.[4]>38, coast=port||(!brick&&q.coast);
  let seed=(q.id+1)*7919;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sx=rail?188:port?144:156+Math.round(rand()*17), sy=rail?107:100;
  const flip=rail||brick||port||coast?1:q.id%2?-1:1;
  const bend=rail||brick||port?0:Math.round(rand()*30);
  const mountain=q.t?.sl>15||q.t?.e>1800;
  function project(i,j) {
    return [flip*(i-j)*sx+((port?36:bend)*Math.sin(i*1.7+j)),(i+j)*sy+((port?22:bend*.6)*Math.sin(j*2))];
  }
  // Extend the district map only for cities with developed outer plots.
  const keys=[...Object.keys(blocks),...suburbs.map((_,i)=>'sub'+i)];
  const nodes=[...Object.values(blocks),...suburbs].map(pair=>project(...pair));
  let graph=transportNetwork(nodes,()=>true);
  function includeWards() {
    if(keys.includes('ward3'))return;
    for(const [n,pair] of [[3,[2,2]],[5,[-3,0]],[6,[0,-3]],[7,[3,0]],[8,[0,3]],[9,[-3,1]],[10,[1,-3]],[11,[3,-1]]]) {
      keys.push('ward'+n);nodes.push(project(...pair));
    }
    graph=transportNetwork(nodes,()=>true);
  }
  const slot=k=>keys.indexOf(facilitySiteKind(k));
  function points(list) {
    if(list.some(s=>s.kind.startsWith('ward')))includeWards();
    const towns=list.filter(s=>s.kind.startsWith('town:')).map(s=>s.kind).sort();
    const ids=list.map(({kind})=>slot(kind.startsWith('town:')?'sub'+towns.indexOf(kind):kind));
    const pts=ids.map(i=>nodes[i]);
    pts.preview=k=>nodes[slot(k)];
    pts.network={paths:ids.map(i=>ids.map(j=>graph.paths[i][j])),
      roads:graph.roads.map(({i,j,m})=>({i:ids.indexOf(i),j:ids.indexOf(j),m})).filter(e=>e.i>=0&&e.j>=0)};
    return pts;
  }
  return {points,nodes,get graph(){return graph;},rand,project,dry,port,brick,rail,coast,mountain};
}

export function streets(plan,occupied) {
  const {nodes,graph,rand,project,dry,port,brick,rail,coast,mountain}=plan;
  const tile=document.createElement('canvas');
  tile.width=2600; tile.height=1680;
  const c=tile.getContext('2d');
  c.translate(1300,840);
  const line=(pts,color,width)=>{
    c.beginPath(); for(const [x,y] of pts)c.lineTo(x,y);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const poly=(pts,color)=>{
    c.beginPath(); for(const [x,y] of pts)c.lineTo(x,y);
    c.fillStyle=color;c.fill();
  };
  function oval(x,y,w,h,color) {
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  const ground=mountain?'#61705b':dry?'#ad985d':port?'#728353':'#7b8d51';
  c.fillStyle=ground;c.fillRect(-1300,-840,2600,1680);
  for(let n=0;n<19000;n++) oval(rand()*2600-1300,rand()*1680-840,rand()*18,rand()*9,rand()<.5?'#35251012':'#ffe99016');
  const bank=y=>port?472+Math.sin(y/95)*94-y*.25:640-y*.65;
  const water=coast||brick;
  if(water) {
    const river=Array.from({length:170},(_,i)=>[bank(i*10-850),i*10-850]);
    const shape=river.concat(river.slice().reverse().map(([x,y])=>[x+(coast?1800:135),y]));
    line(shape,'#c7b38b',22);line(shape,'#21464a',13);poly(shape,'#266173');
    for(let n=0;n<2800;n++) {
      const y=rand()*1680-840,x=bank(y)+rand()*(coast?1400:130);
      line([[x,y],[x+rand()*35,y-1]],'#91e4df46',1.4);
    }
    for(let y=-340;y<350;y+=85) {
      const x=bank(y);
      line([[x-18,y],[x+74,y+18]],'#473829',19);
      line([[x-18,y-3],[x+74,y+15]],'#b39871',15);
    }
  }
  const roads=graph.roads.map(({i,j,m})=>[nodes[i],m,nodes[j]]);
  for(let i=-6;i<=6;i++) for(const axis of [0,1])
    roads.push(Array.from({length:17},(_,j)=>axis?project(i,j-8):project(j-8,i)));
  c.lineJoin='round';
  for(const [color,w] of [['#524b3c',31],['#d3c29c',28],['#64615a',20],['#767671',16],['#f0d991',1]]) {
    if(w===1)c.setLineDash([8,9]);
    for(const road of roads) {
      if(water && road.length>3 && coast) continue;
      line(road,color,w*(rail?1.32:port?.74:1));
    }
  }
  c.setLineDash([]);
  if(rail||brick) for(let j=0;j<3;j++) {
    const a=project(-6,-1.4),b=project(5,-1.4),dy=j*14;
    const track=[[a[0],a[1]+dy],[b[0],b[1]+dy]];
    line(track,'#554a3f',11);c.setLineDash([3,6]);line(track,'#ae9579',10);c.setLineDash([]);
    for(const v of [-3,3])line(track.map(([x,y])=>[x,y+v]),'#313337',1.6);
  }
  function tree(x,y) {
    const h=6+rand()*10;
    oval(x+5,y,h,.35*h,'#19281b68');
    line([[x,y],[x,y-h]],'#573e2a',3);
    oval(x,y-h,h*.7,h,'#264735');oval(x-2,y-h*1.25,h*.63,h*.76,dry?'#637334':'#447044');
    oval(x-4,y-h*1.6,h*.4,h*.37,dry?'#a4aa59':'#84994b');
  }
  function house(x,y,h) {
    const color=brick?'#a04e38':port?'#82513e':dry?'#d6b884':'#ba9267';
    poly([[x-18,y],[x+4,y+11],[x+36,y-2],[x+9,y-12]],'#25232166');
    poly([[x-18,y],[x,y+10],[x,y+10-h],[x-18,y-h]],color);
    poly([[x+18,y],[x,y+10],[x,y+10-h],[x+18,y-h]],'#573f34');
    for(let j=0;j<h-6;j+=8) for(let i=0;i<3;i++){
      c.fillStyle='#e9d796'; c.fillRect(x-15+i*5,y-h+5+j+i*3,2,4);
      c.fillStyle='#182a31'; c.fillRect(x+4+i*5,y-h+10+j-i*3,3,4);
    }
    poly([[x-20,y-h],[x,y+11-h],[x+20,y-h],[x,y-11-h]],'#ded4bd');
    poly([[x-18,y-h],[x,y+9-h],[x+18,y-h],[x,y-9-h]],port?'#4d5657':rand()<.5?'#706e65':'#ad6741');
  }
  for(let row=-12;row<=12;row++) for(let i=-9;i<=9;i++) {
    const [x,y]=project(i+.5,row-i+.5);
    if(water && x>bank(y)-40 && (coast||x<bank(y)+185))continue;
    const garden=port&&row===0||rand()<(mountain?.76:.25);
    const span=brick?2:Math.floor(rand()*3);
    for(let j=-span;j<=span;j++) {
      const u=x+j*19,v=y+j*10;
      if(garden)tree(u,v);else house(u,v,brick?29:port?37:14+Math.floor(rand()*3)*7);
      tree(u+25,v-17);tree(u-25,v+16);
    }
  }
  for(const node of nodes) {
    const [x,y]=node;
    if(!occupied.has(node)) {
      for(let i=-3;i<=3;i++) {
        tree(x+i*19,y-25+Math.abs(i)*7);
        tree(x+i*19,y+20-Math.abs(i)*7);
      }
      continue;
    }
    for(const [w,color] of [[121,'#514c3f'],[117,'#dfc79d'],[110,'#af9d7b'],[101,'#c4b38f']])
      poly([[x-w,y-26],[x,y-w*.55-26],[x+w,y-26],[x,y+w*.55-26]],color);
    for(let i=0;i<4;i++)tree(x-92+i*16,y-33-i*9);
  }
  if(brick) {
    house(-85,-25,86);
    poly([[-105,-111],[-85,-100],[-65,-111],[-85,-157]],'#38534b');
    oval(-94,-92,6,7,'#fff5d0');line([[-94,-97],[-94,-92],[-90,-90]],'#24212a',1.5);
  }
  return tile;
}
