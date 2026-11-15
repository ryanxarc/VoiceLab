'use strict';
/* ---------- Sing: range finder, note practice, sing-along songs, singer references ---------- */
const f2m=f=>69+12*Math.log2(f/440), m2f=m=>440*Math.pow(2,(m-69)/12);
const mName=m=>{const r=Math.round(m);return NOTE[((r%12)+12)%12]+(Math.floor(r/12)-1)};
const nameToM=s=>{const m=String(s).match(/^([A-G])([#♯b♭]?)(-?\d)$/); if(!m)return null; const pc={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+((m[2]==='b'||m[2]==='♭')?-1:m[2]?1:0); return (+m[3]+1)*12+pc};
const isBlack=m=>[1,3,6,8,10].includes(((m%12)+12)%12);
const oct=(a,b)=>{const o=(b-a)/12;return (Math.round(o*10)/10)+' octave'+(Math.abs(o-1)<.05?'':'s')};
const KB={lo:36,hi:84};   // C2 to C6
const SG={tab:'range',startedMic:false,unsub:null,raf:0,pass:null,nt:null,song:null,sel:null};
const SING_TABS=[['range','Range'],['notes','Notes'],['songs','Songs'],['singers','Singers']];
const myRange=()=>{const r=st.range; return r&&r.comfy?r:null};

/* ---------- keyboard drawing ---------- */
function kbLayout(W,lo,hi){ const whites=[]; for(let m=lo;m<=hi;m++)if(!isBlack(m))whites.push(m); const ww=W/whites.length, wi=new Map(whites.map((m,i)=>[m,i])); const xc=m=>isBlack(m)?(wi.get(m-1)+1)*ww:wi.get(m)*ww+ww/2; return {ww,wi,xc}; }
function drawKeys(c,o={}){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); if(W<10)return; const lo=KB.lo,hi=KB.hi,{ww,xc}=kbLayout(W,lo,hi), bands=o.bands||[], bh=bands.length?bands.length*17+6:0, kt=bh, kh=H-kt;
  g.font='800 10px Nunito,system-ui'; g.textBaseline='middle';
  bands.forEach((b,i)=>{ const x0=xc(clamp(b.a,lo,hi))-ww/2, x1=xc(clamp(b.b,lo,hi))+ww/2, y=3+i*17; g.fillStyle=b.c; g.globalAlpha=.85; g.beginPath(); g.roundRect(x0,y,Math.max(8,x1-x0),14,7); g.fill(); g.globalAlpha=1; g.fillStyle='#14102c'; g.textAlign='left'; g.fillText(b.label,Math.max(x0+6,2),y+7.5); });
  for(let m=lo;m<=hi;m++){ if(isBlack(m))continue; const x=xc(m)-ww/2; g.fillStyle=(o.live!=null&&Math.round(o.live)===m)?'#f5a9b8':'#e9e5f8'; g.fillRect(x+.5,kt,ww-1,kh); if(o.target===m){ g.strokeStyle='#5bcefa'; g.lineWidth=3; g.strokeRect(x+2,kt+2,ww-4,kh-4); } if(m%12===0){ g.fillStyle='#4a4290'; g.textAlign='center'; g.fillText('C'+(m/12-1),x+ww/2,kt+kh-8); } }
  for(let m=lo;m<=hi;m++){ if(!isBlack(m))continue; const x=xc(m); g.fillStyle=(o.live!=null&&Math.round(o.live)===m)?'#d4788c':(o.target===m?'#2f9fcc':'#2a2450'); g.fillRect(x-ww*.3,kt,ww*.6,kh*.6); }
  (o.marks||[]).forEach(m=>{ if(m<lo||m>hi)return; g.fillStyle='#5bcefa'; g.beginPath(); g.arc(xc(m),kt+kh*(isBlack(m)?.5:.82),Math.min(5,ww*.3),0,7); g.fill(); });
}
function keyAt(c,e){ const r=c.getBoundingClientRect(), W=r.width, {ww,xc}=kbLayout(W,KB.lo,KB.hi), x=e.clientX-r.left, y=e.clientY-r.top; let best=null,bd=1e9; for(let m=KB.lo;m<=KB.hi;m++){ if(isBlack(m)&&y>r.height*.75)continue; const d=Math.abs(xc(m)-x); const lim=isBlack(m)?ww*.3:ww*.5; if(d<lim&&d<bd){best=m;bd=d} } return best; }
const bandsFor=extra=>{ const r=myRange(), b=[]; if(r){ b.push({a:r.full[0],b:r.full[1],c:'#5bcefa',label:'Stretch '+mName(r.full[0])+'–'+mName(r.full[1])}); b.push({a:r.comfy[0],b:r.comfy[1],c:'#f5a9b8',label:'Comfortable '+mName(r.comfy[0])+'–'+mName(r.comfy[1])}); } return b.concat(extra||[]); };

/* ---------- mic + lifecycle ---------- */
async function singMic(){ Mic.fMax=1100; if(!Mic.on){ SG.startedMic=true; const ok=await Mic.start(); if(!ok){Mic.fMax=520;return false} } return true; }
function stopSing(){
  if(SG.unsub){SG.unsub();SG.unsub=null} cancelAnimationFrame(SG.raf); SG.pass=null; SG.nt=null;
  if(SG.song&&SG.song.audio){SG.song.audio.pause()} if(SG.song&&SG.song.on){ SG.song.on=false; try{Mic.stopRec()}catch(e){} } SG.song=null;
  Mic.fMax=520; if(SG.startedMic&&!liveWanted&&Mic.on)Mic.stop(); SG.startedMic=false;
}
function playRef(m,dur=1.1){ try{ const c=getCtx(), o=c.createOscillator(), g=c.createGain(), t=c.currentTime; o.type='triangle'; o.frequency.value=m2f(m); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.2,t+.03); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+.05); }catch(e){} }

/* ---------- shell ---------- */
async function renderSing(){ if(!B.loaded)await loadEntries(); paintSing(); }
function paintSing(){
  stopSing();
  $('#v-sing').innerHTML=`<header><h1>Sing</h1><p class="sub">Find your range, practice landing notes, and sing along with songs. It listens to your pitch only. It can't judge tone or technique, so stop if anything hurts or feels tight.</p></header>
  <div class="seg btabs" id="sTabs">${SING_TABS.map(([k,n])=>`<button class="pill ${SG.tab===k?'on':''}" data-t="${k}">${n}</button>`).join('')}</div><div id="sPane"></div>`;
  $$('#sTabs button').forEach(b=>b.onclick=()=>{SG.tab=b.dataset.t;paintSing()});
  ({range:paintRange,notes:paintNotes,songs:paintSongs,singers:paintSingers})[SG.tab]();
}

/* ---------- Range ---------- */
function trimEnds(a){ a=[...a].sort((x,y)=>x-y); while(a.length>2&&a[1]-a[0]>4)a.shift(); while(a.length>2&&a[a.length-1]-a[a.length-2]>4)a.pop(); return a; }
function paintRange(){
  const r=myRange();
  $('#sPane').innerHTML=`<div class="panel"><h3>Your range</h3><canvas class="kbd" id="kbd"></canvas>
   <div class="me-grid" style="margin:12px 0 0">${[['Comfortable',r?mName(r.comfy[0])+' to '+mName(r.comfy[1]):'–',r?oct(r.comfy[0],r.comfy[1]):''],['Stretch',r?mName(r.full[0])+' to '+mName(r.full[1]):'–',r?oct(r.full[0],r.full[1]):'']].map(([k,v,s])=>`<div class="read"><small>${k}</small><div class="big" style="font-size:1.5rem">${v}</div><span class="mini">${s}</span></div>`).join('')}</div>
   <p class="mini">${r?'Last updated '+fmtDay(r.date)+'. ':''}Comfortable means notes that feel easy and sustainable. Stretch means the outer edges you can reach but not live in. Range doesn't decide your voice type on its own, and it grows with practice.</p></div>
  <div class="panel" id="rpass" style="margin-top:14px"><div class="row"><button class="btn" id="btnComfy">Find my comfortable range</button><button class="btn ghost" id="btnStretch">Find my stretch range</button></div>
   <p class="mini">Headphones aren't needed here. Hum or sing on "ooh" or "mm" and slide or step up and down, holding each note for about a second. For the stretch pass, go to the edges and stop when it gets tight or strained.</p></div>`;
  drawKeys($('#kbd'),{bands:bandsFor()});
  $('#btnComfy').onclick=()=>startPass('comfy'); $('#btnStretch').onclick=()=>startPass('full');
}
async function startPass(kind){
  if(!await singMic())return;
  const P=SG.pass={kind,held:new Map(),cur:null,live:null};
  $('#rpass').innerHTML=`<div class="row" style="justify-content:space-between"><div><b>${kind==='comfy'?'Comfortable range':'Stretch range'}</b><div class="bignote" id="rNote">–</div></div><div class="row"><button class="btn pink" id="rDone">Done</button><button class="btn ghost" id="rCancel">Cancel</button></div></div>
   <p class="mini" id="rHint">${kind==='comfy'?'Slide or step down to your lowest easy note, then up to your highest easy note.':'Now go a little beyond comfortable at both ends, only as far as it feels safe.'}</p><canvas class="kbd" id="kbd2"></canvas>`;
  SG.unsub=Mic.sub(fr=>{ if(!fr.f){P.cur=null;P.live=null;return} const m=f2m(fr.f); P.live=m; const r=Math.round(m); if(Math.abs(m-r)>.45){P.cur=null;return} if(!P.cur||P.cur.r!==r)P.cur={r,t:0}; P.cur.t+=fr.dt; if(P.cur.t>=.18)P.held.set(r,(P.held.get(r)||0)+fr.dt); });
  const loop=()=>{ if(SG.pass!==P)return; SG.raf=requestAnimationFrame(loop); drawKeys($('#kbd2'),{bands:bandsFor(),live:P.live,marks:[...P.held.keys()]}); const el=$('#rNote'); if(el)el.textContent=P.live!=null?mName(P.live):'–'; }; loop();
  $('#rCancel').onclick=()=>{stopSing();paintRange()};
  $('#rDone').onclick=()=>{
    const notes=trimEnds([...P.held.entries()].filter(([,t])=>t>=.18).map(([n])=>n)); if(notes.length<3){ $('#rHint').textContent='I only heard a few notes. Try again with slower slides or longer holds on each note, and check that the mic bar moves on the Practice tab.'; return }
    const lo=notes[0], hi=notes[notes.length-1], prev=myRange(), full=prev?prev.full:[lo,hi];
    const next=kind==='comfy'?{comfy:[lo,hi],full:[Math.min(full[0],lo),Math.max(full[1],hi)]}:{comfy:prev?prev.comfy:[lo,hi],full:[Math.min(full[0],lo),Math.max(full[1],hi)]};
    next.date=today(); if(kind==='comfy'&&prev)next.comfy=[lo,hi]; st.range=next; save(); stopSing(); toast('Saved your range'); paintRange();
  };
}

/* ---------- Notes (hold-the-note trainer) ---------- */
const SEQS={'One note':[0],'Major scale':[0,2,4,5,7,9,11,12],'Minor scale':[0,2,3,5,7,8,10,12],'Pentatonic':[0,2,4,7,9,12],'Arpeggio':[0,4,7,12,7,4,0]};
const NS={seq:'Major scale',root:null,anyOct:true,hearFirst:true};
function paintNotes(){
  const r=myRange(); if(NS.root==null)NS.root=r?Math.round((r.comfy[0]+Math.min(r.comfy[1],r.comfy[0]+14))/2)-0:57;
  const span=Math.max(...SEQS[NS.seq]); if(r&&NS.root+span>r.comfy[1])NS.root=Math.max(r.comfy[0],r.comfy[1]-span);
  $('#sPane').innerHTML=`<div class="panel"><div class="row"><label>Exercise</label><div class="seg" id="nSeq">${Object.keys(SEQS).map(k=>`<button class="pill ${NS.seq===k?'on':''}" data-s="${k}">${k}</button>`).join('')}</div></div>
   <div class="row" style="margin-top:10px"><label>Start note</label><b id="nRoot">${mName(NS.root)}</b><span class="mini" style="margin:0">Tap a key to choose it.</span></div>
   <canvas class="kbd" id="kbdN"></canvas>
   <div class="row" style="margin-top:10px"><label style="min-width:auto"><input type="checkbox" id="nAny" ${NS.anyOct?'checked':''}> Any octave counts</label><label style="min-width:auto"><input type="checkbox" id="nHear" ${NS.hearFirst?'checked':''}> Play each note first</label><button class="btn" id="nGo">Start</button></div>
   <p class="mini">Use headphones if you can: the reference tone can leak into the mic. The mic pauses for a moment while each tone plays.</p></div><div class="panel" id="nLive" style="margin-top:14px" hidden></div>`;
  const draw=()=>drawKeys($('#kbdN'),{bands:bandsFor(),target:NS.root}); draw();
  $('#kbdN').onclick=e=>{const m=keyAt($('#kbdN'),e); if(m==null)return; NS.root=m; $('#nRoot').textContent=mName(m); playRef(m,.8); draw()};
  $$('#nSeq button').forEach(b=>b.onclick=()=>{NS.seq=b.dataset.s;paintNotes()});
  $('#nAny').onchange=e=>NS.anyOct=e.target.checked; $('#nHear').onchange=e=>NS.hearFirst=e.target.checked; $('#nGo').onclick=startNotes;
}
async function startNotes(){
  if(!await singMic())return;
  const seq=SEQS[NS.seq].map(i=>NS.root+i), T=SG.nt={seq,i:0,hold:0,res:[],start:now(),mute:0,err:null,m:null,done:false}, box=$('#nLive'); box.hidden=false;
  box.innerHTML=`<div class="row" style="justify-content:space-between"><div><small class="mini">Target</small><div class="bignote" id="nTarget">–</div></div><div style="text-align:center"><small class="mini">You</small><div class="bignote" id="nYou">–</div></div><button class="btn ghost" id="nStop">Stop</button></div>
   <div class="meter"><i class="mid"></i><b id="nNeedle"></b></div><div class="mini" id="nTxt" style="text-align:center">Sing the target note and hold it steady for about a second.</div><div id="nSteps" class="nsteps"></div><canvas class="kbd" id="kbdL" style="margin-top:10px"></canvas>`;
  const target=()=>T.seq[T.i], setTarget=()=>{ T.hold=0; T.start=now(); $('#nTarget').textContent=mName(target()); if(NS.hearFirst){ playRef(target(),.9); T.mute=now()+1.05 } $('#nSteps').innerHTML=T.seq.map((m,i)=>`<span class="${i<T.i?'done':i===T.i?'cur':''}">${mName(m)}</span>`).join(''); };
  setTarget();
  SG.unsub=Mic.sub(fr=>{ if(T.done||now()<T.mute||!fr.f){T.m=null;if(fr.f)return;T.hold=Math.max(0,T.hold-fr.dt);return} const m=f2m(fr.f); T.m=m; let e=(m-target())*100; if(NS.anyOct)e=((e%1200)+1800)%1200-600; T.err=e; if(Math.abs(e)<=30)T.hold+=fr.dt; else T.hold=Math.max(0,T.hold-fr.dt*2);
    if(T.hold>=.8){ T.res.push({m:target(),sec:now()-T.start}); sfx.ok(); if(T.i>=T.seq.length-1){T.done=true;finishNotes()} else {T.i++;setTarget();T.mute=Math.max(T.mute,now()+.35)} } });
  const loop=()=>{ if(SG.nt!==T)return; SG.raf=requestAnimationFrame(loop); const ne=$('#nNeedle'); if(!ne)return; const e=T.err!=null&&T.m!=null?clamp(T.err,-100,100):null; ne.style.left=e==null?'50%':(50+e/2)+'%'; ne.style.opacity=e==null?.2:1; ne.className=e!=null&&Math.abs(e)<=30?'ok':''; $('#nYou').textContent=T.m!=null?mName(T.m):'–'; $('#nTxt').textContent=T.m==null?'Sing the target note and hold it steady for about a second.':Math.abs(T.err)<=30?'Hold it there…':(T.err>0?'A little sharp. Ease it down.':'A little flat. Float it up.');
    drawKeys($('#kbdL'),{bands:bandsFor(),live:T.m,target:target()}); }; loop();
  $('#nStop').onclick=()=>{stopSing();$('#nLive').hidden=true};
}
function finishNotes(){
  const T=SG.nt, avg=T.res.reduce((a,r)=>a+r.sec,0)/T.res.length, quick=T.res.filter(r=>r.sec<4).length;
  $('#nLive').innerHTML=`<h3>Nicely done</h3><p>You landed and held ${T.res.length} note${T.res.length===1?'':'s'}. On average it took about ${avg.toFixed(1)} seconds per note, and ${quick} of ${T.res.length} came within 4 seconds.</p><p class="mini">${avg<2.5?'That is quick. Try a harder exercise or a different start note.':'Landing takes practice. Try humming the note softly first, then opening to "ah", and let the pitch settle instead of chasing it.'}</p><div class="row"><button class="btn" id="nAgain">Go again</button></div>`;
  $('#nAgain').onclick=()=>{stopSing();paintNotes()}; stopSing();
}

/* ---------- singing stats + coach ---------- */
function singStats(frames,range){
  const v=frames.filter(f=>f.f>0); const vt=v.reduce((a,f)=>a+f.dt,0); if(vt<1)return {vt,pct:0,lo:null,hi:null,avg:null,steady:0,cents:null,comfy:null,above:0,below:0,beyond:0,vibPct:0,vibRate:null,vibCents:null};
  const ms=v.map(f=>f2m(f.f)), sorted=[...ms].sort((a,b)=>a-b), q=p=>sorted[Math.min(sorted.length-1,Math.max(0,Math.round(p*(sorted.length-1))))];
  const avg=ms.reduce((a,b)=>a+b,0)/ms.length;
  // sustained segments: contiguous voiced frames that stay within one semitone of their running mean for 0.5 s or more
  const segs=[]; let cur=null; for(let i=0;i<frames.length;i++){ const f=frames[i]; if(!f.f){ if(cur&&f.t-cur.last>.12){segs.push(cur);cur=null} continue } const m=f2m(f.f); if(cur&&f.t-cur.last<=.12&&Math.abs(m-cur.sum/cur.n)<1){cur.n++;cur.sum+=m;cur.last=f.t;cur.m.push(m);cur.dt+=f.dt} else { if(cur)segs.push(cur); cur={n:1,sum:m,last:f.t,m:[m],dt:f.dt} } } if(cur)segs.push(cur);
  let held=0,steady=0,vibT=0,rateSum=0,centSum=0,devSum=0,devN=0;
  for(const s of segs.filter(s=>s.dt>=.5)){ held+=s.dt; const n=s.m.length, w=Math.max(3,Math.round(n*(.4/s.dt))); const dm=s.m.map((m,i)=>{let a=0,c=0;for(let j=Math.max(0,i-w);j<=Math.min(n-1,i+w);j++){a+=s.m[j];c++} return (m-a/c)*100});
    let cross=0; for(let i=1;i<n;i++)if((dm[i]>0)!==(dm[i-1]>0))cross++; const rate=cross/2/s.dt, peak=dm.reduce((a,b)=>a+Math.abs(b),0)/n*Math.PI/2, mean=s.sum/n; devSum+=Math.abs(mean-Math.round(mean))*100*s.dt; devN+=s.dt;
    if(rate>=4&&rate<=8.5&&peak>=15&&peak<=180){vibT+=s.dt;rateSum+=rate*s.dt;centSum+=peak*s.dt} else if(peak<30)steady+=s.dt; }
  const R=range||myRange(), c=R?R.comfy:null, fl=R?R.full:null; let inC=0,ab=0,be=0,bey=0; if(c) ms.forEach(m=>{ if(m>=c[0]-.5&&m<=c[1]+.5)inC++; else if(m>c[1])ab++; else be++; if(fl&&(m>fl[1]+.5||m<fl[0]-.5))bey++; });
  return {vt:+vt.toFixed(1),lo:+q(.03).toFixed(1),hi:+q(.97).toFixed(1),avg:+avg.toFixed(1),pct:+((steady+vibT)/vt*100).toFixed(1),steady:+(steady/vt*100).toFixed(1),cents:devN?+(devSum/devN).toFixed(1):null,
    comfy:c?+(inC/ms.length*100).toFixed(1):null,above:c?+(ab/ms.length*100).toFixed(1):0,below:c?+(be/ms.length*100).toFixed(1):0,beyond:fl?+(bey/ms.length*100).toFixed(1):0,vibPct:held?+(vibT/held*100).toFixed(1):0,vibRate:vibT?+(rateSum/vibT).toFixed(1):null,vibCents:vibT?Math.round(centSum/vibT):null,held:+held.toFixed(1)};
}
function coachSing(s,dur){
  if(!s||s.vt<2) return {head:'Short sample',tone:'mid',tips:[{k:'flow',t:'Not much singing in this one. Try again and sing for longer, even just a verse or a few notes.',why:`Only about ${(s?s.vt:0).toFixed(1)} s of pitched sound was detected.`}]};
  const tips=[], P=(k,t,why)=>tips.push({k,t,why});
  if(s.comfy!=null){
    if(s.comfy>=80)P('pitch','Nearly all of this sat in your comfortable range. That is a great place to build steadiness.',`${Math.round(s.comfy)}% of your singing was inside your comfortable range.`);
    else if(s.above>=20)P('ease','A good chunk of this sat above your comfortable range. Notes up there are not a test of effort. Try a lower key, take that line down an octave, or come at it lighter, and rest if you feel any squeeze.',`${Math.round(s.above)}% above your comfortable range, ${Math.round(s.below)}% below.`);
    else if(s.below>=20)P('pitch','Some of this dipped below your comfortable range. Notes down there often get breathy or quiet. A little more breath support or a higher key can make them easier.',`${Math.round(s.below)}% below your comfortable range.`);
    else P('pitch','Mostly in your comfortable range, with a few notes at the edges. Nice.',`${Math.round(s.comfy)}% inside your comfortable range.`);
    if(s.beyond>=5)P('ease','You touched notes beyond your stretch range. That is how range grows, but keep it short and take a break afterward.',`${Math.round(s.beyond)}% of your singing was beyond your saved stretch range.`);
  } else P('pitch','Run the Range finder first and I can tell you how this fit your voice.',`Your singing spanned about ${mName(s.lo)} to ${mName(s.hi)}.`);
  if(s.held>=2){
    if(s.pct>=55)P('pitch','Your held notes were steady, with little wobble or sliding.',`${Math.round(s.pct)}% of your singing was steady or had even vibrato.`);
    else if(s.pct<25)P('flow','Your long notes moved around quite a bit. Pick a few notes in the Notes tab, land softly, and let each one settle before moving on.',`${Math.round(s.pct)}% of your singing was steady.`);
  }
  if(s.vibPct>=30&&s.vibRate){ if(s.vibRate>=4.5&&s.vibRate<=7)P('pitch',`You had a natural vibrato of about ${s.vibRate} waves per second. That is a lovely, relaxed range. Don't force it, it appears on its own when you are relaxed.`,`Vibrato in ${Math.round(s.vibPct)}% of your held notes, about ${s.vibRate} Hz and ±${s.vibCents} cents.`); else if(s.vibRate>7)P('ease','There was a fast wobble on some held notes. That often means tension. Relax your jaw, soften your belly and let the breath flow steadily.',`About ${s.vibRate} waves per second.`); else P('flow','There was a slow wave on some held notes. A slightly steadier breath flow can even it out.',`About ${s.vibRate} waves per second.`); }
  if(s.cents!=null&&s.held>=2){ if(s.cents<=15)P('pitch','Your notes landed close to the center of each pitch.',`On average you were ${Math.round(s.cents)} cents from the nearest note on held notes.`); else if(s.cents>=30)P('flow','Many notes landed between pitches. Slow practice in the Notes tab helps your ear and voice line up.',`On average you were ${Math.round(s.cents)} cents from the nearest note (100 cents is a semitone).`); }
  if(dur>8&&s.vt/dur<.35)P('flow','There was a lot of silence in this one. If that was breath planning, great. Otherwise try to sing through the phrases.',`About ${Math.round(s.vt/dur*100)}% of the take had pitched sound.`);
  const order={pitch:0,ease:1,flow:2,res:3}, out=tips.sort((a,b)=>order[a.k]-order[b.k]).slice(0,4);
  const comfy=s.comfy==null||s.comfy>=70, easy=tips.some(t=>t.k==='ease');
  return {head:easy?'Good singing, with one thing to ease':comfy&&s.pct>=45?'Lovely and steady':'Good practice take',tone:easy?'mid':'good',tips:out};
}

/* ---------- Songs ---------- */
async function loadTracks(){ const r=await Store.call('GET','/api/tracks'); return Array.isArray(r)?r:[]; }
async function paintSongs(){
  $('#sPane').innerHTML=`<div class="panel"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">Sing along</h3><span class="mini" style="margin:0">Add an audio file from your computer (mp3, m4a, wav, ogg or flac). It stays on this computer. Use headphones so the song doesn't leak into the mic.</span></div>
   <label class="btn sm" for="trkFile" style="cursor:pointer">Add a song</label><input type="file" id="trkFile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" hidden></div><div id="trkList" style="margin-top:12px"></div></div>
   <div class="panel" id="songBox" style="margin-top:14px" hidden></div>
   <div class="panel" style="margin-top:14px"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">My singing takes</h3><div class="row" style="gap:10px"><span class="mini" id="slibCount" style="margin:0"></span><button class="btn ghost sm" id="slibClean">Clean up</button></div></div>
    <div class="seg" id="slibCleanRow" hidden style="margin-bottom:10px"><button class="pill" data-c="old">Delete older than 30 days</button><button class="pill" data-c="all">Delete all singing takes</button></div>
    <div id="slibTrendWrap" hidden><p class="mini" style="margin:0 0 6px">Steady held notes, take by take</p><canvas id="slibTrend" style="height:150px"></canvas></div><div id="slib"></div></div>`;
  $('#trkFile').onchange=async e=>{ const f=e.target.files[0]; if(!f)return; const ext=(f.name.split('.').pop()||'').toLowerCase(); if(!['mp3','m4a','wav','ogg','flac','aac','webm'].includes(ext)){toast('Pick an mp3, m4a, wav, ogg or flac file.');return} if(f.size>200e6){toast('That file is over 200 MB.');return}
    toast('Adding…'); try{ const r=await fetch('/api/tracks?ext='+ext+'&name='+encodeURIComponent(f.name.replace(/\.[^.]+$/,'')),{method:'POST',headers:{'X-Voicelab':'1','X-Profile':String(st.pid||''),'Content-Type':'application/octet-stream'},body:f}); if(!r.ok)throw 0; toast('Song added'); drawTrackList(); }catch(err){toast('Could not add that file.')} e.target.value=''; };
  $('#slibClean').onclick=()=>{$('#slibCleanRow').hidden=!$('#slibCleanRow').hidden};
  $$('#slibCleanRow .pill').forEach(b=>b.onclick=async()=>{ const all=b.dataset.c==='all'; if(!confirm(all?'Delete ALL singing takes and their audio files?':'Delete every singing take older than 30 days?'))return; if(Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null} const r=await Store.call('POST','/api/takes/cleanup',all?{all:true,kind:'sing'}:{older_than_days:30,kind:'sing'}); toast(r?`Deleted ${r.deleted} take${r.deleted===1?'':'s'}, freed ${mb(r.freed)}`:'Clean up failed'); $('#slibCleanRow').hidden=true; renderSingLib(); });
  drawTrackList(); renderSingLib();
}
async function drawTrackList(){
  const list=await loadTracks(), el=$('#trkList'); if(!el)return;
  el.innerHTML=list.length?list.map(t=>`<div class="prow" style="margin-bottom:8px"><div><b>${esc(t.name)}</b><small>${mb(t.bytes||0)}</small></div><div class="row" style="gap:8px"><button class="btn sm" data-a="sing" data-id="${t.id}">Sing along</button><button class="btn ghost sm" data-a="del" data-id="${t.id}">Remove</button></div></div>`).join(''):'<p class="mini">No songs yet. Add one to sing along with it. Your voice is recorded on its own, without the song.</p>';
  $$('#trkList [data-a=sing]').forEach(b=>b.onclick=()=>openSong(list.find(t=>t.id===+b.dataset.id)));
  $$('#trkList [data-a=del]').forEach(b=>b.onclick=async()=>{ if(!confirm('Remove this song from Voicelab? Your own recordings of it stay.'))return; await Store.call('DELETE','/api/tracks/'+b.dataset.id); drawTrackList(); });
}
function openSong(t){
  const box=$('#songBox'); box.hidden=false; if(SG.song&&SG.song.audio)SG.song.audio.pause();
  const S=SG.song={t,audio:new Audio('/tracks/'+encodeURIComponent(t.file)),on:false,frames:[],t0:0}; S.audio.preload='auto';
  box.innerHTML=`<div class="row" style="justify-content:space-between"><div><small class="mini">Now singing along to</small><h3 style="margin:0">${esc(t.name)}</h3></div><div class="row"><button class="btn pink" id="sgGo">Start</button><button class="btn ghost" id="sgClose">Close</button></div></div>
   <p class="mini">Put on headphones first. Press Start and the song plays while your voice is tracked and recorded (your voice only).</p><canvas class="ribbon" id="ribbon"></canvas><div class="row" style="justify-content:space-between"><span class="bignote" id="sgNote">–</span><span class="mini" id="sgMsg" style="margin:0"></span></div><div id="sgCoach"></div>`;
  $('#sgClose').onclick=()=>{ stopSing(); box.hidden=true };
  $('#sgGo').onclick=()=>S.on?endSong(true):beginSong();
  const loop=()=>{ if(SG.song!==S)return; SG.raf=requestAnimationFrame(loop); drawRibbon($('#ribbon'),S); const l=Mic.hist[Mic.hist.length-1]; $('#sgNote').textContent=l&&l.f&&now()-l.t<.3?mName(f2m(l.f)):'–'; if(S.on)$('#sgMsg').textContent=fmtDur(S.audio.currentTime)+' / '+fmtDur(S.audio.duration||0); }; loop();
}
async function beginSong(){
  const S=SG.song; if(!await singMic())return; S.frames=[]; $('#sgCoach').innerHTML=''; S.on=true; S.t0=now(); $('#sgGo').textContent='Stop';
  Mic.startRec(); SG.unsub=Mic.sub(fr=>{ S.frames.push({t:fr.t-S.t0,dt:fr.dt,f:fr.f}); });
  S.audio.currentTime=0; try{ await S.audio.play() }catch(e){ $('#sgMsg').textContent='The song would not play in this browser.'; S.on=false; $('#sgGo').textContent='Start'; return }
  S.audio.onended=()=>endSong(false);
}
async function endSong(){
  const S=SG.song; if(!S||!S.on)return; S.on=false; S.audio.pause(); if(SG.unsub){SG.unsub();SG.unsub=null} const dur=now()-S.t0; $('#sgGo').textContent='Start'; const blob=await Mic.stopRec();
  const s=singStats(S.frames); $('#sgCoach').innerHTML=coachHTML(coachSing(s,dur));
  if(blob&&dur>=3&&s.vt>=1){ await saveTake(blob,S.frames,dur,s,{kind:'sing',song:S.t.name}); $('#sgMsg').textContent='Saved to My singing takes below.'; } else $('#sgMsg').textContent=dur<3?'Too short to save.':'I did not hear much singing, so nothing was saved.';
}
function drawRibbon(c,S){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); if(W<10)return; const r=myRange(), lo=(r?r.full[0]:48)-3, hi=(r?r.full[1]:78)+3, Y=m=>H-8-(m-lo)/(hi-lo)*(H-16), win=10, t1=now();
  g.fillStyle='#171236'; g.fillRect(0,0,W,H); if(r){ g.fillStyle='rgba(245,169,184,.16)'; g.fillRect(0,Y(r.comfy[1]+.5),W,Y(r.comfy[0]-.5)-Y(r.comfy[1]+.5)); }
  g.strokeStyle='rgba(169,163,212,.18)'; g.fillStyle='rgba(169,163,212,.8)'; g.font='700 10px sans-serif'; g.textAlign='left'; for(let m=Math.ceil(lo);m<=hi;m++){ if(m%12===0){ g.beginPath(); g.moveTo(0,Y(m)); g.lineTo(W,Y(m)); g.stroke(); g.fillText('C'+(m/12-1),3,Y(m)-3); } }
  let prev=null; g.lineWidth=3; g.lineCap='round'; for(const f of Mic.hist){ if(!f.f||t1-f.t>win){prev=null;continue} const m=f2m(f.f), x=W*(1-(t1-f.t)/win), y=Y(m); const col=!r?'#f5a9b8':(m>=r.comfy[0]-.5&&m<=r.comfy[1]+.5)?'#f5a9b8':(m>=r.full[0]-.5&&m<=r.full[1]+.5)?'#5bcefa':'#ff7a90'; if(prev&&x-prev.x<30){ g.strokeStyle=col; g.beginPath(); g.moveTo(prev.x,prev.y); g.lineTo(x,y); g.stroke(); } prev={x,y}; }
}
function drawSingTake(c,t,playT){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); if(W<4)return; const s=t.stats||{}, r=myRange(), lo=(s.lo!=null?s.lo:48)-2, hi=Math.max((s.hi!=null?s.hi:72)+2,lo+8), Y=m=>H-4-(m-lo)/(hi-lo)*(H-8), dur=Math.max(t.dur,1), X=x=>x/dur*(W-4)+2;
  g.fillStyle='#171236'; g.fillRect(0,0,W,H); if(r){ g.fillStyle='rgba(245,169,184,.18)'; g.fillRect(0,Y(r.comfy[1]+.5),W,Math.max(2,Y(r.comfy[0]-.5)-Y(r.comfy[1]+.5))); }
  g.lineWidth=2.5; g.lineCap='round'; let prev=null; for(const [tt,f] of t.pts){ if(!f){prev=null;continue} const m=f2m(f), x=X(tt), y=Y(m); if(prev&&tt-prev.t<.35){ g.strokeStyle=(r&&m>=r.comfy[0]-.5&&m<=r.comfy[1]+.5)||!r?'#f5a9b8':(m>=r.full[0]-.5&&m<=r.full[1]+.5)?'#5bcefa':'#ff7a90'; g.beginPath(); g.moveTo(prev.x,prev.y); g.lineTo(x,y); g.stroke(); } prev={x,y,t:tt}; }
  if(playT!=null){ g.strokeStyle='#fff'; g.lineWidth=2; g.beginPath(); g.moveTo(X(playT),0); g.lineTo(X(playT),H); g.stroke(); }
}
async function renderSingLib(){
  const el=$('#slib'); if(!el)return; const all=await Lib.all(); Lib.map=new Map(all.map(t=>[t.id,t])); const takes=all.filter(t=>t.kind==='sing');
  $('#slibCount').textContent=takes.length?takes.length+(takes.length===1?' take':' takes')+' · '+mb(takes.reduce((a,t)=>a+(t.bytes||0),0)):''; $('#slibTrendWrap').hidden=takes.length<2;
  if(!takes.length){ el.innerHTML='<p class="mini">No singing takes yet. Sing along to a song and each take is saved here, separate from your talking recordings.</p>'; return }
  let h='',cur=''; takes.forEach(t=>{ const d=dayLabel(t.ts); if(d!==cur){h+=`<h4 class="day-h">${d}</h4>`;cur=d} const s=t.stats||{};
    h+=`<div class="take" data-id="${t.id}"><div class="take-top"><div><b>${esc(t.song||'Singing')} · ${stamp(t.ts)}</b><small title="${esc(t.file)}">${fmtDur(t.dur)} · ${mb(t.bytes||0)}</small></div><div class="take-btns"><button class="btn sm" data-a="play" style="box-shadow:0 4px 0 var(--blue-d)">Play</button><a class="btn ghost sm" href="${recUrl(t)}" download="${esc(t.file.split('/').pop())}">Download</a><button class="btn ghost sm" data-a="del">Delete</button></div></div>
    <div class="stats">${[['Range used',s.lo!=null?mName(s.lo)+'–'+mName(s.hi):'–'],['Steady',Math.round(s.pct||0)+'%'],['In comfy range',s.comfy==null?'–':Math.round(s.comfy)+'%'],['Vibrato',s.vibPct>=30&&s.vibRate?s.vibRate+' Hz':'none']].map(([k,v])=>`<div class="stat" title="${esc(STAT_HELP[k]||'')}"><b>${v}</b><small>${k}</small></div>`).join('')}</div>
    <div class="coachslot" data-id="${t.id}"><button class="btn ghost sm" data-a="tips">Feedback</button></div><canvas class="mini-g" data-id="${t.id}"></canvas></div>`; });
  el.innerHTML=h;
  $$('#slib .take').forEach(row=>{ const id=+row.dataset.id; row.querySelector('[data-a=play]').onclick=()=>playTake(id);
    row.querySelector('[data-a=del]').onclick=async()=>{ if(!confirm('Delete this recording? The audio file is removed too.'))return; if(Lib.curId===id&&Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null} await Store.call('DELETE','/api/takes/'+id); renderSingLib(); };
    row.querySelector('[data-a=tips]').onclick=()=>{ const t=Lib.map.get(id); row.querySelector('.coachslot').innerHTML=coachHTML(coachSing(t.stats,t.dur)); };
    const cv=row.querySelector('canvas'); cv.onclick=e=>{ const t=Lib.map.get(id),r=cv.getBoundingClientRect(); playTake(id,clamp((e.clientX-r.left)/r.width*t.dur,0,t.dur)); }; });
  $$('#slib canvas.mini-g').forEach(c=>drawSingTake(c,Lib.map.get(+c.dataset.id),null)); drawTrend($('#slibTrend'),[...takes].reverse()); setPlayBtns();
}

