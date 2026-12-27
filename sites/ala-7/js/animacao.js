// ---------- animação procedural por camadas ----------
// Entrada: um Corpo (movimento.js) e um perfil (elenco.js). Saída: rotação de cada osso.
// Camadas: 1) pernas com IK de pé travado no chão  2) tronco  3) braços por estado  4) mãos com IK  5) cabeça, olhos e piscada.
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q4=()=>new T.Quaternion(),EX=v3(1,0,0),EY=v3(0,1,0),EZ=v3(0,0,1);
const qx=a=>q4().setFromAxisAngle(EX,a),qy=a=>q4().setFromAxisAngle(EY,a),qz=a=>q4().setFromAxisAngle(EZ,a),mist=(a,b,k)=>a+(b-a)*k,suave=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const base3=(d,polo)=>{const y=d.clone().normalize(),x=v3().crossVectors(polo,y).normalize(),z=v3().crossVectors(x,y);return new T.Matrix4().makeBasis(x,y,z)};
class Rig{
  constructor(raiz){this.o={};this.D={};this.piscam=[];raiz.updateMatrixWorld(true);const inv=raiz.matrixWorld.clone().invert();
    raiz.traverse(m=>{if(m.isBone){const w=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),q=q4(),p=v3();w.decompose(p,q,v3());this.o[m.name]={m,p,q}}
      const i=m.morphTargetDictionary?.piscar;if(i!==undefined)this.piscam.push([m,i])});
    for(const k in this.o){const o=this.o[k];o.pai=this.o[o.m.parent.name]?o.m.parent.name:null;o.pi=(o.pai?this.o[o.pai].q:q4()).clone().invert();if(!o.pai)o.l=o.m.position.clone();this.D[k]=q4()}
    const d=(a,b)=>this.o[b].p.clone().sub(this.o[a].p);this.d=d;
    this.perna={};this.braco={};for(const s of'LR'){this.perna[s]={a:d('coxa_'+s,'canela_'+s),b:d('canela_'+s,'pe_'+s)};this.braco[s]={a:d('braco_'+s,'antebraco_'+s),b:d('antebraco_'+s,'mao_'+s)}}
    this.altura=this.o.quadril.p.y;this.perna.c=this.perna.L.a.length()+this.perna.L.b.length();this.J={quadril:this.o.quadril.p.clone()}}
  // põe o osso com giro ABSOLUTO D em relação ao repouso, nos eixos do modelo (x esquerda, y cima, z frente)
  poe(k,D){const o=this.o[k];if(!o)return;this.D[k].copy(D);o.m.quaternion.copy(o.pi);if(o.pai)o.m.quaternion.multiply(this.D[o.pai].clone().invert());o.m.quaternion.multiply(D).multiply(o.q)}
  segue(k){const o=this.o[k];if(o)this.poe(k,o.pai?this.D[o.pai]:q4())}
  junta(k){const o=this.o[k];if(!o.pai)return this.J.quadril.clone();return this.junta(o.pai).add(o.p.clone().sub(this.o[o.pai].p).applyQuaternion(this.D[o.pai]))}
  quadril(dx,y,dz,D){const p=this.o.quadril.p;this.J.quadril.set(p.x+dx,y,p.z+dz);this.o.quadril.m.position.copy(this.o.quadril.l).add(v3(dx,y-p.y,dz).applyQuaternion(this.raizInv||(this.raizInv=this.eixoLocal())));this.poe('quadril',D)}
  eixoLocal(){let q=q4(),m=this.o.quadril.m.parent;const c=[];while(m&&!m.userData.raizRig){c.unshift(m.quaternion);m=m.parent}c.forEach(x=>q.multiply(x));return q.invert()}
  // IK de dois ossos: leva a ponta até o alvo com o joelho/cotovelo apontando para o polo
  ik(A,B,seg,H,alvo,polo,poloA){const l1=seg.a.length(),l2=seg.b.length(),v=alvo.clone().sub(H);let d=v.length();const mx=(l1+l2)*.998,mn=Math.abs(l1-l2)+.02;if(d>mx||d<mn){d=Math.max(mn,Math.min(mx,d));v.setLength(d)}
    const n=v.clone().normalize(),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=polo.clone().addScaledVector(n,-polo.dot(n)).normalize(),K=n.clone().multiplyScalar(x).addScaledVector(p,h);
    const gira=(rep,atual)=>q4().setFromRotationMatrix(base3(atual,polo).multiply(base3(rep,poloA).transpose()));
    this.poe(A,gira(seg.a,K));this.poe(B,gira(seg.b,v.sub(K)))}
}
const anima=(e,c,t,dt)=>{   // e = {rig, perfil, an, olha, alvoMao, luz}
  const g=e.rig,p=e.perfil,A=e.an,esc=p.escala||1,k=(n,alvo,taxa=9)=>A[n]=A[n]===undefined?alvo:A[n]+(alvo-A[n])*(1-Math.exp(-taxa*dt));
  const st=c.estado,m=!!p.monstro,sr=Math.sin(c.r),cr=Math.cos(c.r);
  const vf=k('vf',(-sr*c.vx-cr*c.vz)/esc,14),vl=k('vl',(-cr*c.vx+sr*c.vz)/esc,14),real=k('real',(c.vel||0)/esc,14),v=Math.min(real,Math.hypot(vf,vl)+.01),dirn=Math.hypot(vf,vl)||1,ux=vl/dirn,uz=vf/dirn;
  const w=k('w',suave(.06,.45,v)),cor=k('cor',suave(1.9,3.1,v)),ag=k('ag',(c.agachado||e.mao&&e.mao.y<.6)&&st!=='caido'?1:0,8),ar=k('ar',st==='ar'&&c.fase==='voo'?1:0,16),tr=k('tr',st==='transpor'?1:0,14),ca=k('ca',st==='caido'||st==='levado'?1:0,st==='caido'?5.5:3.2),at=k('at',st==='atordoado'?1:0,12),hit=k('hit',st==='atingido'?1:0,18),df=k('df',st==='defesa'?1:0,12);
  const pre=st==='ar'&&c.fase==='impulso'?1:0,agacha=k('agacha',pre*.55+(st==='pouso'?.25+c.impacto*.75:0),pre?20:13);
  // 1) base: passada gravada de gente de verdade, com a fase presa à distância percorrida (o ritmo varia um pouco, como em qualquer pessoa)
  const Lp=g.perna.c,O=A.O||(A.O=new Float32Array(Marcha.TAM)),TAU=Math.PI*2,gg=p.ginga||1;
  if(A.ph===undefined||w<.04&&v<.12)A.ph=.5;                      // sai do parado com o pé de trás
  const ciclo=Marcha.pose(p,A,O,t,{v:v/Lp,ux,uz,w,cor,ag},Lp)*Lp*(1+.035*Math.sin(t*.9+gg)*Math.sin(t*.37));
  A.ph=((A.ph||0)+(st==='ar'||st==='transpor'||w<.02?0:v*dt/ciclo))%1;
  const ph=A.ph,osc=Math.sin(ph*TAU),res=Math.sin(t*1.55*(p.respira||1)),fadiga=1+(1-c.folego)*2.2,QM=i=>q4().fromArray(O,i*4),J0=76;
  // 2) quadril e tronco: gravação + camadas de ação por cima
  const extra=(m?p.curva:0)-ag*.06+agacha*.30+df*.12+hit*.34+tr*.45-ar*.05+at*.25*Math.sin(t*9)+(m?0:cor*uz*.11),rola=k('rola',-c.giro*.03*Math.min(1.4,v),6),olhaT=0;
  const mov=qz(rola),golpe=st==='ataque'?c.te/c.dur:-1,arma=golpe<0?0:golpe<.38?-suave(0,.34,golpe):mist(-1,1,suave(.38,.56,golpe))*(1-suave(.72,1,golpe));A.gol=arma;
  const DQ=mov.clone().multiply(qx(extra*.25)).multiply(QM(0)),tw=-arma*.62+(m?Math.sin(t*2.3)*.05:0);
  const dT=mov.clone().multiply(qy(tw*.45)).multiply(qx(extra*.65+res*.006*fadiga)).multiply(QM(1)),dP=mov.clone().multiply(qy(tw)).multiply(qx(extra*(m?1.3:1)+res*.012*fadiga+arma*.18)).multiply(QM(2));
  // pés: alvo da gravação; no apoio a sola fica presa no mundo, e parado o pé só muda de lugar dando um passo
  const ES=esc,pes={},py0=g.altura+O[J0+1]*Lp-ag*mist(.10,.17,w)-agacha*.20-df*.06-at*.06-hit*.06-(m?.04:0),px0=O[J0]*Lp,pz0=O[J0+2]*Lp-ag*.05-agacha*.04;
  ['L','R'].forEach((s,i)=>{const q=i?-1:1,rep=g.o['pe_'+s].p,j=J0+3+i*3,P=v3(O[j]*Lp+q*(ag*.05+df*.03),rep.y+O[j+1]*Lp,O[j+2]*Lp+(i?-.14:.16)*df),D=QM(i?18:15);
    if(ar>.01){P.y=mist(P.y,rep.y+(i?.10:.26)*(c.vy>0?1:.5),ar);P.z=mist(P.z,(i?-.24:.20),ar)}
    if(tr>.01){const f=Math.min(1,c.te/c.dur),sobe=Math.sin(Math.PI*Math.min(1,f*(i?.95:1.15)));P.y=mist(P.y,rep.y+.42*sobe,tr);P.z=mist(P.z,mist(i?-.35:.30,i?.12:.05,f),tr);P.x=mist(P.x,rep.x+(i?-.02:.16)*sobe,tr)}
    // trava: compara a ponta do pé com o lugar onde ela pousou
    const F=A['f'+s]||(A['f'+s]={x:0,z:0,r:0,cx:0,cz:0,cr:0,on:false,passo:0}),bola=v3(0,-rep.y+.02,.13).applyQuaternion(D).add(P),wx=c.x+(-cr*bola.x-sr*bola.z)*ES,wz=c.z+(sr*bola.x-cr*bola.z)*ES;
    const O2=A['f'+(i?'L':'R')],mexe=w>.35,vale=ar<.1&&tr<.1&&ca<.1;let on=vale&&(mexe?O[J0+9+i]>.5:F.passo<=0);
    if(!mexe&&vale&&F.on&&F.passo<=0&&!(O2&&O2.passo>0)){const e=Math.hypot(F.x-wx,F.z-wz),g_=Math.abs(Movimento.ang(F.r-c.r));if(e>.13||g_>.45){F.passo=.34;on=false}}
    if(on&&!F.on){F.x=wx+F.cx;F.z=wz+F.cz;F.r=c.r+F.cr}
    if(on){F.cx=F.x-wx;F.cz=F.z-wz;F.cr=Movimento.ang(F.r-c.r);const e=Math.hypot(F.cx,F.cz),mx=mexe?.20:.32;if(e>mx||Math.abs(F.cr)>1.1){const f=mx/Math.max(e,mx);F.cx*=f;F.cz*=f;F.cr=Math.max(-1.1,Math.min(1.1,F.cr));F.x=wx+F.cx;F.z=wz+F.cz;F.r=c.r+F.cr}}
    else{const f=Math.exp(-(F.passo>0?9:11)*dt);F.cx*=f;F.cz*=f;F.cr*=f}
    P.y+=k('ar_'+s,mexe&&vale&&!on?1:0,14)*(.014+.02*ag);
    F.on=on;if(F.passo>0){F.passo-=dt;P.y+=Math.sin(Math.PI*Math.min(1,Math.max(0,1-F.passo/.34)))*.075}
    P.x+=(-cr*F.cx+sr*F.cz)/ES;P.z+=(-sr*F.cx-cr*F.cz)/ES;const DF=qy(F.cr).multiply(D);
    // perna de trás curta demais para o passo: o calcanhar sobe rolando sobre a ponta do pé
    if(w>.05&&ar<.1&&tr<.1&&ca<.1){const H=g.o['coxa_'+s].p.clone().sub(g.o.quadril.p).applyQuaternion(DQ).add(v3(px0,py0-.012,pz0)),B0=v3(0,-rep.y+.02,.13).applyQuaternion(DF),mx=Lp*.99;let a=0;if(P.z<H.z)for(;a<.75&&P.distanceTo(H)>mx;a+=.05){const R1=qx(.05),v_=B0.clone();P.add(v_);B0.applyQuaternion(R1);P.sub(B0);DF.premultiply(R1)}}
    // a sola nunca entra no piso
    const ponta=v3(0,-rep.y+.02,.13).applyQuaternion(DF).y+P.y,calc=v3(0,-rep.y+.02,-.05).applyQuaternion(DF).y+P.y,fundo=Math.min(ponta,calc);if(ar<.1&&fundo<.016)P.y+=.016-fundo;
    pes[s]={P,D:DF}});
  // se a passada pede mais perna do que existe, o quadril desce, em vez de o joelho estalar
  let baixa_=0;if(ar<.1&&ca<.1)for(const s of'LR'){const H=g.o['coxa_'+s].p.clone().sub(g.o.quadril.p).applyQuaternion(DQ).add(v3(px0,py0,pz0)),P=pes[s].P,h2=(H.x-P.x)**2+(H.z-P.z)**2,mx=Lp*.992,al=Math.sqrt(Math.max(.05,mx*mx-h2));baixa_=Math.max(baixa_,H.y-P.y-al)}
  baixa_=k('baixa',Math.min(.16,baixa_),22);
  g.quadril(px0-g.o.quadril.p.x,py0-baixa_,pz0-g.o.quadril.p.z,DQ);
  g.poe('tronco',dT);g.poe('peito',dP);
  for(const s of'LR'){const q=s==='L'?1:-1;g.poe('ombro_'+s,dP.clone().slerp(mov.clone().multiply(qx(extra)).multiply(QM(s==='L'?5:9)),.6).multiply(qz(q*(res*.012*fadiga+df*.10+(hit+at*.4)*.18))))}
  const queda=ca>.02;for(const s of'LR'){const H=g.junta('coxa_'+s),q=s==='L'?1:-1,{P,D}=pes[s];
    if(queda)P.lerp(v3(H.x+q*.10,H.y-Lp*(s==='L'?.93:.72),H.z+(s==='L'?.02:.12)),ca);
    const polo=v3(0,0,1).applyQuaternion(QM(s==='L'?13:16));polo.y=0;polo.x+=q*ag*.25;if(polo.z<.2)polo.z=.2;polo.normalize();
    g.ik('coxa_'+s,'canela_'+s,g.perna[s],H,P,polo,EZ);g.poe('pe_'+s,D.clone().slerp(qx(.7),ca))}
  // 3) braços: cada estado dá ângulos-alvo; os pesos misturam sem saltos
  const luz=e.luz&&!queda&&st!=='transpor'?1:0,pd={};for(const s of'LR'){const q=s==='L'?1:-1,fz=-q*osc*w*(p.braco||1),d=s==='R';
    let th=fz*mist(.40,.78,cor)*Math.max(.25,Math.abs(uz)),co=mist(.20,1.45,cor)+Math.max(0,fz)*.30+ag*.35,ab=(p.abre||.15)+cor*.05+ag*.08;
    if(m){th+=.35+Math.sin(t*1.3+q)*.06;co=.45+cor*.25;if(cor>.2){th+=cor*.75;ab+=.12}}
    if(d&&luz){th=mist(th*.2-.02,.12,.6)+cor*.1;co=mist(.98,1.15,ag)}
    if(ar>.01){th=mist(th,.35+q*.25,ar*(d&&luz?.3:1));ab=mist(ab,.75,ar*(d&&luz?.3:1));co=mist(co,.7,ar)}
    if(df>.01){th=mist(th,1.15,df);co=mist(co,1.55,df);ab=mist(ab,-.12,df)}
    if(hit>.01){th=mist(th,.75,hit);co=mist(co,1.3,hit)}if(at>.01){th=mist(th,.2,at);co=mist(co,.5,at);ab=mist(ab,.6,at)}
    if(golpe>=0){if(m){th=mist(1.4,2.5,-Math.min(0,arma))-Math.max(0,arma)*.55;co=mist(.35,1.2,-Math.min(0,arma));ab=.25}else if(!d){th=mist(.7,.25,Math.max(0,arma));co=1.2}else{th=mist(1.05,1.35,Math.max(0,arma));co=mist(1.75,.25,suave(-.4,.7,arma));ab=mist(1.0,.05,suave(-1,1,arma))}}
    if(ca>.01){th=mist(th,s==='L'?.9:.15,ca);ab=mist(ab,s==='L'?.9:.5,ca);co=mist(co,.8,ca)}
    pd[s]=[k('th'+s,th,golpe>=0?26:14),k('co'+s,co,golpe>=0?26:14),k('ab'+s,ab,12)]}
  // gestos de quem está parado: cada pessoa tem o seu, de tempos em tempos
  const cg=(t+(p.base||1)*7)%11,ges=k('ges',st==='chao'&&w<.1&&ag<.1&&cg<3.2&&!e.mao?1:0,4.5);
  for(const s of'LR'){const q=s==='L'?1:-1,[th,co,ab]=pd[s],esp=k('esp'+s,m?.55+.45*Math.max(df,hit,at,golpe>=0?1:0,ca):Math.max(ar,df,hit,at,ca,tr,golpe>=0?1:0,s==='R'&&luz?.88:0),13),up=g.braco[s].a,fo=g.braco[s].b,al=(d,x)=>q4().setFromUnitVectors(d.clone().normalize(),x.normalize());
    const R=dP.clone().slerp(q4(),m?.55:.35).multiply(qx(-th)).multiply(qz(q*ab)),UA=R.clone().multiply(al(up,v3(0,-1,0))),F=R.clone().multiply(qz(-q*Math.min(.5,ab*.8+.08))).multiply(qx(-co)),UF=F.clone().multiply(al(fo,v3(0,-1,0)));
    {const eixoT=v3(q,0,0),ba=al(up,eixoT.clone()),bb=al(fo,eixoT.clone()),i0=s==='L'?6:10,mv=mov.clone().multiply(qx(extra*.5));UA.copy(mv.clone().multiply(QM(i0)).multiply(ba).slerp(UA,esp));UF.copy(mv.multiply(QM(i0+1)).multiply(bb).slerp(UF,esp))}
    g.poe('braco_'+s,UA);g.poe('antebraco_'+s,UF);let mao=UF.clone(),cu=m?.25+Math.sin(t*3+q)*.15:.32;
    // 4) mão com IK: tocar objeto, alça, cinto, óculos
    let alvo=null,peso_=0;
    if(e.mao&&(s==='L'||!luz)){alvo=e.mao.clone();alvo.x+=q*.05;peso_=A['mao'+s]=mist(A['mao'+s]||0,1,1-Math.exp(-9*dt));A.alvo=alvo}else A['mao'+s]=Math.max(0,(A['mao'+s]||0)-dt*4);
    if(!alvo&&A['mao'+s]>.02&&A.alvo){alvo=A.alvo;peso_=A['mao'+s]}
    if(!alvo&&s==='L'&&p.gesto){const H=g.junta('cabeca'),Pq=g.junta('peito'),Q=g.J.quadril;
      const lug={oculos:v3(.09,.13,.13).add(H),alca:v3(.03,.02,.17).applyQuaternion(dP).add(Pq),ombros:v3(-.02,.03,-.03).add(H),cinto:v3(.21,.06,.03).add(Q)}[p.gesto],sempre={alca:.0,cinto:.0}[p.gesto]||0;
      const f=Math.max(ges,sempre);if(f>.02){alvo=lug;if(p.gesto==='oculos')alvo.x+=Math.sin(t*6)*.008*ges;peso_=f}}
    if(alvo&&peso_>.02){const H=g.junta('braco_'+s),livre_=g.junta('mao_'+s);const X=livre_.lerp(alvo,suave(0,1,peso_));const a=g.D['braco_'+s].clone(),b=g.D['antebraco_'+s].clone();
      g.ik('braco_'+s,'antebraco_'+s,g.braco[s],H,X,v3(q*.6,-.8,-.55),v3(q*.35,-.3,-1).normalize());g.poe('braco_'+s,a.slerp(g.D['braco_'+s],Math.min(1,peso_*1.6)));g.poe('antebraco_'+s,b.slerp(g.D['antebraco_'+s],Math.min(1,peso_*1.6)));mao=g.D['antebraco_'+s].clone();cu=.5}
    const segura=s==='R'&&!m;if(segura){cu=1.12;if(luz&&golpe<0&&df<.3){const f=Math.min(1,k('lz',1,10));mao=mao.slerp(q4().setFromUnitVectors(v3(...p.luz).normalize(),v3(-ux*.05+(A.cy||0)*.35,-.06-ag*.05+res*.006,1).normalize()),f)}else A.lz=0}
    if(golpe>=0||df>.3)cu=m?.05:1.35;const eixo=v3(...p.dobra[s==='L'?0:1]).normalize(),cc_=k('cu'+s,cu,10);
    g.poe('mao_'+s,mao);g.segue('polegar_'+s);g.poe('dedos_'+s,mao.clone().multiply(q4().setFromAxisAngle(eixo,cc_)));g.poe('pontas_'+s,mao.clone().multiply(q4().setFromAxisAngle(eixo,cc_*2.1)))}
  // 5) cabeça procura o que interessa, com limite de pescoço
  let hy=Math.sin(t*.5*(p.cabeca||1)+gg)*.20*(p.cabeca||1)*(1-w*.6),hp=0;
  if(e.olha){const dx=e.olha.x-c.x,dz=e.olha.z-c.z,f=-sr*dx-cr*dz,l=-cr*dx+sr*dz;hy=Math.max(-1.1,Math.min(1.1,Math.atan2(l,f)));hp=-Math.max(-.4,Math.min(.4,Math.atan2((e.olha.y||1.5)-c.y-(g.altura*1.7*esc),Math.hypot(dx,dz)+.3)))}
  hy=k('cy',hy,5);hp=k('cp',hp,5);let tq=0;if(m){tq=Math.sin(t*1.1)>.72?Math.sin(t*37)*.10:0;hy+=tq}
  g.poe('pescoco',qy(tw*.4+hy*.4).multiply(qz(tq)).multiply(qx(extra*(m?1.1:.5)+hp*.4)).multiply(q4().slerp(QM(3),.6)));g.poe('cabeca',qy(hy*.95).multiply(q4().slerp(QM(4),.35)).multiply(qz((m?.12:0)+tq*1.6+rola*-.4+at*.2*Math.sin(t*7))).multiply(qx((m?.10:.02)+hp+ag*.05+hit*.3+ca*.2)));
  const ol=g.D.cabeca.clone().multiply(qy(Math.sin(t*.7)*Math.sin(t*.23)*.18+hy*.12));g.poe('olho_L',ol);g.poe('olho_R',ol);
  if(!(t<A.pisca+9))A.pisca=t;if(t>(A.prox||0)){A.pisca=t;A.prox=t+2+Math.random()*3.4/(p.respira||1)}
  const pi=st==='caido'?.85:Math.max(0,1-Math.abs(t-A.pisca-.08)/.08);for(const[x,i]of g.piscam)x.morphTargetInfluences[i]=pi;
  // corpo inteiro: queda gira o conjunto até o chão
  e.b.position.y=c.y+ca*.13;e.b.rotation.x=-ca*1.45;e.b.position.z=ca*.35};
