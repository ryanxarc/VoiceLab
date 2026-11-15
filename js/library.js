'use strict';
/* ---------- recordings library (saved in this browser with IndexedDB) ---------- */
const Lib={db:null,mem:[],map:new Map(),audio:null,curId:null,
  open(){ return new Promise(res=>{ try{ const r=indexedDB.open('voicelab',1); r.onupgradeneeded=()=>r.result.createObjectStore('takes',{keyPath:'id'}); r.onsuccess=()=>{this.db=r.result;res(true)}; r.onerror=()=>res(false); r.onblocked=()=>res(false); }catch(e){res(false)} }) },
  all(){ return new Promise(res=>{ if(!this.db)return res(this.mem.slice()); try{ const q=this.db.transaction('takes').objectStore('takes').getAll(); q.onsuccess=()=>res(q.result||[]); q.onerror=()=>res(this.mem.slice()); }catch(e){res(this.mem.slice())} }) },
  add(t){ return new Promise(res=>{ if(!this.db){this.mem.push(t);return res(false)} try{ const tx=this.db.transaction('takes','readwrite'); tx.objectStore('takes').put(t); tx.oncomplete=()=>res(true); tx.onerror=()=>{this.mem.push(t);res(false)}; }catch(e){this.mem.push(t);res(false)} }) },
  del(id){ return new Promise(res=>{ this.mem=this.mem.filter(t=>t.id!==id); if(!this.db)return res(); try{ const tx=this.db.transaction('takes','readwrite'); tx.objectStore('takes').delete(id); tx.oncomplete=()=>res(); tx.onerror=()=>res(); }catch(e){res()} }) }
};
const fmtDur=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const dayLabel=ts=>{const d=new Date(ts),k=dayKey(d); if(k===dayKey())return 'Today'; if(k===yest())return 'Yesterday'; return d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})};
const stamp=ts=>new Date(ts).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const fileStamp=ts=>{const d=new Date(ts),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+'-'+p(d.getMinutes())+'-'+p(d.getSeconds())};
const zoneFor=(f,lo,hi)=>f>=lo&&f<=hi?'target':f<lo?(f>=lo*.88?'gray':'low'):'high';

async function saveTake(blob,frames,dur,stats){
  if(!frames.length||dur<1) return false;
  const pts=[]; let lastT=-1; for(const f of frames){ if(f.t-lastT>=.1){ pts.push([+f.t.toFixed(2),f.f?Math.round(f.f*10)/10:0,f.res==null?null:Math.round(f.res)]); lastT=f.t } }
  const t={id:Date.now(),ts:Date.now(),dur,blob,stats:stats,pts,zone:[st.low,st.high],resT:st.res};
  const persisted=await Lib.add(t); await renderLibrary();
  toast(persisted?'Saved to My recordings':'Saved for this session only (browser storage is blocked)');
  return true;
}

function drawTake(c,t,playT){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); if(W<4)return;
  const [lo,hi]=t.zone, a=lo*.55, b=hi*1.65, Y=f=>H*(1-(Math.log(f)-Math.log(a))/(Math.log(b)-Math.log(a)));
  g.fillStyle='#171236'; g.fillRect(0,0,W,H);
  g.fillStyle='rgba(245,169,184,.25)'; g.fillRect(0,Y(hi),W,Y(lo)-Y(hi)); g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(0,Y(lo),W,Y(lo*.88)-Y(lo));
  const dur=Math.max(t.dur,1), X=s=>s/dur*(W-4)+2; g.lineWidth=2.5; g.lineCap='round'; let prev=null;
  for(const [s,f] of t.pts){ if(!f){prev=null;continue} const x=X(s),y=Y(f); if(prev&&s-prev.s<.35){ g.strokeStyle=ZC[zoneFor(f,lo,hi)]; g.beginPath(); g.moveTo(prev.x,prev.y); g.lineTo(x,y); g.stroke(); } prev={x,y,s}; }
  if(playT!=null){ g.strokeStyle='#fff'; g.lineWidth=2; g.beginPath(); g.moveTo(X(playT),0); g.lineTo(X(playT),H); g.stroke(); }
}
function drawTrend(c,takes){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); if(W<4)return;
  const L=36,B=22,T=10,R=12, pts=takes.slice(-30), pw=W-L-R, ph=H-T-B;
  g.font='700 11px Nunito,system-ui'; g.fillStyle='rgba(169,163,212,.9)'; g.strokeStyle='rgba(169,163,212,.18)'; g.lineWidth=1; g.textAlign='right'; g.textBaseline='middle';
  [0,25,50,75,100].forEach(v=>{ const y=T+ph*(1-v/100); g.beginPath(); g.moveTo(L,y); g.lineTo(W-R,y); g.stroke(); g.fillText(v+'%',L-6,y); });
  if(pts.length<2){ g.textAlign='center'; g.fillText('Record a few takes to see your trend',L+pw/2,T+ph/2); return }
  const X=i=>L+pw*i/(pts.length-1), Y=v=>T+ph*(1-v/100);
  const grad=g.createLinearGradient(0,T,0,T+ph); grad.addColorStop(0,'rgba(245,169,184,.35)'); grad.addColorStop(1,'rgba(245,169,184,0)');
  g.beginPath(); pts.forEach((t,i)=>i?g.lineTo(X(i),Y(t.stats.pct)):g.moveTo(X(i),Y(t.stats.pct))); g.lineTo(X(pts.length-1),T+ph); g.lineTo(X(0),T+ph); g.closePath(); g.fillStyle=grad; g.fill();
  g.beginPath(); pts.forEach((t,i)=>i?g.lineTo(X(i),Y(t.stats.pct)):g.moveTo(X(i),Y(t.stats.pct))); g.strokeStyle='#f5a9b8'; g.lineWidth=3; g.lineJoin='round'; g.stroke();
  pts.forEach((t,i)=>{ g.fillStyle='#f5a9b8'; g.beginPath(); g.arc(X(i),Y(t.stats.pct),4,0,7); g.fill(); });
  const last=pts[pts.length-1]; g.fillStyle='#fff'; g.textAlign='right'; g.fillText(Math.round(last.stats.pct)+'%',X(pts.length-1)-2,Y(last.stats.pct)-12);
  g.textAlign='left'; g.fillStyle='rgba(169,163,212,.9)'; g.textBaseline='alphabetic'; g.fillText(new Date(pts[0].ts).toLocaleDateString(undefined,{month:'short',day:'numeric'}),L,H-5);
  g.textAlign='right'; g.fillText(new Date(last.ts).toLocaleDateString(undefined,{month:'short',day:'numeric'}),W-R,H-5);
}