/* ---------- Singers (published ranges as a rough reference, plus your own) ---------- */
const REF_SINGERS=[
 {id:'harry',name:'Debbie Harry',lo:'E3',hi:'A5',basis:'Notes across the Blondie songs charted at Singing Carrots, from E3 in "One Way or Another" up to A5 in "Atomic". Other sources call her a contralto with about two and a half octaves.',srcs:[['Singing Carrots: dance rock chart','https://singingcarrots.com/song-chart-style/dance-rock'],['Open Culture','https://www.openculture.com/2019/04/hear-debbie-harrys-stunning-ethereal-vocal-tracks-from-heart-of-glass-call-me-rapture-and-one-way-or-another.html']]},
 {id:'benatar',name:'Pat Benatar',lo:'F3',hi:'B5',basis:'Notes across her songs charted at Singing Carrots, from F3 in "We Belong" up to B5 in "All Fired Up". Commonly described as a mezzo-soprano.',srcs:[['Singing Carrots: arena rock chart','https://singingcarrots.com/song-chart-style-voice/arena-rock/contralto'],['Singing Carrots: hard rock chart','https://singingcarrots.com/song-chart-style-voice/hard-rock/soprano']]},
 {id:'madonna',name:'Madonna',lo:'G2',hi:'B5',basis:'A single fan-site estimate of about three octaves, mezzo-soprano. Treat it as rough.',srcs:[['BecomeSingers','https://becomesingers.com/singer-success/about-madonna-vocal-ability']]}
];
const hue=s=>{let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))%360;return h};
const initials=n=>n.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'?';
const singerAvatar=(name,photo,size=56)=>photo?`<img class="savatar" src="/photos/${encodeURIComponent(photo)}" alt="" style="width:${size}px;height:${size}px">`:`<span class="avatar" style="--c:hsl(${hue(name)} 70% 75%);width:${size}px;height:${size}px;font-size:${size*.4}px">${esc(initials(name))}</span>`;
function allSingers(){ const ents=byType('singer'); return REF_SINGERS.map(s=>{const o=ents.find(e=>e.data.ref===s.id); return {...s,m0:nameToM(s.lo),m1:nameToM(s.hi),photo:o&&o.data.photo,eid:o&&o.id,builtin:true}}).concat(ents.filter(e=>!e.data.ref).map(e=>({id:'c'+e.id,eid:e.id,name:e.data.name,lo:e.data.lo,hi:e.data.hi,m0:nameToM(e.data.lo),m1:nameToM(e.data.hi),basis:e.data.notes||'Added by you.',srcs:e.data.src?[['Wikipedia',e.data.src]]:[],photo:e.data.photo,builtin:false}))); }
const noteOpts=(sel)=>{let h='';for(let m=KB.lo-12;m<=KB.hi+12;m++)h+=`<option ${mName(m)===sel?'selected':''}>${mName(m)}</option>`;return h};
function overlapLine(s){ const r=myRange(); if(!r||s.m0==null)return 'Run the Range finder to compare your range with theirs.'; const a=Math.max(s.m0,r.full[0]),b=Math.min(s.m1,r.full[1]), ov=Math.max(0,b-a), span=s.m1-s.m0||1, ca=Math.max(s.m0,r.comfy[0]), cb=Math.min(s.m1,r.comfy[1]), cov=Math.max(0,cb-ca);
  const shift=Math.round(((s.m0+s.m1)/2)-((r.full[0]+r.full[1])/2)); const dir=shift===0?'about the same place':`about ${Math.abs(shift)} semitone${Math.abs(shift)===1?'':'s'} ${shift>0?'higher':'lower'} than yours`; return `Your comfortable range covers about ${Math.round(cov/span*100)}% of theirs, and your stretch range about ${Math.round(ov/span*100)}%. Their range sits ${dir}.`; }
