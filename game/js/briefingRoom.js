import {agendaState,morning,respond,ask,pledge} from './presidency.js';
import {sfx} from './sound.js';
import {esc} from './ui.js';

const pending=m=>['waiting','later','open'].includes(m.status);
const label=(S,m)=>pending(m)?(m.status==='later'?'Postponed · ':'')+Math.max(0,m.due-S.t)+' h left':m.status==='missed'?'Missed · '+(m.due+24-S.t)+' h to call back':m.status;
export function inbox(G){
  const {S}=G,book=agendaState(S);
  if(!book.promise)morning(G);
  const c=book.promise;
  const commitment=c?'<p><b>Promise to '+esc(c.name)+'</b> · '+esc(c.goal.split(' in ')[0])+' · '+(c.due-S.t)+' h left · Now '+Math.round(S.nations[S.player].gov.blocs[c.bloc])+'%</p>':'';
  const row=m=>'<button data-act="meeting" data-id="'+m.id+'"><span>'+esc(m.title)+'</span><small>Day '+(Math.floor(m.at/24)+1)+' · '+label(S,m)+'</small></button>';
  const old=book.items.filter(m=>!pending(m)&&m.status!=='missed');
  return '<section class="sec exInbox"><h3>President’s agenda</h3>'+commitment+book.items.filter(m=>pending(m)||m.status==='missed').map(row).join('')+
    (old.length?'<details><summary>Meeting records · '+old.length+'</summary>'+old.map(row).join('')+'</details>':'')+'</section>';
}
export function meeting(ui,m){
  if(!m||document.querySelector('#executiveMeeting'))return;
  const G=ui.G,{S}=G;
  const dialog=document.createElement('dialog');
  dialog.id='executiveMeeting';
  dialog.setAttribute('aria-labelledby','meetingTitle');
  const prior=document.activeElement;
  document.body.append(dialog);
  const button=(id,title)=>'<button type="button" data-response="'+id+'">'+title+'</button>';
  let voice,recognizer;
  function stop(){
    if(voice){window.speechSynthesis?.cancel();voice=null;}
    if(recognizer){recognizer.onresult=null;recognizer.abort();recognizer=null;}
  }
  function exit(){
    stop();dialog.close();dialog.remove();
    if(prior?.isConnected)prior.focus({preventScroll:true});
    if(ui.tab==='brief'||ui.tab==='communications'){ui._dh=null;ui.renderDrawer();}
  }
  function render(){
    const lead=m.kind==='leader',live=pending(m),callback=m.status==='missed';
    const allow=!lead||['answered','returned'].includes(m.status);
    dialog.innerHTML='<header><small>EXECUTIVE OFFICE &nbsp; / &nbsp; DAY '+(1+Math.floor(m.at/24))+'</small>'+button('close','Close ×')+'</header>'+
      '<h2 id="meetingTitle">'+esc(m.title)+'</h2><div class="exMeta">'+esc(m.speaker)+' · <span data-time>'+label(S,m)+'</span></div>'+
      '<div class="exRecord" role="log" aria-live="polite"><article><b>'+esc(m.source)+'</b><p>'+esc(m.report)+'</p>'+
      (lead?'<small>'+esc(m.risk)+'</small>':'<p>'+esc(m.advice)+'</p>')+'</article>'+
      (m.prior?'<article>'+esc(m.prior)+'</article>':'')+
      (m.debate||[]).map((c,i)=>'<article><b>'+esc(c.name)+' · '+esc(c.role)+'</b><p>'+esc(c.out)+' · Loyalty '+Math.round(c.trust)+'% · '+esc(c.ambition)+'.</p><p>'+esc(c.goal)+' · Starting at '+c.score+'%</p>'+
        (live&&m.chosen==null&&!S.presidency.promise?button('pledge'+i,'Promise · '+c.role):'')+'</article>').join('')+
      (live&&m.debate?.length&&m.chosen==null?'<article>Choose one priority or make no promise. Meeting the target adds 5 loyalty. Missing it costs 8.</article>':'')+
      m.lines.map(([who,line])=>'<article><b>'+esc(who)+'</b><p>'+esc(line)+'</p></article>').join('')+'</div>'+
      (allow?'<div class="exTools">'+['Source?','Risks?','What next?'].map(q=>button('ask',q)).join('')+
        (window.speechSynthesis?button('listen','Listen'):'')+'</div>'+
        '<form><input maxlength="180" aria-label="Ask a follow-up" placeholder="Ask about this report…">'+
        (window.SpeechRecognition||window.webkitSpeechRecognition?button('mic','Speak'):'')+'<button>Ask</button></form>':'')+
      '<footer>'+(live?button('later','Later'):'')+(lead&&live?button('decline','Decline'):'')+
      (lead&&(live||callback)?button('answer',callback?'Return call':'Answer'):live?button('finish','Acknowledge'):button('close','Done'))+'</footer>';
    const log=dialog.querySelector('.exRecord');log.scrollTop=log.scrollHeight;
    const form=dialog.querySelector('form');
    if(form)form.onsubmit=e=>{e.preventDefault();ask(G,m,form.querySelector('input').value);render();dialog.querySelector('input').focus();};
  }
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{e.preventDefault();exit();};
  dialog.onclick=e=>{
    e.stopPropagation();
    const btn=e.target.closest('[data-response]');if(!btn)return;
    const a=btn.dataset.response;
    if(a==='close')return exit();
    stop();
    if(a==='listen'){
      voice=new SpeechSynthesisUtterance(m.lines.at(-1)?.[1]||m.report+' '+m.advice);
      window.speechSynthesis.speak(voice);return;
    }
    if(a==='mic'){
      const input=dialog.querySelector('input');
      try{
        const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
        recognizer=new Speech();recognizer.lang='en-US';
        recognizer.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};
        recognizer.onerror=()=>{input.placeholder='Voice unavailable · type here';};
        recognizer.start();input.placeholder='Listening…';
      }catch{input.placeholder='Voice unavailable · type here';}
      return;
    }
    if(a.startsWith('pledge')){
      if(!pledge(G,m,+a.slice(6)))ui.toast('Cabinet membership or timing changed.',true);
    }else if(a==='ask')ask(G,m,btn.textContent);
    else if(respond(G,m,a)&&['later','finish','decline'].includes(a))return exit();
    render();
  };
  const first=m.status==='waiting'||m.status==='later';
  if(first&&m.kind!=='leader')m.status='open';
  render();dialog.showModal();
  let status=m.status;
  dialog.sync=()=>{
    if(ui.G!==G||G.S!==S||S.over)return exit();
    if(status!==m.status){status=m.status;render();}
    dialog.querySelector('[data-time]').textContent=label(S,m);
  };
}
export function incoming(ui){
  const dialog=document.querySelector('#executiveMeeting');
  if(dialog){dialog.sync();return true;}
  const {S}=ui.G;
  const chip=document.querySelector('#incomingCall');
  const next=S.presidency?.items.find(m=>m.emergency&&m.status==='waiting')||
    S.presidency?.items.find(m=>m.status==='waiting'||m.status==='later'&&S.t>=m.remind);
  if(!next||S.over||document.querySelector('#home:not(.hidden),#loading:not(.hidden),#modal:not(.hidden),#audience')){
    chip?.remove();return false;
  }
  if(next.emergency&&!next.alerted&&S.t-next.at<=1){
    next.alerted=true;chip?.remove();sfx('phone');meeting(ui,next);return true;
  }
  if(ui.tab==='brief'||next.kind==='morning'&&!ui.residence?.active){chip?.remove();return false;}
  const el=chip||document.createElement('button');
  el.id='incomingCall';el.textContent=next.title+' · '+label(S,next);
  el.onclick=()=>{el.remove();meeting(ui,next);};
  if(!chip)document.body.append(el);
  if(!next.alerted){next.alerted=true;if(next.kind!=='morning')sfx('phone');}
  return false;
}
