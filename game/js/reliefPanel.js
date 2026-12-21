import {beds,corridor,fundRepairs,serviceFactor} from './recovery.js';
import {titles} from './strongpoints.js';

export function reliefPanel(panel,ui,p){
  const {G}=ui,{S,W}=G;
  const tab=document.createElement('button'),sheet=document.createElement('div');
  tab.className='reliefTab';tab.hidden=sheet.hidden=true;sheet.className='work-tray reliefSheet';
  sheet.innerHTML='<button>Close ×</button><h3>Civil defense</h3><div></div><button>Fund reconstruction · $0.20B · 2 steel</button>';
  panel.append(tab,sheet);
  const close=sheet.firstElementChild,fund=sheet.lastElementChild;
  const markers=panel.querySelectorAll('[data-plot]');
  tab.onclick=e=>{e.stopPropagation();sheet.hidden=false;update();};
  close.onclick=e=>{e.stopPropagation();sheet.hidden=true;};
  fund.onclick=e=>{
    e.stopPropagation();
    if(!fundRepairs(S,p))ui.toast('Reconstruction requires local control, peace, $0.20B and 2 steel.',true);
    update();
  };
  function update(){
    const d=S.damage?.[p],front=S.fronts[p],mine=S.prov.o[p]===S.player;
    const local=mine||!!front&&S.armies.some(a=>a.loc===p&&a.o===S.player);
    const dark=local&&d?.severity>=40;
    panel.classList.toggle('blackout',!!dark);
    panel.classList.toggle('nightOps',!!front&&local&&(S.t%24<6||S.t%24>=19));
    for(const marker of markers){
      const at=local?d?.hits[marker.dataset.plot]:null;
      marker.toggleAttribute('data-scorched',at!=null&&d.severity>0);
      marker.toggleAttribute('data-burning',at!=null&&S.t-at<4&&d.severity>0);
    }
    tab.hidden=!d||!local;
    if(tab.hidden){sheet.hidden=true;return;}
    tab.textContent=(dark?'Blackout':'Damage')+' · '+d.severity+'%';
    if(sheet.hidden)return;
    const cap=beds(S,p),route=corridor(G,p);
    const lines=[
      'Affected districts · '+Object.keys(d.hits).map(i=>titles[i]).join(', '),
      'Road speed and economic output −'+((1-serviceFactor(S,p))*100).toFixed(1)+'%',
      'Displaced · '+d.displaced.toLocaleString()+' including '+d.away.toLocaleString()+' evacuated',
      front?(route==null?'Evacuation corridor blocked':'Evacuation via '+W.provinces[route].n):'Residents returning',
      'Patients · '+d.patients+' / '+cap+' beds · '+Math.max(0,d.patients-cap)+' waiting',
      front?'Reconstruction starts after the battle':(d.contract!=null?'Funded crews':'Local crews')+' · '+Math.ceil(d.severity/(d.contract!=null?4:1))+' h to restore services'
    ];
    sheet.querySelector('div').replaceChildren(...lines.map(line=>{const x=document.createElement('p');x.textContent=line;return x;}));
    fund.hidden=!mine||!!front||d.contract!=null||!d.severity;
    fund.title='Repair four times faster';
  }
  return update;
}
