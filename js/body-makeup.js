'use strict';
/* ---------- Body: Makeup tab (layered face builder, skin notes, shelf, looks log, skills) ---------- */
const TONES=[['Fair','#f6d9c6','peach'],['Light','#ecc3a4','peach to light orange'],['Medium','#d9a27c','orange'],['Tan / deep','#b07a55','deep orange'],['Deep','#734a32','red-orange']];
const MSTEPS=[
 {n:'Prep',what:'Cleanse, moisturize, and add sunscreen. A primer is optional.',tools:'Cleanser, moisturizer, SPF',tip:'Give moisturizer a minute to sink in so makeup glides on instead of pilling.',mistake:'Skipping sunscreen. It protects your skin and your makeup work.'},
 {n:'Color-correct',what:'A thin layer of corrector cancels the blue-gray beard shadow so foundation doesn’t have to fight it.',tools:'Peach, orange or red-toned corrector, a small brush or sponge',tip:'Light skin tends to need peach, deeper skin tends to need orange or red-orange. Tap it on only where the shadow shows, and keep it thin.',mistake:'Using too much, which looks orange or gray. Thin and patted in is the goal.'},
 {n:'Foundation',what:'Even out the rest of the skin and blend it over the corrected areas.',tools:'Foundation matched at the jaw, damp sponge or brush',tip:'Blend down the neck and just past the ears so there’s no visible line.',mistake:'Matching your shade on the cheek instead of the jaw and neck.'},
 {n:'Concealer and contour',what:'Brighten under the eyes and add soft shadow where you’d like more shape.',tools:'Concealer one shade lighter, a cool-toned contour',tip:'Keep contour soft and blended. It should read as shadow, not as stripes.',mistake:'Harsh lines that don’t blend out.'},
 {n:'Set with powder',what:'Press a light veil of powder where you get shiny, and over the corrected areas.',tools:'Translucent powder, a puff or fluffy brush',tip:'Press and roll instead of swiping so it doesn’t move your base.',mistake:'Powdering the whole face heavily, which can look dry.'},
 {n:'Brows',what:'Fill in gaps with light strokes and brush them up and out.',tools:'Brow pencil or powder, spoolie',tip:'Aim one shade lighter than you think. You can always add more.',mistake:'A hard, dark, perfectly straight line.'},
 {n:'Eyes',what:'Add a little liner near the lash line and mascara on the top lashes.',tools:'Eyeliner, mascara, optional neutral eyeshadow',tip:'Wiggle mascara at the roots and wipe the wand first to avoid clumps.',mistake:'Heavy liner on the first try. Start thin.'},
 {n:'Blush',what:'Add color to the apples of the cheeks and blend upward toward the temples.',tools:'Cream or powder blush',tip:'Smile and put the blush on the round part of your cheeks. Cream blush looks very natural over foundation.',mistake:'Placing it too low, which can drag the face down.'},
 {n:'Lips',what:'Finish with color, line the edge if you like, and blot once.',tools:'Lip liner, lipstick or tint',tip:'A tinted balm is a very forgiving place to start.',mistake:'Skipping exfoliation if lips are flaky.'}
];
const SHELF_CATS=['Skincare','Sunscreen','Color corrector','Foundation','Concealer','Powder','Brows','Eyes','Blush / contour','Lips','Tools','Removal'];
const MSKILLS=['Color-correct beard shadow','Blend foundation into the neck and ears','Fill and shape brows','Do thin eyeliner','Wing the liner','Apply mascara without clumps','Place blush on the cheeks','Line and fill lips','Set makeup with powder','Remove makeup and do a night skincare routine','Match my own foundation shade','Do a full look in under 30 minutes'];
const QUICK=[['Five minute','Sunscreen, concealer where needed, brows, mascara, tinted lip balm'],['Everyday','Prep, color-correct, foundation, powder, brows, mascara, blush, tinted lip'],['Night out','Everyday plus eyeliner or shadow, a bolder lip, and setting spray']];
let mkStep=0, mkPlay=null;
function mkFace(tone){
  const t=TONES[tone]||TONES[1];
  return `<svg class="mkface" id="mkFace" viewBox="0 0 300 340" role="img" aria-label="Makeup steps">
  <ellipse cx="150" cy="156" rx="88" ry="116" fill="${t[1]}" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
  <g id="mk-shadow" class="mkl"><path d="M86 186Q92 250 150 272Q208 250 214 186Q184 236 150 236Q116 236 86 186Z" fill="#6f7a96" opacity=".6"/><ellipse cx="150" cy="208" rx="30" ry="9" fill="#6f7a96" opacity=".55"/></g>
  <g class="mkl" data-s="1"><path d="M90 192Q98 242 150 262Q202 242 210 192Q184 232 150 232Q116 232 90 192Z" fill="#ff9d6b" opacity=".6"/><ellipse cx="150" cy="208" rx="26" ry="7" fill="#ff9d6b" opacity=".6"/></g>
  <g class="mkl" data-s="2"><ellipse cx="150" cy="156" rx="88" ry="116" fill="${t[1]}" opacity=".78"/></g>
  <g class="mkl" data-s="3"><path d="M96 142Q112 154 132 142Q116 160 96 150Z M168 142Q188 154 204 142Q188 160 168 150Z" fill="#fff" opacity=".35"/><path d="M82 160Q96 190 126 206M218 160Q204 190 174 206" fill="none" stroke="#000" opacity=".1" stroke-width="9" stroke-linecap="round"/></g>
  <g class="mkl" data-s="4"><ellipse cx="150" cy="156" rx="88" ry="116" fill="#fff" opacity=".08"/></g>
  <ellipse cx="114" cy="134" rx="15" ry="8" fill="#fff"/><ellipse cx="186" cy="134" rx="15" ry="8" fill="#fff"/><circle cx="114" cy="134" r="5" fill="#2b2220"/><circle cx="186" cy="134" r="5" fill="#2b2220"/>
  <path d="M150 140V178Q144 186 138 182M150 178Q156 186 162 182" fill="none" stroke="#000" opacity=".25" stroke-width="3" stroke-linecap="round"/>
  <path d="M130 224Q150 232 170 224" fill="none" stroke="#a9695d" stroke-width="5" stroke-linecap="round" opacity=".6"/>
  <g class="mkl" data-s="5"><path d="M92 108Q114 94 138 106M162 106Q186 94 208 108" fill="none" stroke="#4a362d" stroke-width="8" stroke-linecap="round"/></g>
  <g class="mkl" data-s="6"><path d="M96 130Q114 118 134 130M166 130Q186 118 204 130" fill="none" stroke="#1d1618" stroke-width="3.5" stroke-linecap="round"/><path d="M134 130l8-4M200 130l8-5" stroke="#1d1618" stroke-width="3" stroke-linecap="round"/><path d="M98 126l-6-5M106 123l-4-7M114 122l-1-8M194 122l1-8M202 123l4-7M210 126l6-5" stroke="#1d1618" stroke-width="2.5" stroke-linecap="round"/></g>
  <g class="mkl" data-s="7"><ellipse cx="92" cy="178" rx="22" ry="13" fill="#ff8aa6" opacity=".5"/><ellipse cx="208" cy="178" rx="22" ry="13" fill="#ff8aa6" opacity=".5"/></g>
  <g class="mkl" data-s="8"><path d="M124 222Q150 214 176 222Q150 246 124 222Z" fill="#d04668"/></g></svg>`;
}
function mkApply(){
  const sv=$('#mkFace'); if(!sv)return;
  $$('.mkl[data-s]',sv).forEach(g=>g.style.opacity=(+g.dataset.s<=mkStep)?1:0);
  $('#mk-shadow',sv).style.opacity=[1,.9,.12,.08,.05,.05,.05,.05,.05][mkStep]??.05;
  const m=MSTEPS[mkStep]; $('#mkInfo').innerHTML=`<span class="mini tagline">Step ${mkStep+1} of ${MSTEPS.length}</span><h2 style="margin:2px 0 8px">${m.n}</h2><p>${m.what}</p>
   <p class="mini"><b>Tools:</b> ${m.tools}</p><p class="mini"><b>Tip:</b> ${m.tip}</p><p class="mini"><b>Common slip:</b> ${m.mistake}</p>${mkStep===1?`<p class="mini corr"><b>For your depth:</b> ${TONES[skinDepth()][2]} corrector is a common starting point.</p>`:''}`;
  $$('#mkDots button').forEach((b,i)=>b.classList.toggle('on',i===mkStep));
}
const skinDepth=()=>clamp(+((st.skinNotes||{}).depth??1),0,TONES.length-1);
function stopMk(){ clearInterval(mkPlay); mkPlay=null; const b=$('#mkPlay'); if(b)b.textContent='Play'; }
function paintMakeup(){
  const sn=st.skinNotes||{}, T=today(), looks=byType('look'), done=MSKILLS.filter(s=>st.skills[s]).length;
  $('#bPane').innerHTML=`<div class="grid2 movewrap"><div class="panel figpanel"><div class="figwrap">${mkFace(skinDepth())}</div>
   <div class="row" style="justify-content:center;margin-top:8px"><button class="btn ghost sm" id="mkPrev">Back</button><button class="btn sm" id="mkPlay">Play</button><button class="btn ghost sm" id="mkNext">Next</button></div><div class="mkdots" id="mkDots">${MSTEPS.map((m,i)=>`<button title="${m.n}" aria-label="${m.n}"></button>`).join('')}</div></div>
   <div class="panel" id="mkInfo"></div></div>
  <h2 class="sec">Skin notes</h2><div class="panel form"><div class="row"><label>Skin depth</label><div class="seg" id="skDepth">${TONES.map((t,i)=>`<button class="swatch ${skinDepth()===i?'on':''}" data-d="${i}" style="--c:${t[1]}" title="${t[0]}" aria-label="${t[0]}"></button>`).join('')}</div></div>
   <div class="row"><label>Undertone</label><div class="seg" id="skUnder">${['Cool','Neutral','Warm','Not sure'].map(u=>`<button class="pill ${sn.under===u?'on':''}" data-u="${u}">${u}</button>`).join('')}</div></div>
   <p class="mini" style="margin:-6px 0 0">Quick check: gold jewelry flatters warm undertones, silver flatters cool, and both look fine on neutral. Greener veins often point to warm and bluer veins to cool.</p>
   <div class="row"><label>Skin type</label><div class="seg" id="skType">${['Dry','Normal','Combination','Oily','Sensitive'].map(u=>`<button class="pill ${sn.type===u?'on':''}" data-u="${u}">${u}</button>`).join('')}</div></div>
   <div class="row"><label for="skNote">Notes</label><textarea id="skNote" rows="2" placeholder="Allergies, products that broke you out, shades that worked...">${esc(sn.notes||'')}</textarea></div></div>
  <h2 class="sec">Starter routines</h2><div class="cards">${QUICK.map(([n,d])=>`<div class="wcard"><b>${n}</b><p>${d}</p></div>`).join('')}</div>
  <h2 class="sec">Product shelf</h2><div class="panel"><div class="row"><select id="shCat">${SHELF_CATS.map(c=>`<option>${c}</option>`).join('')}</select><input type="text" id="shName" placeholder="Product and shade" style="min-width:220px"><input type="text" id="shNote" placeholder="Notes (optional)" style="min-width:200px"><button class="btn sm" id="btnShelf">Add</button></div>
   <div id="shList" style="margin-top:14px"></div></div>
  <h2 class="sec">Looks log</h2><div class="panel"><div class="row"><input type="date" id="lkDay" value="${T}" max="${T}"><input type="text" id="lkName" placeholder="Look name (like Everyday)" style="min-width:180px"><label for="lkMin" style="min-width:auto">Minutes</label><input type="number" id="lkMin" min="1" max="300" value="30"></div>
   <div class="row" style="margin-top:10px"><div class="seg" id="lkRate"><span class="mini" style="margin:0 6px 0 0">How’d it feel?</span>${[1,2,3,4,5].map(n=>`<button class="pill ${n===3?'on':''}" data-r="${n}">${n}</button>`).join('')}</div><input type="text" id="lkNote" placeholder="What worked, what to fix" style="min-width:220px"><button class="btn sm" id="btnLook">Log it</button></div>
   <canvas class="cv-line" id="lkChart" style="height:150px;margin-top:14px" ${looks.length>1?'':'hidden'}></canvas><p class="mini" id="lkSum"></p><div id="lkList"></div></div>
  <h2 class="sec">Skills</h2><div class="panel"><p class="mini" style="margin:0 0 10px">${done} of ${MSKILLS.length} checked off. No rush, there’s no deadline.</p><div class="skills">${MSKILLS.map(s=>`<button class="skill ${st.skills[s]?'on':''}" data-s="${esc(s)}"><i>${st.skills[s]?'✓':''}</i>${esc(s)}</button>`).join('')}</div></div>`;
  mkApply(); $$('#mkDots button').forEach((b,i)=>b.onclick=()=>{stopMk();mkStep=i;mkApply()});
  $('#mkPrev').onclick=()=>{stopMk();mkStep=Math.max(0,mkStep-1);mkApply()}; $('#mkNext').onclick=()=>{stopMk();mkStep=Math.min(MSTEPS.length-1,mkStep+1);mkApply()};
  $('#mkPlay').onclick=()=>{ if(mkPlay){stopMk();return} if(mkStep>=MSTEPS.length-1)mkStep=0; mkApply(); $('#mkPlay').textContent='Pause'; mkPlay=setInterval(()=>{ if(mkStep>=MSTEPS.length-1){stopMk();return} mkStep++; mkApply() },2600) };
  const setSN=(k,v)=>{st.skinNotes={...(st.skinNotes||{}),[k]:v};save()};
  $$('#skDepth button').forEach(b=>b.onclick=()=>{setSN('depth',+b.dataset.d);paintMakeup()});
  $$('#skUnder button').forEach(b=>b.onclick=()=>{setSN('under',b.dataset.u);paintMakeup()}); $$('#skType button').forEach(b=>b.onclick=()=>{setSN('type',b.dataset.u);paintMakeup()});
  $('#skNote').onchange=e=>setSN('notes',e.target.value.slice(0,500));
  // shelf
  const shelf=st.shelf||[]; $('#shList').innerHTML=shelf.length?SHELF_CATS.filter(c=>shelf.some(p=>p.cat===c)).map(c=>`<div class="szg"><b>${c}</b><div class="shitems">${shelf.filter(p=>p.cat===c).map(p=>`<span class="shi" title="${esc(p.note||'')}">${esc(p.name)}${p.note?`<small>${esc(p.note)}</small>`:''}<button class="x" data-id="${p.id}" aria-label="Remove">✕</button></span>`).join('')}</div></div>`).join(''):'<p class="mini">Your products will show up here by category.</p>';
  $('#btnShelf').onclick=()=>{const n=$('#shName').value.trim(); if(!n){toast('Type a product name.');return} st.shelf=[...shelf,{id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),cat:$('#shCat').value,name:n.slice(0,80),note:$('#shNote').value.trim().slice(0,120)}]; save(); paintMakeup()};
  $$('#shList .x').forEach(b=>b.onclick=()=>{st.shelf=shelf.filter(p=>p.id!==b.dataset.id);save();paintMakeup()});
  // looks
  let rate=3; $$('#lkRate button').forEach(b=>b.onclick=()=>{rate=+b.dataset.r;$$('#lkRate button').forEach(x=>x.classList.toggle('on',x===b))});
  $('#btnLook').onclick=async()=>{ const mins=parseFloat($('#lkMin').value); if(isNaN(mins)||mins<=0){toast('Add the minutes it took.');return} if(await addEntry('look',$('#lkDay').value||T,{name:$('#lkName').value.trim().slice(0,60)||'Look',min:mins,rate,note:$('#lkNote').value.trim().slice(0,200)})){toast('Logged');paintMakeup()} };
  if(looks.length>1){ lineChart($('#lkChart'),looks.map(e=>({x:dayMs(e.day)+looks.indexOf(e),y:e.data.min}))); const n=Math.min(3,Math.floor(looks.length/2)), a=looks.slice(0,n).reduce((s,e)=>s+e.data.min,0)/n, z=looks.slice(-n).reduce((s,e)=>s+e.data.min,0)/n; $('#lkSum').textContent=`Average of your first ${n}: ${Math.round(a)} min. Your latest ${n}: ${Math.round(z)} min.`; }
  $('#lkList').innerHTML=looks.slice().reverse().slice(0,8).map(e=>`<div class="hrow"><b>${fmtDay(e.day)}</b><span>${esc(e.data.name)} · ${e.data.min} min · feel ${e.data.rate}/5${e.data.note?' · '+esc(e.data.note):''}</span><button class="x" data-d="${e.id}" aria-label="Delete">✕</button></div>`).join('');
  $$('#lkList .x').forEach(b=>b.onclick=async()=>{ if(await delEntry(+b.dataset.d))paintMakeup() });
  $$('.skill').forEach(b=>b.onclick=()=>{const s=b.dataset.s; st.skills={...st.skills,[s]:!st.skills[s]}; save(); paintMakeup()});
}
