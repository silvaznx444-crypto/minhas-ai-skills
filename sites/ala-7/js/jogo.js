let est=Estado.criar(),paz=0,relogio=0,avisoAte=0,aviso='',salvoEm=0,finalEm=0,sujo=true,andou=0,passo=0,camK=1,perdeu=0;
let A=TURMA[0],tempo=0,som=null,passeio=false,camAlt=1.42,camO=.42,olhaCam=0,pend=new Map(),susto=0;
window.claude?.hot?.snapshot?.(()=>Rede.papel=='cli'?{estado:Estado.carregar()}:{...P,lider:TURMA.indexOf(A),estado:{...est,x:P.x,z:P.z}});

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
const regra=()=>Noites.de(est.noite);
const sorteia=e=>typeof Mapa!=='undefined'?Estado.sortear(e,Mapa.PONTOS):e;
const fitaT=tex(128,80,g=>{g.fillStyle='#17191b';g.fillRect(0,0,128,80);g.fillStyle='#e9dfc4';g.fillRect(10,8,108,46);g.fillStyle='#c9502f';g.fillRect(10,8,108,9);g.fillStyle='#17191b';g.fillRect(34,24,60,20);g.fillStyle='#e9dfc4';for(const x of[46,82]){g.beginPath();g.arc(x,34,7,0,7);g.fill()}}),fitaM=M(0xffffff,.5,.05,{map:fitaT,emissive:0xffffff,emissiveMap:fitaT,emissiveIntensity:.28}),fitas=Fitas.LISTA.map(f=>{const m=add(S,box(.2,.125,.03),fitaM,0,1.02,0);m.castShadow=false;return{id:f.id,m}});let fitaL=[];
const poeFitas=()=>{fitaL=Fitas.lugares(typeof Mapa!=='undefined'?Mapa.PONTOS:[],Estado.PISTAS.map(p=>Estado.lugar(est,p)));for(const f of fitas){const l=fitaL.find(x=>x.id==f.id);f.m.visible=!!l&&!est.fitas.includes(f.id);if(l)f.m.position.set(l.x,1.02,l.z)}
  const ul=$('fitas');ul.replaceChildren(...Fitas.LISTA.filter(f=>est.fitas.includes(f.id)).map(f=>{const d=document.createElement('li'),b=document.createElement('b');b.textContent=f.titulo;d.append(b,' '+f.texto);return d}));texto('fitasn',`Fitas encontradas: ${est.fitas.length} de ${Fitas.LISTA.length}`)};
const sincroniza=()=>{poeFitas();valvulas.forEach(v=>{const l=Estado.lugar(est,v.p);v.x=l.x;v.z=l.z;v.g.position.x=l.x;v.g.position.z=l.z;const tem=est.itens.includes(v.p.id);v.g.visible=!tem&&Estado.PISTAS.find(p=>!est.itens.includes(p.id))===v.p;v.pino.classList.toggle('ok',tem)})};
const texto=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const avisa=(t,s=9)=>{aviso=t;avisoAte=relogio+s};
const salva=()=>{if(Rede.papel=='cli')return;est={...est,x:P.x,z:P.z};Estado.salvar(est);salvoEm=relogio};

// ---------- turma: troca, dano, ações ----------
const nome=e=>e.perfil.nome,barulho=(x,z,forca)=>{som={x,z,forca,t:MONSTRO.ia.t||0}};
const botoes=TURMA.map((e,i)=>{const b=document.createElement('button'),n=document.createElement('span'),v=document.createElement('small');n.textContent=`${i+1} ${nome(e)}`;b.append(n,v);b.title=e.perfil.sobre;b.onclick=()=>{troca(i);C.focus()};$('turma').append(b);return{b,v,k:''}});
const mostraTurma=()=>TURMA.forEach((e,i)=>{const c=e.c,q=botoes[i],gente=Rede.papel=='cli'?e!==A&&(!!Rede.dono[i]||!Rede.lider||Rede.lider()===i):!!Rede.dono[i],k=[gente,e===A,c.vida,c.estado=='caido',c.estado=='levado'].join();if(k===q.k)return;q.k=k;q.b.setAttribute('aria-pressed',e===A);q.b.className=c.estado=='caido'?'caiu':c.estado=='levado'?'fora':'';q.b.disabled=c.vida<=0||gente;q.b.classList.toggle('gente',gente);q.v.replaceChildren(...(c.vida>0?Array.from({length:e.perfil.vida},(_,n)=>{const x=document.createElement('i');x.className=n<c.vida?'ok':'';return x}):[c.estado=='caido'?'caiu':'levado']));q.b.setAttribute('aria-label',`${nome(e)}, ${c.vida>0?`${c.vida} de ${e.perfil.vida} de vida`:c.estado}${gente?', outra pessoa':''}`)});
const troca=(i,passo=0,ja=false)=>{let e=TURMA[i];for(let k=0;passo&&k<4&&(e.c.vida<=0||Rede.dono[i]);k++)e=TURMA[i=(i+passo+4)%4];if(!e||e===A||e.c.vida<=0&&!ja||!e.rig)return;if(!ja){if(Rede.papel=='cli')return Rede.pede(i);if(Rede.dono[i])return}const v=A;v.ia={t:0};A=e;A.ia={t:0};if(agachado!==A.c.agachado){agachado=A.c.agachado;$('aga').setAttribute('aria-pressed',agachado)}
  camK=Math.min(camK,.6);espelha(A).catch(()=>{});for(const[,s]of espelhos)s.g.visible=false;avisa(`${nome(A)}: ${A.perfil.sobre}`,5);mostraTurma()};
