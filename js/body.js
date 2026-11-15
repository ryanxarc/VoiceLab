'use strict';
/* ---------- Body: shared framework + Move tab (animated cues, reminders, mirror) ---------- */
const B={tab:'move',entries:[],loaded:false,cue:'head',mode:'loop',metric:'weight'};
const BTABS=[['move','Move'],['track','Track'],['time','Timeline'],['makeup','Makeup']];
const today=()=>dayKey();
const fmtDay=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})};
const dayMs=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).getTime()};
const byType=t=>B.entries.filter(e=>e.type===t);
async function loadEntries(){ const r=await Store.call('GET','/api/entries'); B.entries=Array.isArray(r)?r:[]; B.loaded=true; }
async function addEntry(type,day,data){ const r=await Store.call('POST','/api/entries',{type,day,data}); if(!r){toast('Could not save. Is the server running?');return false} B.entries.push({id:r.id,type,day,data}); B.entries.sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:a.id-b.id); return true; }
async function delEntry(id){ const r=await Store.call('DELETE','/api/entries/'+id); if(r)B.entries=B.entries.filter(e=>e.id!==id); return !!r; }
async function renderBody(){ if(!B.loaded)await loadEntries(); paintBody(); }
function paintBody(){
  stopMirror(); if(typeof stopMk==='function')stopMk();
  $('#v-body').innerHTML=`<header><h1>Body</h1><p class="sub">An optional toolkit. Take what helps, skip what doesn't, and go at your own pace.</p></header>
  <div class="seg btabs" id="bTabs">${BTABS.map(([k,n])=>`<button class="pill ${B.tab===k?'on':''}" data-t="${k}">${n}</button>`).join('')}</div><div id="bPane"></div>${supportHTML()}`;
  $$('#bTabs button').forEach(b=>b.onclick=()=>{B.tab=b.dataset.t;paintBody()});
  ({move:paintMove,track:paintTrack,time:paintTime,makeup:paintMakeup})[B.tab]();
}

/* ---------- cue data ---------- */
const CYC=6;
const hc=(a,b)=>`0%,40%{transform:${a}}55%,92%{transform:${b}}100%{transform:${a}}`;
const oscS=(h,a,b)=>`0%,40%{transform:${h}}52%{transform:${b}}66.7%{transform:${a}}80%{transform:${b}}92%{transform:${a}}100%{transform:${h}}`;
const oscH=(h,n,a,b)=>`0%,40%{transform:${h}}50%{transform:${n}}58%{transform:${b}}66.7%{transform:${a}}75%{transform:${b}}83%{transform:${a}}92%{transform:${n}}100%{transform:${h}}`;
const PRINTS=[0,1,2,3,4,5].map(i=>{const yh=296-54*i,yc=296-36*i,left=i%2===0;return{x:left?104:196,y:yh,dx:left?34:-34,dy:yc-yh}});
const SIT=(()=>{const R=v=>Math.round(v*10)/10, stops=[[0,90,-12,1],[36,90,-12,1],[39,55,12,.4],[42,0,0,0],[47,30,14,0],[53,60,22,0],[60,90,0,0],[92,90,0,0],[100,90,-12,1]];
  const mk=f=>stops.map(([t,al,ln,k])=>`${t}%{transform:${f(al*Math.PI/180,al,ln,k)}}`).join('');
  return{hp:mk(r=>`translate(${R(-66*Math.sin(r))}px,${R(66-66*Math.cos(r))}px)`),th:mk((r,al)=>`rotate(${-al}deg)`),sh:mk((r,al)=>`rotate(${al}deg)`),tz:mk((r,al,ln)=>`rotate(${ln}deg)`),hd:mk((r,al,ln,k)=>`translate(${R(10*k)}px,${R(4*k)}px) rotate(${R(12*k)}deg)`)}})();
