// Keep the existing delegated actions and their original reading order.
// A run of independent reports can share a row on a wide desk.
export function arrangeDesk(el,tab) {
  el.dataset.desk=tab;
  if(['brief','gov','nation','econ','research','military','stats','security','media','borders','crime'].includes(tab)) {
    let group;
    for(const child of [...el.children]) {
      if(!child.matches('.sec,.branch')) { group=null; continue; }
      if(!group) {
        group=document.createElement('div');
        group.className='reports';
        child.before(group);
      }
      group.append(child);
    }
  }
  const headings=[...el.querySelectorAll('.sec>h3,.branch>h4')];
  const close=el.querySelector('[data-act=closeTab]');
  const nav=document.createElement('nav');
  nav.className='deskNav';
  nav.setAttribute('aria-label','Command desk');
  if(tab!=='brief') {
    const room=document.createElement('button');
    room.dataset.act='desk'; room.dataset.dest='brief';
    room.textContent='Situation room';
    nav.append(room);
  }
  if(headings.length>3 && tab!=='brief') {
    const jump=document.createElement('select');
    jump.setAttribute('aria-label','Jump to section');
    jump.add(new Option('Jump to section',''));
    headings.forEach((h,i)=>jump.add(new Option(h.innerText.trim().split('\n')[0].slice(0,52),i)));
    jump.onchange=()=>{
      if(jump.value==='') return;
      const h=headings[+jump.value];
      el.scrollTop+=h.getBoundingClientRect().top-el.getBoundingClientRect().top-nav.offsetHeight-12;
      jump.value='';
    };
    nav.append(jump);
  }
  nav.append(close);
  el.prepend(nav);
}
