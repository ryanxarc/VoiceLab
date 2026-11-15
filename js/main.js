'use strict';
/* ---------- nav + boot ---------- */
const NAV=[['path','Path','map'],['live','Practice','pulse'],['sing','Sing','note'],['warm','Warm-ups','wind'],['body','Body','body'],['me','Profile','user']];
function show(v){
  $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v); $$('.nav').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  liveActive=v==='live'; if(liveActive){liveLoop();renderLibrary();updateBaseWarn();} if(v==='path')renderPath(); if(v==='me')renderMe(); if(v==='body')renderBody(); if(v==='sing')renderSing(); else if(typeof stopSing==='function')stopSing();
  if(v!=='live'&&!Rec.on&&Mic.on&&!LM.run){ /* keep mic only if user started it */ if(!liveWanted)Mic.stop(); }
  if(v!=='body'&&typeof stopMirror==='function')stopMirror();
  scrollTo(0,0); try{history.replaceState(null,'','#'+v)}catch(e){}
}
function boot(){
  $('#logoMark').innerHTML=icon('mic',20); $('#lmClose').innerHTML=icon('x'); $('#wuClose').innerHTML=icon('x');
  $('#nav').innerHTML=NAV.map(([v,n,i])=>`<button class="nav" data-v="${v}">${icon(i)}<span>${n}</span></button>`).join('');
  $$('.nav').forEach(b=>b.onclick=()=>show(b.dataset.v));
  $('#btnSound').onclick=()=>{st.sound=!st.sound;save();refreshTop()};
  $('#lmClose').onclick=closeLesson; $('#wuClose').onclick=()=>{closeWarmup()};
  $('#wuPrev').onclick=()=>{ if(WS.i>0)setStep(WS.i-1) }; $('#wuNext').onclick=()=>{ if(WS.i<WS.w.steps.length-1)setStep(WS.i+1); else finishWu() };
  $('#wuPause').onclick=()=>{ WS.paused=!WS.paused; $('#wuPause').textContent=WS.paused?'Resume':'Pause' };
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ if(!$('#pf').hidden)closeProfiles(); else if(!$('#lm').hidden)closeLesson(); else if(!$('#wu').hidden)closeWarmup(); } });
  refreshTop(); renderPath(); renderWarm(); wireLive(); wireSay(); startPings();
  $('#chProfile').onclick=openProfiles; $('#pfClose').innerHTML=icon('x'); $('#pfClose').onclick=closeProfiles;
  const h=location.hash.slice(1); show(['path','live','sing','warm','body','me'].includes(h)?h:'path');
}
Store.init().then(()=>{ boot(); if(!Store.ok)$('#srvWarn').hidden=false; wireLibrary(); renderLibrary(); });
