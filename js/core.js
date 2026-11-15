'use strict';
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const now=()=>performance.now()/1000;
const NOTE=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const noteName=f=>{if(!f)return '–';const n=Math.round(12*Math.log2(f/440)+69);return NOTE[((n%12)+12)%12]+(Math.floor(n/12)-1)};
const semis=(a,b)=>12*Math.log2(a/b);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mascAim=()=>!!(st.profile&&st.profile.aim==='masculine');
const resHint=()=>mascAim()?'Deepen it: relax your lips, tongue back, a rounder sound':'Brighten it: smile, tongue forward, lift the sound';
const mt=(a,b,fr)=>a*Math.pow(b/a,fr);
const ICON={
 flame:'<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 star:'<polygon points="12 2 15 9 22 9.5 17 14.5 18.5 22 12 18 5.5 22 7 14.5 2 9.5 9 9"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 check:'<path d="M5 12l5 5 9-10"/>',
 mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 wave:'<path d="M2 12c2-7 4-7 5 0s3 7 5 0 3-7 5 0 3 7 5 0"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 note:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 lines:'<path d="M4 6h16M4 12h16M4 18h10"/>',
 chat:'<path d="M4 5h16v11H9l-5 4z"/>',
 wind:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
 crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 map:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 pulse:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
 vol:'<path d="M4 9v6h4l5 4V5L8 9zM17 8a5 5 0 0 1 0 8"/>',
 mute:'<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
 sparkle:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
 play:'<polygon points="6 4 20 12 6 20"/>',
 body:'<circle cx="12" cy="4.5" r="2.5"/><path d="M12 8v7M7 10l5-2 5 2M9 22l3-7 3 7"/>',
 trophy:'<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v2a3 3 0 0 0 4 3M16 6h4v2a3 3 0 0 1-4 3M12 14v4M8 21h8"/>'
};
const icon=(n,s)=>`<svg class="i" viewBox="0 0 24 24"${s?` style="font-size:${s}px"`:''} aria-hidden="true">${ICON[n]||''}</svg>`;

/* ---------- state ---------- */
const SETTING_KEYS=['low','high','res','gate','boost','goal','sound','unlockAll','theme','secs','units','pingOn','pingEvery','skinNotes','skills','hrtStart','habits','shelf','range'];
const DEF={low:165,high:255,res:55,gate:0.012,boost:6,goal:50,sound:true,unlockAll:false,theme:'plum',secs:0,units:'metric',pingOn:false,pingEvery:30,skinNotes:{},skills:{},hrtStart:'',habits:{},shelf:[],range:null};
let st={...DEF,xp:0,streak:0,best:0,xpDay:{},prog:{},awards:{},themes:[],pid:0,profile:null,profiles:[],baseline:null};
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const shiftDay=(k,n)=>{const [y,m,d]=k.split('-').map(Number);return dayKey(new Date(y,m-1,d+n))};
const yest=()=>shiftDay(dayKey(),-1);
function computeStreaks(){
  const days=Object.keys(st.xpDay).filter(d=>st.xpDay[d]>0).sort(); let best=0,run=0,prev=null;
  for(const d of days){ run=(prev&&shiftDay(prev,1)===d)?run+1:1; best=Math.max(best,run); prev=d }
  st.best=best; let k=st.xpDay[dayKey()]>0?dayKey():yest(),cur=0; while(st.xpDay[k]>0){cur++;k=shiftDay(k,-1)} st.streak=cur;
}
const streakNow=()=>{computeStreaks();return st.streak};