async function renderLibrary(){
  const el=$('#lib'); if(!el)return;
  const takes=(await Lib.all()).sort((a,b)=>b.ts-a.ts); Lib.map=new Map(takes.map(t=>[t.id,t]));
  $('#libCount').textContent=takes.length?takes.length+(takes.length===1?' take':' takes'):'';
  $('#libTrendWrap').hidden=!takes.length;
  if(!takes.length){ el.innerHTML='<p class="mini">No takes yet. Press Record on the scope above, talk for a bit, then press Stop. Each take is saved here with its date and time.</p>'; return }
  let h='',cur='';
  takes.forEach(t=>{
    const d=dayLabel(t.ts); if(d!==cur){ h+=`<h4 class="day-h">${d}</h4>`; cur=d; }
    const s=t.stats;
    h+=`<div class="take" data-id="${t.id}"><div class="take-top"><div><b>${stamp(t.ts)}</b><small>${fmtDur(t.dur)} · zone ${t.zone[0]}–${t.zone[1]} Hz</small></div><div class="take-btns"><button class="btn sm" data-a="play" style="box-shadow:0 4px 0 var(--blue-d)">Play</button><button class="btn ghost sm" data-a="dl">Download</button><button class="btn ghost sm" data-a="del">Delete</button></div></div>
    <div class="stats">${[['In zone',Math.round(s.pct)+'%'],['Avg pitch',s.avg?Math.round(s.avg)+' Hz':'–'],['Longest hold',s.best.toFixed(1)+'s'],['Avg resonance',s.res==null?'–':Math.round(s.res)]].map(([k,v])=>`<div class="stat"><b>${v}</b><small>${k}</small></div>`).join('')}</div>
    <canvas class="mini-g" data-id="${t.id}"></canvas></div>`;
  });
  el.innerHTML=h;
  $$('#lib .take').forEach(row=>{ const id=+row.dataset.id;
    row.querySelector('[data-a=play]').onclick=()=>playTake(id);
    row.querySelector('[data-a=dl]').onclick=()=>downloadTake(id);
    row.querySelector('[data-a=del]').onclick=async()=>{ if(!confirm('Delete this recording?'))return; if(Lib.curId===id&&Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null} await Lib.del(id); renderLibrary(); };
    const cv=row.querySelector('canvas'); cv.onclick=e=>{ const t=Lib.map.get(id),r=cv.getBoundingClientRect(); playTake(id,clamp((e.clientX-r.left)/r.width*t.dur,0,t.dur)); };
  });
  $$('#lib canvas.mini-g').forEach(c=>drawTake(c,Lib.map.get(+c.dataset.id),null));
  drawTrend($('#libTrend'),[...takes].reverse());
  setPlayBtns();
}
function playTake(id,at){
  const t=Lib.map.get(id); if(!t)return;
  if(Lib.curId!==id){ if(Lib.audio){Lib.audio.pause()} Lib.curId=id; Lib.audio=new Audio(URL.createObjectURL(t.blob)); Lib.audio.onended=()=>{ setPlayBtns(); const c=$(`#lib canvas[data-id="${id}"]`); if(c)drawTake(c,t,null) }; Lib.audio.onpause=setPlayBtns; Lib.audio.onplay=()=>{setPlayBtns();libTick()}; }
  const a=Lib.audio;
  if(at!=null){ a.currentTime=at; a.play().catch(()=>{}); }
  else if(a.paused){ if(a.ended)a.currentTime=0; a.play().catch(()=>{}); } else a.pause();
}
function setPlayBtns(){ $$('#lib .take').forEach(row=>{ const on=Lib.audio&&!Lib.audio.paused&&+row.dataset.id===Lib.curId; row.querySelector('[data-a=play]').textContent=on?'Pause':'Play'; }); }
function libTick(){
  if(!Lib.audio||Lib.audio.paused)return; const t=Lib.map.get(Lib.curId), c=$(`#lib canvas[data-id="${Lib.curId}"]`);
  if(t&&c)drawTake(c,t,Lib.audio.currentTime); requestAnimationFrame(libTick);
}
function downloadTake(id){
  const t=Lib.map.get(id); if(!t)return; const ty=t.blob.type||'', ext=ty.includes('ogg')?'ogg':ty.includes('mp4')?'m4a':'webm';
  const a=document.createElement('a'); a.href=URL.createObjectURL(t.blob); a.download='voicelab-'+fileStamp(t.ts)+'.'+ext; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