const caiu=e=>{if(e.c.estado!='caido')return;const vivos=TURMA.filter(q=>q.c.vida>0);if(!vivos.length){derrota=relogio+2.4;return}const n=TURMA.indexOf(e),o=vivos.filter(q=>q!==A&&!Rede.dono[TURMA.indexOf(q)]).sort((a,b)=>IA.dist(a.c,e.c)-IA.dist(b.c,e.c))[0];if(!o&&e===A)return avisa('Você caiu. Espere alguém ajudar.',7);if(o&&Rede.dono[n])Rede.passa(n,TURMA.indexOf(o));if(e===A){troca(TURMA.indexOf(o));avisa(`${nome(e)} caiu. Agora você é ${nome(o)}: chegue perto e ajude.`,7)}else avisa(`${nome(e)} caiu e precisa de ajuda.`,6)};
let derrota=0,falas=Falas.criar(),falaAte=0;
const mostraFala=f=>{if(!f)return;Rede.fala(f);if(relogio<avisoAte&&aviso.length>70)return;const p=$('fala'),e=TURMA.find(e=>e.perfil.id==f.quem);p.hidden=false;p.className=f.falso?'falsa':'';p.firstChild.textContent=nome(e)+(f.falso?'?':'')+':';p.lastChild.textContent=f.texto;falaAte=relogio+2.4+f.texto.length*.055;if(f.falso)tocaL('visto',{x:MONSTRO.c.x,z:MONSTRO.c.z,forca:.25})};
const diz=(tipo,e)=>e&&e.c.vida>0|tipo=='caiu'&&mostraFala(Falas.diz(falas,tipo,e.perfil.id,tempo)),amigo=()=>{const l=TURMA.filter(e=>e!==A&&e.c.vida>0);return l[Math.random()*l.length|0]||A};
const resultado=([r,e])=>{susto=1;toca(r=='defendeu'?'defesa':r=='caiu'?'caiu':'ferido',{x:e.c.x,z:e.c.z,forca:1,id:e.perfil.id});if(r=='caiu')dir.quedas++;if(r!='defendeu')diz(r,e);if(r=='defendeu')avisa(`${nome(e)} segurou o golpe.`,3);else if(r=='caiu'){pend.delete(e);e.caiuEm=relogio;caiu(e)}else{pend.delete(e);if(e===A)avisa('O Chiado acertou você. Corra!',3)}};
// o que dá para usar por perto: sair do armário, socorrer, válvula, armário, estante
const semParede=(c,q)=>!temMapa||Mapa.raio([c.x,1.05,c.z],[q.x-c.x,0,q.z-c.z])>.9;
const alvoDe=()=>{const c=A.c;if(c.estado=='escondido')return{t:'sair',txt:'Sair do esconderijo'};if(!['chao','pouso','defesa'].includes(c.estado))return null;
  const f=TURMA.find(e=>e!==A&&e.c.estado=='caido'&&IA.dist(e.c,c)<1.35&&semParede(c,e.c));if(f)return{t:'socorro',e:f,txt:'Ajudar '+nome(f),x:f.c.x,y:.35,z:f.c.z,d:2.4};
  const v=Estado.perto(est,c.x,c.z);if(v&&semParede(c,v))return{t:'valvula',v,txt:'Pegar '+v.nome.toLowerCase(),x:v.x,y:.95,z:v.z,d:5/A.perfil.interagir};
  const fi=fitaL.find(f=>!est.fitas.includes(f.id)&&Math.hypot(f.x-c.x,f.z-c.z)<1.25&&semParede(c,f));if(fi)return{t:'fita',f:fi,txt:'Ouvir a fita',x:fi.x,y:.95,z:fi.z,d:.7};
  const a=esconde.find(a=>Math.hypot(a.px-c.x,a.pz-c.z)<.95);if(a)return{t:'armario',a,txt:a.txt};
  const po=PORTAS.find(p=>Math.hypot(p.x-c.x,p.z-c.z)<1.35);if(po)return{t:'porta',p:po,txt:po.aberta?'Fechar a porta':'Abrir a porta'};
  const s=estantes.find(s=>!s.caida&&Math.hypot(s.s*1.35-c.x,s.z-c.z)<1.25);if(s)return{t:'estante',s,txt:'Derrubar a estante',x:s.s*1.8,y:1,z:s.z,d:.55};return null};
// portas: versão muda a cada troca para os caminhos serem refeitos; ninguém é prensado no vão
const PORTAS=typeof Mapa!=='undefined'?Mapa.PORTAS:[],porta=(p,abre,e,forca=.6)=>{if(p.aberta===abre)return true;if(!abre&&[...TURMA,MONSTRO].some(q=>!q.some&&q.c.estado!='levado'&&Math.hypot(q.c.x-p.x,q.c.z-p.z)<.75)){if(e===A)avisa('Tem alguém no vão da porta.',2);return false}p.aberta=abre;if(!abre&&(e===A||Rede.fonte))p.fechou=relogio;versao();toca(forca>.9?'porta_quebra':abre?'porta_abre':'porta_fecha',{x:p.x,z:p.z,forca});if(e&&!e.perfil.monstro)barulho(p.x,p.z,e.c.agachado?2:5*e.perfil.ruido);return true};
const esconde=[...armarios.map(a=>({...a,pz:a.z,r:a.s*Math.PI/2,txt:'Esconder no armário',alt:1.56})),...(typeof Mapa!=='undefined'?Mapa.ESCONDE.map(a=>({...a,txt:'Esconder aqui',alt:1.05})):[])];
const comeca=(e,a)=>{const c=e.c;if(!Movimento.entra(c,'interagir',a.d))return;c.agachado=e===A?agachado:false;pend.set(e,a);const dx=a.x-c.x,dz=a.z-c.z,d=Math.hypot(dx,dz)||1,k=a.t=='socorro'?0:Math.max(0,d-.55)/d;c.r=Math.atan2(-dx,-dz);for(const q of[k,k*.6,k*.3])if(q&&livre(c.x+dx*q,c.z+dz*q)){a.vai=[c.x+dx*q,c.z+dz*q];break}};
const termina=(e,a)=>{const c=e.c;if(a.t=='valvula'){est=Estado.coletar(est,a.v.id);sincroniza();avisa(a.v.texto,10);salva();barulho(a.x,a.z,24);acorda();toca('valvula',{x:a.x,z:a.z,forca:1});if(est.aberta)furia();else diz('valvula',e)}
  else if(a.t=='fita'){est={...est,fitas:[...est.fitas,a.f.id]};poeFitas();avisa(`${a.f.titulo}: ${a.f.texto}`,11);toca('interface',{x:a.x,z:a.z,forca:.7});barulho(a.x,a.z,4);salva()}
  else if(a.t=='socorro'){if(a.e.c.estado=='caido'){Movimento.levanta(a.e.c);toca('levantou',{x:a.x,z:a.z,forca:.6,id:a.e.perfil.id});avisa(`${nome(a.e)} está de pé.`,3);diz('socorrido',a.e)}}
  else if(a.t=='estante'&&!a.s.caida){a.s.caida=true;versao();toca('estante_queda',{x:a.s.s,z:a.s.z,forca:1});c.vx=-a.s.s*0;c.vz=(c.z>a.s.z?1:-1)*2;const m=MONSTRO.c;barulho(0,a.s.z,18);const lado=c.z>=a.s.z?1:-1;for(const q of[...TURMA,MONSTRO])if(Math.abs(q.c.z-a.s.z)<.85){if(q===MONSTRO){Movimento.entra(m,'atordoado',4,true);MONSTRO.ia.preso=null;avisa('A estante acertou o Chiado!',3);m.z=a.s.z-lado*1}else q.c.z=a.s.z+(q===e?lado:Math.sign(q.c.z-a.s.z)||lado)*.95}Rede.forca()}};
