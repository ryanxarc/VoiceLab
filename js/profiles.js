'use strict';
/* ---------- profiles: about me, switcher, add and delete ---------- */
const AIM_LABEL={feminine:'Feminine voice',androgynous:'Androgynous voice',masculine:'Masculine voice',exploring:'Exploring'};
const PCOLORS=['#5bcefa','#f5a9b8','#b9a7ff','#7be0a6','#ffd166','#ff9ec7','#ffb454'];
const avatar=(p,s=36)=>`<span class="avatar" style="--c:${p.color};width:${s}px;height:${s}px;font-size:${Math.round(s*.45)}px">${esc((p.name||'?').trim().charAt(0).toUpperCase())}</span>`;
const dateFmt=iso=>new Date(iso).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

function aboutHTML(){
  const p=st.profile; if(!p) return ''; const b=st.baseline;
  return `<div class="panel" id="aboutMe" style="margin-bottom:18px">
  <div class="row" style="gap:18px;align-items:flex-start">${avatar(p,64)}<div class="form" style="flex:1;min-width:240px">
    <div class="row"><label for="pfName">Name</label><input type="text" id="pfName" maxlength="40" value="${esc(p.name)}"></div>
    <div class="row"><label for="pfPron">Pronouns</label><input type="text" id="pfPron" maxlength="40" value="${esc(p.pronouns)}" placeholder="optional"></div>
    <div class="row"><label for="pfAim">Voice goal</label><select id="pfAim">${Object.entries(AIM_LABEL).map(([k,v])=>`<option value="${k}" ${p.aim===k?'selected':''}>${v}</option>`).join('')}</select></div>
    <div class="row"><label>Colour</label><div class="seg" id="pfColors">${PCOLORS.map(c=>`<button class="swatch ${c===p.color?'on':''}" data-c="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>
    <div class="row" style="align-items:flex-start"><label for="pfNotes">Notes</label><textarea id="pfNotes" rows="3" maxlength="2000" placeholder="Goals, what your coach said, how today went…">${esc(p.notes)}</textarea></div>
    <p class="mini" style="margin:0">Started ${dateFmt(p.created_at)}</p>
    <div class="row"><button class="btn ghost sm" id="btnProfiles">Switch, add or delete profiles</button></div>
  </div></div>
  <div class="basebox"><div style="flex:1;min-width:240px"><b style="font-family:var(--disp);font-size:1.1rem">Voice baseline</b><p class="mini" style="margin-top:4px">${b?`Everyday pitch about <b>${Math.round(b.nat_pitch)} Hz (${noteName(b.nat_pitch)})</b>, measured ${dateFmt(b.date)}. Resonance is scored from your everyday voice (0) to your goal voice (100).`:'Not set yet. Record your everyday voice and your goal voice so the resonance score is based on you. It takes about a minute.'}</p></div><button class="btn sm" id="btnBase2">${b?'Redo baseline':'Set my baseline'}</button></div></div>`;
}
let pfT;
function wireAbout(){
  if(!st.profile) return;
  const soon=()=>{clearTimeout(pfT);pfT=setTimeout(saveProfile,500)};
  ['#pfName','#pfPron','#pfNotes'].forEach(s=>$(s).oninput=soon);
  $('#pfAim').onchange=()=>{ saveProfile(); toast('Voice goal saved. Redo your baseline if you want its scale to match.') };
  $$('#pfColors .swatch').forEach(b=>b.onclick=()=>{ st.profile.color=b.dataset.c; $$('#pfColors .swatch').forEach(x=>x.classList.toggle('on',x===b)); saveProfile(); renderMe(); });
  $('#btnProfiles').onclick=openProfiles; $('#btnBase2').onclick=openBaseline;
}
async function saveProfile(){
  const p=st.profile; if(!p||!$('#pfName')) return;
  p.name=$('#pfName').value.trim()||p.name; p.pronouns=$('#pfPron').value; p.aim=$('#pfAim').value; p.notes=$('#pfNotes').value;
  await Store.call('PUT','/api/profiles/'+p.id,{name:p.name,pronouns:p.pronouns,aim:p.aim,notes:p.notes,color:p.color});
  const row=st.profiles.find(x=>x.id===p.id); if(row)Object.assign(row,{name:p.name,pronouns:p.pronouns,aim:p.aim,color:p.color}); refreshTop();
}

function openProfiles(){ if(Rec.on){toast('Stop recording before switching profiles.');return} $('#pf').hidden=false; document.body.classList.add('noscroll'); renderProfiles(); }
function closeProfiles(){ $('#pf').hidden=true; document.body.classList.remove('noscroll'); }
let npColor=PCOLORS[0];
function renderProfiles(){
  const only=st.profiles.length<=1;
  $('#pfBody').innerHTML=`<h2>Who is practicing?</h2><div class="form" style="gap:10px">${st.profiles.map(p=>`<div class="prow ${p.id===st.pid?'active':''}"><div class="row" style="gap:12px;flex-wrap:nowrap">${avatar(p,44)}<div><b style="font-family:var(--disp);font-size:1.1rem">${esc(p.name)}</b><small>${AIM_LABEL[p.aim]||''}${p.pronouns?' · '+esc(p.pronouns):''} · ${p.takes} recording${p.takes===1?'':'s'}${p.takes?' ('+mb(p.bytes)+')':''}</small></div></div>
    <div class="take-btns">${p.id===st.pid?'<span class="badge-active">Active</span>':`<button class="btn sm" data-sw="${p.id}" style="box-shadow:0 4px 0 var(--blue-d)">Switch</button>`}<button class="btn ghost sm" data-del="${p.id}" ${only?'disabled title="Keep at least one profile"':''}>Delete</button></div></div>`).join('')}</div>
  <h2 style="margin-top:22px">Add a profile</h2><div class="panel form">
    <div class="row"><label for="npName">Name</label><input type="text" id="npName" maxlength="40" placeholder="e.g. Sam"></div>
    <div class="row"><label for="npPron">Pronouns</label><input type="text" id="npPron" maxlength="40" placeholder="optional"></div>
    <div class="row"><label for="npAim">Voice goal</label><select id="npAim">${Object.entries(AIM_LABEL).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="row"><label>Colour</label><div class="seg" id="npColors">${PCOLORS.map(c=>`<button class="swatch ${c===npColor?'on':''}" data-c="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>
    <div class="row"><button class="btn" id="npAdd">Add profile</button></div>
    <p class="mini" style="margin:0">Each profile keeps its own progress, awards, settings, baseline and recordings.</p></div>`;
  $$('#pfBody [data-sw]').forEach(b=>b.onclick=()=>switchProfile(+b.dataset.sw));
  $$('#pfBody [data-del]').forEach(b=>b.onclick=()=>deleteProfile(+b.dataset.del));
  $$('#npColors .swatch').forEach(b=>b.onclick=()=>{ npColor=b.dataset.c; $$('#npColors .swatch').forEach(x=>x.classList.toggle('on',x===b)); });
  $('#npAdd').onclick=async()=>{
    const name=$('#npName').value.trim(); if(!name){toast('Give the profile a name first.');$('#npName').focus();return}
    const r=await Store.call('POST','/api/profiles',{name,pronouns:$('#npPron').value,aim:$('#npAim').value,color:npColor});
    if(!r){toast('Could not add the profile.');return} await switchProfile(r.id);
  };
}
function applyAll(){
  refreshTop(); renderPath(); renderLibrary(); updateBaseWarn();
  $('#inBoost').value=st.boost; $('#boostV').textContent=st.boost+'x'; $('#gResT').style.left=st.res+'%'; if(Mic.gain)Mic.gain.gain.value=st.boost;
  B.loaded=false; startPings(); const cv=$$('.nav.on')[0]?.dataset.v; if(cv==='me')renderMe(); if(cv==='body')renderBody(); if(cv==='sing')renderSing(); if(typeof renderSingLib==='function')renderSingLib();
}
async function switchProfile(id){
  if(Rec.on){toast('Stop recording before switching profiles.');return}
  stopRun(); if(Lib.audio){Lib.audio.pause();Lib.audio=null;Lib.curId=null}
  await Store.call('POST','/api/profiles/'+id+'/activate'); st.pid=id; await Store.init();
  closeProfiles(); applyAll(); toast('Switched to '+(st.profile?st.profile.name:'profile'));
}
async function deleteProfile(id){
  const p=st.profiles.find(x=>x.id===id); if(!p||st.profiles.length<=1)return;
  if(!confirm(`Delete "${p.name}" and everything saved for them: ${p.takes} recording${p.takes===1?'':'s'} (the audio files too), progress, awards and settings?\n\nThis cannot be undone.`))return;
  const r=await Store.call('DELETE','/api/profiles/'+id); if(!r){toast('Could not delete the profile.');return}
  if(id===st.pid){ await switchProfile(r.active); } else { await Store.init(); renderProfiles(); refreshTop(); }
  toast('Deleted '+p.name);
}
