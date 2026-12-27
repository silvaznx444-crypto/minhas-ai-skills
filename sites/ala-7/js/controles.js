// ---------- controles ----------
const P={x:.35,z:-3.4,r:-.18,yaw:.1,pit:.12,on:true},keys={};let jx=0,jy=0,ph=0,spd=0,drag=null;
const lan=()=>{P.on=!P.on;$('lan').setAttribute('aria-pressed',P.on)};$('lan').setAttribute('aria-pressed',P.on);$('lan').onclick=lan;
const code={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'s',ShiftRight:'s'};
addEventListener('keydown',e=>{const k=code[e.code];if(k){keys[k]=1;if(k!='s')e.preventDefault()}if(e.code=='KeyF'&&!e.repeat)lan()});
addEventListener('keyup',e=>{const k=code[e.code];if(k)keys[k]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const C=$('c');C.onpointerdown=e=>{drag=[e.pointerId,e.clientX,e.clientY];C.setPointerCapture(e.pointerId);C.focus()};
C.onpointermove=e=>{if(!drag||drag[0]!=e.pointerId)return;P.yaw-=(e.clientX-drag[1])*.005;P.pit=Math.max(-.15,Math.min(.55,P.pit+(e.clientY-drag[2])*.004));drag=[e.pointerId,e.clientX,e.clientY]};C.onpointerup=C.onpointercancel=()=>drag=null;
const J=$('j'),jm=e=>{const b=J.getBoundingClientRect();let x=(e.clientX-b.left-58)/42,y=(e.clientY-b.top-58)/42;const n=Math.max(1,Math.hypot(x,y));jx=x/n;jy=y/n;J.firstChild.style.transform=`translate(${jx*34}px,${jy*34}px)`};
J.onpointerdown=e=>{J.setPointerCapture(e.pointerId);jm(e)};J.onpointermove=e=>{if(J.hasPointerCapture(e.pointerId))jm(e)};J.onpointerup=J.onpointercancel=()=>{jx=jy=0;J.firstChild.style.transform=''};
// som sintetizado: zumbido da luz e chiado da estática
let ac,hiss,master;$('som').onclick=()=>{const on=$('som').getAttribute('aria-pressed')!='true';$('som').setAttribute('aria-pressed',on);
  if(!ac){ac=new(window.AudioContext||webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);for(const[f,v]of[[60,.05],[120.6,.025],[47,.05]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g).connect(master);o.start()}
    const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;hiss=ac.createGain();hiss.gain.value=0;s.connect(hiss).connect(master);s.start()}
  ac.resume().catch(()=>{});master.gain.value=on?1:0};
