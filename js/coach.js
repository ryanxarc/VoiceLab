'use strict';
/* ---------- Coach: turns raw pitch/resonance data into friendly, plain-language feedback ---------- */
const STAT_HELP={
 'In zone':'The share of the time you were actually voicing that landed inside your pitch zone. Silence and pauses are not counted against you.',
 'Avg pitch':'Your average pitch while voicing. Compare it with your zone, but remember that pitch is only one part of how a voice comes across.',
 'Longest hold':'The longest unbroken stretch you stayed inside your zone. Longer means steadier.',
 'Range used':'The lowest and highest notes you sang, ignoring a few stray blips at the very edges.',
 'Steady':'How much of your singing was on steady held notes, with little wobble, or with an even natural vibrato.',
 'In comfy range':'The share of your singing inside the comfortable range you saved in the Range finder.',
 'Vibrato':'A regular, gentle wave in pitch on held notes. About 4.5 to 7 waves per second is typical. "none" just means no clear vibrato was found, which is fine.',
 'Avg resonance':'A rough estimate of how bright or dark your sound was, on your own 0 to 100 scale. Use it to compare takes with each other, not as an exact score.'
};
function ptsFrames(t){ return (t.pts||[]).map(p=>({t:p[0],f:p[1],res:p[2]})); }
function coach(frames,dur,zone,resT){
  const lo=zone[0], hi=zone[1], masc=mascAim();
  // resample to ~4 per second so live takes and saved takes are treated the same
  const fr=[]; let last=-1; for(const f of frames){ if(f.t-last>=.25){ fr.push(f); last=f.t } }
  const v=fr.filter(f=>f.f>0), vt=v.length*.25;
  if(vt<1.5) return {head:'Short sample',tone:'mid',tips:[{k:'flow',t:'Not much voice in this one. Try again and keep talking for the full time. A sentence or two is plenty.',why:`Only about ${vt.toFixed(1)} s of voiced sound was detected.`}]};
  const zn=f=>f>=lo&&f<=hi?'in':f<lo?'low':'high';
  const n=v.length, cnt={in:0,low:0,high:0}; v.forEach(f=>cnt[zn(f.f)]++);
  const pin=cnt.in/n*100, plow=cnt.low/n*100, phigh=cnt.high/n*100;
  const under=masc?phigh:plow, over=masc?plow:phigh;           // under = short of your goal, over = past it
  const semi=v.map(f=>12*Math.log2(f.f/110)), mean=semi.reduce((a,b)=>a+b,0)/n, sd=Math.sqrt(semi.reduce((a,b)=>a+(b-mean)**2,0)/n);
  const third=Math.max(1,Math.floor(n/3)), avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const drift=avg(semi.slice(-third))-avg(semi.slice(0,third));
  let jumps=0; for(let i=1;i<n;i++) if(Math.abs(semi[i]-semi[i-1])>5&&v[i].t-v[i-1].t<.5)jumps++;
  const jps=jumps/vt, talkRatio=vt/Math.max(dur,vt);
  let best=0,run=0,prev=null; v.forEach(f=>{ if(zn(f.f)==='in'&&(prev==null||f.t-prev<.5)){run+=.25;best=Math.max(best,run)} else run=zn(f.f)==='in'?.25:0; prev=f.t; });
  const rs=v.filter(f=>f.res!=null).map(f=>f.res), res=rs.length?avg(rs):null;
  const tips=[], P=(k,t,why)=>tips.push({k,t,why});
  // pitch placement
  if(pin>=70) P('pitch','You spent most of this take right where you wanted to be. Notice what that felt like and repeat it.',`${Math.round(pin)}% of your voiced time was inside ${lo}-${hi} Hz.`);
  else if(under>=40) P('pitch',masc?'Quite a bit of this sat above your zone. Take a breath, let your throat soften, and start the next one on a low, easy "mm-hm" before the words.':'Quite a bit of this sat below your zone. Try starting on a light, easy "mm-hm" at your zone, then speak from that same spot. Think lighter, not higher.',`${Math.round(under)}% of your voiced time was ${masc?'above':'below'} your zone.`);
  else if(pin<45) P('pitch','You were hovering around the edges of your zone. That is normal while it is still new. Hum a sustained note inside the zone first, then say your sentence from there.',`${Math.round(pin)}% in your zone, ${Math.round(under)}% short of it, ${Math.round(over)}% past it.`);
  else P('pitch','Pretty good, with room to settle in. Try anchoring each sentence on a note in your zone and keep returning to it.',`${Math.round(pin)}% of your voiced time was inside your zone.`);
  // overshoot / trying hard
  if(over>=25) P('ease',masc?'Some of it dipped below your zone. You do not need to push down hard. Keep it relaxed and let the pitch come from an easy, open throat.':'Some of it went above your zone. That is often a sign of trying a little hard. Ease off, let a bit more breath in, and see if it feels easier to stay put.',`${Math.round(over)}% of your voiced time went ${masc?'below':'above'} your zone.`);
  if(drift>=2) P('ease',masc?'Your pitch crept upward as you went. Pause, breathe, and let it settle back down.':'Your pitch crept up as you went, which usually means tension is building. A breath and a loose jaw between lines helps a lot.',`Your last third averaged about ${drift.toFixed(1)} semitones higher than your first third.`);
  else if(drift<=-2) P('pitch',masc?'You started lower and drifted up. Try to hold the same easy depth to the end.':'You started in a good spot and settled lower toward the end. That is very common. Take a small breath and re-aim before each new sentence.',`Your last third averaged about ${Math.abs(drift).toFixed(1)} semitones lower than your first third.`);
  // expression
  if(sd<1.3) P('flow','Your pitch stayed very flat. Let it float a little up and down, especially at the ends of phrases. Natural speech moves around.',`Pitch varied by about ${sd.toFixed(1)} semitones.`);
  else if(sd>6) P('ease','Your pitch swung quite a bit. Smaller ups and downs are easier to control and often sound more natural.',`Pitch varied by about ${sd.toFixed(1)} semitones.`);
  if(jps>=.5) P('flow','There were a few sudden jumps. Slow down a little and breathe between phrases. (They can also come from background noise.)',`${jumps} jump${jumps===1?'':'s'} of more than 5 semitones in ${vt.toFixed(0)} s.`);
  if(talkRatio<.35&&dur>=6) P('flow','Lots of quiet in this one. Pauses are completely fine, but for tracking, try to keep talking steadily.',`About ${Math.round(talkRatio*100)}% of the take had voice in it.`);
  // resonance
  if(res!=null&&resT!=null){ const d=res-resT;
    if(d<-15) P('res',`Resonance sat below your goal. ${resHint()}.`,`Average ${Math.round(res)} against a goal of ${Math.round(resT)}.`);
    else if(d>20) P('ease',masc?'Your sound was brighter than your goal. Relax your lips and let the sound sit a little lower.':'Your sound was brighter than your goal, and that can sound thin or pinched. Relax and let it be a little rounder.',`Average ${Math.round(res)} against a goal of ${Math.round(resT)}.`);
    else P('res','Your resonance was close to your goal. Nice.',`Average ${Math.round(res)} against a goal of ${Math.round(resT)}.`);
  }
  if(best>=3) P('pitch',`Your longest steady stretch was about ${best.toFixed(1)} seconds. That is the feeling to build on.`,`Longest unbroken stretch in your zone: ${best.toFixed(1)} s.`);
  const easy=tips.some(t=>t.k==='ease'), head=pin>=75?(easy?'Strong take, with one thing to ease':'Nice and steady'):pin>=45?'Solid, with room to settle':'Good practice take';
  // keep it short: positive first, then up to three others
  const order={pitch:0,res:1,ease:2,flow:3}, out=tips.sort((a,b)=>order[a.k]-order[b.k]).slice(0,4);
  return {head,tone:pin>=75?'good':'mid',tips:out};
}
function coachHTML(c){
  if(!c)return ''; return `<div class="coach ${c.tone}"><b>${esc(c.head)}</b><ul>${c.tips.map(t=>`<li class="k-${t.k}" title="${esc(t.why)}" tabindex="0"><span>${esc(t.t)}</span><small class="why">${esc(t.why)}</small></li>`).join('')}</ul><p class="mini">Hover or tap a tip to see the numbers behind it. These are gentle suggestions, not a score.</p></div>`;
}
document.addEventListener('click',e=>{ const li=e.target.closest&&e.target.closest('.coach li'); if(li)li.classList.toggle('open'); });
