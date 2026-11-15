'use strict';
/* ---------- live view ---------- */
const Rec={on:false,t0:0,frames:[],dur:0,blob:null,audio:null,unsub:null};
function sessStats(fr){
  let vt=0,it=0,sum=0,rs=0,rn=0,rIn=0,streak=0,best=0,lastIn=-9;
  for(const f of fr){ if(!f.f)continue; vt+=f.dt; sum+=f.f*f.dt; const inz=zoneOf(f.f)==='target'; if(inz){it+=f.dt; if(f.t-lastIn>.25)streak=0; streak+=f.dt; lastIn=f.t; best=Math.max(best,streak);} if(f.res!=null){rs+=f.res;rn++} }
  return {vt,pct:vt?it/vt*100:0,avg:vt?sum/vt:0,best,res:rn?rs/rn:null};
}
function renderSessStats(){
  const s=sessStats(Rec.frames); $('#sessStats').innerHTML=[['In zone',vt0(s.pct)+'%'],['Avg pitch',s.avg?Math.round(s.avg)+' Hz':'–'],['Longest hold',s.best.toFixed(1)+'s'],['Avg resonance',s.res==null?'–':Math.round(s.res)]].map(([k,v])=>`<div class="stat" title="${esc(STAT_HELP[k]||'')}"><b>${v}</b><small>${k}</small></div>`).join('');
}
const vt0=v=>Math.round(v);
let liveActive=false;
function liveLoop(){
  if(!liveActive) return; requestAnimationFrame(liveLoop);
  const t=now(); drawScope($('#liveScope'),{frames:Mic.hist,t,past:8,nowFrac:.84});
  drawResMap($('#resMap'),Mic.hist);
  const last=Mic.hist[Mic.hist.length-1];
  if(Mic.on&&last){
    const v=t-last.t<.3&&last.f?last:null, z=v?zoneOf(v.f):'none';
    $('#rHz').textContent=v?Math.round(v.f):'–'; $('#rNote').textContent=v?noteName(v.f):''; const zc=$('#rZone'); zc.textContent=ZN[z]; zc.className='zonechip '+z;
    $('#rRes').textContent=v&&v.res!=null?Math.round(v.res):'–'; $('#gRes').style.width=(v&&v.res!=null?v.res:0)+'%'; $('#gResT').style.left=st.res+'%';
    const lv=clamp(Math.log10(Mic.vol*200+1)/Math.log10(200)*100,0,100); $('#gVol').style.width=lv+'%'; $('#rVol').textContent=Mic.vol>st.gate?'OK':'quiet';
    if(t-Mic.t0>2.5&&Mic.peak<0.0004){ const w=$('#micWarn'); w.textContent='The mic is open but hearing almost nothing. In your system sound settings, check that the right input device is selected, not muted, and its level moves when you talk. Then press Stop listening and Start listening again.'; w.hidden=false; } else if(Mic.peak>=0.0004&&$('#micWarn').textContent.startsWith('The mic is open')) $('#micWarn').hidden=true;
  }
  if(Rec.on){ Rec.dur=t-Rec.t0; $('#sessTime').textContent='Recording… '+Rec.dur.toFixed(1)+'s'; }
  drawSession($('#sessGraph'),Rec,Rec.audio&&!Rec.audio.paused?Rec.audio.currentTime:(Rec.seek??null));
}
function wireLive(){
  $('#btnBase').onclick=openBaseline; updateBaseWarn();
  $('#gResT').style.left=st.res+'%';
  $('#inBoost').value=st.boost; $('#boostV').textContent=st.boost+'x'; $('#inBoost').oninput=e=>{st.boost=+e.target.value; $('#boostV').textContent=st.boost+'x'; if(Mic.gain)Mic.gain.gain.value=st.boost; save()};
  $('#btnMic').onclick=async()=>{ if(Mic.on){ if(Rec.on)await stopRec(); Mic.stop(); liveWanted=false; } else { liveWanted=true; await Mic.start(); } };
  $('#btnRec').onclick=()=>Rec.on?stopRec():startRec();
  $('#btnPlay').onclick=()=>{ if(!Rec.audio)return; if(Rec.audio.paused){Rec.audio.play();$('#btnPlay').textContent='Pause'}else{Rec.audio.pause();$('#btnPlay').textContent='Play back'} };
  $('#sessGraph').onclick=e=>{ if(!Rec.frames.length||Rec.on)return; const r=e.currentTarget.getBoundingClientRect(),dur=Math.max(Rec.dur,10),t=clamp((e.clientX-r.left)/r.width*dur,0,Rec.dur); Rec.seek=t; if(Rec.audio)Rec.audio.currentTime=t; };
  renderSessStats();
}
let liveWanted=false;
function startRec(){
  if(Rec.audio){Rec.audio.pause();Rec.audio=null} Rec.blob=null; Rec.seek=null;
  $('#coachRec').innerHTML=''; $('#coachBox').innerHTML=''; Rec.on=true; Rec.t0=now(); Rec.frames=[]; Rec.dur=0; $('#btnRec').textContent='Stop'; $('#btnRec').classList.add('rec'); $('#btnPlay').disabled=true;
  Mic.startRec(); Rec.unsub=Mic.sub(fr=>{Rec.frames.push({t:fr.t-Rec.t0,dt:fr.dt,f:fr.f,res:fr.res})});
  Rec.stats=setInterval(renderSessStats,400);
}
async function stopRec(){
  Rec.on=false; if(Rec.unsub)Rec.unsub(); clearInterval(Rec.stats); $('#btnRec').textContent='Record'; $('#btnRec').classList.remove('rec'); if(!Mic.on)$('#btnRec').disabled=true;
  renderSessStats(); const b=await Mic.stopRec();
  if(b){ Rec.blob=b; Rec.audio=new Audio(URL.createObjectURL(b)); Rec.audio.onended=()=>{$('#btnPlay').textContent='Play back';Rec.seek=null}; $('#btnPlay').disabled=false; }
  const s=sessStats(Rec.frames); st.secs+=s.vt; save();
  if(b&&Rec.frames.length&&Rec.dur>=1){ await saveTake(b,Rec.frames,Rec.dur,s); $('#sessTime').textContent='Saved to My recordings below ('+Rec.dur.toFixed(1)+'s). Click the graph to jump around.'; }
  else $('#sessTime').textContent=Rec.frames.length?'Too short to save (under 1 second).':'Nothing was recorded.';
  if(Rec.dur>=1&&Rec.frames.length){ const c=coach(Rec.frames,Rec.dur,[st.low,st.high],st.res); $('#coachRec').innerHTML=coachHTML(c); Rec.coach=c; }
}