function paintSingers(){
  const list=allSingers(); if(!SG.sel||!list.find(s=>s.id===SG.sel))SG.sel=list[0].id; const sel=list.find(s=>s.id===SG.sel);
  $('#sPane').innerHTML=`<div class="panel"><canvas class="kbd" id="kbdS"></canvas><p class="mini" style="margin-top:8px">${esc(overlapLine(sel))}</p><p class="mini">These are rough, published approximations of the notes people have sung, not exact limits. They vary by source and by studio versus live. Use them for orientation.</p></div>
  <div class="singers">${list.map(s=>`<div class="scard ${s.id===SG.sel?'on':''}" data-id="${s.id}"><div class="row" style="flex-wrap:nowrap;gap:12px">${singerAvatar(s.name,s.photo)}<div><b>${esc(s.name)}</b><small>${s.lo}–${s.hi}${s.m0!=null?' · '+oct(s.m0,s.m1):''}</small></div></div>
   <p class="mini">${esc(s.basis)}</p>${s.srcs.length?`<p class="mini">${s.srcs.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join(' · ')}</p>`:''}
   <div class="row" style="gap:8px"><label class="btn ghost sm" for="ph-${s.id}" style="cursor:pointer">${s.photo?'Change photo':'Add my own photo'}</label><input type="file" id="ph-${s.id}" accept="image/png,image/jpeg,image/webp" hidden data-id="${s.id}">${s.photo?`<button class="btn ghost sm" data-a="nophoto" data-id="${s.id}">Remove photo</button>`:''}${s.builtin?'':`<button class="btn ghost sm" data-a="delsinger" data-id="${s.id}">Delete</button>`}</div></div>`).join('')}</div>
  <h2 class="sec">Look up a singer</h2><div class="panel"><div class="row"><input type="text" id="lkQ" placeholder="Singer's name" style="min-width:220px"><button class="btn sm" id="lkGo">Search Wikipedia</button></div>
   <p class="mini">This sends only the name you type to Wikipedia, and reads back any voice type or note range the article states. Many articles don't give exact notes. For a bigger ranges database you can browse, see <a href="https://singingcarrots.com/" target="_blank" rel="noopener noreferrer">Singing Carrots</a>.</p><div id="lkRes"></div></div>
  <h2 class="sec">Add a singer</h2><div class="panel"><div class="row"><input type="text" id="sgName" placeholder="Name" style="min-width:180px"><label for="sgLo" style="min-width:auto">Low</label><select id="sgLo" style="min-width:90px">${noteOpts('A2')}</select><label for="sgHi" style="min-width:auto">High</label><select id="sgHi" style="min-width:90px">${noteOpts('A4')}</select></div>
   <div class="row" style="margin-top:10px"><input type="text" id="sgNotes" placeholder="Where the range came from (optional)" style="min-width:300px"><button class="btn sm" id="sgAdd">Add</button></div></div>`;
  const b=[{a:sel.m0,b:sel.m1,c:'#ffd166',label:sel.name+' '+sel.lo+'–'+sel.hi}]; drawKeys($('#kbdS'),{bands:b.concat(bandsFor())});
  $$('.scard').forEach(el=>el.onclick=e=>{ if(e.target.closest('a,label,button,input'))return; SG.sel=el.dataset.id; paintSingers(); });
  $$('.scard input[type=file]').forEach(inp=>inp.onchange=async()=>{ const f=inp.files[0]; if(!f)return; const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[f.type]; if(!ext){toast('Use a PNG, JPG or WebP image.');return} if(f.size>8e6){toast('That image is over 8 MB.');return}
    const r=await fetch('/api/photos?ext='+ext,{method:'POST',headers:{'X-Voicelab':'1','X-Profile':String(st.pid||''),'Content-Type':'application/octet-stream'},body:f}); if(!r.ok){toast('Could not save the photo.');return} const {file}=await r.json(); await setSingerPhoto(inp.dataset.id,file); paintSingers(); });
  $$('[data-a=nophoto]').forEach(bt=>bt.onclick=async()=>{ await setSingerPhoto(bt.dataset.id,null); paintSingers(); });
  $$('[data-a=delsinger]').forEach(bt=>bt.onclick=async()=>{ const s=list.find(x=>x.id===bt.dataset.id); if(!confirm('Delete '+s.name+'?'))return; await delEntry(s.eid); SG.sel=null; paintSingers(); });
  $('#lkGo').onclick=wikiSearch; $('#lkQ').onkeydown=e=>{if(e.key==='Enter')wikiSearch()};
  $('#sgAdd').onclick=async()=>{ const n=$('#sgName').value.trim(), lo=$('#sgLo').value, hi=$('#sgHi').value; if(!n){toast('Type a name.');return} if(nameToM(lo)>=nameToM(hi)){toast('The high note should be above the low note.');return} if(await addEntry('singer',today(),{name:n.slice(0,60),lo,hi,notes:$('#sgNotes').value.trim().slice(0,200)})){SG.sel='c'+B.entries[B.entries.length-1].id; paintSingers();} };
}
async function setSingerPhoto(id,file){
  const s=allSingers().find(x=>x.id===id); if(!s)return;
  if(s.builtin){ if(s.eid){ if(file){ await Store.call('PUT','/api/entries/'+s.eid,{day:today(),data:{ref:id,photo:file}}); const e=B.entries.find(x=>x.id===s.eid); e.data={ref:id,photo:file}; } else await delEntry(s.eid); } else if(file) await addEntry('singer',today(),{ref:id,photo:file}); }
  else { const e=B.entries.find(x=>x.id===s.eid); const d={...e.data}; if(file)d.photo=file; else delete d.photo; await Store.call('PUT','/api/entries/'+s.eid,{day:e.day,data:d}); e.data=d; }
}

