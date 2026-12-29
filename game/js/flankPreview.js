import {reviewFlank} from './localOrders.js';

// This diagram shows only the selected formations' known street paths.
// Normalise the two survey axes to metres before drawing the plan.
function diagram(routes){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const put=(type,attrs)=>{
    const el=document.createElementNS(svg.namespaceURI,type);
    for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
    svg.append(el);
    return el;
  };
  const paths=routes.map(r=>r.path.map(([x,y])=>[x/6,y/4]));
  const xs=[],ys=[];
  for(const path of paths)for(const [x,y] of path){xs.push(x);ys.push(y);}
  const x0=Math.min(...xs),y0=Math.min(...ys);
  const w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
  const scale=Math.min(266/Math.max(1,w),104/Math.max(1,h));
  const project=([x,y])=>[150+(x-x0-w/2)*scale,65+(y-y0-h/2)*scale];
  svg.setAttribute('viewBox','0 0 300 130');
  svg.setAttribute('aria-hidden','true');
  for(const [i,path] of paths.entries()){
    const points=path.map(project).join(' ');
    put('polyline',{points,fill:'none',stroke:i?'#86d8c6':'#ffd280',
      'stroke-width':i?2.5:4,'stroke-linejoin':'round','stroke-dasharray':i?'6 4':'none'});
    const [cx,cy]=project(path[0]);
    put('circle',{cx,cy,r:4,stroke:'#fff',fill:'#142524'});
  }
  const [cx,cy]=project(paths[0].at(-1));
  put('rect',{x:cx-5,y:cy-5,width:10,height:10,fill:'#fff',stroke:'#142524'});
  return svg;
}

export function flankPreview(panel,G,p,objective,target){
  const button=panel.querySelector('[data-m="flank"]');
  const box=panel.querySelector('#flankPlan');
  let shown;
  function show(result,changed=false){
    shown=result.key;
    box.forecast={key:shown,changed};
    box.replaceChildren();
    button.textContent=changed?'Confirm revised flank':'Flank';
    if(result.error){
      box.textContent=result.error;
      return;
    }
    const line=(text,cls='')=>{
      const el=document.createElement('div');
      el.className=cls;
      el.textContent=text;
      box.append(el);
    };
    if(changed)line('Approach changed. No orders issued. Review the new route and bonus.','dispatch-warn');
    box.append(diagram(result.routes));
    line('Solid lead · dashed wings · square objective');
    for(const r of result.routes)line(r.text+' · '+r.metres+' m');
    line('From the next stop. Actual arrival determines the bonus.');
  }
  return (list,group,confirm=false,previous)=>{
    if(list[target]?.kind!==objective){
      show({error:'Objective changed. Reopen orders.'});
      return false;
    }
    const result=reviewFlank(G,p,list,group,target,confirm?shown:null);
    if(result.committed)return true;
    const refreshed=previous && (previous.changed || previous.key!==result.key);
    show(result,!!(confirm||refreshed)&&!result.error);
    if(confirm)box.scrollIntoView({block:'nearest'});
    return false;
  };
}
