'use strict';
/* ---------- lessons data ---------- */
const UNITS=[
 {id:'u1',title:'Wake up your voice',sub:'Gentle starts, zero pressure',c:'#5bcefa',cd:'#2f9fcc',lessons:[
  {id:'w-breath',type:'warmup',wu:'breath',title:'Belly breathing',xp:10},
  {id:'w-trill',type:'warmup',wu:'trill',title:'Lip trills',xp:10},
  {id:'h-any',type:'hold',title:'Find your hum',desc:'Hum any comfortable note for 3 seconds.',params:{sec:3,band:'any'},xp:10},
  {id:'w-straw',type:'warmup',wu:'straw',title:'Straw hums',xp:10}]},
 {id:'u2',title:'Find your zone',sub:'Land in the pink and stay there',c:'#f5a9b8',cd:'#d4788c',lessons:[
  {id:'h-3',type:'hold',title:'Touch the zone',desc:'Hum or say "aaah" in the pink zone for 3 seconds.',params:{sec:3},xp:15},
  {id:'m-1',type:'match',title:'Match the note',desc:'Hear a note, sing it back.',params:{fracs:[.25,.6,.9]},xp:15},
  {id:'g-up',type:'glide',title:'Siren up',desc:'Follow the ribbon upward.',params:{shape:'up',dur:8},xp:15},
  {id:'h-6',type:'hold',title:'Hold steady',desc:'Stay in the zone for 6 seconds.',params:{sec:6},xp:15},
  {id:'g-wave',type:'glide',title:'Gentle waves',desc:'Float up and down inside the zone.',params:{shape:'wave',dur:10},xp:20}]},
 {id:'u3',title:'Stay there',sub:'From held notes to real words',c:'#b9a7ff',cd:'#8b78d6',lessons:[
  {id:'h-10',type:'hold',title:'Ten second hold',desc:'Keep a steady "aaah" in the zone for 10 seconds.',params:{sec:10},xp:20},
  {id:'r-easy',type:'read',title:'Easy phrases',desc:'Read short phrases in your zone.',params:{lines:['Hello, it\'s so nice to meet you.','How was your day today?','I would love a cup of tea, please.','Thank you so much for waiting.']},xp:20},
  {id:'m-2',type:'match',title:'Match five notes',desc:'More notes, tighter targets.',params:{fracs:[.15,.7,.4,.95,.55]},xp:20},
  {id:'g-down',type:'glide',title:'Siren down',desc:'Slide down and stop at the bottom of your zone.',params:{shape:'down',dur:8},xp:20},
  {id:'t-count',type:'read',title:'Count to twenty',desc:'Count out loud, one number at a time.',params:{lines:['One, two, three, four, five.','Six, seven, eight, nine, ten.','Eleven, twelve, thirteen, fourteen, fifteen.','Sixteen, seventeen, eighteen, nineteen, twenty.']},xp:20}]},
 {id:'u4',title:'Brighter resonance',sub:'Lighter, more forward sound',c:'#ffd166',cd:'#d9a93f',lessons:[
  {id:'w-hum',type:'warmup',wu:'hum',title:'Forward buzz',xp:10},
  {id:'w-tongue',type:'warmup',wu:'tongue',title:'Bright vowels',xp:10},
  {id:'h-res5',type:'hold',title:'Bright hold',desc:'Hold a bright "eee" in the zone with resonance up.',params:{sec:5,res:true},xp:25},
  {id:'h-res10',type:'hold',title:'Bright and steady',desc:'Ten seconds of bright "eee".',params:{sec:10,res:true},xp:30},
  {id:'r-res',type:'read',title:'Bright phrases',desc:'Read with a lifted, forward sound.',params:{res:true,lines:['See the sunny seaside breeze.','We keep seeing three green trees.','Please speak with a bright, easy smile.']},xp:30}]},
 {id:'u5',title:'Real talk',sub:'Take it into everyday speech',c:'#7be0a6',cd:'#4fb97f',lessons:[
  {id:'r-rain',type:'read',title:'The Rainbow Passage',desc:'A classic voice-practice text.',params:{lines:['When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow.','The rainbow is a division of white light into many beautiful colors.','These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon.']},xp:35},
  {id:'t-talk',type:'read',title:'Talk about your day',desc:'Free speaking, 25 seconds.',params:{lines:[{text:'Tell me about your favorite food, and why you love it.',sec:25}]},xp:35},
  {id:'t-talk2',type:'read',title:'Tell a story',desc:'Free speaking, 30 seconds, with resonance.',params:{res:true,lines:[{text:'Describe a place that makes you happy.',sec:30}]},xp:40},
  {id:'h-boss',type:'hold',title:'Final boss',desc:'Fifteen seconds, in zone, bright. You got this.',params:{sec:15,res:true},xp:50,boss:true}]}
];
const ALL=UNITS.flatMap(u=>u.lessons.map(l=>({...l,unit:u})));
const ICO={warmup:'wind',hold:'target',match:'note',glide:'wave',read:'lines'};
const isDone=id=>(st.prog[id]?.stars||0)>=1;
function unlocked(i){ return st.unlockAll||i===0||isDone(ALL[i-1].id); }

