let est=Estado.criar(),paz=0,relogio=0,avisoAte=0,aviso='',salvoEm=0,finalEm=0,sujo=true,andou=0,passo=0,camK=1,perdeu=0;
window.claude?.hot?.snapshot?.(()=>({...P,estado:{...est,x:P.x,z:P.z}}));

// ---------- válvulas ----------
const CORES=[0xffa63d,0x63e08a,0xff5540],halo=tex(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.25,'#ffffff70');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,128,128)});
const valvulas=Estado.PISTAS.map((p,i)=>{const g=new T.Group(),c=CORES[i%3];g.position.set(p.x,1.05,p.z);S.add(g);
  add(g,cyl(.07,.075,.09),dark,0,-.15,0);add(g,cyl(.078,.078,.02),brass,0,-.1,0);for(let k=0;k<5;k++)add(g,cyl(.006,.006,.06,6),brass,Math.cos(k*1.257)*.045,-.22,Math.sin(k*1.257)*.045);
  add(g,cyl(.028,.028,.16,12),M(0x221a14,.4,.3,{emissive:c,emissiveIntensity:2.6}),0,-.01,0);add(g,cyl(.045,.045,.012),steel,0,.08,0);
  const v=add(g,new T.CapsuleGeometry(.066,.13,8,20),M(c,.08,0,{transparent:true,opacity:.26,depthWrite:false,emissive:c,emissiveIntensity:.35}));v.castShadow=false;
  const lum=o=>({map:halo,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,...o});
  const h=new T.Sprite(new T.SpriteMaterial(lum({opacity:.6})));h.scale.setScalar(.95);g.add(h);
  const chao=add(g,new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial(lum({opacity:.4})),0,-1.035,0,-Math.PI/2);chao.castShadow=false;
  const pino=document.createElement('i');pino.style.setProperty('--cor','#'+c.toString(16).padStart(6,'0'));$('pinos').append(pino);
  return{p,g,h,pino}});
const sincroniza=()=>valvulas.forEach(v=>{const tem=est.itens.includes(v.p.id);v.g.visible=!tem;v.pino.classList.toggle('ok',tem)});
const texto=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const avisa=(t,s=9)=>{aviso=t;avisoAte=relogio+s};
const salva=()=>{est={...est,x:P.x,z:P.z};Estado.salvar(est);salvoEm=relogio};

// ---------- ações, pausa e final ----------
const agir=()=>{const p=!parado()&&Estado.perto(est,P.x,P.z);if(!p)return;est=Estado.coletar(est,p.id);sincroniza();avisa(p.texto,11);salva();if(document.activeElement==$('acao'))C.focus()};
const abre=d=>{if(parado())return;solta();salva();d.showModal();volume()};
const pausar=()=>abre($('dp'));
const armado=v=>{const b=$('rec');b.dataset.ok=v?1:'';texto('rec',v?'Apagar o progresso e recomeçar':'Recomeçar do início')};armado(false);
const INI={x:P.x,z:P.z,r:P.r,yaw:P.yaw,pit:P.pit};
const recomeca=()=>{Estado.apagar();est=Estado.criar();Object.assign(P,INI,{x:est.x,z:est.z});paz=finalEm=spd=0;aviso='';sincroniza();MODAIS.forEach(d=>d.open&&d.close())};
$('acao').onclick=agir;$('pau').onclick=pausar;$('dnv').onclick=recomeca;$('rec').onclick=()=>$('rec').dataset.ok?recomeca():armado(true);
document.querySelectorAll('[data-fecha]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
MODAIS.forEach(d=>d.addEventListener('close',()=>{armado(false);volume();C.focus()}));
addEventListener('pagehide',salva);document.addEventListener('visibilitychange',()=>{if(document.hidden){solta();salva()}if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{});volume()});


// x, z, meia largura, meia profundidade, altura (as duas de 2.3 são as portas entreabertas)
const solids=[[-1.72,-7.2,.55,1.15,1.2],[1.55,-23.6,.72,1.15,1.2],[1.45,-9.6,.5,.5,1.05],[-1.98,-13.55,.4,.8,1.4],[1.98,-31,.4,.45,1.4],[1.93,-13.085,.37,.435,2.3],[-1.93,-16.915,.37,.435,2.3],
  [-1.72,-5.72,.2,.2,2],[2.08,-16.6,.23,.5,1.85],[-1.98,-20.2,.33,.9,.95],[2.0,-26.3,.3,.42,1.4],[-2.08,-30.2,.13,.13,1.4],[1.95,-18.3,.2,.2,.6]];
