// The transcript is scoped to a single meeting. Model output is speech only.
// No model response, transcript or speech event can execute a game order.
import {nm,atWar,op} from './sim.js';
import {office,reply,reasonsAgainst} from './voice.js';
import {agenda,answerQuestion} from './correspondence.js';
import {military} from './audience.js';

export function secretary(stage,text) {
  const s=text.toLowerCase().replace(/[^a-z ]/g,' ').trim().replace(/ +/g,' ');
  if(/\b(cancel|stop|abort|stand down|withdraw|no|never|not|don t|hold fire)\b/.test(s))
    return {stage:0,line:'Standing down. The order is cancelled.',cancel:true};
  if(stage===0) {
    if(!/\b(risks?|consequences|casualties|retaliation|alternatives?|diplomacy|options|happen|cost)\b/.test(s))
      return {stage:0,line:'Before we proceed, ask me about the risks or alternatives.'};
    return {stage:1,line:'Civilians could die, trade partners could walk away, and retaliation could escalate the war. I recommend standing down and calling the other government. Say “stand down” or “I understand the risks” to review your decision.'};
  }
  if(!/^(i understand the risks|i acknowledge the risks)$/.test(s))
    return {stage:1,line:'I need a clear response. Say “stand down” or “I understand the risks”.'};
  return {stage:2,line:'Review complete. No order has been issued. The final decision is yours.'};
}

export function commandReply(G,text,turn) {
  const reports=military(G);
  const n=G.S.nations[G.S.player],flow=G.S.flow?.[G.S.player];
  const kind=/fuel|oil/i.test(text)?'oil':/ammo|munitions/i.test(text)?'ammo':/steel/i.test(text)?'steel':null;
  if(kind) {
    const daily=flow?.[kind],value=Math.floor(n[kind]);
    const outlook=daily==null?'The first daily report is still pending.':
      daily<0?'At current usage, that gives us about '+Math.floor(value/-daily)+' days. I would review imports before moving more troops.':
      'Stocks are steady or growing. We are gaining '+daily.toFixed(1)+' per day.';
    return 'We have '+value+' '+(kind==='ammo'?'munitions':kind)+' in reserve. '+outlook;
  }
  if(/how.*(attack|move)|give.*order|send.*troop/i.test(text))
    return 'Select a land army, then tap the province. Check the arrival estimate and choose Move or Attack. If the route starts a war you will see a separate decision.';
  const topic=/oil|ammo|fuel|munitions|stock/i.test(text)?'stockpiles':
    /enemy|who|war|allies/i.test(text)?'fighting':/ready|readiness|suppl|strength/i.test(text)?'ready':null;
  const item=reports.find(x=>topic&&x.question.includes(topic))||reports[turn%reports.length];
  return item.report+' '+item.stats.map(([key,value])=>key+' '+value).join(' · ')+'.';
}

function leaderLine(G,i,history,proposal) {
  const turns=history.filter(x=>x.role==='player').map(x=>x.line);
  const text=turns.at(-1),prior=turns.at(-2)||'';
  const topic=proposal||(/alli|defen/i.test(text+prior)?'alliance':atWar(G,i,G.S.player)?'peace':'trade');
  if(/why|obstacle|problem|concern|what would it take/i.test(text)) {
    const reason=reasonsAgainst(G,i,topic)[0];
    return 'My concern is that '+reason+'. What assurance could you offer our cabinet?';
  }
  if(prior && /^(what about|how about|instead|make it)/i.test(text)) {
    const commodity=prior.match(/oil|steel/i)?.[0];
    if(commodity && !/oil|steel/i.test(text)) {
      const follow=answerQuestion(G,i,text+' '+commodity);
      if(follow)return follow;
    }
  }
  if(proposal && turns.length===1) {
    if(topic==='peace')return 'Our war exhaustion is '+Math.round(G.S.nations[i].ww||0)+'%. Would you accept the current borders or are you proposing a withdrawal?';
    return 'We have to explain this pact to our cabinet. Our current opinion of your government is '+Math.round(op(G,i,G.S.player))+'. Would you commit to mutual defense if we were attacked?';
  }
  if(proposal && /agree|mutual|yes|commit|withdraw|border/i.test(text))
    return 'I understand your position. Send the proposed '+proposal+' terms to our cabinet for a formal decision.';
  return answerQuestion(G,i,text)||reply(G,i,null,text,false);
}

