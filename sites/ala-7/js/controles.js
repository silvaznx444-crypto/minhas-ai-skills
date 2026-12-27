// ---------- controles ----------
const P={x:.35,z:-3.4,r:-.18,yaw:.1,pit:.12,on:true},keys={};const MODAIS=[$('dp'),$('df'),$('dd'),$('do')],parado=()=>MODAIS.some(d=>d.open),raiz=document.body.classList;
let mirar=0,defende=0,agachado=false,pula=false,bate=false,ordem='segue',toqueDef=0,clique=null;let sens=1,gx=0,gy=0,grun=0,jrun=0,jx=0,jy=0,ph=0,spd=0,drag=null;
const lan=()=>{P.on=!P.on;$('lan').setAttribute('aria-pressed',P.on)};$('lan').setAttribute('aria-pressed',P.on);$('lan').onclick=()=>{lan();$('c').focus()};
const code={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'s',ShiftRight:'s',KeyQ:'q',KeyR:'e'};
const agacha=()=>{agachado=!agachado;$('aga').setAttribute('aria-pressed',agachado)};
const manda=()=>{ordem=ordem=='segue'?'espera':'segue';$('ord').textContent=ordem=='segue'?'Turma: segue':'Turma: espera'};
addEventListener('keydown',e=>{
  if(parado()||e.ctrlKey||e.metaKey||e.altKey)return;if(raiz.contains('pad')){raiz.remove('pad');$('tecla').textContent='E'}
  if(e.code=='Escape'){e.preventDefault();return pausar()}if(e.code=='KeyE'&&!e.repeat)return agir();const k=code[e.code];if(k){keys[k]=1;if(k!='s')e.preventDefault()}if(e.code=='KeyF'&&!e.repeat)lan();
  if(e.code=='Space'){if(e.target.tagName!='BUTTON'){e.preventDefault();if(!e.repeat)pula=true}}if(e.repeat)return;if(e.code=='KeyC')agacha();if(e.code=='KeyJ')bate=true;if(e.code=='KeyV')defende=1;if(e.code=='KeyG')manda();if(e.code=='KeyX')poder();if(/^Digit[1-4]$/.test(e.code))troca(+e.code[5]-1)});
