'use strict';
/* ---------- "Set my baseline": scales the resonance score to your own voice ---------- */
const BL_SENT='When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow.';
const BL={data:[[],[]]};
function updateBaseWarn(){ const w=$('#baseWarn'); if(w) w.hidden=!!st.baseline||!Store.ok; }

function openBaseline(){
  if(Rec.on){toast('Stop recording first.');return}
  if(!Store.ok){toast('Start the Voicelab server first, so the baseline can be saved.');return}
  stopRun(); LM.les=null; $('#lm').hidden=false; document.body.classList.add('noscroll'); $('#lmBar').style.width='0';
  const masc=mascAim();
  $('#lmBody').className='m-body center';
  $('#lmBody').innerHTML=`<div class="big-ic" style="--c:#5bcefa;--cd:#2f9fcc">${icon('target')}</div><h2>Set my baseline</h2>
  <p class="sub" style="max-width:580px">You will say the same sentence twice. First in your everyday voice, then in your ${masc?'deepest, roundest':'brightest, most forward'} voice that still feels comfortable. We use the difference to scale resonance to you: <b>0 is your everyday voice and 100 is your goal voice</b>.</p>
  <p class="mini">About a minute. Keep it comfortable, and stop if anything strains.</p><div class="foot"><button class="btn" id="blGo">Start</button></div>`;
  $('#blGo').onclick=()=>blStep(0);
}
async function blStep(i){
  const ok=await Mic.start(); if(!ok)return; getCtx(); stopRun(); const masc=mascAim(), need=6;
  const R=LM.run={dead:false,frames:[],voiced:0,samples:[],done:false};
  const titles=['Step 1 of 2: your everyday voice',masc?'Step 2 of 2: your deepest comfortable voice':'Step 2 of 2: your brightest comfortable voice'];
  const says=['Say the sentence below in your normal, relaxed voice, and repeat it a few times. Do not perform or change anything.',
    masc?'Now say it again deeper and rounder: relaxed jaw, lips slightly rounded, tongue back. Comfortable, never forced.':'Now say it again as bright and forward as still feels comfortable: gentle smile, tongue forward, lift the sound. No squeezing your throat.'];
  $('#lmBody').className='m-body'; $('#lmBar').style.width='0';
  $('#lmBody').innerHTML=`<h2>${titles[i]}</h2><p class="sub">${says[i]}</p><div class="readbox">${BL_SENT}</div><div class="hint" id="lmHint"></div><canvas id="lmScope"></canvas><div class="foot"><button class="btn" id="blDone" disabled>Done</button></div>`;
  R.unsub=Mic.sub(fr=>{ R.frames.push(fr); if(R.frames.length>600)R.frames.shift(); if(fr.voiced&&fr.rx!=null){ R.voiced+=fr.dt; R.samples.push({rx:fr.rx,f:fr.f}) } });
  const finish=()=>{ if(R.done)return; R.done=true; BL.data[i]=R.samples.slice(); stopRun(); i===0?blBetween():blResult(); };
  $('#blDone').onclick=finish;
  const step=()=>{ if(R.dead)return; const t=now(), prog=clamp(R.voiced/need,0,1);
    drawScope($('#lmScope'),{frames:R.frames,t,past:8,nowFrac:.84}); $('#lmBar').style.width=(prog*100)+'%'; $('#blDone').disabled=R.voiced<3;
    setHint(R.voiced<.3?'Start talking when you are ready.':prog<1?`Keep going… about ${Math.ceil(need-R.voiced)}s of speech left`:'Got it!',prog>=1?'good':'');
    if(prog>=1){finish();return} R.raf=requestAnimationFrame(step); };
  step();
}
function blBetween(){
  $('#lmBody').className='m-body center'; $('#lmBar').style.width='50%';
  $('#lmBody').innerHTML=`<div class="bigstars" style="font-size:3rem">${icon('check')}</div><h2>Step 1 done</h2><p class="sub">Take a breath. Ready for the ${mascAim()?'deep':'bright'} version?</p><div class="foot"><button class="btn" id="blNext">Start step 2</button></div>`;
  $('#blNext').onclick=()=>blStep(1);
}
function blResult(){
  const [a,b]=BL.data, nat=median(a.map(s=>s.rx)), goal=median(b.map(s=>s.rx)), np=median(a.map(s=>s.f)), gp=median(b.map(s=>s.f)), gap=Math.abs(goal-nat);
  const enough=a.length>=20&&b.length>=20, wrongWay=mascAim()?goal>nat:goal<nat;
  const good=enough&&gap>=40;
  $('#lmBody').className='m-body center'; $('#lmBar').style.width='100%';
  $('#lmBody').innerHTML=`<h2>${good?'Your baseline':'Those sounded very close'}</h2>
  <div class="me-grid" style="width:100%;max-width:640px"><div class="read"><small>Everyday pitch</small><div class="big" style="font-size:1.8rem">${Math.round(np)} Hz</div><small>${noteName(np)}</small></div><div class="read"><small>Goal-voice pitch</small><div class="big" style="font-size:1.8rem">${Math.round(gp)} Hz</div><small>${noteName(gp)}</small></div><div class="read"><small>Resonance shift</small><div class="big" style="font-size:1.8rem">${Math.round(gap)} Hz</div></div></div>
  <p class="sub" style="max-width:560px">${good?(wrongWay?`Your ${mascAim()?'deep':'bright'} recording measured ${mascAim()?'brighter':'darker'} than your everyday voice, so the scale will score movement in whichever direction you went. You can save it or try again with a bigger change.`:'Saving this makes the resonance score relative to your own voice.'):'The two recordings were too similar for a reliable scale. Try again and exaggerate the difference a bit more, while staying comfortable.'}</p>
  <div class="foot"><button class="btn ghost" id="blRedo">Try again</button>${good?'<button class="btn" id="blSave">Save baseline</button>':''}</div>`;
  $('#blRedo').onclick=()=>blStep(0);
  if(good) $('#blSave').onclick=async()=>{
    const obj={nat_rx:Math.round(nat),goal_rx:Math.round(goal),nat_pitch:Math.round(np*10)/10,goal_pitch:Math.round(gp*10)/10,date:new Date().toISOString(),aim:st.profile.aim};
    const r=await Store.call('PUT','/api/profiles/'+st.pid,{baseline:obj}); if(!r){toast('Could not save the baseline.');return}
    st.baseline=obj; st.profile.baseline=obj; toast('Baseline saved'); sfx.win(); closeLesson(); updateBaseWarn();
    if($$('.nav.on')[0]?.dataset.v==='me')renderMe();
  };
}