async function response(G,i,history,baseline,provider,signal) {
  if(!['openai','gemini'].includes(provider))return baseline;
  const role=i==null?'the military commander':office(G,i);
  const context=i==null?military(G).map(x=>x.report):[agenda(G,i),op(G,i,G.S.player),atWar(G,i,G.S.player)?'war':'peace'];
  const prompt='In a fictional strategy game you represent '+role+'. Answer the last question conversationally in 1-3 sentences. Respect existing relations and campaign facts, recall previous turns, ask one concrete follow-up if helpful. No order can be executed and no treaty is agreed by speaking. Respond in JSON {"line":"..."}. Data follows.\n'+JSON.stringify({context,baseline,history:history.slice(-8)});
  try {
    const result=await fetch('/api/meeting',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,max_tokens:400,meeting:true})});
    const line=(await result.json()).json?.line;
    return typeof line==='string'&&line.trim()?line.slice(0,760):baseline;
  } catch {return baseline;}
}

export function conference(ui,{country=null,defense='',proposal='',review=null,valid=()=>true}={}) {
  const G=ui.G, leader=country!=null, strict=!!defense;
  const title=review?review.title:strict?'Secretary of Defense':leader?office(G,country):'Military commander';
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const provider=!strict && !review && window.__warWeb?.signedIn && window.__warWeb?.provider;
  const voiceOnly=strict||!!(review&&Recognition);
  const remote=['openai','gemini'].includes(provider);
  return new Promise(resolve=>{
    let stage=0,recognizer,busy=false,closed=false,request;
    const history=[];
    ui.modal(`<section class="conference">${leader?'':'<img class="callPortrait" alt="" src="assets/advisors/'+(strict?'civil':'military')+'.webp">'}<div class="kick"></div><h2 class="ttl"></h2>
      <div role="log" aria-live="polite"></div><p class="note"></p>
      <div class="actions"><button data-m="mic">Speak</button><button data-m="listen">Hear reply</button></div>
      ${voiceOnly?'':'<form><input maxlength="500" placeholder="Ask a question…" aria-label="Meeting message"><button>Send</button></form>'}
      <div class="actions"><button class="btn-blue" data-m="proceed" disabled>${review?'Sign decision':strict?'Confirm release':proposal?'Continue negotiations':'End meeting'}</button>
      <button data-m="leave">${strict?'Stand down':'Leave'}</button></div></section>`,action=>{
        if(action==='leave')return ui.closeModal();
        if(action==='listen')return speak(history.filter(x=>x.role==='office').at(-1)?.line);
        if(action==='mic')return listen();
        if(action==='proceed' && !busy && !recognizer && stage>=2) {
          const ok=ui.G===G && valid();
          if(!ok)ui.toast('Situation changed. Please review again.');
          finish(ok);ui.closeModal();
        }
      });
    const root=document.querySelector('.conference'),get=s=>root.querySelector(s),log=get('[role=log]');
    const mic=get('[data-m=mic]'),next=get('[data-m=proceed]'),status=get('.note');
    function finish(ok=false) {
      if(closed)return;closed=true;
      request?.abort();recognizer?.abort();window.speechSynthesis?.cancel();
      ui.endConference=null;resolve(ok);
    }
    ui.endConference=()=>finish(false);
    function speak(line) {
      if(!line||!window.speechSynthesis||closed)return;
      speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(line));
    }
    function append(role,line) {
      const p=document.createElement('p');p.className=role;p.textContent=line;
      log.append(p);log.scrollTop=log.scrollHeight;history.push({role,line});
    }
    function update(){
      mic.disabled=busy||!!recognizer||!Recognition;
      next.disabled=busy||!!recognizer||stage<2;
      if(get('form'))get('form button').disabled=busy||!!recognizer;
    }
    const hint=Recognition?'Tap Speak for one turn. Your browser may process speech online.':'Speech recognition is unavailable. '+(strict?'Use a supported browser with microphone access. Release locked.':'Use the keyboard.');
    status.textContent=hint;get('h2').textContent=title;
    get('.kick').textContent=review?(voiceOnly?'Cabinet review · Voice required':'Cabinet review · Written fallback'):strict?'Defense review · Voice required':remote?'Meeting · '+provider+' · Transcript sent for replies':'Meeting · Local campaign adviser';
    if(!review && !strict && !proposal)stage=2;
    const opening=review?review.opening:strict?defense+' I recommend restraint. What would you like to know about the risks or alternatives?':
      leader?(proposal?'Let’s discuss the '+proposal+' proposal. What are your terms? ':'')+agenda(G,country):
      'What should we review first? I can brief you on readiness, supplies, active wars or how to issue orders.';
    append('office',opening);update();if(voiceOnly)speak(opening);
    async function send(text,spoken) {
      text=text.trim().slice(0,500);
      if(!text||closed||busy||ui.G!==G||voiceOnly&&!spoken)return;
      append('player',text);busy=true;update();
      let line;
      if(review){
        const result=review.turn(stage,text);
        if(result.cancel){ui.closeModal();return;}
        stage=result.stage;line=result.line;
      }else if(strict) {
        const result=secretary(stage,text);
        stage=result.stage;line=result.line;
        if(result.cancel){ui.closeModal();ui.toast(line);return;}
      } else {
        const previous=history.slice(0,-1).reverse().find(x=>x.role==='player')?.line||'';
        const query=/^(and |why|what about|how long|how much|tell me more)/i.test(text) && !/oil|steel|fuel|munitions|ammo/i.test(text)?previous+' '+text:text;
        const fallback=leader?leaderLine(G,country,history,proposal):commandReply(G,query,Math.max(0,history.filter(x=>x.role==='player').length-1));
        request=new AbortController();const timeout=setTimeout(()=>request.abort(),9000);
        status.textContent='Waiting for a reply…';
        line=await response(G,country,history,fallback,provider,request.signal);
        clearTimeout(timeout);
        if(closed)return;
        if(text.split(/\s+/).length>=2 || (stage===1 && /^(yes|no|agreed)[.!]?$/i.test(text)))stage++;
        if(proposal&&stage<2 && !line.endsWith('?'))line+=' What commitment can you make?';
      }
      append('office',line);busy=false;
      status.textContent=proposal&&stage<2?'Discuss terms in two turns. '+hint:hint;
      update();if(spoken)speak(line);
    }
    function listen(){
      if(!Recognition||busy||recognizer)return;
      window.speechSynthesis?.cancel();
      const r=recognizer=new Recognition();r.lang='en-US';r.interimResults=false;r.continuous=false;
      status.textContent='Listening…';update();
      r.onresult=e=>{
        if(closed||recognizer!==r||!e.results[0].isFinal)return;
        recognizer=null;send(e.results[0][0].transcript,true);
      };
      r.onerror=()=>{status.textContent='Speech unavailable. Check microphone access and try again.';};
      r.onend=()=>{if(recognizer===r){recognizer=null;update();if(status.textContent==='Listening…')status.textContent=hint;}};
      try{r.start();}catch{r.onerror();r.onend();}
    }
    if(get('form'))get('form').onsubmit=e=>{
      e.preventDefault();if(busy||recognizer)return;
      const box=get('input');send(box.value,false);box.value='';
    };
  });
}
