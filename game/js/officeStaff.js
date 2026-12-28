import {SphereGeometry} from '../vendor/three.js';

export function staff(world){
  const {scene,group,mesh,shadow}=world;
  const rounded=new SphereGeometry(.5,12,9);
  const updates=[];
  function person(id,x,z,seated){
    const root=group(scene,x,0,z),body=group(root,0,seated?.55:.91,0);
    const skin=[0xb97450,0xe0ab85,0x885237,0xecc0a3][id%4];
    const jacket=[0x213849,0x713a42,0x475869,0x294d46,0x463749][id%5];
    const hair=[0x281914,0x6c4932,0x161419,0x46301d][id%4];
    const oval=(...args)=>mesh(...args,rounded);
    oval(body,0,.28,0,.49,.71,.3,jacket);
    mesh(body,0,.09,0,.365,.22,.24,jacket);
    mesh(body,0,.43,.135,.13,.32,.026,0xeeeae1);
    mesh(body,0,.43,.156,.045,.31,.012,0x38586b);
    const head=group(body,0,.64,0);
    oval(head,0,0,0,.13,.2,.13,skin);
    oval(head,0,.142,0,.237,.31,.242,skin);
    oval(head,0,.227,-.026,.255,.183,.254,hair);
    oval(head,0,.15,-.068,.246,.253,.145,hair);
    if(id%3===1)oval(head,0,.17,-.174,.15,.15,.14,hair);
    oval(head,0,.12,.115,.033,.055,.043,skin);
    mesh(head,0,.069,.107,.048,.008,.008,0x774136);
    const joints=[];
    for(const s of [-1,1]){
      oval(head,.115*s,.13,0,.04,.074,.042,skin);
      oval(head,.045*s,.156,.111,.022,.013,.012,0x291e18);
      mesh(head,.045*s,.178,.108,.049,.009,.014,hair);
      const arm=group(body,s*.227,.52,0),leg=group(body,s*.1,0,0);
      oval(arm,0,-.138,0,.137,.38,.156,jacket);
      const elbow=group(arm,0,-.28,0);
      oval(elbow,0,-.133,0,.107,.325,.115,jacket);
      oval(elbow,0,-.32,0,.087,.157,.097,skin);
      oval(leg,0,-.196,0,.181,.53,.217,0x212a35);
      const knee=group(leg,0,-.41,0);
      oval(knee,0,-.21,0,.147,.51,.156,0x212a35);
      oval(knee,0,-.435,.053,.149,.12,.295,0x161719);
      joints.push({arm,elbow,leg,knee,s});
    }
    shadow(root,0,0,.94,.59);
    root.rotation.y=Math.PI;
    return (t,stride,moving)=>{
      const typing=seated&&Math.sin(t*1.06+id)>-.65;
      head.rotation.y=Math.sin(t*.83+id)*(moving?.08:typing?.14:.48);
      head.rotation.x=typing?.15+.07*Math.sin(t*3):.04*Math.sin(t*2);
      body.position.y=(seated?.55:.91)+(moving?.033*Math.abs(Math.sin(stride)):.004*Math.sin(t*2+id));
      for(const {arm,elbow,leg,knee,s} of joints){
        const swing=moving?s*Math.sin(stride):0;
        leg.rotation.x=seated?-1.52:-swing*.44;
        knee.rotation.x=seated?1.52:moving?.08+.58*Math.max(0,s*Math.cos(stride)):0;
        arm.rotation.x=seated?-.57:swing*.39;
        elbow.rotation.x=seated?-1.06+(typing?.08*Math.sin(t*15+s):0):-.24;
      }
      return root;
    };
  }
  let id=0;
  for(const x of [-7,0,7])for(const s of [-1,1]){
    const pose=person(id++,x+s*1.77,-2.95,true);
    updates.push(t=>pose(t,0,false));
  }
  // Separate passing lanes keep the couriers clear of desks and one another.
  for(const [i,route] of [
    [[-7.28,-2],[-7.28,1],[.28,1],[.28,-2],[.28,1],[-7.28,1]],
    [[7.28,1.95],[-.28,1.95],[-.28,-1.3],[-.28,1.95],[7.28,1.95],[7.28,-2]]
  ].entries()){
    const pose=person(id++, ...route[0],false),root=pose(0,0,false);
    let next=1,wait=0,distance=0,step=0;
    updates.push((t,dt,sound)=>{
      const [x,z]=route[next],dx=x-root.position.x,dz=z-root.position.z,len=Math.hypot(dx,dz);
      const speed=i?1.17:1.36;
      const move=wait>0?0:Math.min(dt*speed,len);
      if(wait>0)wait-=dt;
      else if(len<.005){wait=z<0?3.5+i:0;next=(next+1)%route.length;}
      else{
        const turn=Math.atan2(dx,dz)-root.rotation.y;
        root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*12);
        root.position.x+=move*dx/len;root.position.z+=move*dz/len;distance+=move;
        if(distance>=step){step=distance+.63;sound(root.position);}
      }
      pose(t,distance*Math.PI/.63,move>0);
    });
  }
  return {tick(...args){for(const update of updates)update(...args);},dispose(){rounded.dispose();}};
}