/* ---------- sentence generator + quick check ---------- */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const SAY={
 everyday:{n:'Everyday',gen:()=>pick([
  ()=>`Could I get ${pick(['a large tea','an iced coffee','the soup of the day','a slice of lemon cake','two tickets'])}, please?`,
  ()=>`I'm heading to ${pick(['the market','the library','my friend\'s place','the park','work'])} ${pick(['this afternoon','tomorrow morning','after lunch','later tonight'])}.`,
  ()=>`Thank you so much for ${pick(['waiting','your help','the lovely message','coming along','letting me know'])}.`,
  ()=>`Do you want to ${pick(['grab dinner','go for a walk','watch a movie','get some coffee'])} ${pick(['on Friday','this weekend','tomorrow','after work'])}?`,
  ()=>`${pick(['Hi','Hello','Good morning','Hey there'])}, it's so nice to see you. How was your ${pick(['day','week','weekend','trip'])}?`,
  ()=>`Excuse me, do you know where the ${pick(['bus stop','restroom','nearest pharmacy','front desk'])} is?`
 ])()},
 bright:{n:'Bright sounds',gen:()=>pick([
  ()=>`She sees ${pick(['three','seven','sixteen'])} ${pick(['green','sleepy','sweet','speedy'])} ${pick(['trees','geese','bees','peaches'])} by the sea.`,
  ()=>`We keep ${pick(['seeing','feeling','needing'])} ${pick(['sunny','breezy','speedy'])} ${pick(['weekends','evenings','mornings'])}.`,
  ()=>`Please speak with a ${pick(['bright','easy','gentle'])} smile, ${pick(['even','especially'])} when it's ${pick(['quiet','busy','early'])}.`,
  ()=>`Sweet ${pick(['cheese','peaches','cream','teas'])} and ${pick(['green beans','fresh bread','sliced pears'])} please.`
 ])()},
 questions:{n:'Questions',gen:()=>pick([
  ()=>`What are you ${pick(['reading','watching','cooking','working on'])} these days?`,
  ()=>`Would you like some ${pick(['water','tea','help','company'])}?`,
  ()=>`How long have you ${pick(['lived here','known them','been waiting','played that'])}?`,
  ()=>`Is there anything ${pick(['else you need','you\'d like to add','I can do','you want to ask'])}?`
 ])()},
 talk:{n:'Talk for 20 s',gen:()=>pick(['Tell me about your favorite meal and why you love it.','Describe a place that makes you feel calm.','What would your perfect Saturday look like?','Talk about something you\'re looking forward to.','Describe a person who makes you laugh.','What\'s a song you can\'t stop playing, and why?'])}
};
let sayMode='everyday', sayShown=false;
function newSentence(){ sayShown=true; $('#sayTxt').textContent=SAY[sayMode].gen(); $('#sayMsg').textContent=sayMode==='talk'?'Just talk naturally. We only track pitch and resonance.':'Say it in your normal speaking voice, then record or run a quick check.'; }
function wireSay(){
  $('#sayModes').innerHTML=Object.entries(SAY).map(([k,v])=>`<button class="pill ${k===sayMode?'on':''}" data-m="${k}">${v.n}</button>`).join('');
  $$('#sayModes button').forEach(b=>b.onclick=()=>{sayMode=b.dataset.m;$$('#sayModes button').forEach(x=>x.classList.toggle('on',x===b));newSentence()});
  $('#btnSay').onclick=newSentence; $('#btnQuick').onclick=quickCheck;
}
const QC={on:false,stop:false};
async function quickCheck(){
  if(QC.on){QC.stop=true;return}
  if(Rec.on){toast('Stop your recording first.');return}
  if(!Mic.on){ liveWanted=true; await Mic.start(); } if(!Mic.on)return;
  if(!sayShown) newSentence();
  QC.on=true; QC.stop=false; const btn=$('#btnQuick'); btn.textContent='Stop check'; $('#qBar').hidden=false; startRec();
  const t0=now(), D=10; while(now()-t0<D&&!QC.stop){ $('#qFill').style.width=((now()-t0)/D*100)+'%'; await new Promise(r=>setTimeout(r,100)); }
  await stopRec(); QC.on=false; btn.textContent='Quick check (10 s)'; $('#qBar').hidden=true;
  const s=sessStats(Rec.frames); $('#sayMsg').textContent=s.vt<0.8?'I barely heard anything. Try again a bit closer or louder.':`Quick check: ${Math.round(s.pct)}% in your zone, average ${Math.round(s.avg)} Hz${s.res!=null?', resonance '+Math.round(s.res):''}. Saved to My recordings.`;
  if(Rec.coach&&s.vt>=.8)$('#coachBox').innerHTML=coachHTML(Rec.coach);
}