const agir=()=>{if(parado())return;const a=alvoDe(),c=A.c;if(!a)return;if(a.t=='sair'){c.estado='chao';c.te=0;c.x=A.arm.px;c.z=A.arm.pz;toca('armario_abre',{x:c.x,z:c.z,forca:.5});return}
  if(a.t=='armario'){c.x=a.a.px;c.z=a.a.pz;c.vx=c.vz=c.vel=0;c.r=a.a.r;Movimento.entra(c,'escondido',0,true);A.arm=a.a;P.yaw=a.a.r;P.pit=0;toca('armario_fecha',{x:c.x,z:c.z,forca:.5});return}
  if(a.t=='porta'&&Rede.papel=='cli')return Rede.ato('porta',PORTAS.indexOf(a.p),a.p.aberta?0:1);if(a.t=='porta')return porta(a.p,!a.p.aberta,A);comeca(A,a);if(document.activeElement==$('acao'))C.focus()};
// ---------- habilidades e fuga final ----------
let clarao=0,isca=null;const iscaG=new T.Group();add(iscaG,box(.24,.09,.17),dark,0,.05,0);add(iscaG,cyl(.035,.035,.012,14),brass,-.05,.1,0);add(iscaG,cyl(.035,.035,.012,14),brass,.05,.1,0);const iscaL=add(iscaG,box(.02,.02,.02),M(0x400,.4,0,{emissive:0xff3010,emissiveIntensity:3}),.1,.1,.06);iscaG.visible=false;S.add(iscaG);
const poder=()=>{if(parado()||derrota||est.fim)return;if(A.perfil.id!='caio'&&(MONSTRO.some||MONSTRO.ia.modo=='dorme'||!MONSTRO.ia.modo))return avisa('O Chiado ainda não apareceu. Guarde para quando precisar.',3);const p=Poderes.usa(A,relogio,regra().recarga);if(!p){const f=Poderes.falta(A,relogio);if(f)avisa(`${Poderes.LISTA[A.perfil.id].nome} volta em ${f} s.`,2);return}avisa(p.sobre,4);if(Rede.papel=='cli'){Rede.ato('poder');if(p.id=='caio')efeito(A);else tocaL('interface',{x:A.c.x,z:A.c.z,forca:.6})}else efeito(A)};
const efeito=e=>{const p=e.perfil,c=e.c,m=MONSTRO.c,i=MONSTRO.ia,d=MONSTRO.some?99:IA.dist(c,m);
  if(p.id=='nico'){toca('interface',{x:c.x,z:c.z,forca:1});susto=.4;if(d<16&&i.modo!='dorme'){Movimento.entra(m,'atordoado',1.6,true);i.alvo=null;i.preso=null;i.cego=(i.t||0)+4;i.modo='descansa';i.tm=0}}
  if(p.id=='iris'){isca={x:c.x,z:c.z,ate:relogio+11,prox:0};iscaG.position.set(c.x-Math.sin(c.r)*.4,0,c.z-Math.cos(c.r)*.4);iscaG.rotation.y=c.r;iscaG.visible=true;diz('isca',amigo())}
  if(p.id=='caio'){c.folego=1;c.arfando=false;c.impulsoAte=5;c.semCansar=5}
  if(p.id=='zelia'){clarao=1;toca('porta_bate',{x:c.x,z:c.z,forca:1});if(d<9&&ve(m,c)){Movimento.entra(m,'atordoado',3.4,true);i.alvo=null;i.preso=null;i.modo=i.modo=='dorme'?'dorme':'descansa';i.tm=0;i.cego=(i.t||0)+4.5}}};
const furia=()=>{versao();diz('fuga',amigo());dir.fase='aperta';dir.tf=0;dir.prox=2;avisa('As três válvulas entraram em sintonia. A saída abriu, e o Chiado sabe. CORRAM para o fim do corredor!',9);if(MONSTRO.ia.modo!='dorme')MONSTRO.ia.modo='ronda'};
const acorda=()=>{if(MONSTRO.ia.modo=='dorme'||!MONSTRO.ia.modo){if(passeio)return;MONSTRO.ia.modo='ronda';avisoMonstro=relogio+3.5}};let avisoMonstro=0,dir=Diretor.criar();for(const p of PORTAS)p.inicio=p.aberta;
const recolhe=()=>{TURMA.forEach((e,i)=>{Object.assign(e.c,Movimento.criar(Math.abs(est.x)>2.35?est.x:Math.max(-1.5,Math.min(1.5,est.x+[0,-.9,.8,-.05][i])),est.z,e.perfil));let z=est.z+[0,.9,1.2,1.9][i];for(let k=0;k<16&&!livre(e.c.x,z);k++){z+=.25;if(z>2){z=est.z;e.c.x=0}}if(Math.abs(est.x)>2.35){z=est.z;e.c.x=est.x;for(let k=1;i&&k<40;k++){const X=est.x+Math.cos(k*2.4+i)*k*.07,Z=est.z+Math.sin(k*2.4+i)*k*.07;if(k>4+i*3&&livre(X,Z)&&Mapa.sala(X,Z)==Mapa.sala(est.x,est.z)){e.c.x=X;z=Z;break}}}e.c.z=livre(e.c.x,z)?z:INI.z;e.ia={t:0};e.an={}});MONSTRO.c=Movimento.criar(0,est.z<-20?-1:-34.5,CHIADO);MONSTRO.ia={t:0,modo:'dorme'};MONSTRO.some=est.fim||passeio;pend.clear();som=null;derrota=0;tempo=0;restauraEstantes();const vivo=TURMA[0];if(A!==vivo&&vivo.rig)A=vivo;TURMA.forEach(e=>e.recarga=0);isca=null;iscaG.visible=false;clarao=0;const q=dir.quedas;dir=Diretor.criar();dir.quedas=q;falas=Falas.criar();for(const p of PORTAS)p.aberta=p.inicio&&!regra().trancas;versao();P.x=A.c.x;P.z=A.c.z;agachado=false;$('aga').setAttribute('aria-pressed',false);mostraTurma();Rede.forca()};
const rotM=()=>{$('mon').textContent=passeio?'Chiado: desligado (passeio)':'Chiado: ligado'};rotM();$('mon').onclick=()=>{passeio=!passeio;MONSTRO.some=passeio||est.fim;MONSTRO.ia={t:0,modo:'dorme'};if(!passeio&&est.itens.length)acorda();rotM();sujo=true};
$('tent').onclick=()=>{est={...est,x:INI.x,z:INI.z};recolhe();if(est.itens.length)acorda();$('dd').close()};$('dd').addEventListener('cancel',e=>e.preventDefault());$('dd').addEventListener('close',()=>{if(TURMA.every(e=>e.c.vida<=0))$('tent').onclick()});$('dnp').onclick=()=>$('dnv').onclick();

