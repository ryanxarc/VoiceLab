'use strict';
/* ---------- pitch + resonance DSP ---------- */
function yin(x,sr,fMax=520){
  const W=1536,tMin=Math.floor(sr/fMax),tMax=Math.min(Math.floor(sr/70),x.length-W-2);
  const d=new Float32Array(tMax+2);
  for(let tau=1;tau<=tMax+1;tau++){let s=0;for(let i=0;i<W;i++){const v=x[i]-x[i+tau];s+=v*v}d[tau]=s}
  const cm=new Float32Array(tMax+2);cm[0]=1;let run=0;
  for(let tau=1;tau<=tMax+1;tau++){run+=d[tau];cm[tau]=d[tau]*tau/(run||1)}
  let tau=-1;
  for(let t=tMin;t<=tMax;t++){ if(cm[t]<0.15){ while(t+1<=tMax&&cm[t+1]<cm[t])t++; tau=t;break} }
  if(tau<0) return {f:0,clarity:0};
  const a=cm[tau-1],b=cm[tau],c=cm[tau+1],den=a+c-2*b,sh=den?0.5*(a-c)/den:0;
  return {f:sr/(tau+sh),clarity:1-b};
}
function formants(x,sr){
  const ds=Math.max(1,Math.round(sr/11025)),fs=sr/ds,N=1024; if(x.length<N*ds)return [];
  const o=x.length-N*ds,y=new Float32Array(N);
  for(let i=0;i<N;i++){let s=0;for(let k=0;k<ds;k++)s+=x[o+i*ds+k];y[i]=s/ds}
  for(let i=N-1;i>0;i--)y[i]-=0.97*y[i-1];
  for(let i=0;i<N;i++)y[i]*=0.54-0.46*Math.cos(2*Math.PI*i/(N-1));
  const P=12,r=new Float64Array(P+1);
  for(let k=0;k<=P;k++){let s=0;for(let i=k;i<N;i++)s+=y[i]*y[i-k];r[k]=s}
  if(r[0]<1e-9)return []; r[0]*=1.001;
  let a=new Float64Array(P+1);a[0]=1;let e=r[0];
  for(let i=1;i<=P;i++){let acc=r[i];for(let j=1;j<i;j++)acc+=a[j]*r[i-j];const k=-acc/e;const tmp=a.slice();for(let j=1;j<i;j++)a[j]=tmp[j]+k*tmp[i-j];a[i]=k;e*=(1-k*k);if(e<=0)break}
  const f0=250,f1=Math.min(5000,fs/2-300),step=25,env=[];
  for(let f=f0;f<=f1;f+=step){const w=2*Math.PI*f/fs;let re=1,im=0;for(let k=1;k<=P;k++){re+=a[k]*Math.cos(w*k);im-=a[k]*Math.sin(w*k)}env.push(1/(re*re+im*im))}
  const pk=[];for(let i=1;i<env.length-1;i++){if(env[i]>env[i-1]&&env[i]>=env[i+1])pk.push(f0+i*step)}
  return pk;
}
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};