const SIDE=`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/>`;
const CUES=[
 {id:'head',t:'Head on a string',tag:'Side view',why:'Picture a string attached to the crown of your head, gently lifting it toward the ceiling.',
  steps:['Ear over shoulder over hip, in one easy line','Chin level, not poking forward','Let your shoulders drop while the head floats up'],ping:'String check: let the crown of your head float up.',
  anim:[['.t','150px 190px',hc('rotate(10deg)','rotate(0deg)')],['.h','150px 104px',hc('translate(14px,8px) rotate(14deg)','translate(0,-6px) rotate(0deg)')]],
  svg:`${SIDE}<g class="legs"><path d="M150 190V256V318M150 318H176"/></g><g class="t"><path class="tor" d="M150 108V190"/><g class="h"><path d="M150 108V84"/><circle cx="150" cy="62" r="22"/><path class="nose" d="M170 62l8 6-8 2"/></g><path d="M150 112V160V204" class="arm"/></g>
   <g class="cv"><path class="pk" d="M150 38V8" stroke-dasharray="5 5"/><path class="pk fillp" d="M142 16l8-12 8 12z"/><path class="pk" d="M150 40V322" stroke-dasharray="3 7" opacity=".5"/></g>`},
 {id:'shoulders',t:'Shoulders down and easy',tag:'Front view',why:'Most of us carry tension up by the ears. Let the shoulders melt away from them.',
  steps:['Breathe in, then let them drop on the exhale','Soften the chest rather than yanking the shoulders back','Feel a little width across the collarbones'],ping:'Shoulders: breathe out and let them drop.',
  anim:[['.sh','150px 120px',hc('translateY(-16px)','translateY(0)')]],
  svg:`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/><path d="M150 190V318M150 190L126 318M150 190L174 318" class="legf"/><path class="tor" d="M150 118V190"/><circle cx="150" cy="62" r="22"/><path d="M150 84V112"/><g class="sh"><path d="M98 116H202"/><path d="M98 116L92 190M202 116L208 190"/></g>
   <g class="cv"><path class="pk" d="M70 116H230" stroke-dasharray="5 5"/><path class="pk" d="M60 86V108M60 108l-6-8M60 108l6-8"/><path class="pk" d="M240 86V108M240 108l-6-8M240 108l6-8"/></g>`},
 {id:'arms',t:'Upper arms in',tag:'Front view',why:'Keep your elbows close to your sides, with a soft pocket of space, not glued. It makes movement look smaller and softer.',
  steps:['Elbows near your ribs, not pinned','Let the forearms do the reaching','Carry bags and phones close to your body'],ping:'Upper arms in: bring your elbows close.',
  anim:[['.aL','104px 118px',hc('rotate(26deg)','rotate(2deg)')],['.aR','196px 118px',hc('rotate(-26deg)','rotate(-2deg)')]],
  svg:`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/><path d="M150 190V318M150 190L126 318M150 190L174 318" class="legf"/><path class="tor" d="M150 118V190"/><circle cx="150" cy="62" r="22"/><path d="M150 84V112M104 118H196"/>
   <g class="aL"><path d="M104 118V166V212"/></g><g class="aR"><path d="M196 118V166V212"/></g><g class="cv"><circle class="pk" cx="108" cy="166" r="14"/><circle class="pk" cx="192" cy="166" r="14"/></g>`},
 {id:'hips',t:'Walking: let your hips move',tag:'Front view',why:'With your feet closer together, the pelvis shifts a little over the leg you are standing on. The hips move on their own, so you never have to push them.',
  steps:['Each foot lands close to the other, not out wide','Let your pelvis shift gently over the leg that’s bearing weight','Keep your shoulders quiet and level so the movement stays low','If it looks forced, make it smaller'],ping:'Walking: small steps, let your hips move.',
  anim:[['.pel','150px 190px',oscH('translateX(0) rotate(0deg)','translateX(0) rotate(0deg)','translateX(-9px) rotate(4deg)','translateX(9px) rotate(-4deg)')],
   ['.up','150px 190px',oscH('rotate(0deg)','rotate(0deg)','rotate(-3deg)','rotate(3deg)')],
   ['.lL','138px 190px',oscH('translateY(0) rotate(12deg)','translateY(0) rotate(2deg)','translateY(0) rotate(-7deg)','translateY(-12px) rotate(0deg)')],
   ['.lR','162px 190px',oscH('translateY(0) rotate(-12deg)','translateY(0) rotate(-2deg)','translateY(-12px) rotate(0deg)','translateY(0) rotate(7deg)')]],
  svg:`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/><g class="pel"><g class="lL"><path d="M138 190V318"/></g><g class="lR"><path d="M162 190V318"/></g><path d="M132 190H168"/>
   <g class="up"><path class="tor" d="M150 118V190"/><circle cx="150" cy="62" r="22"/><path d="M150 84V112M104 118H196M104 118L98 190M196 118L202 190"/></g>
   <g class="cv"><path class="pk" d="M118 190H182"/><circle class="pkf" cx="118" cy="190" r="6"/><circle class="pkf" cx="182" cy="190" r="6"/></g></g>`},
 {id:'walk',t:'One foot in front of the other',tag:'Top view',why:'Seen from above, a wide parallel stance leaves two separate tracks. Placing each foot nearly in front of the other brings the tracks toward one line, and the steps get a little shorter.',
  steps:['Picture one straight line on the floor ahead of you','Land close to that line, not exactly on it (that’s a tightrope)','Steps a bit shorter, toes pointing forward','Look ahead, not down at your feet'],ping:'Walking: one foot in front of the other.',
  anim:PRINTS.map((p,i)=>[`.p${i}`,'0 0',hc('translate(0,0)',`translate(${p.dx}px,${p.dy}px)`)]),
  svg:`${PRINTS.map((p,i)=>`<ellipse class="fp p${i}" cx="${p.x}" cy="${p.y}" rx="11" ry="20"/>`).join('')}<path d="M262 124V74M251 86L262 72L273 86"/><text class="lab" x="262" y="150" text-anchor="middle" style="font-size:12px">forward</text>
   <g class="cv"><path class="pk" d="M150 330V10" stroke-dasharray="5 8"/></g>`},
 {id:'stride',t:'Walking: shorter stride, soft knees',tag:'Side view',why:'Long strides on straight, stiff legs with big arm swings read as marching. A shorter stride that lands under your hips, with soft knees and a smaller arm swing, looks smoother.',
  steps:['Land your foot under you, not far out in front','Keep the knee a little soft on every step','Smaller arm swing, elbows slightly bent and close','Head up, ear over shoulder, roll heel to toe'],ping:'Walking: shorter stride, soft knees.',
  anim:[['.gP','0 0',hc('translateY(14px)','translateY(3px)')],['.tz','150px 190px',hc('rotate(-6deg)','rotate(0deg)')],
   ['.l1','150px 190px',oscS('rotate(-28deg)','rotate(-16deg)','rotate(14deg)')],['.s1','150px 256px',oscS('rotate(4deg)','rotate(14deg)','rotate(34deg)')],
   ['.l2','150px 190px',oscS('rotate(24deg)','rotate(14deg)','rotate(-16deg)')],['.s2','150px 256px',oscS('rotate(20deg)','rotate(34deg)','rotate(14deg)')],
   ['.a1','150px 116px',oscS('rotate(30deg)','rotate(10deg)','rotate(-10deg)')],['.f1','150px 178px',oscS('rotate(-10deg)','rotate(-6deg)','rotate(-26deg)')],
   ['.a2','150px 116px',oscS('rotate(-34deg)','rotate(-10deg)','rotate(10deg)')],['.f2','150px 178px',oscS('rotate(-12deg)','rotate(-26deg)','rotate(-6deg)')]],
  svg:`${SIDE}<g class="gP"><g class="l2 far"><path d="M150 190V256"/><g class="s2"><path d="M150 256V321H172"/></g></g><g class="l1"><path d="M150 190V256"/><g class="s1"><path d="M150 256V321H172"/></g></g>
   <g class="tz"><g class="far"><g class="a2"><path d="M150 116V178"/><g class="f2"><path d="M150 178V232"/></g></g></g><path class="tor" d="M150 108V190"/><path d="M150 108V84"/><circle cx="150" cy="62" r="22"/><path class="nose" d="M170 62l8 6-8 2"/>
   <g class="a1"><path d="M150 116V178"/><g class="f1"><path d="M150 178V232"/></g></g></g></g><g class="cv"><path class="pk" d="M150 200V322" stroke-dasharray="3 7"/></g>`},
 {id:'sit',t:'Sitting',tag:'Side view',why:'Sit toward the front of the seat with your back tall, then tuck your ankles back or cross them.',
  steps:['Sit tall, don’t sink into the back of the chair','Knees together, ankles crossed or tucked to one side','Hands rest in your lap or on your thighs'],ping:'Sitting: tall back, knees together.',
  anim:[['.t','150px 230px',hc('rotate(-12deg)','rotate(0deg)')],['.h','150px 150px',hc('translate(10px,4px) rotate(12deg)','translate(0,0) rotate(0deg)')],['.shin','214px 240px',hc('rotate(-38deg)','rotate(8deg)')]],
  svg:`${SIDE}<path class="chair" d="M96 150V322M96 244H214M214 244V322"/><g class="t"><path class="tor" d="M150 150V230"/><g class="h"><path d="M150 148V124"/><circle cx="150" cy="102" r="22"/><path class="nose" d="M170 102l8 6-8 2"/></g></g><path d="M150 230H214"/><g class="shin"><path d="M214 240V316H236"/></g>
   <g class="cv"><path class="pk" d="M150 78V322" stroke-dasharray="3 7" opacity=".5"/></g>`},
 {id:'sitdown',t:'Sitting down and standing up',tag:'Side view',why:'Instead of dropping into the chair, lower yourself under control. Back up until you feel the seat, bend at the hips and knees together, keep your back tall and land on the front half of the seat.',
  steps:['Back up until you feel the seat on your legs','Bend hips and knees together; don’t plop','Settle onto the front half of the seat, back tall','To stand, reverse it: feet under you, lean a little forward, push up smoothly'],ping:'Sitting down: lower slowly, back tall.',
  anim:[['.hp','0 0',SIT.hp],['.th','150px 190px',SIT.th],['.sh2','150px 256px',SIT.sh],['.tz','150px 190px',SIT.tz],['.hd','150px 108px',SIT.hd]],
  svg:`${SIDE}<path class="chair" d="M52 150V322M52 262H132M132 262V322"/><g class="hp"><g class="th"><path d="M150 190V256"/><g class="sh2"><path d="M150 256V321H172"/></g></g>
   <g class="tz"><path class="tor" d="M150 118V190"/><g class="hd"><path d="M150 118V96"/><circle cx="150" cy="74" r="22"/><path class="nose" d="M170 74l8 6-8 2"/></g><path d="M150 122V178"/></g></g>
   <g class="cv"><path class="pk" d="M150 190A66 66 0 0 0 84 256" stroke-dasharray="4 6"/><path class="pk" d="M90 242L84 256L98 258"/></g>`},
 {id:'turn',t:'Turning around',tag:'Top view',why:'If your head and shoulders whip round while your feet stay put, a turn looks like a twist. Bring your feet, hips and shoulders around together and it reads as one smooth movement.',
  steps:['Pivot on the balls of both feet, or take a small step','Hips and shoulders turn together with your feet','Keep the turn small and smooth, not abrupt'],ping:'Turning: feet, hips and shoulders together.',
  anim:[['.ft','150px 170px',hc('rotate(0deg)','rotate(90deg)')],['.hip','150px 170px',hc('rotate(0deg)','rotate(90deg)')],['.up','150px 170px',hc('rotate(90deg)','rotate(90deg)')]],
  svg:`<g class="ft"><ellipse class="fp" cx="130" cy="238" rx="11" ry="22"/><ellipse class="fp" cx="170" cy="238" rx="11" ry="22"/></g><g class="hip"><path d="M120 214H180"/></g>
   <g class="up"><path d="M104 170H196"/><circle cx="150" cy="170" r="20"/><path class="nose" d="M142 152L150 138L158 152"/></g>
   <g class="cv"><path class="pk" d="M150 56A114 114 0 0 1 264 170" stroke-dasharray="5 7"/><path class="pk" d="M250 156L264 172L278 158"/></g>`},
 {id:'stand',t:'Standing with an easy weight shift',tag:'Front view',why:'Shift your weight onto one leg and let the other knee soften. Feet stay fairly close.',
  steps:['Weight on one leg, other knee soft','Feet closer together, not planted wide','Hands relaxed and low, or one holding the other arm'],ping:'Standing: shift your weight onto one leg.',
  anim:[['.bob','150px 190px',hc('rotate(0deg)','rotate(-4deg)')],['.lR','154px 190px',hc('rotate(-14deg)','rotate(-3deg)')],['.lL','146px 190px',hc('rotate(14deg)','rotate(1deg)')],['.hipsh','150px 190px',hc('translateX(0)','translateX(8px)')]],
  svg:`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/><g class="hipsh"><g class="lL"><path d="M146 190V318"/></g><g class="lR"><path d="M154 190V318"/></g>
   <g class="bob"><path class="tor" d="M150 118V190"/><circle cx="150" cy="62" r="22"/><path d="M150 84V112M104 118H196M104 118L98 190M196 118L202 190"/></g></g><g class="cv"><path class="pk" d="M150 196Q168 260 168 318" stroke-dasharray="4 6"/></g>`},
 {id:'hands',t:'Gestures: elbow leads',tag:'Front view',why:'Start movements from the elbow, keep gestures smaller and curved, and let the wrist and fingers stay soft.',
  steps:['The elbow moves first, the hand follows','Curved paths instead of straight, pointy ones','Soft wrist, fingers together and relaxed'],ping:'Gestures: let the elbow lead, keep it soft.',
  anim:[['.ua','104px 118px',hc('rotate(70deg)','rotate(22deg)')],['.fa','104px 190px',hc('rotate(0deg)','rotate(-74deg)')],['.dot','0 0',`0%,52%{offset-distance:0%;opacity:0}58%{opacity:1}92%{offset-distance:100%;opacity:1}100%{offset-distance:100%;opacity:0}`]],
  svg:`<line class="gnd" x1="30" y1="322" x2="270" y2="322"/><path d="M150 190V318M150 190L126 318M150 190L174 318" class="legf"/><path class="tor" d="M150 118V190"/><circle cx="150" cy="62" r="22"/><path d="M150 84V112M104 118H196M196 118V212"/>
   <g class="ua"><path d="M104 118V190"/><g class="fa"><path d="M104 190V250"/><circle class="hand" cx="104" cy="258" r="9"/></g></g><g class="cv"><path class="pk" d="M60 208Q40 140 96 130" stroke-dasharray="4 6"/><circle class="dot pkf" r="6" style="offset-path:path('M60 208Q40 140 96 130');offset-rotate:0deg"/></g>`},
 {id:'phone',t:'Phone at chest height',tag:'Side view',why:'Dropping your head to look down at a phone pushes your neck forward. Lift the phone toward chest height so your head can stay up and level.',
  steps:['Bring the phone up toward chest height, elbow close','Lower your eyes, not your whole head','Keep your ear over your shoulder','Look up and breathe every few messages'],ping:'Phone: bring it up toward chest height.',
  anim:[['.tz','150px 190px',hc('rotate(9deg)','rotate(0deg)')],['.hd','150px 108px',hc('translate(16px,10px) rotate(26deg)','translate(0,0) rotate(2deg)')],['.ua','150px 116px',hc('rotate(-6deg)','rotate(-24deg)')],['.fa','150px 172px',hc('rotate(-70deg)','rotate(-115deg)')]],
  svg:`${SIDE}<g class="legs"><path d="M150 190V256V318M150 318H176"/></g><g class="tz"><path class="tor" d="M150 108V190"/><g class="hd"><path d="M150 108V84"/><circle cx="150" cy="62" r="22"/><path class="nose" d="M170 62l8 6-8 2"/></g>
   <g class="ua"><path d="M150 116V172"/><g class="fa"><path d="M150 172V224"/><rect class="ph" x="134" y="222" width="30" height="14" rx="4"/><circle class="pk cv" cx="150" cy="229" r="24"/></g></g></g>`},
 {id:'face',t:'Face: soft and open',tag:'Face',why:'A lot of how we read each other lives in the face. Relax the jaw and brow, and let expression show.',
  steps:['Unclench the jaw and let the brow soften','A small, relaxed smile with lifted cheeks','Engage your eyes, nod and react a little more'],ping:'Face check: soften the jaw and brow.',
  anim:[['.brows','150px 100px',hc('translateY(6px)','translateY(-4px)')],['.eyes','150px 130px',hc('scaleY(.8)','scaleY(1.08)')],['.jaw','150px 150px',hc('scaleX(1.05)','scaleX(1)')]],
  svg:`<g class="jaw"><ellipse cx="150" cy="150" rx="86" ry="112" class="faceo"/></g><g class="eyes"><ellipse cx="116" cy="130" rx="14" ry="9"/><ellipse cx="184" cy="130" rx="14" ry="9"/><circle class="pup" cx="116" cy="130" r="4"/><circle class="pup" cx="184" cy="130" r="4"/></g>
   <g class="brows"><path d="M96 104Q116 94 134 104M166 104Q184 94 204 104"/></g><path class="hv" d="M120 214H180"/><path class="cv" d="M116 206Q150 238 184 206"/><path d="M150 140V176"/><g class="cv"><ellipse class="blush" cx="100" cy="176" rx="16" ry="10"/><ellipse class="blush" cx="200" cy="176" rx="16" ry="10"/></g>`}
];
const SCEN=[
 ['Waiting in line',['Weight on one leg, other knee soft','Arms close to the body, phone held in front','Let your head float up']],
 ['At your desk',['Sit on the front half of the seat','Shoulders down, forearms supported','Ankles crossed or tucked to the side']],
 ['Walking into a room',['Take a breath and drop your shoulders first','Shorter steps on a single line','Soft face, eyes forward']],
 ['Getting out of a car',['Swing both legs out together, knees close','Plant both feet, then stand up with your back tall','Keep your bag close to your body']],
 ['Picking something up',['Bend at the knees and hips, back stays tall','One hand rests on your thigh, knees stay close','Rise smoothly instead of pulling up']],
 ['Texting or scrolling',['Lift the phone to chest height instead of dropping your head','Elbows stay close','Check the string every few messages']],
 ['Carrying a bag',['On the forearm or crook of the elbow, close to the body','Switch sides now and then','Keep that shoulder relaxed, not hiked']],
 ['Talking with friends',['Smaller, curved gestures led by the elbow','Nod and react with your face','Keep your jaw loose']]
];

