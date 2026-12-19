import {family} from './architecture.js';
import {sectors} from './strongpoints.js';
// Model units are metres. Batch repeating masonry, glass, foliage and street
// furniture by geometry so increasing the detail doesn't add a draw per window.
import * as T from '../vendor/three.js';
const masonry=['#d3b99c','#e9dbbf','#bb8975','#b3af9e','#a87559','#ccb8a0'];
const slate='#45535a',stone='#e8dec7',glass='#344c59',copper='#638c82';
export function blocks(world,q,city,plots,surfaces,aerial,plan){
  let seed=9001+q.id*317;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const brick=q.n==='Pennsylvania',harbor=q.n==='Massachusetts'||q.coast&&q.n!=='Texas';
  const dry=q.n==='Texas'||q.t?.lc?.[4]>38;
  const region=family(q);
  const adobe=['maghreb','sahel','persia'].includes(region);
  const cool=['north','east','japan','korea','china'].includes(region)||Math.abs(q.lat)>54;
  const residential=adobe?['#d5b590','#ccb094','#b18761']:
    cool?['#555d64','#4e4b48','#3f4951']:region==='america'?['#685448','#5c6064','#7d6e63']:['#a96445','#855240','#753c2e'];
  const grass=dry?'#a2a476':'#819962',roof=brick?'#384a55':harbor?'#59656a':pick(['#993e28','#944933','#925537']);
  const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,16),new T.SphereGeometry(.5,16,10),new T.DodecahedronGeometry(.5,0),new T.CylinderGeometry(.05,.7,1,4,1,false,Math.PI/4),new T.CircleGeometry(.5,8)];
  const groups=shapes.map(()=>[]),obj=new T.Object3D();
  function part(x,y,z,w,h,d,color,kind=0,ry=0,rz=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz);obj.updateMatrix();
    const surface=(color==='#867862'||color==='#ab9c82')?8:kind===4?6:color==='#a8a49a'?7:color==='#52565a'?1:color===grass?3:kind===3&&color!=='#8a887f'?4:
      [glass,'#667e88','#526067','#566c79','#55727e','#506476','#678082'].includes(color)?5:
      masonry.includes(color)||[roof,'#925445','#ad654b','#aa4e34','#9d7056','#bc7158'].includes(color)?2:0;
    groups[kind].push([obj.matrix.clone(),color,surface]);
  }
  function tree(x,z,h=3+random()*3){
    part(x,h*.32,z,.32,h*.66,.32,'#58402a',1);
    const tint=pick(['#c2c789','#dde2c0','#a6bf8a','#84a986','#dfcb81']);
    // Cards fan out around real branch joints. Keep an opaque interior
    // so the crown reads correctly from overhead and while maps decode.
    const phase=random()*6.28;
    for(let i=0;i<7;i++){
      const a=i*2.4+phase,r=h*(.29-i*.036);
      const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r,y=h*(.53+i*.069);
      part(u,y,v,h*.35,h*.37,h*.32,'#365634',3,i,a);
      part((u+x)/2,y-h*.09,(v+z)/2,.11,h*.32,.11,'#554732',1,-a,1);
      for(let k=0;k<4;k++){
        const t=a+k*1.57;
        obj.position.set(u+Math.sin(t)*h*.105,y+h*.08,v+Math.cos(t)*h*.105);
        obj.scale.set(h*.47,h*.44,1);
        obj.rotation.set(-.44-(i+k)%3*.49,t,phase+k,'YXZ');
        obj.updateMatrix();
        groups[5].push([obj.matrix.clone(),tint,0]);
      }
      obj.rotation.order='XYZ';
    }
  }
  function house(x,z,w,d,floors,col,top=slate,pitched=false){
    const h=floors*2.85+.45;
    part(x,.34,z,w+.22,.55,d+.22,'#807b72');
    part(x,h-.33,z,w+.17,.13,d+.17,stone);
    part(x,h/2,z,w,h,d,col);
    part(x,h,z,w+.4,.34,d+.4,stone);
    part(x,h+.25,z,w+.14,.23,d+.14,top);
    if(pitched){
      part(x,h+1.46,z,w+.85,2.6,d+.85,top,4);
      part(x-w*.26,h+1.63,z-.4,.75,2.31,.86,col);
      part(x-w*.26,h+2.83,z-.4,.88,.16,1,slate);
    }
    else {
      for(const side of [-1,1]){
        part(x+side*w*.49,h+.48,z,.18,.45,d,stone);
        part(x,h+.48,z+side*d*.49,w,.45,.18,stone);
      }
      part(x+w*.2,h+.68,z,1.7,.8,2.1,'#b6b6a8');
      part(x+w*.2,h+1.1,z,.9,.1,.9,slate,1);
      part(x-w*.25,h+.5,z-d*.22,w*.3,.22,d*.28,glass);
    }
    for(let j=0;j<floors;j++){
      const y=1.88+j*2.85;
      for(let i=0;i<Math.floor(w/2);i++){
        const a=x+(i+.5)*w/Math.floor(w/2)-w/2;
        part(a,y,z,1.08,1.58,d+.07,pick([glass,glass,'#667e88','#526067']));
        part(a,y-.82,z,1.31,.13,d+.32,stone);
      }
      for(let i=0;i<Math.floor(d/2);i++){
        const a=z+(i+.5)*d/Math.floor(d/2)-d/2;
        part(x,y,a,w+.07,1.58,1.04,pick([glass,glass,'#566c79']));
        part(x,y-.82,a,w+.29,.12,1.26,stone);
      }
    }
    for(const side of [-1,1]){
      part(x+side*w*.46,h*.5,z+d*.5,.095,h,.105,slate);
      if(floors>=3){
        for(let j=1;j<floors;j++){
          const a=x+side*w*.29,y=.5+j*2.85;
          part(a,y,z+d*.5,2.4,.18,1.58,stone);
          part(a,y+.88,z+d*.5+.72,2.36,.09,.09,slate);
          for(const t of [-1,0,1])part(a+t,y+.46,z+d*.5+.72,.07,.86,.07,slate);
        }
      }
    }
    part(x,1.22,z+d/2+.09,1.65,2.44,.22,'#48382b');
    part(x,2.56,z+d/2+.55,2.35,.22,1.4,top);
    part(x,.16,z+d/2+.59,2.52,.32,1.23,stone);
  }
  function lamp(x,z){
    part(x,1.68,z,.12,3.36,.12,slate,1);part(x,3.45,z,.45,.43,.45,'#ffedc5',1);
    part(x,3.75,z,.56,.18,.56,slate,4);
  }
  function site(x,z,b,i){
    const id=b?.id,lv=b?.level||1;
    if(city.job?.index===i){
      const a=x-7;
      for(const t of [-.35,.35]){
        part(a+t,6,z, .16,12,.32,'#d89937');
        part(a+4,11.9+t,z,15,.15,.35,'#d89937');
      }
      for(let m=0;m<12;m++)part(a,.5+m,z,.13,1.22,.17,'#cc8526',0,0,m%2?.59:-.59);
      part(a-2,11.5,z,2,1.26,1.4,slate);
      part(a+10,8.7,z,.06,6,.06,slate);
      part(a+10,5.7,z,1.5,.48,1,'#d89937');
    }
    if(!b){
      // Unreleased land stays wooded. Surveyed sites have stakes, a
      // break in the fence for trucks and a small stack of supplies.
      if(i>city.plots[0].level+6){
        for(let k=0;k<9;k++)tree(x+random()*13-6.5,z+random()*13-6.5,3+random()*4);
        for(const side of [-1,1])part(x+side*7,.55,z,1.2,1,14,'#486033',3);
      }else{
        const yard=i>=4?'#867862':'#ab9c82';
        part(x,.14,z,14,.07,14,yard);
        const sideSupply=i%2?1:-1;
        // Keep a clear centre for placement. The staging area is dismantled
        // as soon as construction finishes.
        if(i===1||i===6){
          const steel='#394349',yellow='#d39932';
          for(const side of [-1,1]){
            part(x+side*1.04,.61,z,.55,.85,3.62,steel);
            for(let j=-3;j<=3;j++)part(x+side*1.34,.6,z+j*.46,.12,.46,.37,'#727062');
          }
          part(x,1.26,z,2.6,.76,3,yellow);
          part(x-.64,2.12,z-.42,1.28,1.44,1.65,glass);
          part(x-.64,2.9,z-.42,1.4,.14,1.82,yellow);
          part(x+2,2.74,z,.48,4.11,.64,yellow,0,0,-.66);
          part(x+3.92,2.75,z,.41,3.52,.51,yellow,0,0,.37);
          part(x+4.24,.91,z,1.27,1.22,1.6,steel,0,0,-.42);
        }else if(i===2){
          // Contractor's cabin with louvres and stairs.
          part(x-1,1.65,z,6.8,2.65,2.85,'#798589');
          part(x-1,3.06,z,7,.21,3.1,stone);
          part(x-3,1.54,z+1.48,.98,2.25,.15,slate);
          for(let k=0;k<3;k++)part(x-1.5+k*1.33,1.94,z+1.49,1,1,.15,glass);
          part(x-3,.28,z+1.8,1.48,.36,1.12,'#6d6860');
          for(let k=0;k<7;k++)part(x+2.44,1.77,z-1.23+k*.39,.08,2.39,.07,slate);
        }else if(i>=4){
          for(let k=-2;k<=2;k++)part(x+k*1.1,.25,z,.66,.21,11,'#685443');
        }else{
          part(x,.21,z,7,.09,6,'#aaa699');
          for(const v of [-3,3])part(x+v,.36,z,.23,.32,6,'#726960');
        }
        for(const side of [-1,1]){
          for(let k=-7;k<=7;k+=3.5){
            part(x+side*7,.69,z+k,.16,1.24,.16,'#785a39');
            part(x+side*7,1.24,z+k,.18,.19,.18,'#d39344');
          }
          for(const y of [.48,.96]){
            part(x+side*7,y,z,.09,.14,14,'#a88864');
            part(x+side*4.6,y,z+7,4.8,.14,.09,'#a88864');
          }
          tree(x+side*6,z-6,3.3);
        }
        for(let k=0;k<5;k++)part(x-sideSupply*4,.29+.19*k,z+4,3.3,.16,1.5,'#b79263');
        for(let k=0;k<3;k++){
          const a=x+sideSupply*4,b=z-3.9+k*1.16;
          part(a,.69,b,1,3,1,'#868582',1,0,Math.PI/2);
          part(a,.69,b,.78,3.04,.78,'#292b29',1,0,Math.PI/2);
        }
        for(let k=0;k<3;k++){
          part(x-5+k*.94,.44,z+6,.43,.63,.43,'#d86a31',4);
          part(x-5+k*.94,.43,z+6,.25,.12,.25,stone,1);
        }
      }
      return;
    }
    if(id===0){
      if(city.capital){
        const heights=[2+q.id%3,2+Math.floor(q.id/3)%3];
        for(const [i,side] of [-1,1].entries()){
          house(x+side*14,z-2,7,12,heights[i],stone,roof,true);
          house(x+side*9,z-11,10,5,2,stone,roof);
          for(let j=0;j<4;j++)tree(x+side*(10+j*2.5),z+8,3);
        }
      }
      const c=brick?'#a9533f':harbor?'#bc7158':stone;
      for(const h of [-1,1])house(x+h*5.8,z,5,9,2+(lv>=3?1:0),c,roof,true);
      house(x,z-1,7,9,2,c,roof);
      for(let j=0;j<5;j++){
        const a=x-3.24+1.62*j;
        part(a,.98,z+5.75,.85,.44,.85,stone,1);
        part(a,1.25,z+5.75,.72,.16,.72,stone,1);
        part(a,5.62,z+5.75,.64,.17,.64,stone,1);
        part(a,3.45,z+5.75,.53,5.45,.53,'#fff2d4',1);
        part(a,5.96,z+5.75,.81,.37,.81,stone,1);
      }
      for(let j=0;j<5;j++)part(x,.12+j*.18,z+6.1-j*.34,8,.21,3.7-j*.48,stone);
      part(x,6.42,z+5,8.3,.63,3.9,stone);part(x,7.58,z+5,8.7,1.75,4.35,roof,4);
      const h=9+lv*.68;
      part(x,(6+h)/2,z,5,h-6,5,stone,1);
      for(let j=0;j<12;j++)part(x,h-1.46,z,.68,1.84,5.03,glass,0,j*Math.PI/12);
      part(x,h,z,5.7,.47,5.7,stone,1);
      for(let k=0;k<18;k++){
        const t=k*Math.PI/9;
        part(x+Math.cos(t)*2.54,h-.97,z+Math.sin(t)*2.54,.23,1.92,.23,stone,1);
      }
      part(x,h+.28,z,5.72,.16,5.72,'#b2925c',1);
      part(x,h+.22,z,5.57,5.57,5.57,harbor?'#d1a54c':copper,2);
      part(x,h+3.5,z,.95,1.64,.95,stone,1);part(x,h+5,z,.14,2,.14,'#bc9150',1);
    }else if(id===3){
      house(x-4,z-2,6,6,1,'#aa4e34',roof,true);
      part(x-5,2.6,z+4,3.2,5.2,3.2,'#b3b3a5',1);part(x-5,5.2,z+4,3.3,1.7,3.3,slate,2);
      for(let j=0;j<13;j++)part(x+3.2,.28,z-6+j,7,.38,.74,j%2?'#d7ae4a':'#8b9438');
    }else if(id===4){
      house(x-2,z-3,10,6,1,'#b79565',slate,true);
      for(let j=0;j<4;j++)for(let r=0;r<4;r++)part(x-3+j*.78,.5+r*.69,z+4,.75,6,.75,r%2?'#ac7840':'#905935',1,Math.PI/2,Math.PI/2);
      part(x+5,4,z-4,1,8,1,'#994430',1);part(x+5,7,z-4,1.05,.56,1.05,stone,1);
    }else if(id===5||id===6){
      for(let j=0;j<4;j++)part(x-1,.19+j*.31,z-1,14-j*2,.32,14-j*2,id===5?'#baad94':'#6a645b');
      for(let j=0;j<20;j++)part(x+random()*8-5,1.6,z+random()*8-5,2,random()*3,2,'#8a887f',3);
      for(let h of [-1,1])part(x+5,4,z+h*2,.5,8,.5,slate);
      part(x+5,8,z,1,.65,6,'#e9ac30');
    }else{
      house(x,z-1,13,9,1+Math.ceil(lv/2),id===1?'#9d7056':id===8?'#e6e0d0':'#c2bcb0',id===1?roof:slate,id===1);
      if(id===8){const y=(1+Math.ceil(lv/2))*2.85+1;part(x,y,z,4,.2,1,'#cf312b');part(x,y,z,1,.2,4,'#cf312b');}
      if(id===1)for(let j=0;j<4;j++)part(x+j*2-3,.8,z+6,1.5,1.5,2.9,'#505e40');
    }
    for(let h of [-1,1]){tree(x+h*6.7,z+6.5);lamp(x+h*4,z+7);}
  }
  // The survey composites completed lots even on devices without WebGL.
  if(!aerial){
    // Inspect the same streets in 3D. Work in full metres here, just as
    // the camera does when projecting the corresponding survey pixels.
    part(0,-.6,0,600,1,600,grass);
    const occupied=plots.map(([u,v])=>[u*24,v*24,12]);
    const segments=[];
    const metric=([a,b])=>[(a-768)/6,(b-512)/4];
    for(const road of [...plan.streets,...plan.alleys]){
      const line=road.map(metric);
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i];
        const dx=u-x,dz=v-z,len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
        segments.push([x,z,dx,dz,len]);
        if(plan.alleys.includes(road)){
          part((x+u)/2,.005,(z+v)/2,len+.15,.04,1.5,'#958d81',0,angle);
          continue;
        }
        part((x+u)/2,-.05,(z+v)/2,len+.2,.09,7.4,'#a8a49a',0,angle);
        part((x+u)/2,.005,(z+v)/2,len+.15,.04,5.3,'#52565a',0,angle);
        part(x,.004,z,5.35,.04,5.35,'#52565a',1);
        for(let m=3;m<len-2;m+=4)part(x+dx*m/len,.04,z+dz*m/len,1.74,.024,.11,'#eddfbd',0,angle);
      }
    }
    for(const [n,[x,z]] of occupied.entries()){
      seed=(q.id+1)*7793+n*541;
      part(x,.032,z,16,.08,14,'#9b9884');
    if(n===12){
      part(x,.13,z,15,.1,16,'#52565a');
      for(const side of [-1,1]){
        const a=x+side*5;
        part(a,1.76,z,3.7,3.45,6,'#807c6e');
        part(a,2.28,z,3.85,1.13,6.12,glass);
        part(a,3.45,z,4.2,.35,6.37,slate);
        part(a,4.1,z,2.8,.88,2.67,'#a4a193');
        part(x+side*2.73,.7,z+3,.52,1.24,.58,'#b38736');
        for(let k=0;k<6;k++)part(x+side*(.24+k*.46),1.28,z+3,.47,.15,.18,k%2?stone:'#a33421');
        lamp(a,z+4);
      }
      part(x,3.62,z,14.3,.37,2,slate);
      for(let m=-2;m<=2;m++)part(x+m*2.6,3.98,z,.71,.31,.41,stone);
      continue;
    }
      site(x,z,city.plots[n],n);
    }
    // Reserve each landmark and road corridor before growing frontages.
    // A parcel inherits the bearing of its street, never a global row.
    const free=(x,z,r)=>!occupied.some(([a,b,size])=>(a-x)**2+(b-z)**2<(size+r)**2)
      &&!segments.some(([a,b,dx,dz,len])=>{
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)));
        return (x-a-dx*t)**2+(z-b-dz*t)**2<(3.6+r)**2;
      });
    seed=877+q.id*79;
    function frontage(x,z,angle,r){
      if(!free(x,z,r))return;
      occupied.push([x,z,r]);
      const start=groups.map(g=>g.length);
      const floors=1+Math.floor(random()*(Math.hypot(x,z)<66?5:3));
      house(0,0,r*1.34,r*1.23,floors,brick?'#ad654b':adobe?stone:pick(masonry),
        pick(residential),!adobe&&random()<(cool?.82:.5));
      const transform=new T.Matrix4().makeRotationY(angle).setPosition(x,0,z);
      groups.forEach((g,k)=>{for(let j=start[k];j<g.length;j++)g[j][0].premultiply(transform);});
    }
    for(const [x,z,dx,dz,len] of segments)for(const side of [-1,1]){
      for(let m=4;m<len;m+=9+random()*3){
        const r=4.1+random()*2,ofs=side*(r+4.1);
        frontage(x+(dx*m-dz*ofs)/len,z+(dz*m+dx*ofs)/len,-Math.atan2(dz,dx)+(side===1?Math.PI:0),r);
      }
    }
    for(let j=0;j<270;j++){
      const x=random()*274-137,z=random()*274-137;
      if(Math.abs(x)<110&&Math.abs(z)<110)frontage(x,z,random()*Math.PI,5+random()*2);
      if(free(x,z,1.8)){
        occupied.push([x,z,1.8]);tree(x,z,3+random()*5);
      }
    }
  }
  // Defensive works sit in front of their actual garrisons.
  for(const [idx,work] of plots.map((_,i)=>[i,city.works?.[sectors[i]]])){
    if(!work||work.type==='trap')continue;
    const [u,v]=plan.doors[idx],x=(u-768)/6,z=(v-512)/4;
    if(work.type==='fortress')for(const side of [-1,1]){
      part(x+side*4,2,z,3,4,5,'#686859');
      part(x+side*4,4,z,3.4,.48,5.4,'#9e9c89');
      part(x+side*4,3,z+2.5,2,.45,.2,'#161917');
    }
    if(work.type==='bunker'&&work.tier>=2){
      for(const side of [-1,1]){
        part(x+side*3.35,1,z,1,2.1,4.8,'#727265');
        if(work.tier===3){
          part(x+side*4.8,.62,z,2,1.25,3,'#807d70');
          part(x+side*4.8,1.4,z,2.25,.32,3.2,'#a6a594');
        }
      }
    }
    if(work.type==='block')for(let m=-4;m<5;m++)part(x+m,1,z,1,1,.64,m%2?'#e4662d':stone);
    else {part(x,1.2,z,6,2.4,4,'#767b6a');part(x,1.55,z+2,4,.49,.2,'#181a16');part(x,2.6,z,6.6,.62,4.5,'#939687');}
  }
  const mat=surfaces.material();
  groups.forEach((items,i)=>{
    if(!items.length){shapes[i].dispose();return;}
    shapes[i].setAttribute('surface',new T.InstancedBufferAttribute(Float32Array.from(items,t=>t[2]),1));
    const mesh=new T.InstancedMesh(shapes[i],i===5?surfaces.foliage():mat,items.length);
    mesh.userData.leaves=i===5;
    items.forEach(([m,c],n)=>{mesh.setMatrixAt(n,m);mesh.setColorAt(n,new T.Color(c));});
    mesh.castShadow=mesh.receiveShadow=true;world.add(mesh);
  });
}
