/* ---------- recordings library (files in ./recordings, rows in the SQLite db) ---------- */
const Lib={map:new Map(),audio:null,curId:null,
  async all(){ const r=await Store.call('GET','/api/takes'); return Array.isArray(r)?r:[]; }
};
const fmtDur=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const dayLabel=ts=>{const d=new Date(ts),k=dayKey(d); if(k===dayKey())return 'Today'; if(k===yest())return 'Yesterday'; return d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})};
const stamp=ts=>new Date(ts).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const mb=n=>(n/1048576).toFixed(1)+' MB';
const zoneFor=(f,lo,hi)=>f>=lo&&f<=hi?'target':f<lo?(f>=lo*.88?'gray':'low'):'high';
const recUrl=t=>'/recordings/'+t.file.split('/').map(encodeURIComponent).join('/');

/* turn the browser's recording (webm/ogg) into a plain 16-bit WAV so any player or tool (Praat, Audacity) can open it */
async function toWav(blob){
  try{
    const ac=new (window.AudioContext||window.webkitAudioContext)(); const buf=await ac.decodeAudioData(await blob.arrayBuffer()); ac.close();
    const n=buf.length, sr=buf.sampleRate, ch=buf.getChannelData(0), v=new DataView(new ArrayBuffer(44+n*2)), w=(o,s)=>[...s].forEach((x,i)=>v.setUint8(o+i,x.charCodeAt(0)));
    w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,sr,true); v.setUint32(28,sr*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true);
    for(let i=0;i<n;i++){ const s=Math.max(-1,Math.min(1,ch[i])); v.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true); }
    return {blob:new Blob([v],{type:'audio/wav'}),ext:'wav'};
  }catch(e){ return null }
}
async function saveTake(blob,frames,dur,stats,opts={}){
  if(!frames.length||dur<1) return false;
  if(!Store.ok){ toast('Not saved: the Voicelab server is not running.'); return false }
  const a=(await toWav(blob))||{blob,ext:(blob.type||'').includes('ogg')?'ogg':'webm'}, ts=Date.now();
  const pts=[]; let lastT=-1; for(const f of frames){ if(f.t-lastT>=.25){ pts.push([+f.t.toFixed(2),f.f?Math.round(f.f*10)/10:0,f.res==null?null:Math.round(f.res)]); lastT=f.t } }
  try{
    const up=await fetch('/api/audio?ext='+a.ext+'&ts='+ts+(opts.kind==='sing'?'&kind=sing':''),{method:'POST',headers:{'X-Voicelab':'1','X-Profile':String(st.pid||''),'Content-Type':'application/octet-stream'},body:a.blob}); if(!up.ok)throw 0;
    const {file}=await up.json();
    const r=await Store.call('POST','/api/takes',{ts,file,dur,stats,pts,zone:[st.low,st.high],res_target:st.res,kind:opts.kind||'talk',song:opts.song||''}); if(!r)throw 0;
    await renderLibrary(); if(opts.kind==='sing'&&typeof renderSingLib==='function')await renderSingLib(); toast('Saved: recordings/'+file); return true;
  }catch(e){ toast('Could not save the recording.'); return false }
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
  const everything=await Lib.all(); Lib.map=new Map(everything.map(t=>[t.id,t])); const takes=everything.filter(t=>t.kind!=='sing');
  $('#libCount').textContent=takes.length?takes.length+(takes.length===1?' take':' takes')+' · '+mb(takes.reduce((a,t)=>a+(t.bytes||0),0)):'';
  $('#libDir').textContent=Store.ok?'Saved on this computer in '+Store.dir+(st.profile&&st.profile.folder?'/'+st.profile.folder:'')+'. Files are named by date and time.':'Not connected to the Voicelab server, so recordings cannot be saved.';
  $('#libTrendWrap').hidden=!takes.length;
  if(!takes.length){ el.innerHTML='<p class="mini">No takes yet. Press Record on the scope above, talk for a bit, then press Stop. Each take is saved here with its date and time.</p>'; return }
  let h='',cur='';
  takes.forEach(t=>{
    const d=dayLabel(t.ts); if(d!==cur){ h+=`<h4 class="day-h">${d}</h4>`; cur=d; }
    const s=t.stats;
    h+=`<div class="take" data-id="${t.id}"><div class="take-top"><div><b>${stamp(t.ts)}</b><small title="${t.file}">${fmtDur(t.dur)} · zone ${t.zone[0]}–${t.zone[1]} Hz · ${mb(t.bytes||0)}</small></div><div class="take-btns"><button class="btn sm" data-a="play" style="box-shadow:0 4px 0 var(--blue-d)">Play</button><a class="btn ghost sm" data-a="dl" href="${recUrl(t)}" download="${t.file.split('/').pop()}">Download</a><button class="btn ghost sm" data-a="del">Delete</button></div></div>
    <div class="stats">${[['In zone',Math.round(s.pct||0)+'%'],['Avg pitch',s.avg?Math.round(s.avg)+' Hz':'–'],['Longest hold',(s.best||0).toFixed(1)+'s'],['Avg resonance',s.res==null?'–':Math.round(s.res)]].map(([k,v])=>`<div class="stat" title="${esc(STAT_HELP[k]||'')}"><b>${v}</b><small>${k}</small></div>`).join('')}</div>
    <div class="coachslot" data-id="${t.id}"><button class="btn ghost sm" data-a="tips">Feedback</button></div>
    <canvas class="mini-g" data-id="${t.id}"></canvas></div>`;
  });
  el.innerHTML=h;
  $$('#lib .take').forEach(row=>{ const id=+row.dataset.id;
    row.querySelector('[data-a=play]').onclick=()=>playTake(id);
    row.querySelector('[data-a=del]').onclick=async()=>{ if(!confirm('Delete this recording? The audio file is removed too.'))return; if(Lib.curId===id&&Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null} await Store.call('DELETE','/api/takes/'+id); renderLibrary(); };
    row.querySelector('[data-a=tips]').onclick=()=>{ const t=Lib.map.get(id),slot=row.querySelector('.coachslot'); slot.innerHTML=coachHTML(coach(ptsFrames(t),t.dur,t.zone,t.resT)); };
    const cv=row.querySelector('canvas'); cv.onclick=e=>{ const t=Lib.map.get(id),r=cv.getBoundingClientRect(); playTake(id,clamp((e.clientX-r.left)/r.width*t.dur,0,t.dur)); };
  });
  $$('#lib canvas.mini-g').forEach(c=>drawTake(c,Lib.map.get(+c.dataset.id),null));
  drawTrend($('#libTrend'),[...takes].reverse());
  setPlayBtns();
}
function playTake(id,at){
  const t=Lib.map.get(id); if(!t)return;
  if(Lib.curId!==id){ if(Lib.audio)Lib.audio.pause(); Lib.curId=id; Lib.audio=new Audio(recUrl(t)); Lib.audio.onended=()=>{ setPlayBtns(); const c=$(`#lib canvas[data-id="${id}"], #slib canvas[data-id="${id}"]`); if(c)(t.kind==='sing'?drawSingTake:drawTake)(c,t,null) }; Lib.audio.onpause=setPlayBtns; Lib.audio.onplay=()=>{setPlayBtns();libTick()}; }
  const a=Lib.audio;
  if(at!=null){ const go=()=>{a.currentTime=at;a.play().catch(()=>{})}; a.readyState>0?go():a.addEventListener('loadedmetadata',go,{once:true}); }
  else if(a.paused){ if(a.ended)a.currentTime=0; a.play().catch(()=>{}); } else a.pause();
}
function setPlayBtns(){ $$('#lib .take, #slib .take').forEach(row=>{ const on=Lib.audio&&!Lib.audio.paused&&+row.dataset.id===Lib.curId; row.querySelector('[data-a=play]').textContent=on?'Pause':'Play'; }); }
function libTick(){
  if(!Lib.audio||Lib.audio.paused)return; const t=Lib.map.get(Lib.curId), c=$(`#lib canvas[data-id="${Lib.curId}"], #slib canvas[data-id="${Lib.curId}"]`);
  if(t&&c)(t.kind==='sing'?drawSingTake:drawTake)(c,t,Lib.audio.currentTime); requestAnimationFrame(libTick);
}
function wireLibrary(){
  $('#libClean').onclick=()=>{ const r=$('#libCleanRow'); r.hidden=!r.hidden; };
  $$('#libCleanRow .pill').forEach(b=>b.onclick=async()=>{
    const all=b.dataset.c==='all'; if(!confirm(all?'Delete ALL recordings and their audio files? This cannot be undone.':'Delete every recording older than 30 days?'))return;
    if(Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null}
    const r=await Store.call('POST','/api/takes/cleanup',all?{all:true,kind:'talk'}:{older_than_days:30,kind:'talk'});
    toast(r?`Deleted ${r.deleted} recording${r.deleted===1?'':'s'}, freed ${mb(r.freed)}`:'Clean up failed'); $('#libCleanRow').hidden=true; renderLibrary();
  });
}