let cueStyle=false;
function injectCueCSS(){
  if(cueStyle)return; cueStyle=true; let css='';
  for(const c of CUES) c.anim.forEach(([sel,o,kf,dur],i)=>{ const n=`k_${c.id}_${i}`; css+=`@keyframes ${n}{${kf}}#fig-${c.id} ${sel}{transform-origin:${o};animation:${n} ${dur||CYC+'s'} ease-in-out infinite}`; });
  const s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
}
function figSVG(c){
  return `<svg id="fig-${c.id}" class="fig" viewBox="0 0 300 340" role="img" aria-label="${esc(c.t)} animation">${c.svg}
  <text class="lab lab-h" x="150" y="334" text-anchor="middle">Common habit</text><text class="lab lab-c" x="150" y="334" text-anchor="middle">Try this</text></svg>`;
}
function paintMove(){
  injectCueCSS();
  const c=CUES.find(x=>x.id===B.cue)||CUES[0], on=!!st.habits[c.id];
  $('#bPane').innerHTML=`<div class="cuegrid">${CUES.map(x=>`<button class="cuebtn ${x.id===c.id?'on':''}" data-c="${x.id}">${st.habits[x.id]?'<i class="dotw"></i>':''}${esc(x.t)}</button>`).join('')}</div>
  <div class="grid2 movewrap"><div class="panel figpanel"><div class="figwrap" data-mode="${B.mode}">${figSVG(c)}</div>
   <div class="seg center" id="modeSeg">${[['loop','Animate'],['habit','Habit'],['cue','Try this']].map(([k,n])=>`<button class="pill ${B.mode===k?'on':''}" data-m="${k}">${n}</button>`).join('')}</div>
   <p class="mini" style="text-align:center;margin:10px 0 0"><b>Animate</b> loops between the common habit and the try-this version. <b>Habit</b> and <b>Try this</b> pause on each one so you can look closely.</p></div>
  <div class="panel"><span class="mini tagline">${c.tag}</span><h2 style="margin:2px 0 8px">${esc(c.t)}</h2><p>${esc(c.why)}</p>
   <ul class="cuelist">${c.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>
   <div class="row" style="margin-top:14px"><button class="btn ${on?'':'pink'} sm" id="btnHabit">${on?'Working on this ✓':'Work on this'}</button></div>
   <p class="mini">Cues you’re working on are used for reminders. Everything here is a suggestion, not a rulebook.</p></div></div>
  <h2 class="sec">Reminders</h2><div class="panel form">
   <div class="row"><label>Posture nudges</label><button class="switch ${st.pingOn?'on':''}" id="swPing" role="switch" aria-checked="${st.pingOn}" aria-label="Posture nudges"></button>
    <span class="mini" style="margin:0">A small banner (and a notification if you allow it) while Voicelab is open.</span></div>
   <div class="row"><label for="inPing">Every</label><select id="inPing" style="min-width:140px">${[10,15,20,30,45,60,90].map(n=>`<option value="${n}" ${st.pingEvery===n?'selected':''}>${n} minutes</option>`).join('')}</select>
    <button class="btn ghost sm" id="btnPingTest">Try one now</button></div>
   <p class="mini" style="margin:-6px 0 0">${Object.values(st.habits).some(Boolean)?'Nudges rotate through the cues you marked as “working on”.':'No cues marked yet, so nudges will rotate through all of them.'}</p></div>
  <h2 class="sec">Mirror mode</h2><div class="panel"><p class="mini" style="margin:0 0 10px">Opens your camera as a mirror with guide lines. Nothing is recorded or saved.</p><div id="mirrorBox"></div></div>
  <h2 class="sec">Everyday moments</h2><div class="cards scen">${SCEN.map(([t,ts])=>`<div class="wcard"><b>${t}</b><ul class="cuelist">${ts.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
  $$('.cuebtn').forEach(b=>b.onclick=()=>{B.cue=b.dataset.c;paintMove()});
  $$('#modeSeg button').forEach(b=>b.onclick=()=>{B.mode=b.dataset.m;$('.figwrap').dataset.mode=B.mode;$$('#modeSeg button').forEach(x=>x.classList.toggle('on',x===b))});
  $('#btnHabit').onclick=()=>{st.habits={...st.habits,[c.id]:!on};save();paintMove()};
  $('#swPing').onclick=()=>{ st.pingOn=!st.pingOn; if(st.pingOn&&'Notification' in window&&Notification.permission==='default')try{Notification.requestPermission()}catch(e){} save();startPings();paintMove() };
  $('#inPing').onchange=e=>{st.pingEvery=+e.target.value;save();startPings()};
  $('#btnPingTest').onclick=()=>sendPing(true);
  mirrorUI();
}

/* ---------- posture nudges ---------- */
let pingTimer=null, pingHide=null;
function startPings(){ clearInterval(pingTimer); pingTimer=null; if(st.pingOn)pingTimer=setInterval(()=>sendPing(false),Math.max(1,st.pingEvery)*60000); }
function sendPing(test){
  const mine=CUES.filter(c=>st.habits[c.id]), pool=mine.length?mine:CUES, c=pool[Math.floor(Math.random()*pool.length)];
  const el=$('#ping'); el.innerHTML=`<b>${esc(c.t)}</b><span>${esc(c.ping)}</span><button aria-label="Dismiss">✕</button>`; el.hidden=false; el.classList.add('on');
  el.querySelector('button').onclick=()=>{el.classList.remove('on');setTimeout(()=>el.hidden=true,250)};
  clearTimeout(pingHide); pingHide=setTimeout(()=>el.querySelector('button')&&el.querySelector('button').click(),12000);
  if(st.sound)tone(784,.18,'triangle',.08);
  if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){ try{new Notification('Voicelab: '+c.t,{body:c.ping})}catch(e){} }
}