const WP=[0,38,60,38,0,-38,-60,-38];
function renderPath(){
  let idx=0, cur=ALL.findIndex((l,i)=>unlocked(i)&&!isDone(l.id)); if(cur<0)cur=-1;
  const done=ALL.filter(l=>isDone(l.id)).length;
  let h=`<header><h1>Your path</h1><p class="sub">${done} of ${ALL.length} lessons done. Your zone is <b>${st.low}–${st.high} Hz</b>. Change it in Profile.</p></header>`;
  UNITS.forEach((u,ui)=>{
    const ud=u.lessons.filter(l=>isDone(l.id)).length;
    h+=`<div class="unit"><div class="unit-head" style="background:${u.c};box-shadow:0 5px 0 ${u.cd}"><div><p style="font-size:.8rem;letter-spacing:.1em;text-transform:uppercase">Unit ${ui+1}</p><h2>${u.title}</h2><p>${u.sub}</p></div><span class="count">${ud}/${u.lessons.length}</span></div><div class="trail">`;
    u.lessons.forEach((l,li)=>{
      const i=idx++, open=unlocked(i), pr=st.prog[l.id]; const dx=WP[(i)%WP.length];
      const ic=l.boss?'crown':ICO[l.type];
      const stars=pr?`<span class="stars">${[1,2,3].map(n=>icon('star').replace('class="i"',`class="i ${n<=pr.stars?'on':''}"`)).join('')}</span>`:'';
      h+=`<button class="node ${open?'':'locked'} ${pr?'done':''} ${dx>0?'flip':''}" style="--c:${u.c};--cd:${u.cd};--dx:${dx}px" data-i="${i}" aria-label="${l.title}${open?'':' (locked)'}">${i===cur?'<span class="start">START</span>':''}${icon(open?ic:'lock')}${stars}<span class="lbl">${l.title}</span></button>`;
    });
    h+='</div></div>';
  });
  $('#v-path').innerHTML=h;
  $$('#v-path .node').forEach(b=>b.onclick=()=>{ const i=+b.dataset.i; if(!unlocked(i)){toast('Finish the lesson before this one to unlock it.');return} openLesson(ALL[i]); });
}

