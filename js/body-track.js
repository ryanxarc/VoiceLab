'use strict';
/* ---------- Body: Track tab (measurements, sizes, hair) + Timeline tab ---------- */
const MET=[['weight','Weight','kg','lb',2.20462,1],['bust','Bust (fullest)','cm','in',0.393701,1],['underbust','Underbust','cm','in',0.393701,1],['waist','Waist','cm','in',0.393701,1],['hips','Hips','cm','in',0.393701,1],['shoulders','Shoulders','cm','in',0.393701,1],['thigh','Thigh','cm','in',0.393701,1],['arm','Upper arm','cm','in',0.393701,1]];
const imp=()=>st.units==='imperial';
const metOf=k=>MET.find(m=>m[0]===k);
const toU=(k,v)=>{const m=metOf(k);return imp()?v*m[4]:v}, fromU=(k,v)=>{const m=metOf(k);return imp()?v/m[4]:v};
const uOf=k=>{const m=metOf(k);return imp()?m[3]:m[2]};
const r1=n=>Math.round(n*10)/10;
const series=k=>byType('measure').filter(e=>e.data[k]!=null&&!isNaN(e.data[k])).map(e=>({x:dayMs(e.day),y:e.data[k],day:e.day}));
const goalOf=k=>{const g=byType('goal').filter(e=>e.data.metric===k);return g.length?g[g.length-1]:null};
const SIZE_ITEMS=['Bra','Top','Dress','Jeans / pants','Skirt','Underwear','Shoes','Other'];
const HAIR_AREAS=['Face','Neck','Chest','Underarms','Arms','Legs','Bikini line','Back','Other'];
const HAIR_METHODS=['Laser','Electrolysis','Shaving','Waxing','Other'];
const CUPS=['AAA','A','B','C','D','DD','DDD','G','H'];

function lineChart(cv,pts,o={}){
  const {g,W,H}=fit(cv); g.clearRect(0,0,W,H); const pad=o.spark?{l:2,r:2,t:4,b:4}:{l:44,r:14,t:14,b:26};
  const ys=pts.map(p=>p.y).concat(o.goal!=null?[o.goal]:[]); if(!ys.length)return;
  let lo=Math.min(...ys),hi=Math.max(...ys); if(hi-lo<1e-6){lo-=1;hi+=1} const sp=hi-lo; lo-=sp*.12; hi+=sp*.12;
  const xs=pts.map(p=>p.x), x0=Math.min(...xs), x1=Math.max(...xs), X=x=>pad.l+(x1===x0?(W-pad.l-pad.r)/2:(x-x0)/(x1-x0)*(W-pad.l-pad.r)), Y=y=>pad.t+(1-(y-lo)/(hi-lo))*(H-pad.t-pad.b);
  const css=getComputedStyle(document.documentElement), blue=css.getPropertyValue('--blue').trim()||'#5bcefa', pink=css.getPropertyValue('--pink').trim()||'#f5a9b8', mute=css.getPropertyValue('--mute').trim()||'#a9a3d4', line=css.getPropertyValue('--line').trim()||'#3b3473';
  if(!o.spark){ g.font='700 11px sans-serif'; g.fillStyle=mute; g.strokeStyle=line; g.lineWidth=1; g.textAlign='right';
    for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3,y=Y(v); g.beginPath();g.moveTo(pad.l,y);g.lineTo(W-pad.r,y);g.stroke(); g.fillText(r1(v),pad.l-6,y+4)}
    g.textAlign='center'; const fm=ms=>new Date(ms).toLocaleDateString(undefined,{month:'short',day:'numeric'}); g.fillText(fm(x0),pad.l+14,H-8); if(x1>x0)g.fillText(fm(x1),W-pad.r-14,H-8); }
  if(o.goal!=null){ g.setLineDash([6,5]); g.strokeStyle=pink; g.lineWidth=2; g.beginPath(); g.moveTo(pad.l,Y(o.goal)); g.lineTo(W-pad.r,Y(o.goal)); g.stroke(); g.setLineDash([]); if(!o.spark){g.fillStyle=pink;g.textAlign='right';g.fillText('goal '+r1(o.goal),W-pad.r,Y(o.goal)-5)} }
  g.strokeStyle=blue; g.lineWidth=o.spark?2:3; g.lineJoin='round'; g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(X(p.x),Y(p.y)):g.moveTo(X(p.x),Y(p.y))); g.stroke();
  if(!o.spark){ g.fillStyle=blue; pts.forEach(p=>{g.beginPath();g.arc(X(p.x),Y(p.y),4,0,7);g.fill()}); }
}
function cupEstimate(){
  const b=series('bust').pop(), u=series('underbust').pop(); if(!b||!u)return null;
  const bi=b.y*0.393701, ui=u.y*0.393701, d=bi-ui, cup=CUPS[clamp(Math.round(d),0,CUPS.length-1)], band=Math.max(28,Math.round(ui/2)*2);
  return {size:band+cup,diff:d};
}
const dlt=(k,s)=>{ if(s.length<2)return ''; const d=toU(k,s[s.length-1].y)-toU(k,s[0].y); return `<em class="${d>0?'up':d<0?'dn':''}">${d>0?'+':''}${r1(d)} ${uOf(k)}</em>`; };

