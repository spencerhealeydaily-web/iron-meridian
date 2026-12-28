import * as T from '../vendor/three.js';

export const rooms=[
  {x:-7,name:'Executive office',action:'civilRoom',label:'Executive desk'},
  {x:0,name:'Staff office',action:'terminal',label:'Staff directory'},
  {x:7,name:'Situation room',action:'militaryRoom',label:'Command desk'}
];

export function officeScene(){
  const scene=new T.Scene(), solids=[], materials=new Map(), textures=[];
  const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(.5,14,10);
  function group(parent,x,y,z){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(parent,x,y,z,w,h,d,color,geo=cube){
    if(!materials.has(color))materials.set(color,color.isTexture?
      new T.MeshBasicMaterial({map:color}):new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(geo,materials.get(color));parent.add(m);
    m.scale.set(w,h,d);m.position.set(x,y,z);return m;
  }
  const box=(...args)=>mesh(scene,...args);
  function block(x,z,w,d,h,color){
    solids.push([x,z,w/2,d/2]);return box(x,h/2,z,w,h,d,color);
  }
  function paint(draw,w=768,h=256){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t;
  }
  const map=new T.TextureLoader().load('data/earth.webp');map.colorSpace=T.SRGBColorSpace;textures.push(map);
  const brass=0xcaa566,wood=0x865439,dark=0x182731,cream=0xe9dfca;
  const floor=paint((c,w,h)=>{
    c.fillStyle='#49545b';c.fillRect(0,0,w,h);
    for(let i=0;i<30000;i++){c.fillStyle=i%2?'#ffffff12':'#00000018';c.fillRect(Math.random()*w,Math.random()*h,1,3);}
    c.strokeStyle='#344047';c.strokeRect(0,0,w,h);
  },256,256);
  floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(21,9);
  box(0,-.04,-1.5,21,.08,9,floor);
  box(0,3.24,-1.5,21,.08,9,0xeee8d9);
  box(0,1.6,-6,21,3.2,.12,0x2b4149);
  for(const x of [-10.5,-3.5,3.5,10.5])block(x,-3,.14,6,3.2,cream);
  for(const x of [-10.5,10.5])box(x,1.6,1.5,.15,3.2,3,wood);
  const sky=paint((c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#88b4cc');g.addColorStop(.56,'#ffeacd');g.addColorStop(1,'#637387');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++)for(let x=0;x<w;){
      const width=18+Math.random()*62,y=h*(.2+i*.18+Math.random()*.32);
      c.fillStyle=['#9ba9b1','#798b99','#516678'][i];c.fillRect(x,y,width,h);
      for(let j=x+4;j<x+width-4;j+=7)for(let k=y+5;k<h;k+=9){
        c.fillStyle=Math.random()<.1?'#efd8a9':'#ffffff39';c.fillRect(j,k,4,5);
      }
      x+=width+2;
    }
  },4096,640);
  box(0,1.6,3.05,21,3.2,.04,sky);
  for(let i=-10;i<=10;i++)box(i,1.6,3,.05,3.2,.07,dark);
  box(0,.47,3,21,.94,.18,cream);box(0,.96,2.98,21,.06,.23,wood);
  scene.add(new T.HemisphereLight(0xfff7eb,0xbec6d3,1.65));
  const sun=new T.DirectionalLight(0xffedd7,1.65);sun.position.set(-5,7,4);scene.add(sun);
  const lamp=paint(c=>{c.fillStyle='#fff8e3';c.fillRect(0,0,768,256);});
  const shade=paint(c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128);
    g.addColorStop(0,'#0009');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,256,256);
  },256,256);
  function shadow(g,x,z,w,d){
    const m=mesh(g,x,.009,z,w,.003,d,shade);m.material.transparent=true;m.material.depthWrite=false;
  }
  const display=paint(c=>{
    c.fillStyle='#0b2130';c.fillRect(0,0,768,256);c.fillStyle='#98e6d1';c.font='bold 25px monospace';c.fillText('DAILY   /   OPERATIONS',30,42);
    for(let i=0;i<9;i++){c.fillStyle=i%3?'#6193a1':'#d9bc81';c.fillRect(30,66+18*i,110+Math.random()*190,7);c.fillRect(388+i*39,215,28,-35-Math.random()*144);}
  });
  for(const {x,name} of rooms){
    const panel=x===-7?wood:x===0?0x456869:0x253746;
    for(const s of [-1,1]){
      block(x+s*2.25,0,2.5,.16,3.2,panel);
      for(let j=0;j<8;j++)box(x+s*(1.13+j*.315),1.56,.09,.018,3.12,.025,0x182b31);
      box(x+s*1.01,1.25,0,.07,2.5,.24,brass);
      box(x+s*2.25,.09,.1,2.5,.18,.06,dark);
      box(x+s*2.25,1.06,.1,2.5,.024,.025,brass);
      box(x+s*1.7,3.17,-3,.36,.04,4,lamp);
      // Storage wall and binders
      block(x+s*2.79,-5.68,1.23,.54,2.45,wood);
      for(let r=0;r<4;r++){
        box(x+s*2.79,1.12+r*.36,-5.39,1.1,.31,.06,dark);
        for(let j=0;j<7;j++)box(x+s*2.79-.45+j*.106,1.1+r*.36,-5.32,.092,.27,.15,[cream,0x476764,0x883e29,0x334764][(j+r)%4]);
      }
      const dx=x+s*1.77;
      solids.push([dx,-3.85,1.02,.5],[dx,-2.97,.39,.42]);
      shadow(scene,dx,-3.65,3.7,2.7);
      box(dx,.76,-3.85,2,.08,1,wood);
      for(const side of [-1,1])box(dx+side*.86,.36,-3.85,.16,.73,.91,dark);
      box(dx,1,-4,.06,.41,.06,dark);box(dx,1.22,-4,.84,.48,.08,dark);
      box(dx,1.22,-3.95,.8,.43,.012,display);box(dx,.82,-3.57,.47,.03,.17,0x293338);
      box(dx+.61,.82,-3.69,.29,.035,.39,cream);
      box(dx,.46,-2.95,.52,.09,.55,dark);box(dx,.75,-2.68,.52,.64,.1,dark);
      box(dx,.22,-2.95,.08,.44,.08,dark);box(dx,.05,-2.95,.52,.06,.48,dark);
    }
    box(x,2.85,0,2,.7,.16,panel);
    const plaque=paint(c=>{
      c.fillStyle='#0d2129';c.fillRect(0,0,768,256);
      c.strokeStyle='#c4a677';c.lineWidth=6;c.strokeRect(8,8,752,240);
      c.fillStyle='#fce2ae';c.font='bold 47px sans-serif';c.textAlign='center';c.fillText(name.toUpperCase(),384,148);
    });
    box(x,2.81,.1,1.88,.54,.05,plaque);
    box(x,1.77,-5.88,3.82,1.97,.11,brass);box(x,1.77,-5.81,3.74,1.89,.06,x===0?display:map);
    box(x,3.16,1.55,5.4,.05,.17,lamp);
    const light=new T.PointLight(x===7?0xb6dbff:0xffd29c,7,6);light.position.set(x,2.7,-2);scene.add(light);
    for(const side of [-1,1]){
      const px=x+side*2.97;
      block(px,-.72,.47,.47,.59,dark);shadow(scene,px,-.72,1,1);
      for(let j=0;j<10;j++){
        const a=j*2.4;
        mesh(scene,px+.19*Math.cos(a),.96+j*.035,-.72+.19*Math.sin(a),.21,.9,.14,j%2?0x426446:0x698657,sphere).rotation.z=.62*Math.cos(a);
      }
    }
  }
  return {scene,mesh,group,shadow,solids,dispose(){
    cube.dispose();sphere.dispose();materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  }};
}
