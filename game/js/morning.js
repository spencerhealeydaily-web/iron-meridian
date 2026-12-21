import {captureGoal} from './territory.js';

// One dossier per campaign day. Capture evidence once, so returning to a
// meeting never silently rewrites yesterday's assessment with today's data.
export const dayOf=S=>Math.floor(S.t/24);

function frontReport({W,S}){
  let worst;
  for(const [key,f] of Object.entries(S.fronts||{})){
    const p=+key;
    if(S.prov.o[p]!==S.player||f.owner!==S.player)continue;
    const lost=f.sites.filter(s=>s.owner!==S.player);
    const disputed=f.sites.filter(s=>s.contested);
    const pressure=Math.round(100*S.prov.occ[p]);
    const score=pressure+lost.length*5+disputed.length+(f.capital?50:0);
    if(worst&&worst.score>=score)continue;
    const name=W.provinces[p].n;
    const focus=disputed[0]||lost[0];
    worst={score,p,cat:'intel',conf:'high',src:'Regional command',front:true,
      text:name+' is under attack. '+(lost.length?'We have lost '+lost.length+' of '+f.sites.length+' objectives. ':'We still hold every objective. ')+
        (disputed.length?disputed.length+' contested. ':'')+'Occupation is at '+pressure+'%.'+
        (focus?' '+focus.name+(focus.contested?' is disputed.':' is outside our control.'):''),
      advice:'Review the garrison in '+name+(focus?' and check the approaches to '+focus.name:' before committing reserves')+
        '. Their objective is clear. '+captureGoal(S,p)};
  }
  return worst;
}
const priorities={'Domestic security':85,'National police':60,'Interior ministry':55,'Inspector general':50,'Party pollsters':30};
function rank(x){
  if(x.front)return 100;
  if(x.text.startsWith('Enemy:'))return 80;
  if(x.cat==='econ'&&/debt|deficit/i.test(x.text))return 65;
  return priorities[x.src]??(x.cat==='intel'?35:x.cat==='home'?20:10);
}
function advice(x){
  if(x.advice)return x.advice;
  if(x.cat==='intel'||x.conf==='low')return 'I’d ask for independent confirmation before acting. The report alone doesn’t establish intent.';
  if(x.cat==='econ')return 'Compare recurring spending with daily income before approving new commitments.';
  if(x.src==='Domestic security')return 'Ask the cabinet to review military loyalty and corroborate the warning before making personnel changes.';
  if(x.src==='National police')return 'Ask the interior ministry which grievances are driving the protests before responding.';
  if(x.cat==='home')return 'I’d check which groups have the least confidence in us before introducing another reform.';
  return 'Ask the foreign office how this affects our current agreements.';
}
export function morningMeeting(G,brief){
  const {S}=G;
  if(!brief||brief.day!==dayOf(S))return null;
  const old=S.morning;
  if(old?.day===brief.day)return old;
  const front=frontReport(G);
  const reports=(front?[front,...brief.items]:brief.items).map((item,i)=>({...item,number:i+1}));
  if(!reports.length)return null;
  if(old?.history.length){
    const archive=S.morningArchive??=[];
    archive.unshift(old);archive.length=Math.min(archive.length,7);
  }
  const lead=reports.slice().sort((a,b)=>rank(b)-rank(a))[0];
  const approval=Math.round(S.nations[S.player].gov.approval);
  const delta=old?.day===brief.day-1?approval-old.approval:0;
  const change=delta?'Approval is '+(delta>0?'up ':'down ')+Math.abs(delta)+' points since yesterday. ':'';
  const opening=(lead.front?'We need to address the front first. ':rank(lead)>=50?'This needs your attention. ':'Good morning. '+change)+
    lead.text+' '+advice(lead);
  return S.morning={day:brief.day,t:S.t,approval,change,lead,reports,opening,status:'pending',history:[],draft:''};
}
export function startMeeting(S,m){
  if(!m||S.morning!==m||m.day!==dayOf(S)||m.status==='done')return false;
  m.status='active';
  if(!m.history.length)m.history.push({role:'office',line:m.opening});
  return true;
}
export function citation(report){
  return 'Report '+report.number+' · '+report.src+' · '+report.conf+' confidence';
}
export function morningAnswer(m,text){
  const t=text.toLowerCase().trim(),number=t.match(/(?:report\s*#?|#)\s*(\d+)/)?.[1];
  const cat=/treasury|finance|econom|budget/.test(t)?'econ':/approval|legitimacy|public|election/.test(t)?'home':
    /foreign|world news/.test(t)?'world':/front|invasion|attack/.test(t)?'intel':null;
  const report=number?m.reports[Number(number)-1]:cat?m.reports.find(x=>cat==='intel'?x.front:x.cat===cat):m.reports[m.topic]||m.lead;
  if(!report)return 'That isn’t in today’s brief. I can go through reports 1 to '+m.reports.length+'.';
  m.topic=report.number-1;
  const source=citation(report)+'. ';
  if(/what (should|would|do)|advice|recommend|options|next step/.test(t))return source+advice(report);
  if(/who told|source|evidence|sure|confidence|trust|reliable|how do (you|we) know/.test(t))
    return source+report.text+(report.conf==='high'?' This is a snapshot from the meeting, not a live update.':' We should seek corroboration.');
  if(/change|yesterday/.test(t))return (m.change||'I have no recorded change in approval since the preceding brief. ')+source+report.text;
  if(/why|urgent|priority|matter/.test(t))return source+(report.front?'Losing more objectives could transfer the province. ':'')+advice(report);
  if(number||cat||/detail|more|where|which|lost|disputed|repeat|summary|situation/.test(t))return source+report.text;
  return null;
}