/* ---------- microphone engine ---------- */
const Mic={fMax:520,ctx:null,an:null,buf:null,on:false,stream:null,subs:new Set(),hist:[],lastProc:0,res:null,n:0,med:[],lastVoice:0,vol:0,rec:null,chunks:[],
  async start(){
    if(this.on) return true;
    try{
      this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    }catch(e){ micError(e); return false; }
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      let sr=0; try{ sr=this.stream.getAudioTracks()[0].getSettings().sampleRate||0 }catch(e){}
      // Firefox refuses to connect a mic whose sample rate differs from the context, so match it
      try{ this.ctx=sr?new AC({sampleRate:sr}):new AC(); }catch(e){ this.ctx=new AC(); }
      await this.ctx.resume();
      const src=this.ctx.createMediaStreamSource(this.stream);
      this.an=this.ctx.createAnalyser(); this.an.fftSize=4096; this.an.smoothingTimeConstant=0;
      this.gain=this.ctx.createGain(); this.gain.gain.value=st.boost; src.connect(this.gain); this.gain.connect(this.an); this.buf=new Float32Array(4096); this.peak=0; this.t0=now();
    }catch(e){ try{this.stream.getTracks().forEach(t=>t.stop())}catch(_){} this.stream=null; micError(e); return false; }
    this.on=true; this.lastProc=now(); this.hist=[]; this.med=[]; this.rx=null;
    const loop=()=>{ if(!this.on) return; requestAnimationFrame(loop); const t=now(); if(t-this.lastProc<0.027) return; const dt=Math.min(t-this.lastProc,0.1); this.lastProc=t; this.proc(t,dt); };
    loop(); micOK(); return true;
  },
  stop(){
    if(!this.on) return; this.on=false;
    try{this.stream.getTracks().forEach(t=>t.stop());this.ctx.close()}catch(e){}
    this.ctx=null; this.stream=null; this.hist=[]; micOff();
  },
  proc(t,dt){
    this.an.getFloatTimeDomainData(this.buf); const x=this.buf;
    let s=0; for(let i=0;i<x.length;i+=2)s+=x[i]*x[i]; const rms=Math.sqrt(s/(x.length/2)); this.vol=rms; this.peak=Math.max(this.peak,rms/(st.boost||1));
    let f=0,cl=0; if(rms>st.gate){const r=yin(x,this.ctx.sampleRate,this.fMax);f=r.f;cl=r.clarity}
    const voiced=rms>st.gate&&cl>0.72&&f>=70&&f<=this.fMax;
    if(voiced){ this.med.push(f); if(this.med.length>5)this.med.shift(); this.lastVoice=t; }
    else if(t-this.lastVoice>0.18){ this.med=[]; }
    const fm=voiced?median(this.med):0;
    this.n++;
    if(voiced&&this.n%3===0){ const p=formants(x,this.ctx.sampleRate); if(p.length>=3){ const v=(p[1]+p[2])/2; this.rx=this.rx==null?v:this.rx*0.7+v*0.3; } }
    if(!voiced&&t-this.lastVoice>0.3) this.rx=null;
    const rx=voiced?this.rx:null, fr={t,dt,f:fm,rms,voiced,rx,res:rx!=null?mapRes(rx):null};
    this.hist.push(fr); if(this.hist.length>500)this.hist.shift();
    this.subs.forEach(fn=>fn(fr));
  },
  sub(fn){this.subs.add(fn);return()=>this.subs.delete(fn)},
  startRec(){ this.chunks=[]; try{ this.rec=new MediaRecorder(this.stream); this.rec.ondataavailable=e=>{if(e.data.size)this.chunks.push(e.data)}; this.rec.start(); }catch(e){this.rec=null} },
  stopRec(){ return new Promise(res=>{ if(!this.rec||this.rec.state==='inactive')return res(null); this.rec.onstop=()=>res(new Blob(this.chunks,{type:this.rec.mimeType||'audio/webm'})); this.rec.stop(); }); }
};
let micErrShown=false;
function micError(e){
  const msg=(e&&e.name==='NotAllowedError')?'The browser blocked the microphone. Click the lock icon next to the address bar, allow the microphone, then try again.':(e&&e.name==='NotFoundError')?'No microphone found. Plug one in or pick one in your browser settings.':(e&&e.name==='NotReadableError')?'Another app is using the microphone. Close it and try again.':'Could not open the microphone. If you opened this file by double-clicking, try Chrome, Edge or Firefox, or run a tiny local server (python3 -m http.server) and open localhost.';
  const full=msg+(e&&e.name?' ('+e.name+(e.message?': '+e.message:'')+')':''); toast(full); const w=$('#micWarn'); w.textContent=full; w.hidden=false;
}
function micOK(){ $('#micWarn').hidden=true; $('#btnMic').textContent='Stop listening'; $('#btnMic').classList.add('ghost'); $('#btnRec').disabled=false; $('#scopeIdle').hidden=true; }
function micOff(){ $('#btnMic').textContent='Start listening'; $('#btnMic').classList.remove('ghost'); if(!Rec.on)$('#btnRec').disabled=true; $('#scopeIdle').hidden=false; }

/* resonance score 0..100. With a baseline: 0 = your everyday voice, 100 = your goal voice. Without: a rough default scale. */
function mapRes(rx){
  const b=st.baseline;
  if(b&&Math.abs(b.goal_rx-b.nat_rx)>=40) return clamp((rx-b.nat_rx)/(b.goal_rx-b.nat_rx)*100,0,100);
  const v=clamp((rx-1800)/1300*100,0,100); return mascAim()?100-v:v;
}

/* ---------- zones ---------- */
function zoneOf(f){ if(!f)return 'none'; if(f>=st.low&&f<=st.high)return 'target'; if(f<st.low)return f>=st.low*0.88?'gray':'low'; return 'high'; }
const ZC={target:'#f5a9b8',gray:'#ffffff',low:'#5bcefa',high:'#ff7a90',none:'#a9a3d4'};
const ZN={target:'In your zone',gray:'Gray area',low:'Below zone',high:'Above zone',none:'quiet'};

