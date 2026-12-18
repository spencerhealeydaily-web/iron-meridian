import {family} from './architecture.js';
import {sectors} from './strongpoints.js';
// Model units are metres. Batch repeating masonry, glass, foliage and street
// furniture by geometry so increasing the detail doesn't add a draw per window.
import * as T from '../vendor/three.js';
const masonry=['#d3b99c','#e9dbbf','#bb8975','#b3af9e','#a87559','#ccb8a0'];
const slate='#45535a',stone='#e8dec7',glass='#344c59',copper='#638c82';
export function blocks(world,q,city,plots,surfaces){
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
  part(0,-.6,0,500,1,500,grass);
  const quayside=harbor?-3: -7;
  if(harbor){
    part(0,-.12,-130,500,.24,145,'#397482');
    for(let i=-4;i<=4;i++){part(i*21,.35,-65,4,.6,16,'#b38b64');part(i*21+4,.46,-67,3,.83,9,stone);part(i*21+4,1.4,-66,2,.98,4,slate);}
  }
  const lookup=new Map(plots.map((a,i)=>[a.join(),i]));
  for(let i=-6;i<=6;i++)for(let j=quayside+1;j<=6;j++){
    seed=(q.id+99)*17941+(i+7)*52711+(j+7)*1097;
    const x=i*24,z=j*24,n=lookup.get([i,j].join());
    part(x,-.05,z,24,.1,24,'#52565a');
    part(x,.02,z,19,.12,19,'#a8a49a');
    for(const side of [-1,1]){
      part(x+side*9.47,.065,z,.16,.14,19,'#a19e96');
      part(x,.065,z+side*9.47,19,.14,.16,'#a19e96');
    }
    part(x+10.1,.02,z+7,.46,.03,.95,'#222321');
    part(x+12.61,.013,z-5,.74,.016,.74,'#30312e',1);
    part(x,.075,z,16.5,.05,16.5,n==null?'#9b9884':grass);
    for(let m=-2;m<=2;m++){
      part(x+12,.025,z+m*4,.11,.04,1.92,'#f1dfaf');
      part(x+m*4,.025,z+12,1.92,.04,.11,'#f1dfaf');
      if((i+j)%2===0){
        part(x+9.98,.03,z+12+m*.86,1.13,.05,.41,'#d7d4c8');
        part(x+12+m*.86,.03,z+9.98,.41,.05,1.13,'#d7d4c8');
      }
    }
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
    if(n!=null){site(x,z,city.plots[n],n);continue;}
    if((i<=-2||j<=-2) && i+j<=0 && random()<(q.cap ? .46 : dry ? .21 : .28)){
      const floors=5+Math.floor(random()*5),h=floors*2.92;
      const wall=pick(['#55727e','#506476','#678082','#887f70']);
      part(x,h/2,z,13,h,13,wall);
      for(let floor=1;floor<=floors;floor++)part(x,2.92*floor,z,13.48,.48,13.48,stone);
      for(let t=-6;t<=6;t+=2){
        part(x+t,h/2,z,.2,h,13.1,slate);part(x,h/2,z+t,13.1,h,.2,slate);
      }
      part(x,h+1,z,7,2,6,'#a7a399');part(x+1,h+3,z,.18,5,.18,slate);
      part(x,1.6,z+6.95,8,3.2,1.5,glass);
      for(let k=-1;k<=1;k++)tree(x+k*6,z-8);
      continue;
    }
    if(Math.abs(i)+Math.abs(j)>6){
      const floors=2+Math.floor(random()*3),h=floors*3;
      const facade=pick(masonry);
      part(x,h/2,z,15,h,14,facade);
      for(let f=0;f<floors;f++){
        part(x,1.8+3*f,z,15.08,1.65,14.08,glass);
      }
      for(let m=-3;m<=3;m++){
        part(x+m*2.22,h/2,z,.62,h,14.1,facade);
        part(x,h/2,z+m*2,.66,h,15.1,facade,0,Math.PI/2);
      }
      part(x,h,z,15.6,.44,14.65,stone);
      part(x,h+.34,z,15,.35,14,slate);
      part(x+3,h+.96,z+1,2.9,1.1,4,'#bebab2');
      tree(x-5,z+8);tree(x+4,z+8);continue;
    }
    const style=random();
    if(style<.15){
      part(x,.1,z,16,.1,16,grass);
      for(let j=0;j<10;j++)tree(x+random()*14-7,z+random()*14-7);
    }else if(style<.47){
      // A commercial frontage with shaded bays and a short parking row.
      house(x,z-3,14,9,2+Math.floor(random()*3),pick(masonry),slate);
      part(x,.14,z+5,16,.09,6,'#52565a');
      for(let m=-3;m<=3;m++){
        const a=x+m*2.38;
        part(a,.2,z+5,.09,.02,4.4,stone);
        if(m<3&&random()<.68){
          part(a+1.18,.63,z+5,1.68,.82,3.96,pick(['#853228',stone,slate,'#708d99']));
          part(a+1.18,1.16,z+5,1.48,.59,2.46,glass);
        }
      }
      for(const m of [-1,1])tree(x+8*m,z+2.5);
    }else{
      for(let k of [-1,1])for(let l of [-1,1]){
        const f=1+Math.floor(random()*(i+j<0?4:2));
        house(x+4.4*k,z+4.4*l,7.6,6.9,f,brick?'#ad654b':adobe?pick([stone,'#dac1a0','#ac8a6b']):pick(masonry),
          pick(residential),!adobe&&random()<(cool?.82:.53));
      }
      for(let k=-1;k<=1;k++)tree(x+k*6,z+8.2);
    }
    lamp(x-8,z+8);
  }
  // Defensive works sit in front of their actual garrisons.
  for(const [idx,work] of plots.map((_,i)=>[i,city.works?.[sectors[i]]])){
    if(!work||work.type==='trap')continue;
    const [i,j]=plots[idx],x=i*24,z=j*24+7;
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
    shapes[i].setAttribute('surface',new T.InstancedBufferAttribute(Float32Array.from(items,t=>t[2]),1));
    const mesh=new T.InstancedMesh(shapes[i],i===5?surfaces.foliage():mat,items.length);
    mesh.userData.leaves=i===5;
    items.forEach(([m,c],n)=>{mesh.setMatrixAt(n,m);mesh.setColorAt(n,new T.Color(c));});
    mesh.castShadow=mesh.receiveShadow=true;world.add(mesh);
  });
}