// ---------- pausa e final ----------
const abre=d=>{if(parado())return;solta();salva();d.showModal();volume()};
const pausar=()=>{$('dnp').hidden=!est.fim||Rede.papel=='cli';texto('dnp',`Começar a noite ${est.noite+1}`);abre($('dp'))};const minutos=s=>`${Math.floor(s/60)} min ${Math.floor(s%60)} s`,contaFim=()=>{const v=TURMA.filter(e=>e.c.vida>0).length;texto('conta',`Noite ${est.noite}, ${minutos(est.tempo)}, ${v} de 4 saíram, ${est.fitas.length} de 6 fitas.`);texto('dnv',`Começar a noite ${est.noite+1}`)};
const armado=v=>{const b=$('rec');b.dataset.ok=v?1:'';texto('rec',v?'Apagar o progresso e recomeçar':'Recomeçar do início')};armado(false);
const INI={x:P.x,z:P.z,r:P.r,yaw:P.yaw,pit:P.pit};
const recomeca=()=>{Estado.apagar();est=sorteia(Estado.criar());dir.quedas=0;Object.assign(P,INI,{x:est.x,z:est.z});paz=finalEm=spd=0;aviso='';sincroniza();recolhe();MODAIS.forEach(d=>d.open&&d.close())};
$('acao').onclick=agir;$('pau').onclick=pausar;$('dnv').onclick=()=>{const n=est.noite+1,f=est.fitas;recomeca();est={...est,noite:n,fitas:f};recolhe();sincroniza();salva();avisa(`Noite ${n}: ${regra().nome}. ${regra().aviso}`,8)};$('rec').onclick=()=>$('rec').dataset.ok?recomeca():armado(true);
document.querySelectorAll('[data-fecha]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
MODAIS.forEach(d=>d.addEventListener('close',()=>{armado(false);volume();C.focus()}));
addEventListener('pagehide',salva);document.addEventListener('visibilitychange',()=>{if(document.hidden){solta();salva()}volume()});


// x, z, meia largura, meia profundidade, altura (as duas de 2.3 são as portas entreabertas)
const solids=[[-1.72,-7.2,.55,1.15,1.2],[1.55,-23.6,.72,1.15,1.2],[1.45,-9.6,.5,.5,1.05],[-1.98,-13.55,.4,.8,1.4],[1.98,-31,.4,.45,1.4],
  [-1.72,-5.72,.2,.2,2],[2.08,-16.6,.23,.5,1.85],[-1.98,-20.2,.33,.9,.95],[2.0,-26.3,.3,.42,1.4],[-2.08,-30.2,.13,.13,1.4],[1.95,-18.3,.2,.2,.6]];
const temMapa=typeof Mapa!=='undefined',ENV={livre:null};
// fração livre (0 a 1) do segmento o -> o+d contra paredes, portas fechadas e móveis
const moveis=[];
const corta=(o,d,a,b,w,p,h)=>{let e=0,s=1;for(let i=0;i<3;i++){const mn=i==0?a-w:i==1?0:b-p,mx=i==0?a+w:i==1?h:b+p;if(Math.abs(d[i])<1e-6){if(o[i]<mn||o[i]>mx)return 1;continue}const u=(mn-o[i])/d[i],r=(mx-o[i])/d[i];e=Math.max(e,Math.min(u,r));s=Math.min(s,Math.max(u,r))}return e<s&&e>0?e:1};
const livreAte=(o,d)=>{let k=1;if(temMapa)k=Math.min(1,Mapa.raio(o,d));else{const lim=[[-W/2+.2,W/2-.2],[.25,H-.3],[Z1+.5,Z0-.2]];d.forEach((v,i)=>{if(v)k=Math.min(k,((v>0?lim[i][1]:lim[i][0])-o[i])/v)})}
  if(d[1]<0)k=Math.min(k,(.25-o[1])/d[1]);
  const x0=Math.min(o[0],o[0]+d[0])-1.4,x1=Math.max(o[0],o[0]+d[0])+1.4,z0=Math.min(o[2],o[2]+d[2])-1.8,z1=Math.max(o[2],o[2]+d[2])+1.8;
  for(const q of moveis){const[a,b,w,p,h]=q;if(a<x0||a>x1||b<z0||b>z1)continue;let e=0,s=1;
    for(let i=0;i<3;i++){const mn=i==0?a-w-.1:i==1?-1:b-p-.1,mx=i==0?a+w+.1:i==1?h+.1:b+p+.1;if(Math.abs(d[i])<1e-6){if(o[i]<mn||o[i]>mx)s=-1;continue}const u=(mn-o[i])/d[i],r=(mx-o[i])/d[i];e=Math.max(e,Math.min(u,r));s=Math.min(s,Math.max(u,r))}
    if(e<s)k=Math.min(k,e)}
  for(const e of estantes)if(!e.caida)k=Math.min(k,corta(o,d,e.s*2,e.z,.32,.5,2.05));
  return Math.max(0,k-.02)};
for(const a of armarios)solids.push([a.x,a.z,.3,.42,2.1]);moveis.push(...solids,...(temMapa?Mapa.solidos:[]));
const comAbertas=f=>{const a=PORTAS.map(p=>p.aberta);PORTAS.forEach(p=>p.aberta=true);const r=f();PORTAS.forEach((p,i)=>p.aberta=a[i]);return r};
const piso=(x,z,f,m)=>(temMapa?Mapa.dentro(x,z,f):Math.abs(x)<W/2-.2-f&&z<Z0-.5)&&z>(m?-35.6:est.aberta?Z1+1.6:-36);
const movel=(x,z,f)=>moveis.some(([a,b,w,d])=>Math.abs(x-a)<w+f&&Math.abs(z-b)<d+f)||estantes.some(e=>!e.caida&&Math.abs(x-e.s*2)<.3+f&&Math.abs(z-e.z)<.47+f);
const noCorredor=x=>Math.abs(x)<2.35,base=(x,z,f,m)=>piso(x,z,f,m)&&!movel(x,z,f);
const tomba=e=>e.caida&&!e.some,atras=(x,z)=>noCorredor(x)&&estantes.some(e=>tomba(e)&&Math.abs(z-e.z)<.62);
const livre=(x,z)=>base(x,z,.12)&&!atras(x,z);
// para planejar caminho, porta fechada conta como passagem: quem chega nela abre (ou arromba)
const livreN=(x,z)=>!movel(x,z,.14)&&comAbertas(()=>piso(x,z,.14)),livreM=(x,z)=>!movel(x,z,.2)&&comAbertas(()=>piso(x,z,.2,true)),free=livre;
let nVersao=0;const versao=()=>{nVersao++;livreN.versao=livreM.versao=nVersao};versao();if(temMapa)livreN.lim=livreM.lim=Mapa.limites;
const barra=(x,z,dx,dz,d)=>noCorredor(x)&&estantes.find(e=>tomba(e)&&Math.abs(e.z-z)<d+.62&&(e.z-z)*dz>.02)||null;
const portaEm=(x,z,dx,dz,d)=>PORTAS.find(p=>!p.aberta&&Math.hypot(p.x-x,p.z-z)<d&&(p.x-x)*dx+(p.z-z)*dz>0)||null;
const ve=(a,b)=>livreAte([a.x,1.3,a.z],[b.x-a.x,(b.agachado?.75:1.35)-1.3,b.z-a.z])>.93&&!(b.agachado&&noCorredor(a.x)&&noCorredor(b.x)&&estantes.some(e=>tomba(e)&&(e.z-a.z)*(e.z-b.z)<0));
const LUG=temMapa?Mapa.PONTOS:Array.from({length:9},(_,i)=>({x:i%2?.8:-.8,z:-i*4,sala:'corredor'})),solto=()=>{for(let k=0;k<20;k++){const p=LUG[Math.random()*LUG.length|0],x=p.x+(Math.random()-.5)*1.6,z=p.z+(Math.random()-.5)*1.6;if(livreM(x,z))return{x,z}}return{x:0,z:-18}};
// ronda: na maior parte das vezes escolhe um ponto não muito longe, para varrer o prédio em vez de atravessá-lo
const ponto=c=>{let m=null;for(let i=0;i<3;i++){const p=solto(),d=IA.dist(p,c);if(d>3&&(!m||d<m.d))m={...p,d}}return m||solto()},longe=()=>{let m=null;for(let i=0;i<14;i++){const p=solto(),d=IA.dist(p,A.c);if(!m||d>m.d)m={...p,d}}return m};
const fuga=(c,m)=>{let b=null,n=-1e9;const u=Math.hypot(m.x-c.x,m.z-c.z)||1;for(const p of LUG){const d=IA.dist(p,c),v=((p.x-c.x)*(m.x-c.x)+(p.z-c.z)*(m.z-c.z))/(d||1)/u,q=IA.dist(p,m)-d*.35-v*6;if(d>2.5&&q>n){n=q;b=p}}return b?{x:b.x,z:b.z}:null};
const junto=(l,x,z)=>{for(const k of[1,.6,.3]){const X=l.x+(x-l.x)*k,Z=l.z+(z-l.z)*k;if(livreN(X,Z)&&ve(l,{x:X,z:Z}))return{x:X,z:Z}}return{x:l.x,z:l.z}};
const mundo={livre,barreira:(x,z,dx,dz)=>{const e=estantes.find(e=>tomba(e)&&Math.abs(e.z-z)<1.25&&(e.z-z)*dz>.15);if(!e)return null;const Z=e.z+Math.sign(dz)*.85;for(const X of[x,x*.5,0,-x*.5])if(livre(X,Z))return{x:X,z:Z,h:.98};return null}},mundoM={livre:(x,z)=>base(x,z,.2,true)&&!atras(x,z),barreira:()=>null},mundoIA={livre:livreN,livreM,ve,barra:(x,z,dx,dz,d)=>barra(x,z,dx,dz,d)||(temMapa?portaEm(x,z,dx,dz,.95):null),sorte:Math.random,ponto,longe,vista:1,passo:1},mundoP={...mundoIA,barra,fuga,junto};
let fx=null;try{fx=FX}catch{}
const fit=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);fx?.size(w,h);cam.aspect=w/h;cam.fov=w<h?64:52;cam.updateProjectionMatrix();sujo=true};addEventListener('resize',fit);fit();
let distC=2.75,last=performance.now(),nTick=0;const look=new T.Vector3();
let eventos_=null,largou=false;
const frameFn=now=>{requestAnimationFrame(frameFn);const dt=Math.min(.05,(now-last)/1000),t=now/1000,real=Math.min(.25,(now-last)/1000);last=now;
  lePad(dt);if(perdeu||parado()&&!sujo&&!Rede.papel)return;sujo=false;relogio+=real;Rede.antes(dt);const cli=Rede.papel=='cli';
  tempo+=dt;P.yaw+=((keys.q||0)-(keys.e||0))*1.9*sens*dt;const c=A.c;
  let mx=(keys.r||0)-(keys.l||0)+jx+gx,mz=(keys.d||0)-(keys.u||0)+jy+gy;const n=Math.hypot(mx,mz),go=n>.12,cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);if(!go)mx=mz=0;
  const q={dx:mx*cs+mz*sn,dz:-mx*sn+mz*cs,correr:!!(keys.s||grun||jrun),agachar:agachado,pular:pula,atacar:bate,defender:!!defende,mirar:!!mirar,encara:P.yaw};if((q.correr&&go||pula)&&agachado&&c.estado=='chao')agacha();pula=bate=false;if(derrota||parado())q.dx=q.dz=0;
  // física de todos, em passos curtos
  if(!eventos_)eventos_=(e,ev)=>{for(const x of ev){if(x=='golpe'){if(e===MONSTRO){if(MONSTRO.some)continue;if(MONSTRO.ia.preso){const o=MONSTRO.ia.preso;toca('porta_bate',{x:o.eixo?o.x:0,z:o.z,forca:1});continue}toca('golpe',{x:MONSTRO.c.x,z:MONSTRO.c.z,forca:1});IA.golpeia(MONSTRO,TURMA).forEach(resultado)}else{barulho(e.c.x,e.c.z,8);toca('golpe',{x:e.c.x,z:e.c.z,forca:.6});const m=MONSTRO.c,d=IA.dist(e.c,m);if(!MONSTRO.some&&d<1.8&&(-Math.sin(e.c.r)*(m.x-e.c.x)-Math.cos(e.c.r)*(m.z-e.c.z))/d>.3&&m.estado!='atordoado'&&relogio>(MONSTRO.imune||0)){Movimento.entra(m,'atordoado',e.perfil.atordoa,true);MONSTRO.imune=relogio+e.perfil.atordoa+4;toca('impacto',{x:m.x,z:m.z,forca:1});MONSTRO.ia.preso=null;acorda();if(e===A)avisa('O Chiado cambaleou. Fuja!',2.5)}}}
    if(x=='salto')toca('pulo',{x:e.c.x,z:e.c.z,forca:.5,id:e.perfil.id});if(x=='pouso')toca('pouso',{x:e.c.x,z:e.c.z,forca:.4+e.c.impacto*.6,id:e.perfil.id});if(x=='pouso'&&!e.perfil.monstro)barulho(e.c.x,e.c.z,6*e.perfil.ruido);if(x=='fim:interagir'){const a=pend.get(e);pend.delete(e);if(a)termina(e,a)}}};const eventos=eventos_;
  for(const[e,a]of pend)if(a.vai&&e.c.estado=='interagir'){const f=1-Math.exp(-7*dt);e.c.x+=(a.vai[0]-e.c.x)*f;e.c.z+=(a.vai[1]-e.c.z)*f}
  // mover, defender ou pular larga o que se está fazendo
  if(c.estado!='interagir')largou=false;else{if(!go)largou=true;if(c.te>.25&&(go&&largou||q.defender||q.pular)){pend.delete(A);Movimento.sai(c)}}
  if(c.estado!='escondido'&&Rede.meu())(cli?Rede.eventos:ev=>eventos(A,ev))(Movimento.passo(c,q,mundo,dt));if(!cli){
  for(const e of TURMA){if(e===A||Rede.dono[TURMA.indexOf(e)])continue;if(!e.rig)continue;const o=e.c.estado=='escondido'?(e.c.estado='chao',{}):IA.parceiro(e,A,TURMA,MONSTRO,mundoP,ordem,dt);if(o.dx||o.dz){const p=portaEm(e.c.x,e.c.z,o.dx,o.dz,1.1);if(p&&!(MONSTRO.ia.modo=='caca'&&relogio-(p.fechou??-99)<6))porta(p,true,e,.4)}if(o.socorre&&e.c.estado=='chao')comeca(e,{t:'socorro',e:o.socorre,x:o.socorre.c.x,y:.35,z:o.socorre.c.z,d:2.8});eventos(e,Movimento.passo(e.c,o,mundo,dt))}
  // diretor de tensão, isca e luzes estouradas
  {const l=TURMA.filter(e=>e.c.vida>0&&IA.dist(e.c,c)<12).map(e=>e.perfil.id),m=MONSTRO.ia.modo;if(!est.fim&&!derrota)mostraFala(Falas.quadro(falas,tempo,{vivos:l,calmo:m!='caca'&&relogio>avisoAte,distM:MONSTRO.some?99:IA.dist(c,MONSTRO.c),ritmo:regra().imita,ronda:!MONSTRO.some&&(m=='ronda'||m=='investiga')}));}}if(relogio>falaAte&&!$('fala').hidden)$('fala').hidden=true;if(!cli){
  if(!parado()||Rede.papel)est.tempo+=est.fim?0:real;const aj=Diretor.ajuste(dir),duro=1+Math.min(.3,(est.noite-1)*.06)+(est.aberta?.08:0),im=MONSTRO.ia;mundoIA.vista=aj.vista*duro*regra().vista;mundoIA.passo=aj.passo*duro;
  Diretor.quadro(dir,{x:c.x,z:c.z,distM:MONSTRO.some?99:IA.dist(c,MONSTRO.c),cacando:im.modo=='caca',itens:est.itens.length,ferido:c.vida<A.perfil.vida,ativo:!MONSTRO.some&&im.modo&&im.modo!='dorme'},dt);
  mundoIA.lider=A;if(dir.dica&&IA.dica(MONSTRO,dir.dica,mundoIA)&&dir.dica.longe)dir.mandou=true;
  if(isca){if(relogio>isca.ate){isca=null;iscaG.visible=false}else if(relogio>isca.prox){isca.prox=relogio+1.2;barulho(isca.x,isca.z,24);toca('interface',{x:isca.x,z:isca.z,forca:.8})}}}if(isca)iscaL.visible=Math.sin(t*9)>0;
  if(c.semCansar>0){c.semCansar-=dt;c.folego=1}clarao=Math.max(0,clarao-dt/9);
  if(!cli){if(!MONSTRO.some&&MONSTRO.rig){const r_=IA.monstro(MONSTRO,TURMA,mundoIA,som,dt);for(const[k,x]of r_.ev){if(k=='quebrou'){if(x.eixo){porta(x,true,MONSTRO,1);if(IA.dist(x,c)<9)susto=Math.max(susto,.7)}else{x.some=true;x.k=1;versao();toca('estante_quebra',{x:0,z:x.z,forca:1});avisa('O Chiado atravessou a barreira.',3)}}if(k=='viu'&&relogio>(MONSTRO.gritou||0)){MONSTRO.gritou=relogio+9;toca('visto',{x:MONSTRO.c.x,z:MONSTRO.c.z,forca:x===A?1:.6});if(x===A)susto=Math.max(susto,.5);diz('visto',x);if($('fala').hidden||x!==A)avisa(x===A?'O Chiado viu você!':`O Chiado está atrás de ${nome(x)}.`,3)}if(k=='arrancou'){x.c.estado='chao';resultado([Movimento.ferir(x.c,-Math.sin(MONSTRO.c.r),-Math.cos(MONSTRO.c.r)),x]);MONSTRO.ia.modo='descansa';MONSTRO.ia.tm=0}}eventos(MONSTRO,Movimento.passo(MONSTRO.c,r_.q,mundoM,dt))}
  IA.separa([...TURMA,MONSTRO],livre)}estanteQueda(dt);if(!cli){
  if(tempo>15&&!est.itens.length)acorda();if(avisoMonstro&&relogio>avisoMonstro){avisoMonstro=0;avisa('Algo se soltou da Estática. Ele imita vozes: é o Chiado.',6)}
  for(const e of TURMA){if(e.c.estado=='caido'&&relogio-e.caiuEm>30&&TURMA.some(x=>x.c.vida>0)){Movimento.entra(e.c,'levado',0,true);avisa(`A Estática levou ${nome(e)}.`,6)}
    if(e.c.vel>.6&&relogio>(e.ps||0)){e.ps=relogio+.45;const f=(e.c.agachado?0:e.c.vel>2.3?9:3.4)*e.perfil.ruido*(e===A||Rede.dono[TURMA.indexOf(e)]?1:.55)*regra().passos;if(f&&(!som||(MONSTRO.ia.t||0)-som.t>.4||f>som.forca))barulho(e.c.x,e.c.z,f)}}}
  if(!est.fim&&c.z<-35.95&&!est.aberta)avisa(`A Estática empurra você de volta. ${est.itens.length==2?'Falta 1 válvula':`Faltam ${3-est.itens.length} válvulas`}.`,4);
  if(derrota&&relogio>derrota&&!parado()){derrota=0;abre($('dd'))}
  P.x=c.x;P.z=c.z;P.r=c.r;N.g.position.set(c.x,c.y,c.z);N.g.rotation.y=c.r;torch.position.y=1.02-(c.agachado?.3:0);
  const dM=MONSTRO.some?99:IA.dist(c,MONSTRO.c),acesa=P.on&&c.vida>0&&c.estado!='escondido';MONSTRO.g.visible=!MONSTRO.some;
  for(const e of[...TURMA,MONSTRO]){if(e===MONSTRO&&MONSTRO.some){const s=espelhos.get(e);if(s)s.g.visible=false;continue}
    e.luz=e.perfil.monstro?false:e===A?acesa:e.c.vida>0&&!e.c.agachado&&(!Rede.dono[TURMA.indexOf(e)]||e.luzOn!==false);const a=pend.get(e);if(a){const dx=a.x-e.c.x,dz=a.z-e.c.z,s=Math.sin(e.c.r),k=Math.cos(e.c.r);e.mao=v3(-k*dx+s*dz,a.y,-s*dx-k*dz)}else e.mao=null;
    const m=MONSTRO.c;e.olha=e===MONSTRO?(e.ia.alvo&&e.ia.modo=='caca'?{x:e.ia.alvo.c.x,z:e.ia.alvo.c.z}:null):!MONSTRO.some&&MONSTRO.ia.modo!='dorme'&&IA.dist(e.c,m)<9?{x:m.x,z:m.z,y:1.9}:a?{x:a.x,z:a.z,y:a.y}:e===A?{x:c.x-Math.sin(P.yaw)*5,z:c.z-Math.cos(P.yaw)*5,y:1.6-P.pit*5}:null;
    desenha(e,e===A,t,dt,e===A||e===MONSTRO||IA.dist(e.c,c)<3.5);
    for(const l of'LR'){const F=e.an['f'+l];if(F&&F.on&&!F.som&&e.c.vel>.3)tocaL(e===MONSTRO?(l=='L'&&e.c.vel<1.6?'arrasto_monstro':'passo_monstro'):e.c.agachado?'passo_agacha':e.c.vel>2.2?'passo_corre':'passo',{x:e.c.x,z:e.c.z,id:e.perfil.id,forca:e===A||e===MONSTRO?1:.55});if(F)F.som=F.on}}
  if(temMapa&&typeof Salas!=='undefined')Salas.quadro(dt,cam.position.x,cam.position.z);
  if(temSom&&Som.ligado)Som.quadro(dt,{ouvinte:{x:cam.position.x,z:cam.position.z,yaw:P.yaw},tensao:Math.max(dir.pressao,MONSTRO.ia.modo=='caca'?.75:0),distM:MONSTRO.ia.modo=='dorme'?99:dM,monstro:MONSTRO.some?null:{x:MONSTRO.c.x,z:MONSTRO.c.z,vel:MONSTRO.c.vel||0,modo:MONSTRO.ia.modo||'dorme'},folego:c.folego,arfando:c.arfando,perto:Math.max(0,Math.min(1,1-(P.z-Z1-1.6)/15)),escondido:c.estado=='escondido',paz});
  {const f=Poderes.falta(A,relogio),n=Poderes.LISTA[A.perfil.id].nome;texto('pod',f?`${n} ${f} s`:n);$('pod').disabled=f>0}
  if(!calm)for(const f of fitas)if(f.m.visible){f.m.rotation.y=t*.9+f.m.position.x;f.m.position.y=1.02+Math.sin(t*1.7+f.m.position.z)*.025}
  mostraTurma();$('fol').hidden=c.folego>.985;$('fol').firstChild.style.transform=`scaleX(${c.folego.toFixed(3)})`;$('fol').className=c.arfando?'arf':'';
  if(go&&andou<7&&(andou+=real)>=7)$('k').hidden=true;
  // progresso: final, botão de ação e posição salva
  const e2=cli?est:Estado.concluir(est,Rede.zFim(P.z));if(e2!==est){est=e2;aviso='';salva();finalEm=relogio+2.6;contaFim();$('clarao').classList.remove('vai');void $('clarao').offsetWidth;$('clarao').classList.add('vai')}
  if(est.fim&&!MONSTRO.some){MONSTRO.some=true}if(est.fim)paz=calm?1:Math.min(1,paz+real/2.2);
  if(relogio-salvoEm>3&&Math.hypot(P.x-est.x,P.z-est.z)>.3)salva();
  const uso=alvoDe(),alvo=uso?.v;$('acao').hidden=!uso;if(uso)texto('acaot',uso.txt);
  for(const v of valvulas)if(v.g.visible){v.h.material.opacity=v.p.id===alvo?.id?.85:.55;if(!calm){v.g.rotation.y=t*.6;v.g.position.y=1.05+Math.sin(t*1.4+v.p.z)*.03}}
  const rad=!MONSTRO.some&&MONSTRO.ia.modo!='dorme'&&TURMA[0].c.vida>0&&IA.dist(TURMA[0].c,c)<8;texto('obj',Estado.objetivo(est,P.z)+(rad?` Rádio do Nico: Chiado a ${Math.round(IA.dist(TURMA[0].c,MONSTRO.c))} m.`:''));
  const near=Math.max(Math.max(0,Math.min(1,1-(P.z-Z1-1.6)/15)),MONSTRO.ia.modo=='dorme'?0:Math.max(0,1-dM/9)*.95)*(1-paz);susto=Math.max(0,susto-dt*1.6);
  // câmera sobre o ombro: um raio da cabeça até o ponto ideal encurta distância e ombro juntos
  camAlt+=((c.agachado?.98:c.vida<=0?.7:1.42)+c.y*.6-camAlt)*Math.min(1,dt*7);const aim=mirar||defende;camO+=((aim?.62:c.agachado?.5:.42)-camO)*Math.min(1,dt*6);distC+=((aim?1.9:c.agachado?2.25:MONSTRO.ia.modo=='caca'&&dM<8?3.15:2.75)-distC)*Math.min(1,dt*3.5);
  const D=distC,cp=Math.cos(P.pit),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),tx=sy*D*cp,ty=Math.min(H-.3-camAlt,Math.sin(P.pit)*D),tz=cy*D*cp,vai=[camO*cy+tx,ty,-camO*sy+tz];
  const k1=livreAte([P.x,camAlt,P.z],vai);camK=k1<camK?k1:Math.min(k1,camK+(k1-camK)*Math.min(1,dt*4));
  cam.position.set(P.x+vai[0]*camK,camAlt+ty*camK,P.z+vai[2]*camK);look.set(cam.position.x-tx,cam.position.y-ty-.1,cam.position.z-tz);cam.lookAt(look);
  if(A.rig&&c.estado!='escondido')A.g.visible=Math.hypot(...vai)*camK>.55;
  if(c.estado=='escondido'){const a=A.arm;cam.position.set(a.px+(a.x-a.px)*.2,a.alt,a.pz+(a.z-a.pz)*.2);P.yaw=a.r+Math.max(-1.1,Math.min(1.1,Movimento.ang(P.yaw-a.r)));cam.lookAt(cam.position.x-Math.sin(P.yaw),a.alt-P.pit,cam.position.z-Math.cos(P.yaw))}
  // parceiro colado na câmera some, para não tapar a visão
  for(const e of TURMA)if(e!==A&&Math.hypot(e.c.x-cam.position.x,e.c.z-cam.position.z)<1.05)e.g.visible=false;
  const fv=(innerWidth<innerHeight?64:52)+(calm?0:c.correndo*(c.vel>2?7:0))-(aim?6:0);if(Math.abs(cam.fov-fv)>.05){cam.fov+=(fv-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}
  if(!calm&&susto>0){cam.rotation.z+=Math.sin(t*47)*.022*susto;cam.rotation.x+=Math.sin(t*39)*.014*susto}
  document.body.classList.toggle('fresta',c.estado=='escondido');
  if(!calm&&near>.5)cam.rotation.z+=Math.sin(t*31)*.003*near;
  // luzes
  let best=lamps[0];for(const l of lamps){let v=l.broken?(calm?.35:(Math.sin(t*3+l.z)+Math.sin(t*17.3+l.z*2)>.7?.9:.1)):1;const dd=Math.abs(l.z-P.z);if(near>.25&&l.z<P.z+4)v*=1-near*.85;if(clarao>0)v=Math.max(v,clarao>.93?2.6:1.25*Math.min(1,clarao*4));else if(est.aberta&&!est.fim)v*=calm?.7:.45+.55*Math.max(0,Math.sin(t*5+l.z*.4));if(clarao<=0&&!est.fim)v*=regra().luz;l.v+=(v-l.v)*Math.min(1,dt*22);l.p.intensity=l.v*.85;l.mat.emissiveIntensity=.05+l.v*2.2;if(dd<Math.abs(best.z-P.z))best=l}
  const ls=temMapa&&typeof Salas!=='undefined'&&Salas.LUZES.find(l=>l.id==Mapa.sala(P.x,P.z));if(ls){over.position.set(ls.x,H-.15,ls.z);over.target.position.set(P.x,0,P.z);over.intensity=ls.v*1.9}else{over.position.set(0,H-.15,best.z);over.target.position.set(P.x*.6,0,P.z);over.intensity=best.v*1.9}torch.intensity=acesa?3.2-near*1.4:0;
  glow.emissiveIntensity=1.2+near*3;sl.intensity=(.7+near*.35)*(1-paz*.9);if(tela)tela.material.color.copy(telaCor).multiplyScalar(1-paz*.92);
  if(!calm&&paz<1&&(nTick+=dt)>.09){nTick=0;noise()}
  for(const s of stat){s.m.visible=paz<1;s.m.scale.setScalar(Math.max(.001,1-paz))}
  if(!calm)for(const s of stat){s.m.position.y=s.y+Math.sin(t*.7+s.k)*.13;s.m.rotation.set(t*.13+s.k,t*.2+s.k,0)}
  say(fx?.estado=='preta'?'A placa de vídeo não está mostrando a imagem. Atualize o navegador ou ligue a aceleração de hardware nas configurações dele.':relogio<avisoAte&&aviso?aviso:est.fim?'':P.z<-12&&!est.itens.length?'Tem alguma coisa chiando no fim do corredor.':'');
  fx?fx.render(dt,t,near):R.render(S,cam);if(finalEm&&relogio>finalEm&&!parado()){finalEm=0;abre($('df'))}Rede.depois()};