/* talks to server.py (settings, progress, XP, awards, themes, recordings all live in its SQLite db) */
const Store={ok:false,dir:'',
  async init(){ try{ const r=await fetch('/api/state',{cache:'no-store',headers:{'X-Profile':String(st.pid||'')}}); if(!r.ok)throw 0; this.apply(await r.json()); this.ok=true }catch(e){ this.ok=false } },
  apply(d){
    for(const k of SETTING_KEYS) st[k]=(k in d.settings)?d.settings[k]:structuredClone(DEF[k]);
    st.pid=d.active; st.profile=d.profile; st.profiles=d.profiles; st.baseline=d.profile.baseline||null;
    st.xp=d.xp_total; st.xpDay=d.xp_days; st.prog={}; for(const [k,v] of Object.entries(d.progress)) st.prog[k]={stars:v};
    st.awards=d.awards; st.themes=d.themes; this.dir=d.recordings_dir; computeStreaks(); applyTheme();
  },
  async call(method,url,body){ if(!this.ok)return null; try{ const r=await fetch(url,{method,headers:{'X-Voicelab':'1','X-Profile':String(st.pid||''),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}); return r.ok?await r.json():null }catch(e){return null} }
};
let saveT; function save(){ clearTimeout(saveT); saveT=setTimeout(()=>{ const o={}; SETTING_KEYS.forEach(k=>o[k]=st[k]); Store.call('PUT','/api/settings',o) },400); }
function applyTheme(){ const t=st.themes.find(x=>x.id===st.theme)||st.themes[0]; if(!t)return; for(const [k,v] of Object.entries(t.vars)) document.documentElement.style.setProperty('--'+k,v); }
function addXP(n,source){
  st.xp+=n; const k=dayKey(); st.xpDay[k]=(st.xpDay[k]||0)+n; computeStreaks();
  Store.call('POST','/api/xp',{amount:n,day:k,source:source||''}); refreshTop(); checkAwards();
}
function refreshTop(){
  const pr=st.profile, chip=$('#chProfile'); if(pr&&chip)chip.innerHTML=avatar(pr,26)+'<span>'+esc(pr.name)+'</span>';
  $('#chStreak').innerHTML=icon('flame')+' '+streakNow();
  $('#chXp').innerHTML=icon('bolt')+' '+st.xp+' XP';
  const t=st.xpDay[dayKey()]||0; $('#goalRing').style.setProperty('--p',clamp(t/st.goal*100,0,100)); $('#goalTxt').textContent=t>=st.goal?'✓':Math.round(t/st.goal*100)+'%';
  $('#btnSound').innerHTML=icon(st.sound?'vol':'mute');
}
let toastT; function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}

/* ---------- sound ---------- */
let AC=null; const getCtx=()=>{ if(Mic.ctx) return Mic.ctx; if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); return AC; };
function tone(f,dur=.15,type='sine',vol=.12,when=0){ if(!st.sound) return; try{ const c=getCtx(), o=c.createOscillator(), g=c.createGain(); o.type=type;o.frequency.value=f; const t=c.currentTime+when; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+.05);}catch(e){} }
const sfx={ok(){tone(660,.12,'triangle');tone(880,.2,'triangle',.12,.1)},win(){[523,659,784,1047].forEach((f,i)=>tone(f,.25,'triangle',.13,i*.09))},tick(){tone(520,.06,'triangle',.07)}};


/* ---------- support line (shown on Profile and Body) ---------- */
function supportHTML(){
  return `<div class="panel support"><h3>Need someone to talk to?</h3>
  <p class="mini" style="margin:0 0 10px">Trans Lifeline is a peer support line run by trans people, for trans and questioning people. You can call even if it isn't a crisis. It's anonymous and confidential.</p>
  <div class="row" style="gap:10px"><a class="btn sm" href="tel:+18775658860">US: 877-565-8860</a><a class="btn ghost sm" href="tel:+18773306366">Canada: 877-330-6366</a><a class="btn ghost sm" href="tel:988">988 (US crisis line)</a><a class="btn ghost sm" href="https://translifeline.org/" target="_blank" rel="noopener noreferrer">translifeline.org</a></div>
  <p class="mini">Hours can change, so check their site. If you're in immediate danger, call your local emergency number.</p></div>`;
}