/* ---------- lesson runner ---------- */
const LM={les:null,run:null};
const INTRO={
 hold:l=>l.params.band==='any'?'Hum or say "aaah" at any comfortable pitch and keep it steady until the bar fills.':`Make a steady sound inside the pink zone and keep it there until the bar fills. Try "aaah" or a soft hum.${l.params.res?' Smile slightly and bring your tongue forward to keep the resonance up.':''}`,
 match:()=>'You will hear a note. Hum or sing it back and hold it for a second. Headphones help, so the mic does not hear the speaker.',
 glide:()=>'A white ribbon slides across the screen. Follow it with your voice, like a slow, smooth siren. You get a 3 second countdown first.',
 read:l=>l.params.lines[0].sec?'Speak freely in your normal talking voice. We track how much of it lands in your zone.':'Read each line out loud in your normal speaking voice. We track how much of it lands in your zone.'
};
function openLesson(l){
  if(l.type==='warmup'){ openWarmup(l.wu,()=>completeLesson(l,3,null,true)); return }
  LM.les=l; $('#lm').hidden=false; document.body.classList.add('noscroll'); $('#lmBar').style.width='0';
  const u=l.unit||{c:'#5bcefa',cd:'#2f9fcc'}, ic=l.boss?'crown':ICO[l.type];
  $('#lmBody').className='m-body center';
  $('#lmBody').innerHTML=`<div class="big-ic" style="--c:${u.c};--cd:${u.cd}">${icon(ic)}</div><h2>${l.title}</h2><p class="sub" style="max-width:520px">${INTRO[l.type](l)}</p><p class="mini">Your zone: ${st.low}–${st.high} Hz${l.params.res?' · Resonance goal: '+st.res+'+':''}</p><div class="foot"><button class="btn" id="lmGo">Start</button></div>`;
  $('#lmGo').onclick=beginRun;
}
function closeLesson(){ stopRun(); $('#lm').hidden=true; document.body.classList.remove('noscroll'); if(!liveWanted&&!Rec.on)Mic.stop(); renderPath(); }
function stopRun(){ const R=LM.run; if(R){ R.dead=true; if(R.unsub)R.unsub(); cancelAnimationFrame(R.raf); clearTimeout(R.tm); } LM.run=null; }
const setHint=(t,k='')=>{const h=$('#lmHint'); if(h){h.textContent=t;h.className='hint '+k}};

async function beginRun(){
  stopRun(); const les=LM.les; const ok=await Mic.start(); if(!ok){ $('#lmBody').insertAdjacentHTML('beforeend','<p class="hint bad">Microphone is blocked. Allow it and press Start again.</p>'); return }
  getCtx();
  const T=TYPES[les.type]; const R=LM.run={les,T,t0:now(),frames:[],p:0,done:false,dead:false};
  const withRes=!!les.params.res;
  $('#lmBody').className='m-body';
  $('#lmBody').innerHTML=`<h2 id="lmPrompt"></h2><div class="hint" id="lmHint"></div><div class="scopewrap"><canvas id="lmScope"></canvas>${withRes?`<div class="vgauge" title="Resonance"><i id="lmRes"></i><b style="bottom:${st.res}%"></b><span>BRIGHT</span></div>`:''}</div><div id="lmExtra"></div>`;
  T.init(R);
  R.unsub=Mic.sub(fr=>{ R.frames.push(fr); if(R.frames.length>600)R.frames.shift(); if(withRes){const g=$('#lmRes'); if(g)g.style.height=(fr.res!=null?fr.res:0)+'%'} if(!R.done)T.frame(R,fr); });
  const step=()=>{ if(R.dead)return; const t=now(); T.tick&&T.tick(R,t); const c=$('#lmScope'); if(c)drawScope(c,T.scope(R,t)); $('#lmBar').style.width=clamp(R.p*100,0,100)+'%'; R.raf=requestAnimationFrame(step); };
  step();
}
function finishRun(R,stars,extra){
  if(R.done)return; R.done=true; if(R.unsub)R.unsub(); cancelAnimationFrame(R.raf); clearTimeout(R.tm); $('#lmBar').style.width='100%';
  completeLesson(R.les,stars,extra);
}
function completeLesson(l,stars,extraHTML,fromWarmup){
  const prev=st.prog[l.id]; const first=!prev; const base=l.xp||15;
  const gain=first?base+stars*5:Math.max(3,Math.round(base/2));
  const bestStars=Math.max(stars,prev?.stars||0); st.prog[l.id]={stars:bestStars}; Store.call('POST','/api/progress',{lesson_id:l.id,stars:bestStars}); addXP(gain,l.id); sfx.win(); confetti();
  if(fromWarmup){ renderPath(); return }
  const msg=['','Done! Try again for more stars.','Nice work!','Perfect. Absolutely perfect.'][stars];
  $('#lmBody').className='m-body center';
  $('#lmBody').innerHTML=`<div class="bigstars">${[1,2,3].map(n=>icon('star').replace('class="i"',`class="i ${n<=stars?'on':''}" style="--d:${.15*n}s"`)).join('')}</div><h2>${msg}</h2><div class="xpgain">+${gain} XP</div>${extraHTML||''}<div class="foot"><button class="btn ghost" id="lmRetry">Try again</button><button class="btn" id="lmDone">Continue</button></div>`;
  $('#lmRetry').onclick=beginRun; $('#lmDone').onclick=closeLesson;
}