C.addEventListener('webglcontextlost',e=>{e.preventDefault();solta();salva();perdeu=setTimeout(()=>falha('O navegador encerrou a imagem 3D. Seu progresso está salvo.'),6000);say('A imagem 3D caiu. Tentando recuperar…')});
C.addEventListener('webglcontextrestored',()=>{clearTimeout(perdeu);perdeu=0;$('erro').hidden=true;document.body.classList.remove('falhou');if(fx)fx.quality(fx.high);fit()});
// qualidade dos efeitos, lembrada entre visitas
const rotulo=()=>texto('efe','Efeitos: '+(fx.high?'altos':'leves'));
if(fx&&window.POSTPROCESSING){try{const q=localStorage.getItem('ala7:efeitos');if(q&&(q=='altos')!=fx.high)fx.quality(q=='altos')}catch{}
  rotulo();$('efe').onclick=()=>{fx.quality(!fx.high);rotulo();sujo=true;try{localStorage.setItem('ala7:efeitos',fx.high?'altos':'leves')}catch{}}}else $('efe').hidden=true;
const tela=S.children.find(o=>o.isMesh&&o.material.map===nt&&!stat.some(s=>s.m===o)),telaCor=tela?.material.color.clone();
let abriu=false;const start=d=>{if(abriu)return;abriu=true;const{estado,lider,...p}=d||{};est=estado?Estado.criar(estado):Estado.carregar();if(!est.itens.length&&!Object.keys(est.lugares).length)est=sorteia(est);if(!livre(est.x,est.z)){est.x=INI.x;est.z=INI.z}recolhe();for(const k of['yaw','pit','on'])if(p[k]!==undefined)P[k]=p[k];
  $('lan').setAttribute('aria-pressed',P.on);$('hud').hidden=$('turma').hidden=false;sincroniza();if(est.itens.length&&!est.fim)MONSTRO.ia.modo='ronda';
  if(est.fim){paz=1;contaFim();if(!d)abre($('df'))}else if(est.itens.length&&!d)avisa('Progresso retomado de onde você parou.',5);
  // quem você controla chega primeiro; os outros entram conforme carregam
  carrega(TURMA[0]).then(async()=>{espelha(TURMA[0]);if(lider)carrega(TURMA[lider]).then(()=>troca(lider));for(const e of[...TURMA.slice(1),MONSTRO])if(!e.rig&&!(lider&&e===TURMA[lider]))await carrega(e);espelha(MONSTRO);window.todos=true}).catch(e=>{console.error('Modelo não carregou:',e);falha('Um personagem não carregou. Verifique a conexão e tente de novo.')});
  const vai=()=>{last=performance.now();window.desenhando=true;requestAnimationFrame(frameFn)};if(fx?.prepara)fx.prepara(k=>say(`Preparando a imagem… ${Math.round(k*100)}%`)).then(vai,vai);else vai()};
if(window.claude?.hot?.ready){window.claude.hot.ready(start);setTimeout(start,4000)}else start(window.claude?.hot?.data);
window.pronto=true;
