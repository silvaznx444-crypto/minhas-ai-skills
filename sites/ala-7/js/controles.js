// ---------- controles ----------
const P={x:.35,z:-3.4,r:-.18,yaw:.1,pit:.12,on:true},keys={};const MODAIS=[$('dp'),$('df')],parado=()=>MODAIS.some(d=>d.open),raiz=document.body.classList;
let sens=1,gx=0,gy=0,grun=0,jrun=0,jx=0,jy=0,ph=0,spd=0,drag=null;
const lan=()=>{P.on=!P.on;$('lan').setAttribute('aria-pressed',P.on)};$('lan').setAttribute('aria-pressed',P.on);$('lan').onclick=lan;
const code={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'s',ShiftRight:'s',KeyQ:'q',KeyR:'e'};
addEventListener('keydown',e=>{if(parado()||e.ctrlKey||e.metaKey||e.altKey)return;if(raiz.contains('pad')){raiz.remove('pad');$('tecla').textContent='E'}
  if(e.code=='Escape'){e.preventDefault();return pausar()}if(e.code=='KeyE'&&!e.repeat)return agir();const k=code[e.code];if(k){keys[k]=1;if(k!='s')e.preventDefault()}if(e.code=='KeyF'&&!e.repeat)lan()});
addEventListener('keyup',e=>{const k=code[e.code];if(k)keys[k]=0});const solta=()=>{for(const k in keys)keys[k]=0;jx=jy=gx=gy=grun=jrun=0;drag=null;$('j').firstChild.style.transform=''};addEventListener('blur',solta);
if(matchMedia('(pointer:coarse)').matches)raiz.add('toque');addEventListener('pointerdown',e=>{if(e.pointerType=='touch')raiz.add('toque')},true);
const C=$('c');C.onpointerdown=e=>{drag=[e.pointerId,e.clientX,e.clientY];C.setPointerCapture(e.pointerId);C.focus()};
C.onpointermove=e=>{if(!drag||drag[0]!=e.pointerId)return;P.yaw-=(e.clientX-drag[1])*.005*sens;P.pit=Math.max(-.15,Math.min(.55,P.pit+(e.clientY-drag[2])*.004*sens));drag=[e.pointerId,e.clientX,e.clientY]};C.onpointerup=C.onpointercancel=C.onlostpointercapture=()=>drag=null;
const J=$('j'),jm=e=>{const b=J.getBoundingClientRect();let x=(e.clientX-b.left-58)/42,y=(e.clientY-b.top-58)/42;const n=Math.max(1,Math.hypot(x,y));jrun=n>1.15?1:0;jx=x/n;jy=y/n;J.firstChild.style.transform=`translate(${jx*34}px,${jy*34}px)`};
J.onpointerdown=e=>{J.setPointerCapture(e.pointerId);jm(e)};J.onpointermove=e=>{if(J.hasPointerCapture(e.pointerId))jm(e)};J.onpointerup=J.onpointercancel=J.onlostpointercapture=()=>{jx=jy=jrun=0;J.firstChild.style.transform=''};
// som sintetizado: zumbido da luz e chiado da estática
let ac,hiss,master;$('som').onclick=()=>{const on=$('som').getAttribute('aria-pressed')!='true';$('som').setAttribute('aria-pressed',on);
  if(!ac){ac=new(window.AudioContext||webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);for(const[f,v]of[[60,.05],[120.6,.025],[47,.05]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=v;o.connect(g).connect(master);o.start()}
    const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;hiss=ac.createGain();hiss.gain.value=0;s.connect(hiss).connect(master);s.start()}
  ac.resume().catch(()=>{});volume()};
const volume=()=>{if(master)master.gain.value=$('som').getAttribute('aria-pressed')=='true'&&!parado()&&!document.hidden?1:0};
// sensibilidade da câmera, guardada à parte do progresso
const ajusta=v=>{v=Math.max(40,Math.min(200,+v||100));sens=v/100;$('sens').value=v;$('sensv').textContent=v+'%'};
try{ajusta(localStorage.getItem('ala7:sens'))}catch{ajusta(100)}
$('sens').oninput=()=>{ajusta($('sens').value);try{localStorage.setItem('ala7:sens',$('sens').value)}catch{}};
// controle (Gamepad API, mapeamento padrão): lido uma vez por quadro
let padAntes=[];const zona=v=>Math.abs(v||0)<.18?0:v;
const lePad=dt=>{const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.mapping=='standard');if(!g){gx=gy=grun=0;padAntes=[];return}
  const b=g.buttons.map(q=>q.pressed),novo=i=>b[i]&&!padAntes[i],ax=g.axes.map(zona);
  if(!raiz.contains('pad')&&(b.some(Boolean)||ax.some(Boolean))){raiz.add('pad');$('tecla').textContent='A'}
  const d=MODAIS.find(q=>q.open);
  if(d){gx=gy=grun=0;const it=[...d.querySelectorAll('button,input')],i=it.indexOf(document.activeElement),v=novo(13)?1:novo(12)?-1:0,h=novo(15)?10:novo(14)?-10:0;
    if(v)it[(i+v+it.length)%it.length].focus({focusVisible:true});if(h&&it[i]==$('sens')){$('sens').value=+$('sens').value+h;$('sens').oninput()}
    if(novo(0)&&it[i]?.tagName=='BUTTON')it[i].click();else if(novo(1)||novo(9))d.close()}
  else{gx=ax[0]||0;gy=ax[1]||0;grun=b[7]||b[10]?1:0;P.yaw-=(ax[2]||0)*2.4*sens*dt;P.pit=Math.max(-.15,Math.min(.55,P.pit+(ax[3]||0)*1.4*sens*dt));
    if(novo(0))agir();if(novo(2))lan();if(novo(9))pausar()}
  padAntes=b};