// fração livre (0 a 1) do segmento o -> o+d contra as paredes e as caixas acima
const livreAte=(o,d)=>{let k=1;const lim=[[-W/2+.2,W/2-.2],[.25,H-.3],[Z1+.5,Z0-.2]];
  d.forEach((v,i)=>{if(v)k=Math.min(k,((v>0?lim[i][1]:lim[i][0])-o[i])/v)});
  for(const[a,b,w,p,h]of solids){const mn=[a-w-.1,-1,b-p-.1],mx=[a+w+.1,h+.1,b+p+.1];let e=0,s=1;
    for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(o[i]<mn[i]||o[i]>mx[i])s=-1;continue}const q=(mn[i]-o[i])/d[i],r=(mx[i]-o[i])/d[i];e=Math.max(e,Math.min(q,r));s=Math.min(s,Math.max(q,r))}
    if(e<s)k=Math.min(k,e)}
  return Math.max(0,k-.02)};
const free=(x,z)=>Math.abs(x)<W/2-.32&&z<Z0-.5&&z>(est.aberta?Z1+1.6:-36)&&!solids.some(([a,b,w,d])=>Math.abs(x-a)<w+.12&&Math.abs(z-b)<d+.12);
const pose=(o,t)=>{const s=Math.sin(ph),k=Math.min(1,passo/1.5),run=Math.max(0,(passo-1.7)/1.6);o.g.position.set(P.x,0,P.z);o.g.rotation.y=P.r;
  o.b.position.y=Math.abs(Math.cos(ph))*.022*k-.012*k;o.b.rotation.x=-.03*k-.1*run;o.b.scale.y=1+Math.sin(t*1.8)*.003;o.h.rotation.y=Math.sin(t*.5)*.22*(1-k);
  [-1,1].forEach((q,i)=>{const w=s*q*k;o.leg[i][0].rotation.x=w*(.48+.25*run)+.02;o.leg[i][1].rotation.x=-Math.max(0,Math.cos(ph)*q)*(.7+.6*run)*k-.03;o.leg[i][0].rotation.z=q*.035;
    const f=i==1&&P.on;o.arm[i][0].rotation.x=f?.38-w*.1:-w*(.42+.3*run)+.04;o.arm[i][1].rotation.x=f?1.15:.22+.35*run*k})};
