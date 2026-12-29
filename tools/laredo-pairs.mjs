// Q02: compare exported pass-and-play games. Use anonymous seat codes only.
// Never run code from a report. Replay orders with the repository's B0 rules.
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const html=readFileSync(new URL('../docs/world-map/Laredo.html',import.meta.url),'utf8');
const source=html.split('<script id="engine">')[1].split('</script>')[0];
const {restore,owner,safe}=vm.runInNewContext(source+';({restore,owner,safe})');
const presets=['Road rush','Engineer flank','Staged withdrawal'];
const code=x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/i.test(x);

export function analyze(pairs,load){
  if(!Array.isArray(pairs))throw Error('Supply an array of paired matches');
  const ids=new Set(),files=new Set(),results=new Map();
  for(const {id,build,games} of pairs){
    if(!code(id)||!code(build)||ids.has(id))throw Error('Invalid or repeated pair ID or missing build');
    ids.add(id);
    if(!Array.isArray(games)||games.length!==2)throw Error(id+': two games required');
    const [a,b]=games;
    if(!code(a.attack)||!code(a.defend)||a.attack===a.defend||
       a.attack!==b.defend||a.defend!==b.attack)throw Error(id+': reverse the two seats');
    let preset;
    for(const game of games){
      if(typeof game.file!=='string'||!/^[-_.a-zA-Z0-9]+\.json$/.test(game.file)||files.has(game.file))
        throw Error(id+': use distinct report filenames in the manifest folder');
      files.add(game.file);
      const report=load(game.file);
      if(report.side!=='both'||report.turn!==8||report.log?.length!==8)
        throw Error(id+': only completed pass-and-play games qualify');
      if(!presets.includes(report.opening)||preset&&report.opening!==preset)
        throw Error(id+': use the same suggested opening for both games');
      preset=report.opening;
      const state=restore(report.log);
      if(owner(state)!==report.bridge||safe(state)!==report.escaped||state.damage!==report.damage)
        throw Error(id+': report differs from replay, inspect the build and orders');
      // A suggested opening is not proof of the actual order. Stratify by both.
      const first=state.log[0].a;
      const key=JSON.stringify([build,preset,first]);
      const row=results.get(key)||{build,preset,first,trials:0,attacker:0,defender:0,contested:0,escaped:0,damaged:0};
      row.trials++;
      row[owner(state).toLowerCase()]++;
      if(safe(state))row.escaped++;
      if(state.damage)row.damaged++;
      results.set(key,row);
    }
  }
  return Array.from(results.values(),r=>({...r,
    review:r.trials<30?'insufficient trials':r.attacker/r.trials>.65?'review attacker advantage':
      r.defender/r.trials>.65?'review defender advantage':'no threshold crossed'}));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const path=resolve(process.argv[2]||'pairs.json');
  const read=f=>JSON.parse(readFileSync(f,'utf8'));
  console.table(analyze(read(path),name=>read(resolve(dirname(path),name))));
}
