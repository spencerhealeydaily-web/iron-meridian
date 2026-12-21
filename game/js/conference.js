import {citation,morningAnswer} from './morning.js';
import {nationalColors} from './nationalColors.js';
import {thread,commandReply,leaderLine} from './dialogue.js';
export {commandReply} from './dialogue.js';
// No model response, transcript or speech event can execute a game order.
import {nm,atWar,op} from './sim.js';
import {office} from './voice.js';
import {agenda} from './correspondence.js';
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

async function response(G,i,history,baseline,provider,signal) {
  if(!['openai','gemini'].includes(provider))return baseline;
  const role=i==null?'the military commander of '+nm(G,G.S.player):office(G,i)+' speaking to '+nm(G,G.S.player);
  const context=i==null?military(G).map(x=>x.report):[agenda(G,i),op(G,i,G.S.player),atWar(G,i,G.S.player)?'war':'peace'];
  const prompt='In a fictional strategy game you represent '+role+'. Answer the last question conversationally in 1-3 sentences. Respect existing relations and campaign facts, recall previous turns, ask one concrete follow-up if helpful. No order can be executed and no treaty is agreed by speaking. Respond in JSON {"line":"..."}. Data follows.\n'+JSON.stringify({context,baseline,history:history.slice(-8)});
  try {
    const result=await fetch('/api/meeting',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,max_tokens:400,meeting:true})});
    const line=(await result.json()).json?.line;
    return typeof line==='string'&&line.trim()?line.slice(0,760):baseline;
  } catch {return baseline;}
}

