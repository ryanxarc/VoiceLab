'use strict';
/* ---------- warm-ups ---------- */
const PARTS={
 larynx:{n:'Larynx (voice box)',d:'Holds your vocal folds. A relaxed, neutral to slightly raised position shortens the tube above it and tends to brighten the sound. Never force or squeeze it up.',x:212,y:352},
 folds:{n:'Vocal folds',d:'Two small folds that vibrate to make sound. Thinner, lighter contact usually reads higher and lighter. Easy and gentle beats loud and tense.',x:212,y:352},
 tongue:{n:'Tongue',d:'Moving it forward and up makes the space behind it smaller, which brightens vowels. A pulled-back, bunched tongue sounds darker.',x:285,y:268},
 velum:{n:'Soft palate',d:'The soft back of the roof of your mouth. Lifting it, like at the start of a yawn, opens space; letting it relax lets sound buzz into your nose on "m" and "n".',x:258,y:248},
 lips:{n:'Lips',d:'Rounding them lengthens the tube and darkens things. A gentle smile shortens it and brightens things. Loose lips are how you do trills.',x:342,y:263},
 breath:{n:'Breath support',d:'Slow, low belly breathing gives you steady airflow so you do not have to squeeze your throat to keep sound going.',x:212,y:424}
};
const POSE0={lx:0,tx:0,ty:0,lipx:0,gap:7,vel:0};
const WU=[
 {id:'breath',name:'Belly breathing',c:'#5bcefa',ic:'wind',why:'Sets up easy, steady airflow so your throat can stay relaxed.',steps:[
  {t:15,h:'Settle in',say:'Sit or stand tall with soft shoulders. Rest a hand on your belly.',pose:{gap:4},tip:'Imagine a string gently lifting the top of your head.',parts:['breath']},
  {t:60,h:'Breathe in, long out',say:'Breathe in through your nose so your belly pushes your hand out. Then let it out slowly through your mouth.',pose:{gap:5},fx:'air',pacer:[4,6],tip:'The out-breath is longer than the in-breath. No forcing.',parts:['breath']},
  {t:30,h:'Add a soft hum',say:'Same breathing, but hum quietly on the way out. Feel the buzz in your lips.',pose:{gap:0},fx:'air voice buzz',pacer:[4,7],tip:'Keep the hum easy and quiet, like humming to yourself.',parts:['folds','lips']}]},
 {id:'trill',name:'Lip trills',c:'#f5a9b8',ic:'wave',why:'Loose lips and flowing air massage your vocal folds with almost no strain.',steps:[
  {t:15,h:'Loosen your lips',say:'Let your lips go floppy. Gently shake your head and jaw.',pose:{lipx:3,gap:3},tip:'If your lips will not flutter, press a finger lightly on each cheek.',parts:['lips']},
  {t:30,h:'Trill on one note',say:'Blow air through loose lips to make "brrrr" at a comfortable pitch.',pose:{lipx:4,gap:2},fx:'air voice',tip:'Steady air, loose lips. If it stops, blow a little more gently.',parts:['lips','folds']},
  {t:40,h:'Slide up and down',say:'Keep trilling and glide gently up, then back down, like a tiny siren.',pose:{lipx:4,gap:2,lx:-5},fx:'air voice',tip:'Stay light on the way up. Do not push for high notes.',parts:['folds','larynx']},
  {t:10,h:'Rest',say:'Swallow, breathe, and notice how your throat feels.',pose:{},tip:'You want it feeling warm and loose, not tight.',parts:[]}]},
 {id:'straw',name:'Straw hums',c:'#b9a7ff',ic:'sparkle',why:'Humming through a straw balances airflow and effort. It is one of the gentlest ways to warm up.',steps:[
  {t:15,h:'Straw shape',say:'Round your lips as if holding a straw. Use a real straw if you have one.',pose:{lipx:12,gap:1},tip:'A coffee stirrer or a drinking straw both work.',parts:['lips']},
  {t:40,h:'Hum through it',say:'Hum "oo" through the straw at an easy pitch.',pose:{lipx:12,gap:1},fx:'air voice buzz',tip:'You should feel a light tickle on your lips.',parts:['lips','folds']},
  {t:40,h:'Glide through it',say:'Slide the hum up and down in a smooth wave.',pose:{lipx:12,gap:1,lx:-6},fx:'air voice buzz',tip:'Smooth, small slides. No squeezing.',parts:['larynx']},
  {t:10,h:'Say a word',say:'Take the straw away and say "hello" in the same easy way.',pose:{gap:7},fx:'voice',tip:'Carry that same easy feeling into the word.',parts:[]}]},
 {id:'siren',name:'Sirens and glides',c:'#ffd166',ic:'wave',why:'Smooth glides teach your voice to move through its range without breaks.',steps:[
  {t:15,h:'Open "woo"',say:'Make a small "woo" shape with your lips and start low and easy.',pose:{lipx:6,gap:6},fx:'voice',tip:'Begin where it feels comfortable.',parts:['lips']},
  {t:35,h:'Siren up',say:'Glide slowly from low to as high as feels easy. Stop before it strains.',pose:{lipx:6,gap:6,lx:-10,vel:-10},fx:'voice air',tip:'Notice your larynx gently rising. Do not squeeze to get there.',parts:['larynx','velum']},
  {t:35,h:'Siren down',say:'Slide back down smoothly. Keep the sound light all the way.',pose:{lipx:6,gap:6,lx:2},fx:'voice',tip:'Do not drop into a heavy chest voice.',parts:['larynx']},
  {t:40,h:'Full siren, three times',say:'Up and down, up and down, up and down. Each one a bit smoother.',pose:{lipx:6,gap:6,lx:-6},fx:'voice air',tip:'Smooth is the goal, not loud.',parts:['folds']}]},
 {id:'hum',name:'Forward buzz',c:'#7be0a6',ic:'sparkle',why:'Feeling the buzz in your lips and face trains a bright, forward resonance.',steps:[
  {t:30,h:'Hum "mmm"',say:'Close your lips lightly and hum. Feel the buzz on your lips and nose.',pose:{gap:0,vel:6},fx:'voice buzz',tip:'If you feel the buzz, you are in the right place.',parts:['lips','velum']},
  {t:30,h:'Hum into "ee"',say:'Hum "mmm", then open into "meee". Keep the buzz in your face.',pose:{gap:5,tx:12,ty:-8,lipx:-4,vel:-8},fx:'voice buzz',tip:'Smile slightly and bring your tongue forward.',parts:['tongue','lips']},
  {t:30,h:'Hum a slide',say:'Hum a slow slide up and down while keeping the buzz in front.',pose:{gap:0,lx:-6},fx:'voice buzz',tip:'The buzz should not drop into your throat.',parts:['larynx']}]},
 {id:'larynx',name:'Gentle larynx lift',c:'#ff9ec7',ic:'sparkle',why:'Learn where your larynx sits, so you can find a relaxed, slightly higher position without force.',steps:[
  {t:20,h:'Find your larynx',say:'Rest two fingers lightly on the front of your neck and swallow. Feel it lift?',pose:{lx:-18},tip:'That is the highest it goes. We just want to know where it lives.',parts:['larynx']},
  {t:20,h:'Yawn and release',say:'Start a yawn and feel it drop, then let it settle to neutral.',pose:{lx:10,gap:12,vel:-14},tip:'Neutral is your baseline.',parts:['larynx','velum']},
  {t:40,h:'Lift a hair and say "oh"',say:'Think of a tiny, gentle lift, like a quiet surprise, and say "oh" on an easy pitch.',pose:{lx:-9,lipx:5,gap:6},fx:'voice',tip:'If your neck muscles tighten or it hurts, back off completely.',parts:['larynx','folds']},
  {t:15,h:'Check for tension',say:'Shake out your jaw and shoulders. Is anything gripping?',pose:{gap:8},tip:'The goal is easy, not high.',parts:[]}]},
 {id:'tongue',name:'Bright vowels',c:'#5bcefa',ic:'sparkle',why:'Tongue and lip shape change resonance more than most people expect.',steps:[
  {t:15,h:'Gentle smile',say:'Smile slightly, just enough to lift your cheeks. Keep your jaw loose.',pose:{lipx:-5,gap:6},tip:'Smiling shortens the tube and brightens the sound.',parts:['lips']},
  {t:40,h:'Tongue forward, say "ee"',say:'Rest the tip of your tongue behind your lower teeth and say a long "eee".',pose:{tx:14,ty:-9,lipx:-5,gap:5,vel:-8},fx:'voice',tip:'Feel the middle of your tongue arch up and forward.',parts:['tongue']},
  {t:40,h:'Switch "ee" and "ah"',say:'Alternate "eee" and "aah" and keep your tongue forward on both.',pose:{tx:8,ty:-3,lipx:-3,gap:9,vel:-8},fx:'voice',tip:'The "ah" is where it likes to slide back, so notice that.',parts:['tongue','velum']}]},
 {id:'release',name:'Jaw and neck release',c:'#ffd166',ic:'wind',why:'A loose jaw and neck keeps every other exercise easy.',steps:[
  {t:20,h:'Jaw release',say:'Let your jaw hang open, then gently massage the muscles in front of your ears.',pose:{gap:15},tip:'Imagine your jaw is heavy and floating.',parts:['lips']},
  {t:30,h:'Slow neck rolls',say:'Roll your head slowly side to side, ear toward shoulder. No big circles.',pose:{},tip:'Breathe slowly as you move.',parts:['larynx']},
  {t:15,h:'Shoulder drop',say:'Lift your shoulders to your ears, hold, then let them fall.',pose:{},tip:'Do it twice.',parts:['breath']}]}
];
const WS={w:null,i:0,left:0,paused:false,timer:null,done:null,pt:null,pOn:false,last:0};
function buildFace(){
  const hot=Object.entries(PARTS).map(([k,p])=>`<circle class="hot" data-p="${k}" cx="${p.x}" cy="${p.y}" r="${k==='breath'?28:22}"/>`).join('');
  $('#face').innerHTML=`<path class="head" d="M150 436 L158 330 C112 306 92 236 100 176 C110 92 172 42 246 46 C306 50 336 100 338 150 C339 168 346 186 358 206 L366 226 C360 232 350 236 342 236 L344 248 C348 252 348 256 344 262 C348 266 348 272 342 278 C338 292 332 308 318 322 C302 338 276 340 252 352 L258 436 Z"/>
  <path class="tract" d="M345 264 L238 264 C216 264 212 288 212 320 L212 436" stroke-width="30"/>
  <path class="part velum" data-part="velum" d="M232 248 C250 245 272 245 288 250 C272 258 252 259 236 259 Z"/>
  <path class="part tongue" data-part="tongue" d="M236 282 C240 260 270 252 300 256 C322 258 334 266 332 272 C320 278 292 280 272 284 C256 294 240 294 236 282 Z"/>
  <g class="part lary" data-part="larynx"><rect x="198" y="334" width="28" height="36" rx="9"/><line class="cords" data-part="folds" x1="203" y1="352" x2="221" y2="352"/></g>
  <rect class="part up-lip" data-part="lips" x="334" y="247" width="14" height="14" rx="7"/>
  <rect class="part lo-lip" data-part="lips" x="334" y="267" width="14" height="14" rx="7"/>
  <g class="puffs">${[0,.6,1.2,1.8].map(d=>`<circle r="4.5" fill="#fff" opacity=".8"><animateMotion dur="2.4s" begin="${d}s" repeatCount="indefinite" path="M212 430 L212 320 C212 288 216 264 238 264 L345 264 L405 258"/></circle>`).join('')}</g>
  <g class="buzz"><circle cx="352" cy="240" r="14"/><circle cx="352" cy="240" r="14"/><circle cx="352" cy="240" r="14"/></g>
  <text x="372" y="252">face</text><text x="270" y="322">throat</text><text x="190" y="430" text-anchor="end">belly air</text>${hot}`;
  $('#partChips').innerHTML=Object.entries(PARTS).map(([k,p])=>`<button class="pill" data-p="${k}">${p.n.split(' (')[0]}</button>`).join('');
  const tip=$('#tip'); const showTip=(k,e)=>{ const p=PARTS[k]; tip.innerHTML=`<b>${p.n}</b>${p.d}`; tip.classList.add('on'); const w=Math.min(260,innerWidth-24); let x=(e.clientX||innerWidth/2)+14,y=(e.clientY||200)+14; x=Math.min(x,innerWidth-w-12); y=Math.min(y,innerHeight-tip.offsetHeight-12); tip.style.left=Math.max(8,x)+'px'; tip.style.top=Math.max(8,y)+'px'; hl(k,true) };
  const hide=()=>{tip.classList.remove('on');hl(null)};
  $$('#face .hot, #partChips .pill').forEach(el=>{ const k=el.dataset.p; el.addEventListener('mouseenter',e=>showTip(k,e)); el.addEventListener('mousemove',e=>showTip(k,e)); el.addEventListener('mouseleave',hide); el.addEventListener('click',e=>{showTip(k,e);setTimeout(hide,3800)}); });
}
function hl(k,on){ $$('#face .part').forEach(p=>p.classList.remove('hl')); if(!k)return; const m=k==='folds'?'larynx':k; $$(`#face [data-part="${m}"]`).forEach(p=>p.classList.add('hl')); }
function openWarmup(id,done){
  const w=WU.find(x=>x.id===id); Object.assign(WS,{w,i:0,paused:false,done,pOn:false}); $('#wu').hidden=false; document.body.classList.add('noscroll');
  if(!$('#face').firstChild)buildFace(); $('#wuTitle').textContent=w.name; $('#wuGrid').hidden=false; $('#wuPause').textContent='Pause';
  $('#wuDots').innerHTML=w.steps.map(()=>'<i></i>').join(''); setStep(0); clearInterval(WS.timer); WS.last=now(); WS.timer=setInterval(wuTick,100);
}
function setStep(i){
  const S=WS, w=S.w, s=w.steps[i]; S.i=i; S.left=s.t; const p=Object.assign({},POSE0,s.pose), f=$('#face');
  f.style.setProperty('--lx',p.lx+'px'); f.style.setProperty('--tx',p.tx+'px'); f.style.setProperty('--ty',p.ty+'px'); f.style.setProperty('--lipx',p.lipx+'px'); f.style.setProperty('--up',(-p.gap/2)+'px'); f.style.setProperty('--lo',(p.gap/2)+'px'); f.style.setProperty('--vel',p.vel+'deg');
  const card=$('#faceCard'); card.className='facecard '+(s.fx||'').split(' ').filter(Boolean).map(x=>'fx-'+x).join(' ');
  $('#wuNo').textContent=`Step ${i+1} of ${w.steps.length}`; $('#wuHead').textContent=s.h; $('#wuSay').textContent=s.say; $('#wuTip').textContent=s.tip;
  $$('#wuDots i').forEach((d,k)=>{d.className=k<i?'done':k===i?'cur':''});
  $$('#face .part').forEach(x=>x.classList.remove('hl')); (s.parts||[]).forEach(k=>$$(`#face [data-part="${k==='folds'?'larynx':k}"]`).forEach(e=>e.classList.add('hl')));
  clearTimeout(S.pt); S.pOn=false; const pb=$('#pacerBox'); pb.hidden=!s.pacer; if(s.pacer){ S.pOn=true; const c=$('#pacer'); c.style.transition='none'; c.style.transform='scale(.5)'; void c.offsetWidth; pacerCycle(s.pacer[0],s.pacer[1],0); }
  wuTime();
}
function pacerCycle(a,b,ph){ if(!WS.pOn)return; const c=$('#pacer'),l=$('#pacerLbl'); if(ph===0){ l.textContent='Breathe in'; c.style.transition=`transform ${a}s ease-in-out`; c.style.transform='scale(1)'; WS.pt=setTimeout(()=>pacerCycle(a,b,1),a*1000) } else { l.textContent='Slow out'; c.style.transition=`transform ${b}s ease-in-out`; c.style.transform='scale(.5)'; WS.pt=setTimeout(()=>pacerCycle(a,b,0),b*1000) } }
function wuTime(){ const s=WS.w.steps[WS.i]; $('#wuTime').textContent=Math.max(0,Math.ceil(WS.left))+'s'; const cur=$('#wuDots i.cur'); if(cur)cur.style.setProperty('--s',clamp(1-WS.left/s.t,0,1)); }
function wuTick(){ const n=now(),dt=n-WS.last; WS.last=n; if(WS.paused)return; WS.left-=dt; wuTime(); if(WS.left<=0){ if(WS.i<WS.w.steps.length-1)setStep(WS.i+1); else finishWu(); } }
function closeWarmup(){ clearInterval(WS.timer); clearTimeout(WS.pt); WS.pOn=false; $('#wu').hidden=true; document.body.classList.remove('noscroll'); $('#tip').classList.remove('on'); }
function finishWu(){ const cb=WS.done; closeWarmup(); if(cb)cb(); else{ addXP(8); sfx.win(); confetti(); toast('Warm-up done. +8 XP'); } }
function renderWarm(){
  $('#wuCards').innerHTML=WU.map(w=>{const sec=w.steps.reduce((a,s)=>a+s.t,0);return `<button class="wcard" data-id="${w.id}" style="--c:${w.c}"><span class="ic">${icon(w.ic)}</span><h3>${w.name}</h3><p>${w.why}</p><span class="meta">${Math.round(sec/60*10)/10} min · ${w.steps.length} steps</span></button>`}).join('');
  $$('#wuCards .wcard').forEach(b=>b.onclick=()=>openWarmup(b.dataset.id,null));
}