addEventListener('keyup',e=>{const k=code[e.code];if(k)keys[k]=0;if(e.code=='KeyV')defende=0});const solta=()=>{mirar=defende=0;clique=null;for(const k in keys)keys[k]=0;jx=jy=gx=gy=grun=jrun=0;drag=null;$('j').firstChild.style.transform=''};addEventListener('blur',solta);
if(matchMedia('(pointer:coarse)').matches)raiz.add('toque');addEventListener('pointerdown',e=>{if(e.pointerType=='touch')raiz.add('toque')},true);
const C=$('c');C.oncontextmenu=e=>e.preventDefault();C.onpointerdown=e=>{if(e.button==2)mirar=1;clique=e.pointerType=='mouse'&&e.button==0?[e.clientX,e.clientY,performance.now()]:null;drag=[e.pointerId,e.clientX,e.clientY];C.setPointerCapture(e.pointerId);C.focus()};
C.onpointermove=e=>{if(!drag||drag[0]!=e.pointerId)return;P.yaw-=(e.clientX-drag[1])*.005*sens;P.pit=Math.max(-.15,Math.min(.55,P.pit+(e.clientY-drag[2])*.004*sens));drag=[e.pointerId,e.clientX,e.clientY]};C.onpointerup=e=>{if(e.button==2)mirar=0;if(clique&&Math.hypot(e.clientX-clique[0],e.clientY-clique[1])<5&&performance.now()-clique[2]<260)bate=true;clique=drag=null};C.onpointercancel=C.onlostpointercapture=()=>{drag=null;mirar=0};
$('aga').onclick=agacha;$('pul').onclick=()=>pula=true;$('bat').onclick=()=>bate=true;$('def').onpointerdown=e=>{$('def').setPointerCapture(e.pointerId);defende=1};$('def').onpointerup=$('def').onpointercancel=$('def').onlostpointercapture=()=>defende=0;$('ord').onclick=()=>{manda();C.focus()};$('pod').onclick=()=>{poder();C.focus()};
const J=$('j'),jm=e=>{const b=J.getBoundingClientRect();let x=(e.clientX-b.left-58)/42,y=(e.clientY-b.top-58)/42;const n=Math.max(1,Math.hypot(x,y));jrun=n>1.15?1:0;jx=x/n;jy=y/n;J.firstChild.style.transform=`translate(${jx*34}px,${jy*34}px)`};
J.onpointerdown=e=>{J.setPointerCapture(e.pointerId);jm(e)};J.onpointermove=e=>{if(J.hasPointerCapture(e.pointerId))jm(e)};J.onpointerup=J.onpointercancel=J.onlostpointercapture=()=>{jx=jy=jrun=0;J.firstChild.style.transform=''};
// som (js/som.js): começa no primeiro toque, clique ou tecla, a menos que a pessoa tenha desligado antes
const temSom=typeof Som!=='undefined',tocaL=(n,o)=>{if(temSom&&Som.ligado)Som.toca(n,o||{})},toca=(n,o)=>{tocaL(n,o);Rede.eco(n,o)};let querSom=true;try{querSom=localStorage.getItem('ala7:som')!=='nao'}catch{}
let calaEm=0;const volume=()=>{if(!temSom||!Som.ligado)return;const on=querSom&&!parado()&&!document.hidden;clearTimeout(calaEm);if(on)Som.pausa(false);Som.volume(on?1:0);if(!on)calaEm=setTimeout(()=>Som.pausa(true),350)};
const marcaSom=()=>$('som').setAttribute('aria-pressed',querSom);marcaSom();
const acordaSom=()=>{if(querSom&&temSom&&!Som.ligado){try{Som.ligar()}catch{}volume()}};
for(const n of['pointerdown','keydown','touchend'])addEventListener(n,acordaSom,{passive:true});
$('som').onclick=()=>{querSom=!querSom;try{localStorage.setItem('ala7:som',querSom?'sim':'nao')}catch{}marcaSom();acordaSom();volume();if(!parado())C.focus()};
// sensibilidade da câmera, guardada à parte do progresso
const ajusta=v=>{v=Math.max(40,Math.min(200,+v||100));sens=v/100;$('sens').value=v;$('sensv').textContent=v+'%'};
try{ajusta(localStorage.getItem('ala7:sens'))}catch{ajusta(100)}
$('sens').oninput=()=>{ajusta($('sens').value);try{localStorage.setItem('ala7:sens',$('sens').value)}catch{}};
// controle (Gamepad API, mapeamento padrão): lido uma vez por quadro
let padAntes=[];const zona=v=>Math.abs(v||0)<.18?0:v;
const lePad=dt=>{const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.mapping=='standard');if(!g){gx=gy=grun=0;if(padAntes.length)defende=mirar=0;padAntes=[];return}
  const b=g.buttons.map(q=>q.pressed),novo=i=>b[i]&&!padAntes[i],ax=g.axes.map(zona);
  if(!raiz.contains('pad')&&(b.some(Boolean)||ax.some(Boolean))){raiz.add('pad');$('tecla').textContent='A'}
  const d=MODAIS.find(q=>q.open);
  if(d){gx=gy=grun=0;const it=[...d.querySelectorAll('button,input')],i=it.indexOf(document.activeElement),v=novo(13)?1:novo(12)?-1:0,h=novo(15)?10:novo(14)?-10:0;
    if(v)it[(i+v+it.length)%it.length].focus({focusVisible:true});if(h&&it[i]==$('sens')){$('sens').value=+$('sens').value+h;$('sens').oninput()}
    if(novo(0)&&it[i]?.tagName=='BUTTON')it[i].click();else if((novo(1)||novo(9))&&d!=$('dd'))d.close()}
  else{gx=ax[0]||0;gy=ax[1]||0;grun=b[7]||b[10]?1:0;P.yaw-=(ax[2]||0)*2.4*sens*dt;P.pit=Math.max(-.15,Math.min(.55,P.pit+(ax[3]||0)*1.4*sens*dt));
    if(novo(0))agir();if(novo(2))lan();if(novo(9))pausar();if(novo(1))agacha();if(novo(3))pula=true;if(novo(5))bate=true;defende=b[4]?1:0;mirar=b[6]?1:0;if(novo(13))manda();if(novo(12)||novo(11))poder();if(novo(14))troca((TURMA.indexOf(A)+3)%4,-1);if(novo(15))troca((TURMA.indexOf(A)+1)%4,1)}
  padAntes=b};