/* ---------- Wikipedia lookup ---------- */
async function wikiSearch(){
  const q=$('#lkQ').value.trim(), box=$('#lkRes'); if(q.length<2)return; box.innerHTML='<p class="mini">Searching…</p>';
  const r=await Store.call('GET','/api/lookup?q='+encodeURIComponent(q));
  if(!Array.isArray(r)){ box.innerHTML='<p class="mini">Could not reach Wikipedia. Check your internet connection and that the Voicelab server is running.</p>'; return }
  box.innerHTML=r.length?r.map((x,i)=>`<button class="lkitem" data-i="${i}"><b>${esc(x.title)}</b><small>${esc(x.desc)}</small></button>`).join(''):'<p class="mini">No matches.</p>';
  $$('#lkRes .lkitem').forEach(b=>b.onclick=()=>wikiDetail(r[+b.dataset.i].title));
}
const VOICE_TYPICAL={soprano:['C4','C6'],mezzo:['A3','A5'],contralto:['F3','F5'],countertenor:['E3','E5'],tenor:['C3','C5'],baritone:['A2','A4'],bass:['E2','E4']};
function voiceKey(v){v=String(v).toLowerCase(); if(/counter/.test(v))return 'countertenor'; if(/mezzo/.test(v))return 'mezzo'; if(/soprano/.test(v))return 'soprano'; if(/contralto|alto/.test(v))return 'contralto'; if(/tenor/.test(v))return 'tenor'; if(/baritone/.test(v))return 'baritone'; if(/bass/.test(v))return 'bass'; return null}
async function wikiDetail(title){
  const box=$('#lkRes'); box.innerHTML='<p class="mini">Reading the article…</p>'; const d=await Store.call('GET','/api/lookup?title='+encodeURIComponent(title));
  if(!d||d.error){ box.innerHTML='<p class="mini">Could not read that article.</p>'; return }
  const clamp1=m=>m==null?null:clamp(m,KB.lo-12,KB.hi+12), vk=voiceKey((d.voice||[])[0]||''), typ=vk&&VOICE_TYPICAL[vk], first=d.ranges.map(r=>({a:clamp1(nameToM(r.lo)),b:clamp1(nameToM(r.hi)),r})).find(x=>x.a!=null&&x.b!=null&&x.a<x.b);
  box.innerHTML=`<div class="lkdetail"><h3 style="margin:0">${esc(d.title)}</h3>
   ${d.voice.length?`<p class="mini">Voice type mentioned: <b>${esc(d.voice.join(', '))}</b></p>`:'<p class="mini">The article doesn\'t name a voice type.</p>'}
   ${d.ranges.length?d.ranges.map(x=>`<p class="mini"><b>${esc(x.lo)} to ${esc(x.hi)}</b>: ${esc(x.sentence)}</p>`).join(''):'<p class="mini">The article doesn\'t state a note range.'+(d.notes.length?' Closest mentions:':'')+'</p>'+d.notes.map(n=>`<p class="mini">${esc(n)}</p>`).join('')}
   ${!first&&typ?`<p class="mini"><b>The boxes below start at the typical ${vk==='mezzo'?'mezzo-soprano':vk} range, ${typ[0]} to ${typ[1]}.</b> That is the voice-type guideline, not her measured range.</p>`:''}<p class="mini">Check the wording above, since a note range in an article is sometimes about one song instead of the singer. Pick the range you want to save:</p>
   <div class="row"><label for="lkLo" style="min-width:auto">Low</label><select id="lkLo" style="min-width:90px">${noteOpts(first?mName(first.a):typ?typ[0]:'A2')}</select><label for="lkHi" style="min-width:auto">High</label><select id="lkHi" style="min-width:90px">${noteOpts(first?mName(first.b):typ?typ[1]:'A4')}</select><button class="btn sm" id="lkAdd">Save singer</button>${d.url?`<a class="btn ghost sm" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Open article</a>`:''}</div></div>`;
  $('#lkAdd').onclick=async()=>{ const lo=$('#lkLo').value, hi=$('#lkHi').value; if(nameToM(lo)>=nameToM(hi)){toast('The high note should be above the low note.');return}
    const basis=first?'From the Wikipedia article. Check the wording there.':(typ&&lo===typ[0]&&hi===typ[1])?'Typical range for a '+(vk==='mezzo'?'mezzo-soprano':vk)+' (voice-type guideline), not measured for her.':'Range chosen by you'+(d.voice.length?'. Wikipedia mentions: '+d.voice.join(', ')+'.':'.');
    if(await addEntry('singer',today(),{name:d.title.slice(0,60),lo,hi,notes:basis,src:d.url||''})){SG.sel='c'+B.entries[B.entries.length-1].id; paintSingers();} };
}