let fx=null;try{fx=FX}catch{}
const fit=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);fx?.size(w,h);cam.aspect=w/h;cam.fov=w<h?64:52;cam.updateProjectionMatrix();sujo=true};addEventListener('resize',fit);fit();
let last=performance.now(),nTick=0;const look=new T.Vector3();
const frameFn=now=>{requestAnimationFrame(frameFn);const dt=Math.min(.05,(now-last)/1000),t=now/1000,real=Math.min(.25,(now-last)/1000);last=now;
  lePad(dt);if(perdeu||parado()&&!sujo)return;sujo=false;relogio+=real;
  const px=P.x,pz=P.z;P.yaw+=((keys.q||0)-(keys.e||0))*1.9*sens*dt;
  let mx=(keys.r||0)-(keys.l||0)+jx+gx,mz=(keys.d||0)-(keys.u||0)+jy+gy;const n=Math.hypot(mx,mz),go=n>.12;
  spd+=((go?(keys.s||grun||jrun?3.3:1.55)*Math.min(1,n):0)-spd)*Math.min(1,dt*9);
  if(go){mx/=n;mz/=n;const c=Math.cos(P.yaw),s=Math.sin(P.yaw),dx=mx*c+mz*s,dz=-mx*s+mz*c,want=Math.atan2(-dx,-dz);let d=want-P.r;d=Math.atan2(Math.sin(d),Math.cos(d));P.r+=d*Math.min(1,dt*9);
    const nx=P.x+dx*spd*dt,nz=P.z+dz*spd*dt;if(nz<=-36&&!est.aberta)avisa(`A Estática empurra Nico de volta. ${est.itens.length==2?'Falta 1 válvula':`Faltam ${3-est.itens.length} válvulas`}.`,4);if(free(nx,P.z))P.x=nx;if(free(P.x,nz))P.z=nz}
  const fez=Math.hypot(P.x-px,P.z-pz);ph+=fez*4.3;if(dt)passo+=(fez/dt-passo)*Math.min(1,dt*12);pose(N,t);pose(N2,t);animaNico(t);
  if(go&&andou<7&&(andou+=real)>=7)$('k').hidden=true;
  // progresso: final, botão de ação e posição salva
  const e2=Estado.concluir(est,P.z);if(e2!==est){est=e2;aviso='';salva();finalEm=relogio+2.6;$('clarao').classList.remove('vai');void $('clarao').offsetWidth;$('clarao').classList.add('vai')}
  if(est.fim)paz=calm?1:Math.min(1,paz+real/2.2);
  if(relogio-salvoEm>3&&Math.hypot(P.x-est.x,P.z-est.z)>.3)salva();
  const alvo=Estado.perto(est,P.x,P.z);$('acao').hidden=!alvo;if(alvo)texto('acaot','Pegar '+alvo.nome.toLowerCase());
  for(const v of valvulas)if(v.g.visible){v.h.material.opacity=v.p===alvo?.85:.55;if(!calm){v.g.rotation.y=t*.6;v.g.position.y=1.05+Math.sin(t*1.4+v.p.z)*.03}}
  texto('obj',Estado.objetivo(est,P.z));
  const near=Math.max(0,Math.min(1,1-(P.z-Z1-1.6)/15))*(1-paz);
  // câmera sobre o ombro: um raio da cabeça até o ponto ideal encurta distância e ombro juntos
  const D=2.75,cp=Math.cos(P.pit),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),tx=sy*D*cp,ty=Math.min(H-.3-1.42,Math.sin(P.pit)*D),tz=cy*D*cp,vai=[.42*cy+tx,ty,-.42*sy+tz];
  const k1=livreAte([P.x,1.42,P.z],vai);camK=k1<camK?k1:Math.min(k1,camK+(k1-camK)*Math.min(1,dt*4));
  cam.position.set(P.x+vai[0]*camK,1.42+ty*camK,P.z+vai[2]*camK);look.set(cam.position.x-tx,cam.position.y-ty-.1,cam.position.z-tz);cam.lookAt(look);
  N.b.visible=Math.hypot(...vai)*camK>.9;   // só o corpo: esconder N.g apagaria também a lanterna
  if(!calm&&near>.5)cam.rotation.z+=Math.sin(t*31)*.003*near;
  // luzes
  let best=lamps[0];for(const l of lamps){let v=l.broken?(calm?.35:(Math.sin(t*3+l.z)+Math.sin(t*17.3+l.z*2)>.7?.9:.1)):1;const dd=Math.abs(l.z-P.z);if(near>.25&&l.z<P.z+4)v*=1-near*.85;l.v+=(v-l.v)*Math.min(1,dt*22);l.p.intensity=l.v*.85;l.mat.emissiveIntensity=.05+l.v*2.2;if(dd<Math.abs(best.z-P.z))best=l}
  over.position.set(0,H-.15,best.z);over.target.position.set(P.x*.6,0,P.z);over.intensity=best.v*1.9;torch.intensity=P.on?3.2-near*1.6:0;N.bulb.material.emissiveIntensity=N2.bulb.material.emissiveIntensity=P.on?3:0;
  glow.emissiveIntensity=1.2+near*3;sl.intensity=(.7+near*.35)*(1-paz*.9);if(tela)tela.material.color.copy(telaCor).multiplyScalar(1-paz*.92);
  if(!calm&&paz<1&&(nTick+=dt)>.09){nTick=0;noise()}
  for(const s of stat){s.m.visible=paz<1;s.m.scale.setScalar(Math.max(.001,1-paz))}
  if(!calm)for(const s of stat){s.m.position.y=s.y+Math.sin(t*.7+s.k)*.13;s.m.rotation.set(t*.13+s.k,t*.2+s.k,0)}
  if(hiss)hiss.gain.value=(.004+near*near*.09)*(1-paz);
  say(relogio<avisoAte&&aviso?aviso:est.fim?'':near>.4?'As luzes da mochila acenderam sozinhas.':P.z<-12&&!est.itens.length?'Tem alguma coisa chiando no fim do corredor.':'');
  fx?fx.render(dt,t,near):R.render(S,cam);if(finalEm&&relogio>finalEm&&!parado()){finalEm=0;abre($('df'))}};
C.addEventListener('webglcontextlost',e=>{e.preventDefault();solta();salva();perdeu=setTimeout(()=>falha('O navegador encerrou a imagem 3D. Seu progresso está salvo.'),6000);say('A imagem 3D caiu. Tentando recuperar…')});
C.addEventListener('webglcontextrestored',()=>{clearTimeout(perdeu);perdeu=0;$('erro').hidden=true;document.body.classList.remove('falhou');if(fx)fx.quality(fx.high);fit()});
// qualidade dos efeitos, lembrada entre visitas
const rotulo=()=>texto('efe','Efeitos: '+(fx.high?'altos':'leves'));
if(fx&&window.POSTPROCESSING){try{const q=localStorage.getItem('ala7:efeitos');if(q&&(q=='altos')!=fx.high)fx.quality(q=='altos')}catch{}
  rotulo();$('efe').onclick=()=>{fx.quality(!fx.high);rotulo();sujo=true;try{localStorage.setItem('ala7:efeitos',fx.high?'altos':'leves')}catch{}}}else $('efe').hidden=true;
const tela=S.children.find(o=>o.isMesh&&o.material.map===nt&&!stat.some(s=>s.m===o)),telaCor=tela?.material.color.clone();
const start=d=>{const{estado,...p}=d||{};est=estado?Estado.criar(estado):Estado.carregar();P.x=est.x;P.z=est.z;Object.assign(P,p);if(!free(P.x,P.z)){P.x=INI.x;P.z=INI.z}
  $('lan').setAttribute('aria-pressed',P.on);$('hud').hidden=false;sincroniza();if(est.fim){paz=1;if(!d)abre($('df'))}else if(est.itens.length&&!d)avisa('Progresso retomado de onde você parou.',5);requestAnimationFrame(frameFn)};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
window.pronto=true;