function paintTrack(){
  const T=today(), last=k=>{const s=series(k);return s.length?s[s.length-1]:null};
  const mets=MET.map(([k,n])=>{const s=series(k),l=s[s.length-1];return `<button class="mtile ${B.metric===k?'on':''}" data-k="${k}"><small>${n}</small><b>${l?r1(toU(k,l.y)):'–'}<span>${l?uOf(k):''}</span></b>${dlt(k,s)||'<em>&nbsp;</em>'}<canvas class="spark" id="sp-${k}"></canvas></button>`}).join('');
  const whr=(()=>{const w=last('waist'),h=last('hips');return w&&h?(w.y/h.y).toFixed(2):null})(), cup=cupEstimate();
  $('#bPane').innerHTML=`<div class="row" style="margin-bottom:14px"><span class="mini" style="margin:0">Track whatever interests you and skip the rest. Everything stays on this computer.</span><div class="seg" id="unitSeg" style="margin-left:auto"><button class="pill ${imp()?'':'on'}" data-u="metric">kg / cm</button><button class="pill ${imp()?'on':''}" data-u="imperial">lb / in</button></div></div>
  <div class="panel"><h3>Log measurements</h3><div class="row" style="margin-bottom:10px"><label for="mDay" style="min-width:60px">Date</label><input type="date" id="mDay" value="${T}" max="${T}"></div>
   <div class="mgrid">${MET.map(([k,n])=>`<label class="fld"><span>${n} (${uOf(k)})</span><input type="number" step="0.1" min="0" id="m-${k}" inputmode="decimal"></label>`).join('')}</div>
   <div class="row" style="margin-top:12px"><button class="btn sm" id="btnMeas">Save measurements</button><span class="mini" style="margin:0">Leave any box empty. Measure around the fullest part of the bust, the narrowest part of the waist, and the widest part of the hips, at a similar time of day.</span></div></div>
  <h2 class="sec">Overview</h2><div class="mtiles">${mets}</div>
  <div class="panel" style="margin-top:14px"><div class="take-top"><div><b>${metOf(B.metric)[1]}</b><small>${series(B.metric).length} entries</small></div>
   <div class="row"><label for="gIn" style="min-width:auto">Goal (${uOf(B.metric)})</label><input type="number" step="0.1" id="gIn" value="${goalOf(B.metric)?r1(toU(B.metric,goalOf(B.metric).data.target)):''}"><button class="btn ghost sm" id="btnGoal">Set</button></div></div>
   <canvas class="cv-line" id="mChart"></canvas><div id="goalTxt2" class="mini"></div></div>
  <div class="me-grid" style="margin-top:14px">${[['Waist to hip ratio',whr||'–'],['Bust minus underbust',cup?r1(imp()?cup.diff:cup.diff*2.54)+' '+(imp()?'in':'cm'):'–'],['Rough bra size',cup?cup.size:'–']].map(([k,v])=>`<div class="read"><small>${k}</small><div class="big" style="font-size:1.6rem">${v}</div></div>`).join('')}</div>
  <p class="mini">Bra size is a rough starting estimate from the formula only. Fit varies a lot between brands, so a professional fitting is the best guide. Sister sizes (like 34A and 32B) are close cousins.</p>
  <div class="panel" style="margin-top:14px"><h3>History</h3><div id="mHist"></div></div>
  <h2 class="sec">Clothing sizes</h2><div class="panel"><div class="row"><select id="szItem">${SIZE_ITEMS.map(i=>`<option>${i}</option>`).join('')}</select><input type="text" id="szVal" placeholder="Size (like 34B or 8)" style="min-width:150px"><div class="seg" id="szFit">${['Tight','Just right','Loose'].map((f,i)=>`<button class="pill ${i===1?'on':''}" data-f="${f}">${f}</button>`).join('')}</div></div>
   <div class="row" style="margin-top:10px"><input type="date" id="szDay" value="${T}" max="${T}"><input type="text" id="szNote" placeholder="Brand or note (optional)" style="min-width:200px"><button class="btn sm" id="btnSize">Add</button></div><div id="szList" style="margin-top:14px"></div></div>
  <h2 class="sec">Hair removal</h2><div class="panel"><div class="row"><select id="hrArea">${HAIR_AREAS.map(i=>`<option>${i}</option>`).join('')}</select><select id="hrMethod">${HAIR_METHODS.map(i=>`<option>${i}</option>`).join('')}</select><input type="date" id="hrDay" value="${T}" max="${T}"></div>
   <div class="row" style="margin-top:10px"><input type="text" id="hrNote" placeholder="Note, like settings or how it felt (optional)" style="min-width:260px"><button class="btn sm" id="btnHair">Log session</button></div><div id="hrList" style="margin-top:14px"></div></div>`;
  $$('#unitSeg button').forEach(b=>b.onclick=()=>{st.units=b.dataset.u;save();paintTrack()});
  $('#btnMeas').onclick=async()=>{ const data={}; MET.forEach(([k])=>{const v=parseFloat($('#m-'+k).value); if(!isNaN(v)&&v>0)data[k]=r1(fromU(k,v)*10)/10}); if(!Object.keys(data).length){toast('Type at least one number.');return}
    if(await addEntry('measure',$('#mDay').value||T,data)){toast('Saved');paintTrack()} };
  $$('.mtile').forEach(t=>t.onclick=()=>{B.metric=t.dataset.k;paintTrack()});
  $('#btnGoal').onclick=async()=>{ const v=parseFloat($('#gIn').value); if(isNaN(v)||v<=0){toast('Type a goal number.');return} if(await addEntry('goal',T,{metric:B.metric,target:r1(fromU(B.metric,v)*10)/10})){toast('Goal saved');paintTrack()} };
  MET.forEach(([k])=>{const s=series(k),cv=$('#sp-'+k); if(cv&&s.length>1)lineChart(cv,s,{spark:true})});
  const s=series(B.metric), gl=goalOf(B.metric), gt=gl?toU(B.metric,gl.data.target):null;
  if(s.length){ lineChart($('#mChart'),s.map(p=>({x:p.x,y:toU(B.metric,p.y)})),{goal:gt});
    if(gt!=null&&s.length){ const a=toU(B.metric,s[0].y), z=toU(B.metric,s[s.length-1].y), tot=gt-a; $('#goalTxt2').textContent=Math.abs(tot)<1e-6?'':`From ${r1(a)} to goal ${r1(gt)}: you’re ${clamp(Math.round((z-a)/tot*100),0,100)}% of the way (now ${r1(z)} ${uOf(B.metric)}).`; } }
  else $('#goalTxt2').textContent='No entries yet for this one.';
  // history
  const me=byType('measure').slice().reverse(); $('#mHist').innerHTML=me.length?me.slice(0,10).map(e=>`<div class="hrow"><b>${fmtDay(e.day)}</b><span>${MET.filter(([k])=>e.data[k]!=null).map(([k,n])=>n.split(' ')[0]+' '+r1(toU(k,e.data[k]))).join(' · ')}</span><button class="x" data-d="${e.id}" aria-label="Delete">✕</button></div>`).join('')+(me.length>10?`<p class="mini">${me.length-10} older entries kept.</p>`:''):'<p class="mini">Nothing logged yet.</p>';
  // sizes
  let fit='Just right'; $$('#szFit button').forEach(b=>b.onclick=()=>{fit=b.dataset.f;$$('#szFit button').forEach(x=>x.classList.toggle('on',x===b))});
  $('#btnSize').onclick=async()=>{ const v=$('#szVal').value.trim(); if(!v){toast('Type a size.');return} if(await addEntry('size',$('#szDay').value||T,{item:$('#szItem').value,size:v.slice(0,20),fit,note:$('#szNote').value.trim().slice(0,100)})){toast('Added');paintTrack()} };
  const sz=byType('size'), groups={}; sz.forEach(e=>(groups[e.data.item]=groups[e.data.item]||[]).push(e));
  $('#szList').innerHTML=Object.keys(groups).length?Object.entries(groups).map(([it,l])=>`<div class="szg"><b>${esc(it)}</b><div class="szchain">${l.map(e=>`<span class="szc fit-${(e.data.fit||'').replace(' ','').toLowerCase()}" title="${esc(e.data.note||'')}"><i>${fmtDay(e.day)}</i>${esc(e.data.size)}<small>${esc(e.data.fit||'')}</small><button class="x" data-d="${e.id}" aria-label="Delete">✕</button></span>`).join('<span class="arrow">→</span>')}</div></div>`).join(''):'<p class="mini">No sizes logged yet. Note what fits now, then add a new one when it changes.</p>';
  // hair
  $('#btnHair').onclick=async()=>{ if(await addEntry('hair',$('#hrDay').value||T,{area:$('#hrArea').value,method:$('#hrMethod').value,note:$('#hrNote').value.trim().slice(0,160)})){toast('Logged');paintTrack()} };
  const hr=byType('hair'), ha={}; hr.forEach(e=>(ha[e.data.area]=ha[e.data.area]||[]).push(e));
  $('#hrList').innerHTML=hr.length?Object.entries(ha).map(([a,l])=>{const pro=l.filter(e=>/Laser|Electrolysis/.test(e.data.method)).length,lastE=l[l.length-1];return `<div class="szg"><b>${esc(a)}</b><span class="mini" style="margin:0 0 0 8px">${l.length} session${l.length>1?'s':''}${pro?` (${pro} laser or electrolysis)`:''} · last ${fmtDay(lastE.day)}, ${esc(lastE.data.method)}</span><button class="x" data-d="${lastE.id}" title="Delete the latest ${esc(a)} entry" aria-label="Delete latest">✕</button></div>`}).join(''):'<p class="mini">No sessions logged yet.</p>';
  $$('#bPane .x').forEach(b=>b.onclick=async()=>{ if(await delEntry(+b.dataset.d))paintTrack() });
}

