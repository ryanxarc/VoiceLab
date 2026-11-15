'use strict';
/* ---------- drawing ---------- */
function fit(c){ const r=c.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d)); if(c.width!==w||c.height!==h){c.width=w;c.height=h} const g=c.getContext('2d'); g.setTransform(d,0,0,d,0,0); return {g,W:r.width,H:r.height}; }
const rng=()=>({a:st.low*0.55,b:st.high*1.65});
const yOf=(f,H,top=0,bot=0)=>{const r=rng();return top+(H-top-bot)*(1-(Math.log(f)-Math.log(r.a))/(Math.log(r.b)-Math.log(r.a)))};

function zonesBG(g,W,H,top=0,bot=0,x0=0){
  const Y=f=>yOf(f,H,top,bot), yL=Y(st.low), yH=Y(st.high), yG=Y(st.low*0.88), yB=H-bot;
  g.fillStyle='rgba(91,206,250,.08)'; g.fillRect(x0,yG,W-x0,yB-yG);
  g.fillStyle='rgba(255,255,255,.08)'; g.fillRect(x0,yL,W-x0,yG-yL);
  const gr=g.createLinearGradient(0,yH,0,yL); gr.addColorStop(0,'rgba(245,169,184,.2)'); gr.addColorStop(.5,'rgba(245,169,184,.34)'); gr.addColorStop(1,'rgba(245,169,184,.2)');
  g.fillStyle=gr; g.fillRect(x0,yH,W-x0,yL-yH);
  g.fillStyle='rgba(255,122,144,.07)'; g.fillRect(x0,top,W-x0,yH-top);
  g.strokeStyle='rgba(245,169,184,.7)'; g.lineWidth=2; g.setLineDash([6,6]); g.beginPath(); g.moveTo(x0,yH);g.lineTo(W,yH);g.moveTo(x0,yL);g.lineTo(W,yL);g.stroke(); g.setLineDash([]);
  return {yL,yH,yG};
}
function drawScope(c,o){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H);
  const Y=f=>yOf(f,H), r=rng(), nowFrac=o.nowFrac??.86, nowX=W*nowFrac, pps=nowX/o.past;
  const z=zonesBG(g,W,H);
  // hz grid
  g.font='700 11px Nunito,system-ui'; g.textBaseline='middle'; g.textAlign='right'; g.fillStyle='rgba(169,163,212,.6)'; g.strokeStyle='rgba(169,163,212,.12)'; g.lineWidth=1;
  [100,125,150,200,250,300,400,500].forEach(h=>{ if(h<r.a*1.05||h>r.b*.97)return; const y=Y(h); g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke(); g.fillText(W>520?h+' Hz':h,W-8,y-8); });
  // labels
  g.textAlign='left'; g.font='800 11px Nunito,system-ui'; g.letterSpacing='1px';
  g.fillStyle='rgba(245,169,184,.95)'; g.fillText('YOUR ZONE',12,(z.yH+z.yL)/2);
  g.fillStyle='rgba(255,255,255,.55)'; g.fillText('GRAY AREA',12,(z.yL+z.yG)/2);
  g.fillStyle='rgba(91,206,250,.8)'; g.fillText('BELOW',12,Math.min(H-12,z.yG+18));
  g.fillStyle='rgba(255,122,144,.8)'; g.fillText('ABOVE',12,Math.max(12,z.yH-14)); g.letterSpacing='0px';
  // hline target (match)
  if(o.hline){ const y1=Y(o.hline.hz*Math.pow(2,o.hline.tol/12)), y2=Y(o.hline.hz*Math.pow(2,-o.hline.tol/12)); g.fillStyle='rgba(255,255,255,.18)'; g.fillRect(0,y1,W,y2-y1); g.strokeStyle='#fff'; g.setLineDash([4,6]); g.lineWidth=2; g.beginPath(); g.moveTo(0,Y(o.hline.hz)); g.lineTo(W,Y(o.hline.hz)); g.stroke(); g.setLineDash([]); g.fillStyle='#fff'; g.textAlign='left'; g.fillText('TARGET  '+Math.round(o.hline.hz)+' Hz  '+noteName(o.hline.hz),nowX*0.35,Y(o.hline.hz)-14); }
  // path ribbon
  if(o.path){
    let run=[]; const flush=()=>{ if(run.length>1){ g.beginPath(); run.forEach((p,i)=>i?g.lineTo(p.x,p.u):g.moveTo(p.x,p.u)); for(let i=run.length-1;i>=0;i--)g.lineTo(run[i].x,run[i].l); g.closePath(); g.fillStyle='rgba(255,255,255,.2)'; g.fill(); g.beginPath(); run.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)); g.strokeStyle='rgba(255,255,255,.85)'; g.setLineDash([5,7]); g.lineWidth=2; g.stroke(); g.setLineDash([]); } run=[]; };
    for(let x=0;x<=W;x+=4){ const h=o.path(o.t+(x-nowX)/pps); if(h==null){flush();continue} run.push({x,y:Y(h),u:Y(h*Math.pow(2,o.tol/12)),l:Y(h*Math.pow(2,-o.tol/12))}); } flush();
    g.strokeStyle='rgba(255,255,255,.5)'; g.lineWidth=2; g.beginPath(); g.moveTo(nowX,0); g.lineTo(nowX,H); g.stroke();
  }
  // trace
  let prev=null, last=null; g.lineWidth=4.5; g.lineCap='round';
  for(const fr of o.frames){
    if(!fr.f){prev=null;continue}
    const x=nowX+(fr.t-o.t)*pps; if(x<-10){prev=null;continue} if(x>W)break;
    const y=Y(fr.f);
    if(prev&&fr.t-prev.t<0.2){ g.globalAlpha=.2+.8*clamp(x/nowX,0,1); g.strokeStyle=ZC[zoneOf(fr.f)]; g.beginPath(); g.moveTo(prev.x,prev.y); g.lineTo(x,y); g.stroke(); }
    prev={x,y,t:fr.t}; last=fr;
  }
  g.globalAlpha=1;
  // live dot
  if(last&&o.t-last.t<0.25&&o.dot!==false){
    const col=ZC[zoneOf(last.f)], y=Y(last.f), p=(Math.sin(now()*6)+1)/2;
    g.save(); g.shadowColor=col; g.shadowBlur=26; g.fillStyle=col; g.beginPath(); g.arc(nowX,y,10,0,7); g.fill(); g.restore();
    g.strokeStyle=col; g.globalAlpha=.5-.3*p; g.lineWidth=3; g.beginPath(); g.arc(nowX,y,16+8*p,0,7); g.stroke(); g.globalAlpha=1;
    g.fillStyle='#fff'; g.font='800 13px Nunito,system-ui'; g.textAlign='left'; g.textBaseline='middle';
    const lab=Math.round(last.f)+' Hz · '+noteName(last.f); const tx=nowX+24; if(tx+g.measureText(lab).width<W-4)g.fillText(lab,tx,y); else {g.textAlign='right';g.fillText(lab,nowX-24,y)}
  }
}
function drawResMap(c,frames){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); const L=40,B=28,T=8,R=8, pw=W-L-R;
  const Y=f=>yOf(f,H,T,B), X=v=>L+pw*v/100;
  g.save(); g.beginPath(); g.rect(L,T,pw,H-T-B); g.clip(); g.fillStyle='#171236'; g.fillRect(L,T,pw,H-T-B); zonesBG(g,W,H,T,B,L);
  const yH=Y(st.high),yL=Y(st.low); g.fillStyle='rgba(245,169,184,.22)'; g.fillRect(X(st.res),yH,W-X(st.res),yL-yH); g.strokeStyle='#f5a9b8'; g.lineWidth=2.5; g.setLineDash([]); g.strokeRect(X(st.res),yH,W-X(st.res)-1,yL-yH);
  const t=now(); let last=null; g.lineCap='round';
  g.lineWidth=3; for(let i=frames.length-1,k=0;i>=0&&k<80;i--){ const fr=frames[i]; if(t-fr.t>2.5)break; if(fr.f&&fr.res!=null){ k++; const age=(t-fr.t)/2.5; g.globalAlpha=.5*(1-age); g.fillStyle=ZC[zoneOf(fr.f)]; g.beginPath(); g.arc(X(fr.res),Y(fr.f),5*(1-age*.5),0,7); g.fill(); if(!last&&t-fr.t<.3)last=fr; } }
  g.globalAlpha=1; if(last){ const col=(zoneOf(last.f)==='target'&&last.res>=st.res)?'#7be0a6':ZC[zoneOf(last.f)]; g.save(); g.shadowColor=col; g.shadowBlur=22; g.fillStyle=col; g.beginPath(); g.arc(X(last.res),Y(last.f),10,0,7); g.fill(); g.restore(); }
  g.restore();
  g.fillStyle='rgba(169,163,212,.9)'; g.font='800 11px Nunito,system-ui'; g.textAlign='center'; g.textBaseline='alphabetic';
  g.fillText(st.baseline?'natural voice':(mascAim()?'brighter':'darker'),L+40,H-9); g.fillText('RESONANCE',L+pw/2,H-9); g.fillText(st.baseline?'goal voice':(mascAim()?'darker':'brighter'),W-R-34,H-9);
  g.save(); g.translate(13,H/2); g.rotate(-Math.PI/2); g.fillText('PITCH (Hz)',0,0); g.restore();
  g.textAlign='right'; g.textBaseline='middle'; [100,150,200,250,300].forEach(h=>{const r=rng(); if(h>r.a*1.05&&h<r.b*.97)g.fillText(h,L-5,Y(h))});
}
function drawSession(c,rec,playT){
  const {g,W,H}=fit(c); g.clearRect(0,0,W,H); g.fillStyle='#171236'; g.fillRect(0,0,W,H); zonesBG(g,W,H);
  if(!rec||!rec.frames.length){ g.fillStyle='rgba(169,163,212,.8)'; g.font='700 14px Nunito,system-ui'; g.textAlign='center'; g.fillText('Your take will draw here',W/2,H/2); return }
  const dur=Math.max(rec.dur,10), X=t=>t/dur*(W-4)+2, Y=f=>yOf(f,H);
  g.lineWidth=3; g.lineCap='round'; let prev=null;
  for(const fr of rec.frames){ if(!fr.f){prev=null;continue} const x=X(fr.t),y=Y(fr.f); if(prev&&fr.t-prev.t<.2){g.strokeStyle=ZC[zoneOf(fr.f)];g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(x,y);g.stroke()} prev={x,y,t:fr.t}; }
  if(playT!=null){ g.strokeStyle='#fff'; g.lineWidth=2; g.beginPath(); g.moveTo(X(playT),0); g.lineTo(X(playT),H); g.stroke(); }
  g.fillStyle='rgba(169,163,212,.8)'; g.font='700 11px Nunito,system-ui'; g.textAlign='right'; g.fillText(dur.toFixed(0)+'s',W-6,H-6);
}

