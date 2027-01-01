// Print a blank local observer sheet. Do not count assigned seats as participants.
import {fileURLToPath} from 'node:url';
export function template(build,n=10){
 if(!/^[a-z0-9_-]{1,48}$/i.test(build||'')||![8,10,12].includes(n))
  throw Error('Supply a build code and 8, 10 or 12 paired seats');
 const players=Array.from({length:n},(_,i)=>({
  id:'P'+(i+1),group:null,identifiedBlock:null,queuedRepair:null,explainedFlank:null,
  coached:null,failedOrderExplained:null,previewAccurate:null,interventions:null,
  decisions:[],notes:''
 }));
 const pairs=[],openings=['Road rush','Engineer flank','Staged withdrawal'];
 const reply=()=>({turn:null,expected:'',observed:'',alternative:'',logAgrees:null});
 for(let i=0;i<n;i+=2)for(let j=0;j<3;j++){
  const id='pair'+(i/2+1)+'-round'+(j+1),opening=openings[(i/2+j)%3];
  const games=[0,1].map(k=>{
   const seat=(k+j+i/2)%2;
   return {attack:players[i+seat].id,defend:players[i+1-seat].id,
     file:id+'-'+(k+1)+'.json',feedback:{attack:reply(),defend:reply()}};
  });
  pairs.push({id,build,opening,games});
 }
 return {build,players,pairs};
}
if(process.argv[1]===fileURLToPath(import.meta.url))
 console.log(JSON.stringify(template(process.argv[2],Number(process.argv[3]||10)),null,2));