/* ---------- Timeline ---------- */
const MAXM=60;
const EFFECTS=[
 {n:'Breast growth',on:[3,6],mx:[24,36],note:'Growth starts with a small bud under the nipple. In a one-year Dutch study, most of the first year’s growth came in the first 6 months, and a three-year follow-up found development kept going after that. Size varies a lot and is often modest. Clinic summaries say typically A to B cup, while a 2024 Dutch study measured a median volume below an A cup, and most people there were still happy with their results.'},
 {n:'Fat redistribution',on:[3,6],mx:[24,60],note:'Fat moves away from the belly toward the hips, thighs and buttocks. Sources differ on the finish line: 2 to 3 years (Endocrine Society, 2017) or 2 to 5 years (WPATH, version 7). Most of the visible change tends to come in the first couple of years, then it slows down.'},
 {n:'Skin softer, less oily',on:[3,6],mx:null,note:'Skin often gets softer and less oily, and acne may ease. The point of maximum effect is listed as unknown.'},
 {n:'Muscle mass and strength',on:[3,6],mx:[12,24],note:'Muscle and strength tend to drop. How much depends heavily on how much you exercise.'},
 {n:'Body and facial hair',on:[6,12],mx:[36,60],note:'Hair thins and grows more slowly, but complete removal still needs laser or electrolysis.'},
 {n:'Scalp hair loss slows',on:[1,3],mx:[12,24],note:'Male-pattern hair loss tends to stop, though hair that’s already gone usually doesn’t grow back.'},
 {n:'Testicular volume',on:[3,6],mx:[24,36],note:'Typically shrinks to about half over a couple of years.'},
 {n:'Spontaneous erections',on:[1,3],mx:[3,6],note:'Tend to decrease early. Sex drive can keep shifting for a year or two.'}
];
const SRC=[['Endocrine Society table (Karger)','https://karger.com/view-large/17362176'],['Rainbow Health Ontario: expected effects','https://www.rainbowhealthontario.ca/TransHealthGuide/gp-femht-expectedeffects.html'],['WPATH v7 table (Johns Hopkins)','https://wellbeing.jhu.edu/PrimaryCare/wp-content/uploads/sites/7/2023/08/Effect-and-Expected-Time-Course-of-Gender-Affirming-Hormone-Therapy.pdf'],['Breast development after 1 year (de Blok)','https://core.ac.uk/download/153400091.pdf'],['Breast size and puberty timing (Boogers 2024)','https://doi.org/10.1210/clinem/dgae573']];
const monthAt=d=>Math.max(0,Math.round((new Date(d+'T00:00:00')-new Date(st.hrtStart+'T00:00:00'))/(30.4375*864e5)));
const monthsSince=d=>{ if(!d)return null; const a=new Date(d+'T00:00:00'),n=new Date(); return (n-a)/(30.4375*864e5); };
function paintTime(){
  const T=today(), mo=monthsSince(st.hrtStart), pct=m=>clamp(m/MAXM*100,0,100);
  const rows=EFFECTS.map(e=>`<div class="erow"><div class="en"><b>${e.n}</b><button class="info" data-i="${EFFECTS.indexOf(e)}" aria-label="More about ${e.n}">i</button></div><div class="etrack">
    <span class="seg-on" style="left:${pct(e.on[0])}%;width:${pct(e.on[1])-pct(e.on[0])}%" title="Starts around ${e.on[0]} to ${e.on[1]} months"></span>
    ${e.mx?`<span class="seg-ramp" style="left:${pct(e.on[1])}%;width:${Math.max(0,pct(e.mx[0])-pct(e.on[1]))}%"></span><span class="seg-mx" style="left:${pct(e.mx[0])}%;width:${pct(e.mx[1])-pct(e.mx[0])}%" title="Biggest effect around ${e.mx[0]} to ${e.mx[1]} months"></span>`:`<span class="seg-ramp" style="left:${pct(e.on[1])}%;width:${100-pct(e.on[1])}%;opacity:.35"></span>`}</div></div><div class="enote" id="en-${EFFECTS.indexOf(e)}" hidden>${esc(e.note)}</div>`).join('');
  const ticks=[0,6,12,18,24,36,48,60].map(m=>`<span style="left:${pct(m)}%">${m<12?m+'m':(m/12)+'y'}</span>`).join('');
  const s0=k=>{const s=series(k);return s.length>1?toU(k,s[s.length-1].y)-toU(k,s[0].y):null};
  const mine=[['hips','Hips'],['waist','Waist'],['bust','Bust'],['weight','Weight']].map(([k,n])=>[n,s0(k),k]).filter(x=>x[1]!=null);
  const ms=byType('milestone'), auto=[];
  const fm=byType('measure')[0]; if(fm)auto.push({day:fm.day,title:'First measurements logged',auto:1});
  const fh=byType('hair')[0]; if(fh)auto.push({day:fh.day,title:'First hair removal session ('+fh.data.area+')',auto:1});
  const fl=byType('look')[0]; if(fl)auto.push({day:fl.day,title:'First makeup look logged',auto:1});
  const all=ms.map(e=>({day:e.day,title:e.data.title,note:e.data.note,id:e.id})).concat(auto).sort((a,b)=>a.day<b.day?-1:1);
  $('#bPane').innerHTML=`<div class="panel"><div class="row"><label for="hrtDay">Start date</label><input type="date" id="hrtDay" value="${st.hrtStart||''}" max="${T}"><button class="btn ghost sm" id="btnHrtClear">Clear</button>
   <span class="mini" style="margin:0">${mo==null?'Optional. Add a start date to see where you are on the bars below.':`About ${Math.floor(mo)} month${Math.floor(mo)===1?'':'s'} in.`}</span></div>
   <p class="mini">This is for orientation only. It doesn’t track medication or doses. Please talk to your prescriber for anything medical.</p></div>
  <h2 class="sec">What the averages say</h2><div class="panel"><div class="tlwrap"><div class="tl">${mo!=null?`<div class="hereWrap"><div class="here" style="left:${pct(mo)}%"><span>You</span></div></div>`:''}${rows}<div class="ticks">${ticks}</div></div></div>
   <div class="legend2"><span class="l1">Starts</span><span class="l2">Building</span><span class="l3">Biggest effect</span></div>
   <p class="mini">These are averages from clinical observation, and real people range from much faster to much slower, or end up somewhere different. Genetics, age, hormone levels and how you started all matter. Tap the ⓘ for notes. Hormones don’t change your bone structure or height, and they don’t raise your voice pitch either, which is where the Practice tab comes in.</p></div>
  ${mine.length?`<h2 class="sec">Your numbers since you started tracking</h2><div class="me-grid">${mine.map(([n,d,k])=>`<div class="read"><small>${n}</small><div class="big" style="font-size:1.6rem">${d>0?'+':''}${r1(d)} <em>${uOf(k)}</em></div></div>`).join('')}</div>`:''}
  <h2 class="sec">Milestones</h2><div class="panel"><div class="row"><input type="date" id="msDay" value="${T}" max="${T}"><input type="text" id="msTitle" placeholder="Something worth remembering" style="min-width:240px"><button class="btn sm" id="btnMs">Add</button></div>
   <div class="mslist">${all.length?all.map(e=>`<div class="msrow ${e.auto?'auto':''}"><i></i><div><b>${esc(e.title)}</b><small>${fmtDay(e.day)}${st.hrtStart&&e.day>=st.hrtStart?' · month '+monthAt(e.day):''}</small></div>${e.id?`<button class="x" data-d="${e.id}" aria-label="Delete">✕</button>`:''}</div>`).join(''):'<p class="mini">Nothing here yet. First time someone used the right name? First outfit you loved? Put it here.</p>'}</div></div>
  <h2 class="sec">Sources</h2><div class="panel"><ul class="cuelist src">${SRC.map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a></li>`).join('')}</ul></div>`;
  $('#hrtDay').onchange=e=>{st.hrtStart=e.target.value||'';save();paintTime()};
  $('#btnHrtClear').onclick=()=>{st.hrtStart='';save();paintTime()};
  $$('.info').forEach(b=>b.onclick=()=>{const n=$('#en-'+b.dataset.i);n.hidden=!n.hidden});
  $('#btnMs').onclick=async()=>{const t=$('#msTitle').value.trim(); if(!t){toast('Type a title.');return} if(await addEntry('milestone',$('#msDay').value||T,{title:t.slice(0,120)}))paintTime()};
  $$('.mslist .x').forEach(b=>b.onclick=async()=>{ if(await delEntry(+b.dataset.d))paintTime() });
}
