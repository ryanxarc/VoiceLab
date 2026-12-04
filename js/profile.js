'use strict';
/* ---------- profile ---------- */
const LEVELS=['Warm-up Rookie','Pitch Explorer','Zone Finder','Steady Voice','Resonance Rising','Voice Architect','Radiant','Legend'];
function badges(){
  const done=ALL.filter(l=>isDone(l.id)).length, three=ALL.some(l=>st.prog[l.id]?.stars===3);
  const unit=n=>UNITS[n].lessons.every(l=>isDone(l.id));
  return [['first-note','First note','Finish any lesson',done>0],['triple-star','Triple star','Get 3 stars on a lesson',three],['streak-3','Three-day streak','Practice 3 days in a row',st.best>=3],['streak-7','One week','7-day streak',st.best>=7],['unit-2','Zone finder','Finish Unit 2',unit(1)],['unit-3','Steady voice','Finish Unit 3',unit(2)],['unit-4','Bright side','Finish Unit 4',unit(3)],['unit-5','Real talk','Finish Unit 5',unit(4)],['xp-500','500 XP','Earn 500 XP',st.xp>=500]];
}
function checkAwards(){
  for(const [id,name,desc,ok] of badges()){ if(ok&&!st.awards[id]){ st.awards[id]=new Date().toISOString(); Store.call('POST','/api/awards',{id,name,description:desc,earned_at:st.awards[id]}); toast('Award unlocked: '+name); sfx.win(); } }
}
function renderMe(){
  const lvl=Math.floor(st.xp/100), nm=LEVELS[Math.min(lvl,LEVELS.length-1)], done=ALL.filter(l=>isDone(l.id)).length;
  const presets=[['Feminine',165,255],['Soft feminine',150,220],['Androgynous',135,185],['Masculine',85,145]];
  $('#v-me').innerHTML=`<header><h1>${esc(st.profile?st.profile.name:'Profile')}</h1><p class="sub">Level ${lvl+1} · ${nm}</p></header>${aboutHTML()}
  <div class="me-grid">${[['Total XP',st.xp],['Streak',streakNow()+(streakNow()===1?' day':' days')],['Best streak',st.best+(st.best===1?' day':' days')],['Lessons',done+'/'+ALL.length],['Voice time',Math.round(st.secs/60)+' min']].map(([k,v])=>`<div class="read"><small>${k}</small><div class="big" style="font-size:1.8rem">${v}</div></div>`).join('')}</div>
  <h2 style="margin-bottom:12px">Badges</h2><div class="badges">${badges().map(([id,n,d,ok])=>{const got=st.awards[id];return `<div class="badge ${ok||got?'':'off'}">${icon(ok||got?'trophy':'lock')}<b>${n}</b><small>${got?'Earned '+new Date(got).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):d}</small></div>`}).join('')}</div>
  <h2 style="margin-bottom:12px">Theme</h2><div class="seg" id="themes" style="margin-bottom:26px">${st.themes.map(t=>`<button class="pill ${t.id===st.theme?'on':''}" data-t="${t.id}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${t.vars.blue};margin-right:6px;vertical-align:-1px"></span>${t.name}</button>`).join('')}</div>
  <h2 style="margin-bottom:12px">Settings</h2><div class="panel form">
   <div class="row"><label>Target zone</label><div class="seg" id="presets">${presets.map(([n,a,b])=>`<button class="pill ${st.low===a&&st.high===b?'on':''}" data-a="${a}" data-b="${b}">${n}</button>`).join('')}</div></div>
   <div class="row"><label for="inLow">Zone low (Hz)</label><input type="number" id="inLow" min="80" max="400" value="${st.low}"><label for="inHigh" style="min-width:auto">to</label><input type="number" id="inHigh" min="100" max="500" value="${st.high}"></div>
   <p class="mini" style="margin:-6px 0 0">These are starting points. Pick the range that fits your goals and your voice. Many people aim somewhere around 165 to 255 Hz for a feminine sound, but pitch is only part of the picture. Resonance, intonation and ease matter too.</p>
   <div class="row"><label for="inRes">Resonance goal</label><input type="range" id="inRes" min="20" max="90" value="${st.res}"><b id="inResV">${st.res}</b></div>
   <p class="mini" style="margin:-6px 0 0">${st.baseline?'0 is your everyday voice and 100 is your goal voice (from your baseline).':'Set your baseline above so this scale is based on your own voice.'}</p>
   <div class="row"><label for="inGate">Mic sensitivity</label><input type="range" id="inGate" min="1" max="60" value="${Math.round(st.gate*1000)}"><span class="mini" style="margin:0">Lower picks up quieter sounds.</span></div>
   <div class="row"><label for="inGoal">Daily XP goal</label><input type="number" id="inGoal" min="10" max="500" step="10" value="${st.goal}"></div>
   <div class="row"><label>Unlock all lessons</label><button class="switch ${st.unlockAll?'on':''}" id="swUnlock" role="switch" aria-checked="${st.unlockAll}" aria-label="Unlock all lessons"></button></div>
   <div class="row"><button class="btn ghost sm" id="btnReset">Reset all progress</button></div>
  </div>
  <p class="mini" style="margin-top:14px">${Store.ok?'Everything is saved on this computer in <b>'+Store.dir+'</b> (recordings) and data/voicelab.db (progress, awards, settings). Nothing is uploaded anywhere. <a href="/docs/guide.html" target="_blank" rel="noopener">Open the user guide</a>.':'Not connected to the Voicelab server, so nothing is being saved.'}</p>${supportHTML()}`;
  $$('#presets .pill').forEach(b=>b.onclick=()=>{st.low=+b.dataset.a;st.high=+b.dataset.b;save();renderMe();toast('Zone set to '+st.low+'–'+st.high+' Hz')});
  const zone=()=>{const a=+$('#inLow').value,b=+$('#inHigh').value; if(a>=80&&b>a+15&&b<=520){st.low=a;st.high=b;save();$$('#presets .pill').forEach(p=>p.classList.toggle('on',+p.dataset.a===a&&+p.dataset.b===b))}};
  $('#inLow').onchange=zone; $('#inHigh').onchange=zone;
  $('#inRes').oninput=e=>{st.res=+e.target.value;$('#inResV').textContent=st.res;save()};
  $('#inGate').oninput=e=>{st.gate=+e.target.value/1000;save()};
  $('#inGoal').onchange=e=>{st.goal=clamp(+e.target.value||50,10,500);save();refreshTop()};
  $('#swUnlock').onclick=()=>{st.unlockAll=!st.unlockAll;save();renderMe()};
    wireAbout();
  $('#btnReset').onclick=async()=>{ if(confirm('Reset all XP, streaks, awards and lesson progress? Your recordings are kept.')){ await Store.call('POST','/api/reset',{what:'progress'}); st.xp=0; st.xpDay={}; st.prog={}; st.awards={}; computeStreaks(); refreshTop(); renderPath(); renderMe(); } };
  $$('#themes .pill').forEach(b=>b.onclick=()=>{ st.theme=b.dataset.t; applyTheme(); save(); renderMe(); });
}

/* ---------- confetti ---------- */
function confetti(){
  const c=$('#confetti'),g=c.getContext('2d'); c.width=innerWidth;c.height=innerHeight; const cols=['#5bcefa','#f5a9b8','#ffffff','#ffd166'];
  const P=Array.from({length:110},()=>({x:innerWidth/2,y:innerHeight*.55,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,s:Math.random()*8+4,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.random()*4|0]}));
  let f=0; (function a(){ g.clearRect(0,0,c.width,c.height); P.forEach(p=>{p.vy+=.45;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.6);g.restore()}); if(++f<110)requestAnimationFrame(a); else g.clearRect(0,0,c.width,c.height); })();
}