const dirHint=(f)=>f<st.low?['A touch higher ↑','up']:f>st.high?['A touch lower ↓','down']:null;
const TYPES={
 hold:{
  init(R){ const p=R.les.params; R.need=p.sec; R.acc=0; $('#lmPrompt').textContent=p.band==='any'?`Hum steadily for ${p.sec} seconds`:p.res?`Hold a bright "eee" in the zone for ${p.sec}s`:`Hold "aaah" in the zone for ${p.sec}s`; setHint('Make a steady sound…'); },
  frame(R,fr){
    const p=R.les.params; if(!fr.voiced){ setHint('Make a steady sound, like a hum or "aaah"'); return }
    const inb=p.band==='any'||zoneOf(fr.f)==='target', resOk=!p.res||(fr.res!=null&&fr.res>=st.res);
    if(inb&&resOk){ R.acc+=fr.dt; setHint('Yes! Hold it…','good'); }
    else if(!inb){ const d=dirHint(fr.f)||['Almost…','']; setHint(d[0],d[1]); }
    else setHint('Brighten it: smile, tongue forward, lift the sound','up');
    R.p=R.acc/R.need;
    if(R.acc>=R.need){ const e=now()-R.t0, eff=R.need/e; finishRun(R,eff>=.6?3:eff>=.35?2:1); }
  },
  scope:(R,t)=>({frames:R.frames,t,past:6,nowFrac:.8})
 },
 match:{
  init(R){ R.targets=R.les.params.fracs.map(f=>mt(st.low,st.high,f)); R.i=0; R.acc=0; R.times=[]; R.ns=now(); $('#lmPrompt').textContent='Sing the note you hear'; $('#lmExtra').innerHTML='<div class="foot"><button class="btn ghost sm" id="lmAgain">Hear it again</button></div><div class="chips" id="lmChips"></div>'; $('#lmAgain').onclick=()=>playNote(R); playNote(R); chips(R); },
  frame(R,fr){
    if(now()<R.mute){ setHint('Listen…'); return } const tg=R.targets[R.i];
    if(!fr.voiced){ setHint('Hum the note you heard'); return }
    const d=semis(fr.f,tg);
    if(Math.abs(d)<=1){ R.acc+=fr.dt; setHint('That is it! Hold…','good'); }
    else if(Math.abs(semis(fr.f,tg*2))<1.5){ setHint('Right note, one octave too high','up'); }
    else if(Math.abs(semis(fr.f,tg/2))<1.5){ setHint('Right note, one octave too low','up'); }
    else setHint(d<0?'A bit higher ↑':'A bit lower ↓',d<0?'up':'down');
    if(R.acc>=1){ R.times.push(now()-R.ns-1.7); sfx.ok(); R.i++; R.acc=0; if(R.i>=R.targets.length){ const avg=R.times.reduce((a,b)=>a+b,0)/R.times.length; finishRun(R,avg<=5?3:avg<=10?2:1); return } R.ns=now(); chips(R); playNote(R); }
    R.p=(R.i+R.acc)/R.targets.length;
  },
  scope:(R,t)=>({frames:R.frames,t,past:6,nowFrac:.8,hline:R.targets[Math.min(R.i,R.targets.length-1)]?{hz:R.targets[Math.min(R.i,R.targets.length-1)],tol:1}:null})
 },
 glide:{
  init(R){
    const p=R.les.params; R.lead=3; R.dur=p.dur||8; R.hit=0; R.n=0; R.tol=2; const lo=st.low*1.05, hi=st.high*.95, mid=Math.sqrt(lo*hi), amp=Math.pow(hi/lo,.45);
    R.path=ta=>{ const u=(ta-R.t0-R.lead)/R.dur; if(u<0||u>1)return null; return p.shape==='up'?lo*Math.pow(hi/lo,u):p.shape==='down'?hi*Math.pow(lo/hi,u):mid*Math.pow(amp,Math.sin(u*Math.PI*4)); };
    $('#lmPrompt').textContent=p.shape==='up'?'Slide up, nice and smooth':p.shape==='down'?'Slide down, nice and smooth':'Float along the waves'; },
  frame(R,fr){ const h=R.path(fr.t); if(h==null)return; R.n++; const ok=fr.voiced&&Math.abs(semis(fr.f,h))<=R.tol; if(ok)R.hit++; setHint(ok?'On the ribbon!':fr.voiced?(semis(fr.f,h)<0?'Up a little ↑':'Down a little ↓'):'Keep the sound going',ok?'good':'up'); },
  tick(R,t){ const e=t-R.t0; if(e<R.lead){ setHint('Get ready… '+Math.ceil(R.lead-e)); } R.p=clamp((e-R.lead)/R.dur,0,1); if(e>R.lead+R.dur+.2&&!R.done){ const pct=R.n?R.hit/R.n:0; finishRun(R,pct>=.7?3:pct>=.45?2:1,`<p class="sub">You stayed on the ribbon ${Math.round(pct*100)}% of the time.</p>`); } },
  scope:(R,t)=>({frames:R.frames,t,past:3,nowFrac:.3,path:R.path,tol:R.tol})
 },
 read:{
  init(R){ R.li=0; R.stats=[]; R.cur={v:0,in:0}; R.res=!!R.les.params.res; showLine(R); },
  frame(R,fr){
    if(!fr.voiced)return; R.cur.v+=fr.dt; const inb=zoneOf(fr.f)==='target'&&(!R.res||(fr.res!=null&&fr.res>=st.res)); if(inb)R.cur.in+=fr.dt;
    const pct=R.cur.v?R.cur.in/R.cur.v:0; if(inb)setHint('In your zone · '+Math.round(pct*100)+'%','good'); else{ const d=dirHint(fr.f); setHint(d?d[0]:'Brighten it a little','up') }
  },
  tick(R,t){ const L=R.les.params.lines[R.li]; if(L&&L.sec){ const left=R.lineEnd-t; const el=$('#lmTimer'); if(el)el.textContent=Math.max(0,Math.ceil(left))+'s'; R.p=(R.li+clamp(1-left/L.sec,0,1))/R.les.params.lines.length; if(left<=0)nextLine(R);} },
  scope:(R,t)=>({frames:R.frames,t,past:8,nowFrac:.84})
 }
};
function chips(R){ const c=$('#lmChips'); if(c)c.innerHTML=R.targets.map((_,i)=>`<span class="cchip ${i===R.i?'on':''}">${i<R.i?'✓':i+1}</span>`).join(''); }
function playNote(R){ R.mute=now()+1.7; const f=R.targets[R.i]; const c=getCtx(), o=c.createOscillator(), g=c.createGain(), lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1800; o.type='triangle'; o.frequency.value=f; const t=c.currentTime; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.3,t+.05); g.gain.setValueAtTime(.3,t+1.2); g.gain.linearRampToValueAtTime(0,t+1.5); o.connect(lp).connect(g).connect(c.destination); o.start(t); o.stop(t+1.6); }
function showLine(R){
  const lines=R.les.params.lines, L=lines[R.li], txt=L.text||L, timed=!!L.sec;
  $('#lmPrompt').textContent=timed?'Speak freely':`Read it out loud (${R.li+1} of ${lines.length})`;
  $('#lmExtra').innerHTML=`<div class="readbox">${txt}</div>${timed?'<div class="timer" id="lmTimer" style="text-align:center"></div>':'<div class="foot"><button class="btn" id="lmNext">Done with this line</button></div>'}`;
  R.cur={v:0,in:0}; setHint('Start talking whenever you are ready.');
  if(timed){ R.lineEnd=now()+L.sec; } else { $('#lmNext').onclick=()=>nextLine(R); R.p=R.li/lines.length; }
}
function nextLine(R){
  if(R.done)return; const v=R.cur.v, pct=v>.4?R.cur.in/v:0; R.stats.push(pct); sfx.tick(); R.li++;
  const lines=R.les.params.lines;
  if(R.li>=lines.length){ const avg=R.stats.reduce((a,b)=>a+b,0)/R.stats.length; finishRun(R,avg>=.7?3:avg>=.5?2:1,`<p class="sub">Average time in your zone: ${Math.round(avg*100)}%</p><div class="chips">${R.stats.map((s,i)=>`<span class="cchip">${i+1}: ${Math.round(s*100)}%</span>`).join('')}</div>`); return }
  showLine(R);
}

