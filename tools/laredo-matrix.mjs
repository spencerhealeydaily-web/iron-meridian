// Replay only the order cards from the tabletop exercise. No campaign writes.
import {analyze} from './laredo-pairs.mjs'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'

const page=readFileSync(new URL('../docs/world-map/Laredo.html',import.meta.url),'utf8')
const engine=page.split('<script id="engine">')[1].split('</script>')[0]
const {fresh,step,safe,restore,orders,owner,why}=runInNewContext(engine+';({fresh,step,safe,restore,orders,owner,why})')
export const openings=['Road rush','Engineer flank','Staged withdrawal']
const attacks=['Road twice','Scout then build','Road then scout']
const defend=['Guard twice','Counter then screen','South then escort']
const check=(ok,message)=>{if(!ok)throw Error(message)}
const legal=(s,...cards)=>cards.find(k=>k&&!why(s,k))

// The first two cards fix the opening. Nine follow-up commanders each use
// one attack policy and one defense policy. Both see only the prior turn.
const attack=[
 (s)=>legal(s,s.damage&&'repair','road'),
 (s)=>legal(s,'scout','build','flank'),
 (s)=>legal(s,'scout','strike','repair','road'),
 (s)=>legal(s,s.path&&!safe(s)&&'reserve','repair','road'),
 (s)=>legal(s,'scout','build',s.log.at(-1).d==='screen'&&'road','flank'),
 (s)=>legal(s,s.armor===2&&s.log.at(-1).d==='guard'&&'scout',s.scout&&'strike','repair','road'),
 (s)=>legal(s,'reserve','scout','build','flank'),
 (s)=>legal(s,s.scout&&s.turn>=5&&'strike','scout','build','flank','road'),
 (s)=>legal(s,s.scout&&'build',s.turn%2&&'flank','repair','road')
]
const defense=[
 ()=> 'guard',
 (s)=>legal(s,s.path&&'escort','north','south','guard'),
 (s)=>legal(s,'south','north',s.track&&'screen','guard'),
 (s)=>s.track?'screen':'guard',
 (s)=>legal(s,s.turn<4&&'counter',s.path&&'escort','north','south','guard'),
 (s)=>s.control>=0?'counter':s.scout?'screen':'guard',
 (s)=>legal(s,s.damage&&'counter',s.flight&&'escort','north','south','counter'),
 (s)=>s.track&&s.turn%2?'screen':'guard',
 (s)=>legal(s,s.control>=1&&'counter','south','north',s.track&&'screen','guard')
]
function scripted(a,d,left,right,intervention){
 let s=fresh()
 while(s.turn<8){
  const k=s.turn<2?orders(s,a,'a'):attack[left](s)
  const l=s.turn<2?orders(s,d,'d'):defense[right](s)
  const exit=s.path||'north'
  const change=intervention?.turn===s.turn?intervention:null
  s=step(s,change?.a||k,change?.d||l,exit)
 }
 return s
}
const settled=s=>({bridge:owner(s),pressure:s.control,escaped:safe(s),repairs:s.damage})
const signature=s=>s.log.map(x=>x.a+'/'+x.d+(x.a==='reserve'?'/'+x.exit:'')).join(' ')
export function* matches(){
 for(let a=0;a<3;a++)for(let d=0;d<3;d++){
  for(let i=0;i<attack.length;i++)for(let j=i+1;j<attack.length;j++){
   for(const [left,right] of [[i,j],[j,i]]){
    const s=scripted(a,d,left,right)
    const replay=restore(s.log)
    check(JSON.stringify(replay)===JSON.stringify(s),'Replay diverged')
    yield {a,d,left,right,history:signature(s),...settled(s)}
   }
  }
 }
}
function summarize(rows){
 const wins=side=>rows.filter(r=>r.bridge===side).length
 const a=wins('Attacker'),d=wins('Defender'),n=rows.length
 return {n,unique:new Set(rows.map(r=>r.history)).size,attacker:a,defender:d,contested:n-a-d,
  escaped:rows.filter(r=>r.escaped).length,repairs:rows.filter(r=>r.repairs>0).length,
  flagged:['Attacker','Defender'].filter(side=>n>=30&&wins(side)/n>.65)}
}
// Reuse the paired report checker on each fixed set of cards. Reports
// are temporary, carry a scripted build label and never enter player data.
export function verifyCell(rows){
 const files=new Map(),manifest=[]
 for(let i=0;i<rows.length;i+=2){
  const games=rows.slice(i,i+2).map(({a,d,left,right},j)=>{
   const file='trial-'+(i+j)+'.json'
   const s=scripted(a,d,left,right)
   files.set(file,{...s,side:'both',opening:openings[a],bridge:owner(s),escaped:safe(s)})
   return {file,attack:'bot'+left,defend:'bot'+right}
  })
  manifest.push({id:'pair'+i,build:'scripted',games})
 }
 const [r]=analyze(manifest,f=>files.get(f))
 const summary=summarize(rows)
 for(const key of ['attacker','defender','contested','escaped'])check(r[key]===summary[key],'Checker mismatch: '+key)
 check(r.damaged===summary.repairs&&r.trials===summary.n,'Damage or trial count mismatch')
 check(r.review===(summary.flagged.length?'review '+summary.flagged[0].toLowerCase()+' advantage':'no threshold crossed'),'Review threshold mismatch')
 return summary
}
export function review(rows){
 const summary={}
 for(let a=0;a<3;a++){
  summary[attacks[a]]=summarize(rows.filter(r=>r.a===a))
  summary[defend[a]]=summarize(rows.filter(r=>r.d===a))
  for(let d=0;d<3;d++)summary[attacks[a]+' vs '+defend[d]]=verifyCell(rows.filter(r=>r.a===a&&r.d===d))
 }
 return summary
}
// Change exactly one response, then let each policy react to the new state.
export function counterplay(rows,paired=review(rows)){
 const findings=[]
 for(let a=0;a<3;a++)for(let d=0;d<3;d++){
  const name=attacks[a]+' vs '+defend[d]
  for(const favored of paired[name].flagged){
   let reversible=0, example
   for(const r of rows.filter(r=>r.a===a&&r.d===d&&r.bridge===favored)){
    const s=scripted(a,d,r.left,r.right)
    const key=favored==='Attacker'?'d':'a'
    const alternatives=key==='d'?['guard','screen','counter','escort','north','south']:['road','flank','strike','repair','scout','build','reserve']
    outer:for(let t=2;t<8;t++){
     const prior=restore(s.log.slice(0,t))
     for(const k of alternatives){
      if(why(prior,k)||k===s.log[t][key])continue
      const after=scripted(a,d,r.left,r.right,{turn:t,[key]:k})
      if(owner(after)===favored)continue
      reversible++
      example??={attack:r.left,defense:r.right,turn:t+1,from:s.log[t][key],to:k,before:settled(s),after:settled(after)}
      break outer
     }
    }
   }
   findings.push({name,favored,reversible,example})
  }
 }
 return findings
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rows=[...matches()],results=review(rows)
 console.log(JSON.stringify({kind:'Scripted B0 only',games:rows.length,pairs:rows.length/2,
   results,counterplay:counterplay(rows,results),matches:process.argv.includes('--all')?rows:undefined},null,2))
}