/* ---------- mirror mode ---------- */
let mirrorStream=null;
function stopMirror(){ if(mirrorStream){mirrorStream.getTracks().forEach(t=>t.stop());mirrorStream=null} const v=$('#mirrorVid'); if(v)v.srcObject=null; }
function mirrorUI(){
  const box=$('#mirrorBox'); if(!box)return;
  box.innerHTML=`<div class="row"><button class="btn sm" id="btnMirror">Open mirror</button><span class="mini" id="mirrorMsg" style="margin:0"></span></div><div class="mirror" id="mirrorWrap" hidden><video id="mirrorVid" autoplay playsinline muted></video><div class="g g-plumb"></div><div class="g g-sh"></div><div class="g g-head"></div></div>
  <div class="seg" id="mirrorG" hidden style="margin-top:10px"><button class="pill on" data-g="plumb">Center line</button><button class="pill on" data-g="sh">Shoulder level</button><button class="pill on" data-g="head">Head line</button></div>`;
  $('#btnMirror').onclick=async()=>{
    if(mirrorStream){stopMirror();$('#mirrorWrap').hidden=true;$('#mirrorG').hidden=true;$('#btnMirror').textContent='Open mirror';return}
    try{ mirrorStream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:720}},audio:false}); $('#mirrorVid').srcObject=mirrorStream; $('#mirrorWrap').hidden=false; $('#mirrorG').hidden=false; $('#btnMirror').textContent='Close mirror'; $('#mirrorMsg').textContent='Step back so you can see your head to your hips.'; }
    catch(e){ $('#mirrorMsg').textContent=e&&e.name==='NotAllowedError'?'Camera permission was blocked. Allow it for this site and try again.':'No camera found or it could not be opened.'; }
  };
  $$('#mirrorG button').forEach(b=>b.onclick=()=>{b.classList.toggle('on');$('#mirrorWrap').classList.toggle('no-'+b.dataset.g,!b.classList.contains('on'))});
}