export function conference(ui,{country=null,morning=null,defense='',proposal='',review=null,valid=()=>true}={}) {
  const G=ui.G, leader=country!=null, strict=!!defense;
  const title=morning?'Chief of staff':review?review.title:strict?'Secretary of Defense':leader?office(G,country):'Military commander';
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const provider=!morning && !strict && !review && window.__warWeb?.signedIn && window.__warWeb?.provider;
  const voiceOnly=strict||!!(review&&Recognition);
  const remote=['openai','gemini'].includes(provider);
  return new Promise(resolve=>{
    let stage=0,recognizer,busy=false,closed=false,request;
    const regular=!strict&&!review&&!proposal;
    const history=morning?morning.history:regular?thread(G,country):[];
    let auto=false,utterance;
    ui.modal(`<section class="conference">${leader?'':'<img class="callPortrait" alt="" src="assets/advisors/'+(strict||morning?'civil':'military')+'.webp">'}<div class="kick"></div><h2 class="ttl"></h2>
      ${morning?'<details class="morning-source"><summary></summary><p></p></details>':''}
      <div role="log"  aria-live="polite"></div><p class="note"></p>
      <div class="actions"><button data-m="mic">Speak</button><button data-m="listen">Hear reply</button>
        ${regular&&Recognition&&window.speechSynthesis?'<button data-m="auto" aria-pressed="false">Hands-free</button>':''}
        ${regular&&!morning?'<button data-m="clear">Clear call history</button>':''}
        ${regular&&leader?'<button data-m="quote" hidden>Review offer</button>':''}</div>
      ${voiceOnly?'':'<form><input maxlength="500" placeholder="Ask a question…" aria-label="Meeting message"><button>Send</button></form>'}
      <div class="actions"><button class="btn-blue" data-m="proceed" disabled>${review?'Sign decision':strict?'Confirm release':proposal?'Continue negotiations':'End meeting'}</button>
      <button data-m="leave">${morning?'Postpone':strict?'Stand down':'Leave'}</button></div></section>`,action=>{
        if(action==='leave')return ui.closeModal();
        if(action==='listen')return speak(history.filter(x=>x.role==='office').at(-1)?.line);
        if(action==='mic')return listen();
        if(action==='auto'){
          if(auto)return stop();
          auto=true;update();listen();return;
        }
        if(action==='clear'&&!busy){
          stop();history.length=0;log.replaceChildren();append('office',opening);update();return;
        }
        if(action==='quote'&&!busy){ui.closeModal();ui.openDiplo(country);return;}
        if(action==='proceed' && !busy && !recognizer && stage>=2) {
          const ok=ui.G===G && valid();
          if(!ok)ui.toast('Situation changed. Please review again.');
          finish(ok);ui.closeModal();
        }
      });
    const root=document.querySelector('.conference'),get=s=>root.querySelector(s),log=get('[role=log]');
    root.style.setProperty('--caller',nationalColors[G.W.codes[country??G.S.player]]||'#b8955a');
    if(morning){
      root.dataset.morningDay=morning.day;
      get('.morning-source summary').textContent=citation(morning.lead);
      get('.morning-source p').textContent=morning.lead.text;
      const input=get('input');
      input.placeholder='Ask about the evidence or a report number…';
      input.value=morning.draft;
      input.oninput=()=>{morning.draft=input.value;};
    }
    const mic=get('[data-m=mic]'),next=get('[data-m=proceed]'),status=get('.note');
    function finish(ok=false) {
      if(closed)return;closed=true;
      if(morning)morning.status=ok?'done':'postponed';
      request?.abort();recognizer?.abort();window.speechSynthesis?.cancel();
      ui.endConference=null;resolve(ok);
    }
    ui.endConference=()=>finish(false);
    function stop(){
      auto=false;utterance=null;
      const old=recognizer;recognizer=null;old?.abort();
      window.speechSynthesis?.cancel();status.textContent=hint;update();
    }
    function speak(line) {
      if(!line||!window.speechSynthesis||closed)return;
      const u=utterance=new SpeechSynthesisUtterance(line);
      speechSynthesis.cancel();
      u.onend=()=>{if(!closed&&auto&&utterance===u)listen();};
      u.onerror=()=>{if(!closed&&utterance===u)stop();};
      speechSynthesis.speak(u);
    }
    function append(role,line,replay=false) {
      const p=document.createElement('p');p.className=role;p.textContent=line;
      log.append(p);log.scrollTop=log.scrollHeight;if(!replay){
        history.push({role,line});
        if(!morning&&history.length>20)history.shift();
      }
    }
    function update(){
      mic.disabled=busy||!!recognizer||!Recognition||auto;
      get('[data-m=listen]').disabled=!!recognizer||busy||!window.speechSynthesis;
      const toggle=get('[data-m=auto]');
      if(toggle){
        toggle.textContent=auto?'Stop hands-free':'Hands-free';
        toggle.setAttribute('aria-pressed',String(auto));toggle.disabled=busy&&!auto;
      }
      while(!morning&&log.children.length>20)log.firstChild.remove();
      if(get('[data-m=clear]'))get('[data-m=clear]').disabled=busy;
      if(get('[data-m=quote]'))get('[data-m=quote]').hidden=!G.S.offers?.some(o=>o.from===country);
      next.disabled=busy||!!recognizer||stage<2;
      if(get('form'))get('form button').disabled=busy||!!recognizer;
    }
    const hint=Recognition?'Tap Speak for one turn. Your browser may process speech online.':'Speech recognition is unavailable. '+(strict?'Use a supported browser with microphone access. Release locked.':'Use the keyboard.');
    status.textContent=hint;get('h2').textContent=title;
    get('.kick').textContent=morning?'Morning meeting · Day '+(morning.day+1):review?(voiceOnly?'Cabinet review · Voice required':'Cabinet review · Written fallback'):strict?'Defense review · Voice required':remote?'Meeting · '+provider+' · Transcript sent for replies':'Meeting · Local campaign adviser';
    if(!review && !strict && !proposal)stage=2;
    const opening=review?review.opening:strict?defense+' I recommend restraint. What would you like to know about the risks or alternatives?':
      leader?(proposal?'Let’s discuss the '+proposal+' proposal. What are your terms? ':'')+agenda(G,country):
      'I’m here. '+military(G).sort((a,b)=>b.priority-a.priority)[0].report;
    if(history.length)for(const m of history)append(m.role,m.line,true);
    else append('office',opening);
    update();if(voiceOnly)speak(opening);else get('input')?.focus();
    async function send(text,spoken) {
      if(morning&&!valid()){ui.closeModal();return;}
      text=text.trim().slice(0,500);
      if(!text||closed||busy||ui.G!==G||voiceOnly&&!spoken)return;
      const handsFree=auto;
      append('player',text);busy=true;update();
      let line;
      if(morning){
        morning.draft='';
        line=morningAnswer(morning,text)||commandReply(G,text,history);
      }else if(review){
        const result=review.turn(stage,text);
        if(result.cancel){ui.closeModal();return;}
        stage=result.stage;line=result.line;
      }else if(strict) {
        const result=secretary(stage,text);
        stage=result.stage;line=result.line;
        if(result.cancel){ui.closeModal();ui.toast(line);return;}
      } else {
        const fallback=leader?leaderLine(G,country,history,proposal):commandReply(G,text,history);
        request=new AbortController();const timeout=setTimeout(()=>request.abort(),9000);
        status.textContent='Waiting for a reply…';
        line=leader&&G.S.offers?.some(o=>o.from===country&&o.text===fallback)?fallback:await response(G,country,history,fallback,provider,request.signal);
        clearTimeout(timeout);
        if(closed)return;
        if(text.split(/\s+/).length>=2 || (stage===1 && /^(yes|no|agreed)[.!]?$/i.test(text)))stage++;
        if(proposal&&stage<2 && !line.endsWith('?'))line+=' What commitment can you make?';
      }
      append('office',line);busy=false;
      status.textContent=proposal&&stage<2?'Discuss terms in two turns. '+hint:hint;
      update();if(auto||spoken&&!handsFree)speak(line);
    }
    function listen(){
      if(closed||!Recognition||busy||recognizer)return;
      utterance=null;
      window.speechSynthesis?.cancel();
      const r=recognizer=new Recognition();r.lang='en-US';r.interimResults=false;r.continuous=false;
      status.textContent='Listening…';update();
      r.onresult=e=>{
        if(closed||recognizer!==r||!e.results[0].isFinal)return;
        recognizer=null;send(e.results[0][0].transcript,true);
      };
      r.onerror=()=>{if(closed||recognizer!==r)return;auto=false;status.textContent='Speech unavailable. Check microphone access and try again.';};
      r.onend=()=>{if(recognizer===r){recognizer=null;auto=false;update();if(status.textContent==='Listening…')status.textContent=hint;}};
      try{r.start();}catch{r.onerror();r.onend();}
    }
    if(get('form'))get('form').onsubmit=e=>{
      e.preventDefault();if(busy||recognizer)return;
      const box=get('input');if(auto)stop();send(box.value,false);box.value='';box.focus();
    };
  });
}
