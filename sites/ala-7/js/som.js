// ---------- som: tudo sintetizado aqui (sem arquivos externos, sem DOM nem THREE; em Node só a síntese roda) ----------
// Golpes curtos viram AudioBuffers calculados em fatias; camadas contínuas são laços com ganho e filtro automatizados.
const Som=(()=>{
  const TX=32000,TAU=Math.PI*2,rs=Math.random,ale=(a,b)=>a+(b-a)*rs(),lim=(v,a,b)=>v<a?a:v>b?b:v,sobe=(a,b,x)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)};

  // ---------- oficina de ondas (JS puro) ----------
  // filtro de estado variável: 'g' grave, 'b' banda, 'a' agudo
  const filtro=(tx,f,q=.7,tipo='b')=>{let g,k=1/q,a1,a2,a3,z1=0,z2=0;const r={f:v=>{g=Math.tan(Math.PI*Math.min(v,tx*.46)/tx);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2},
    p:x=>{const v3=x-z2,v1=a1*z1+a2*v3,v2=z2+a2*z1+a3*v3;z1=2*v1-z1;z2=2*v2-z2;return tipo=='b'?v1*k:tipo=='g'?v2:x-k*v1-v2}};r.f(f);return r};
  // sopro de ruído: ataque, queda e filtro que desliza de f a f2
  const sopro=(d,t,dur,amp,f,{f2=f,q=.8,tipo='b',at=.003,cur=5,trem=0}={})=>{const i0=t*TX|0,n=dur*TX|0,F=filtro(TX,f,q,tipo),A=at*TX;for(let i=0;i<n&&i0+i<d.length;i++){const k=i/n;if(!(i&15)&&f2!==f)F.f(f*(f2/f)**k);d[i0+i]+=F.p(rs()*2-1)*amp*(i<A?i/A:1)*Math.exp(-cur*k)*(1-k)*(trem?1-trem*rs():1)}};
  // seno amortecido, com queda de altura (corpo dos impactos)
  const baque=(d,t,f,amp,dec,f2=f,at=.0015)=>{const i0=t*TX|0,n=Math.min(d.length-i0,dec*7*TX|0),A=at*TX,ke=Math.exp(-1/TX/dec),p0=ale(0,.25)*TAU;let e=amp;
    if(f===f2){const c=2*Math.cos(TAU*f/TX);let y1=Math.sin(p0),y0=Math.sin(p0-TAU*f/TX);for(let i=0;i<n;i++){d[i0+i]+=y1*e*(i<A?i/A:1);e*=ke;const y=c*y1-y0;y0=y1;y1=y}return}
    const kf=ke**3;let ph=p0,df=(f-f2)*TAU/TX;for(let i=0;i<n;i++){ph+=TAU*f2/TX+df;df*=kf;d[i0+i]+=Math.sin(ph)*e*(i<A?i/A:1);e*=ke}};
  // chapa ou peça: parciais desarmônicos sorteados em torno de f
  const metal=(d,t,f,amp,dec,n=7)=>{const r=[1,1.52,2.11,2.74,3.63,4.41,5.67,6.83,8.2];for(let k=0;k<n;k++){const p=f*r[k]*ale(.96,1.04);if(p<TX*.45)baque(d,t,p,amp*ale(.4,1)/(1+k*.45),dec*ale(.6,1.1)/(1+k*.35))}};
  // estilhaços e cliques espalhados
  const graos=(d,t,dur,n,amp,f,{q=3,cur=1.5,len=.012}={})=>{for(let k=0;k<n;k++){const u=rs()**cur;sopro(d,t+u*dur,len*ale(.5,2),amp*ale(.25,1)*(1-u*.7),f*ale(.6,1.7),{q,at:.0006})}};
  // dobradiça: atrito que prende e solta, passando por ressonâncias de metal
  const range=(d,t,dur,amp,f0,f1,res=[620,1170,1930])=>{const i0=t*TX|0,n=dur*TX|0,F=res.map(f=>filtro(TX,f*ale(.92,1.08),11));let ph=0,j=1,w=0;for(let i=0;i<n&&i0+i<d.length;i++){const k=i/n;w+=(rs()-.5)*.02-w*.002;ph+=(f0+(f1-f0)*k)*j*(1+w)/TX;let x=0;if(ph>=1){ph-=1;j=ale(.72,1.3);x=ale(6,14)}x+=(rs()-.5)*.25;let s=0;for(const q of F)s+=q.p(x);d[i0+i]+=s*amp*Math.sin(Math.PI*k)**.6}};
  // garganta: pulso glotal + ar por três formantes
  const VOG={a:[730,1090,2440],e:[530,1700,2480],o:[480,900,2400],u:[330,800,2250],i:[310,2050,2850]};
  const voz=(d,t,dur,f0,f1,amp,vog,ar=.4,tx=TX)=>{const i0=t*tx|0,n=dur*tx|0,F=VOG[vog].map(f=>filtro(tx,f,6)),G=[1,.55,.25];let ph=0,w=0;for(let i=0;i<n&&i0+i<d.length;i++){const k=i/n;w+=(rs()-.5)*.012-w*.004;ph=(ph+(f0+(f1-f0)*k)*(1+w)/tx)%1;const g=ph*2.5,x=(ph<.4?g*(1-g)*6.4-.6:-.55)*(1-ar)+(rs()*2-1)*ar;let s=0;for(let z=0;z<3;z++)s+=F[z].p(x)*G[z];d[i0+i]+=s*amp*Math.min(1,k*9)*(1-k)**.8}};
  // tira o desvio contínuo, normaliza e fecha a ponta para não estalar
  const fecha=(d,pico=.95,tx=TX)=>{let m=0,a=0,y=0;const c=1-TAU*18/tx,n=d.length;for(let i=0;i<n;i++){y=d[i]-a+c*y;a=d[i];d[i]=y;m=Math.max(m,Math.abs(y))}const g=m?pico/m:0,e=Math.min(n,.012*tx|0);for(let i=0;i<n;i++)d[i]*=g*(i>=n-e?(n-1-i)/e:1);return d};
  const onda=(dur,fn)=>{const d=new Float32Array(dur*TX|0);fn(d);
    // alivia o grave e satura de leve: os harmônicos fazem o impacto existir também no alto-falante do celular
    let y=0;for(let i=0;i<d.length;i++){y+=(d[i]-y)*.055;d[i]-=y*.68}fecha(d,1);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*1.7);return fecha(d)};

  // sola e corpo de cada um: tom (altura), peso (grave), salto (estalo seco), sola (raspado), tine (metal pendurado)
  const PES={nico:{tom:1,peso:.9,salto:.45,sola:.55,tine:.10,ft:3100,voz:1.04},iris:{tom:1.32,peso:.5,salto:.62,sola:.3,tine:0,ft:0,voz:1.55},
    caio:{tom:.84,peso:1.25,salto:.16,sola:.8,tine:0,ft:0,voz:.88},zelia:{tom:.74,peso:1.15,salto:.85,sola:.42,tine:.2,ft:2100,voz:1.28}},PE0={tom:.95,peso:1,salto:.4,sola:.5,tine:0,ft:0,voz:1};
  const pisa=(d,t,p,f,modo)=>{const a=p.tom*ale(.93,1.07),vao=modo=='corre'?ale(.03,.05):modo=='agacha'?ale(.10,.16):ale(.07,.115);
    if(modo!='agacha'){baque(d,t,185*a,.42*p.peso*f,.024,84*a);sopro(d,t,.05,1.1*f,690*a,{q:1.3,cur:6,at:.001});sopro(d,t,.045,1.5*p.salto*f,1500*a,{q:.9,cur:7,at:.0008});sopro(d,t,.07,0.8*p.peso*f,380*a,{q:.7,cur:5})}else sopro(d,t,.09,.3*p.peso*f,300*a,{cur:4,at:.012});
    const g=modo=='corre'?.8:.5;baque(d,t+vao,150*a,.2*p.peso*g,.02,95*a);sopro(d,t+vao,.06,.85*g*(.5+p.salto),950*a,{q:.8,cur:5,at:.003});
    sopro(d,t+vao+.01,modo=='agacha'?.16:.10,.2*p.sola*ale(.5,1.3),2700*a,{f2:1700*a,q:.6,cur:2.5,at:.02,trem:.5});graos(d,t+vao*.6,.12,3+rs()*5|0,.16*p.sola,3300*a);
    if(p.tine&&rs()<.8)for(let k=0;k<2+rs()*2;k++)baque(d,t+ale(.02,.16),p.ft*ale(.9,1.5),p.tine*ale(.3,1)*(modo=='agacha'?.35:1),ale(.015,.05))};
  const FEITIO={
    passo:p=>onda(.36,d=>pisa(d,.002,p,1,'anda')),passo_corre:p=>onda(.34,d=>{pisa(d,.002,p,1.25,'corre');sopro(d,.0,.2,.07,520,{at:.05,cur:2})}),passo_agacha:p=>onda(.38,d=>pisa(d,.002,p,.5,'agacha')),
    passo_monstro:()=>onda(.85,d=>{const a=ale(.88,1.1);baque(d,0,104*a,.62,.08,47*a,.004);sopro(d,0,.16,1.3,330*a,{cur:4});sopro(d,.012,.11,1,1050*a,{q:1.6,cur:5});graos(d,.02,.3,14,.3,1900,{q:2,len:.02});metal(d,.03,310*a,.2,.11,5);sopro(d,.24,.42,.17,1450*a,{f2:760*a,q:1.3,at:.12,cur:1.2,trem:.8})}),
    arrasto_monstro:()=>onda(1.15,d=>{const a=ale(.85,1.15);sopro(d,0,1.1,.8,420*a,{f2:270*a,q:1.1,at:.25,cur:.6,trem:.55});sopro(d,.05,1,.3,2300*a,{f2:1300*a,q:2,at:.2,cur:1,trem:.95});range(d,.12,.85,.035,34*a,17*a,[480,890,1540]);graos(d,.1,.9,20,.2,2600,{cur:1})}),
    pulo:p=>onda(.36,d=>{sopro(d,0,.1,.5,700*p.tom,{f2:1700,cur:3,at:.02});baque(d,.02,120*p.tom,.5*p.peso,.03,75);sopro(d,.05,.28,.35,420,{f2:950,at:.08,cur:1.5});voz(d,.04,.13,175*p.voz,205*p.voz,.3,'u',.75)}),
    pouso:p=>onda(.5,d=>{pisa(d,0,p,1.3,'corre');baque(d,.004,125*p.tom,.55*p.peso,.055,46);pisa(d,ale(.03,.05),p,.8,'corre');sopro(d,.06,.3,.14,520,{at:.05,cur:2})}),
    golpe:p=>onda(.42,d=>{sopro(d,0,.26,1,380,{f2:1500,q:1.5,at:.1,cur:1.6});sopro(d,.03,.18,.3,2600,{f2:1300,q:1,at:.06,cur:2});voz(d,.02,.2,190*p.voz,125*p.voz,.55,'a',.55)}),
    impacto:()=>onda(.5,d=>{const a=ale(.9,1.12);baque(d,0,190*a,.6,.045,70*a);sopro(d,0,.05,1.3,1250*a,{cur:6,at:.0006});sopro(d,.002,.16,1.2,430*a,{cur:4});graos(d,.01,.2,9,.25,2200)}),
    defesa:()=>onda(.8,d=>{const a=ale(.92,1.1);baque(d,0,205*a,.8,.045,92*a);sopro(d,0,.04,.9,2100*a,{cur:6,at:.0006});metal(d,0,540*a,.42,.16,8);sopro(d,.03,.22,.2,900,{cur:2,at:.02})}),
    ferido:p=>onda(.75,d=>{baque(d,0,140,.8,.05,52);sopro(d,0,.09,.7,820,{cur:5});voz(d,.05,.36,265*p.voz,150*p.voz,.95,'a',.32);sopro(d,.42,.3,.16,1700,{q:1.2,at:.1,cur:1.5})}),
    caiu:p=>onda(1.35,d=>{voz(d,0,.42,215*p.voz,92*p.voz,.6,'o',.42);baque(d,.3,120,.8,.06,48);sopro(d,.3,.12,.5,520,{cur:4});baque(d,.52,95,1.15,.09,38);sopro(d,.52,.2,.7,330,{cur:4});graos(d,.54,.3,10,.2,1900);sopro(d,.8,.45,.13,950,{f2:500,at:.14,cur:1.5})}),
    levantou:p=>onda(.95,d=>{sopro(d,0,.35,.4,1300,{f2:2100,q:.8,at:.12,cur:1,trem:.6});voz(d,.12,.34,135*p.voz,180*p.voz,.4,'e',.6);pisa(d,.5,p,.8,'anda');sopro(d,.6,.3,.16,900,{at:.1,cur:1.5})}),
    armario_abre:()=>onda(1,d=>{metal(d,0,720,.4,.05,6);sopro(d,0,.03,.8,2300,{cur:5});range(d,.07,.62,.075,42,86,[540,1010,1710]);sopro(d,.1,.6,.12,240,{q:.7,at:.2,cur:1});metal(d,.72,185,.45,.12,7);baque(d,.72,88,.5,.05,60)}),
    armario_fecha:()=>onda(1,d=>{range(d,0,.25,.05,80,48,[540,1010,1710]);baque(d,.26,112,.9,.06,62);metal(d,.26,172,.65,.18,8);sopro(d,.26,.1,.6,900,{cur:5});metal(d,.36,1350,.3,.03,4);sopro(d,.36,.02,.6,2600,{cur:4})}),
    // 0,45 s de rangido: é o tempo que a estante leva para tombar em objetos.js
    estante_queda:()=>onda(2.3,d=>{range(d,0,.46,.11,24,72,[260,560,1130]);graos(d,.15,.3,12,.25,1500);baque(d,.45,110,.8,.12,42,.002);sopro(d,.45,.4,1.6,420,{cur:5});sopro(d,.45,.12,.9,1700,{cur:5});metal(d,.45,142,.85,.33,9);metal(d,.52,233,.5,.22,8);graos(d,.46,.9,60,.65,1300,{q:2,len:.03,cur:1.8});graos(d,.5,1,45,.4,4600,{q:9,len:.05,cur:1.7});for(let k=0;k<6;k++)baque(d,.55+rs()*.85,ale(90,190),ale(.2,.5),.04)}),
    estante_quebra:()=>onda(2,d=>{baque(d,0,120,.8,.11,42);sopro(d,0,.3,1.6,520,{cur:5});metal(d,0,122,.9,.38,9);range(d,.06,.45,.13,105,38,[330,720,1390]);graos(d,.02,.9,55,.65,1000,{q:1.6,len:.035});metal(d,.3,214,.55,.26,8);baque(d,.33,82,.8,.09,40);for(let k=0;k<5;k++)metal(d,ale(.45,1.3),ale(300,900),.16,.07,4)}),
    // válvula de rádio: vidro, encaixe e o filamento acordando
    valvula:()=>onda(1.9,d=>{sopro(d,0,.02,.6,3000,{cur:4});metal(d,.01,2350,.42,.28,4);metal(d,.09,1780,.22,.2,4);sopro(d,.1,.025,.5,1500,{cur:4});const n=1.5*TX|0;let ph=0;for(let i=0;i<n;i++){const k=i/n,e=Math.sin(Math.PI*k**.7)**2;ph+=TAU*(120*(1-.35*Math.exp(-k*9)))/TX;d[(.2*TX|0)+i]+=e*(.22*Math.sin(ph)+.14*Math.sin(2*ph)+.07*Math.sin(5*ph)*(1+.4*Math.sin(k*70))+.05*Math.sin(11*ph))}sopro(d,.25,.6,.12,1900,{f2:3600,q:5,at:.2,cur:1.5,trem:.7})}),
    lanterna:()=>onda(.16,d=>{sopro(d,0,.012,.9,2700,{q:1.4,cur:4,at:.0004});baque(d,0,620,.4,.007);sopro(d,.045,.014,.65,1850,{q:1.4,cur:4,at:.0004});baque(d,.045,430,.35,.009)}),
    porta_abre:()=>onda(1.9,d=>{metal(d,0,430,.5,.07,6);sopro(d,0,.05,.8,1300,{cur:5});range(d,.16,1.35,.1,17,46,[310,690,1240]);sopro(d,.15,1.4,.2,190,{q:.7,at:.4,cur:.8});baque(d,1.55,74,.5,.08,50)}),
    porta_fecha:()=>onda(1.5,d=>{range(d,0,.4,.055,46,28,[310,690,1240]);baque(d,.42,104,.7,.1,48);sopro(d,.42,.18,1.4,420,{cur:5});metal(d,.42,118,.6,.28,8);metal(d,.55,820,.32,.05,5);sopro(d,.55,.03,.6,1900,{cur:4})}),
    porta_bate:()=>onda(1.4,d=>{const a=ale(.92,1.1);baque(d,0,112*a,.8,.11,46*a);sopro(d,0,.16,1.7,520*a,{cur:5});metal(d,0,104*a,.85,.36,9);graos(d,.03,.35,16,.35,1500,{q:4});metal(d,.05,610*a,.2,.09,5)}),
    porta_quebra:()=>onda(2.4,d=>{baque(d,0,112,.85,.14,40);sopro(d,0,.35,1.8,620,{cur:5});sopro(d,0,.1,1,2300,{cur:5});metal(d,0,97,1,.45,9);range(d,.07,.38,.15,130,52,[290,730,1480]);graos(d,.02,1.1,70,.6,1700,{q:2,len:.03});baque(d,.62,92,.65,.12,42);metal(d,.62,131,.75,.4,9);sopro(d,.62,.3,.6,360,{cur:4});metal(d,.95,152,.35,.2,7)}),
    // susto: aglomerado de fita rasgando que sobe, sobre um golpe grave
    visto:()=>onda(2.1,d=>{baque(d,0,125,.6,.2,40);sopro(d,0,.35,.9,1500,{f2:3200,q:.9,cur:3,trem:.7});const n=1.9*TX|0,F=[311,329.5,466,494,698,740,1108,1175].map(f=>f*ale(.985,1.015)),P=F.map(()=>rs()),K=filtro(TX,2400,.7,'g');for(let i=0;i<n;i++){const s=i/TX,k=i/n,e=Math.min(1,s/.025)*Math.exp(-s*2.4)*(1-k),b=1+.055*Math.min(1,s/.12)+.012*Math.sin(TAU*7.3*s+3*k);let x=0;for(let z=0;z<8;z++){P[z]=(P[z]+F[z]*b/TX)%1;x+=P[z]*2-1}d[i]+=K.p(x*.16+(rs()-.5)*.35)*e}}),
    interface:()=>onda(.09,d=>{baque(d,0,880,.5,.010,660);sopro(d,0,.01,.3,3000,{cur:4})}),
    // internos
    tum:()=>onda(.3,d=>{baque(d,0,84,.75,.045,50,.006);sopro(d,0,.09,.8,260,{q:.8,cur:3,at:.007});baque(d,0,215,.5,.022,140,.004)}),tam:()=>onda(.24,d=>{baque(d,0,104,.7,.03,68,.005);sopro(d,0,.06,.75,330,{q:.8,cur:3,at:.005});baque(d,0,270,.5,.016,180,.003)}),
    tambor:()=>onda(.8,d=>{baque(d,0,112,.8,.12,50,.003);sopro(d,0,.11,1.5,390,{cur:4});baque(d,0,232,.5,.05,150,.002);metal(d,0,163,.08,.09,5)}),
    gemido:()=>onda(3.4,d=>{const a=ale(.7,1.3);range(d,.1,ale(1.6,3),.07,ale(26,50)*a,ale(14,40)*a,[170*a,298*a,455*a,760*a]);sopro(d,0,3.2,.5,140*a,{f2:95*a,q:7,at:1,cur:.4})}),
    gota:()=>onda(.22,d=>{const f=ale(850,1500);baque(d,0,f*.7,.8,.022,f*1.35);sopro(d,0,.01,.25,4000,{cur:4})}),
    estalo:()=>onda(.3,d=>{graos(d,0,.22,7,.8,2700,{q:1.5,len:.006});sopro(d,0,.16,.3,3800,{q:2,cur:3,trem:.9})}),
    tranco:()=>onda(1.6,d=>{const a=ale(.8,1.3);metal(d,0,128*a,.8,.38,8);baque(d,0,80*a,.7,.09,50);sopro(d,0,.1,.3,600,{cur:4});if(rs()<.6)metal(d,ale(.2,.5),150*a,.35,.25,7)})};

  // laços: a cauda se funde com o começo para a emenda não aparecer; rms define a força
  const laco=(dur,tx,rms,fn,canais=1)=>{const n=dur*tx|0,x=.4*tx|0,L=[];for(let c=0;c<canais;c++){const b=new Float32Array(n+x);fn(b,tx);const d=b.slice(0,n);for(let i=0;i<x;i++){const k=i/x;d[i]=b[i]*Math.sqrt(k)+b[n+i]*Math.sqrt(1-k)}
    let m=0,e=0,p=0;for(const v of d)m+=v;m/=n;for(let i=0;i<n;i++){d[i]-=m;e+=d[i]*d[i];p=Math.max(p,Math.abs(d[i]))}const g=Math.min(rms/Math.sqrt(e/n||1),.98/(p||1));for(let i=0;i<n;i++)d[i]*=g;L.push(d)}return{L,tx}};
  // parciais em ciclos inteiros por volta: laço sem emenda; [freq, amp, ondulação em ciclos por volta]
  const coro=(dur,tx,rms,par)=>laco(dur,tx,rms,d=>{for(const[f,a,w=0]of par){const p=rs()*TAU,q=rs()*TAU,h=TAU*Math.round(f*dur)/dur/tx,u=TAU*w/dur/tx,c=2*Math.cos(h);let y1=Math.sin(p),y0=Math.sin(p-h),m=a;for(let i=0;i<d.length;i++){if(w&&!(i&15))m=a*(.55+.45*Math.sin(u*i+q));d[i]+=y1*m;const y=c*y1-y0;y0=y1;y1=y}}});
  const LACOS={
    branco:()=>laco(5.3,TX,.25,d=>{for(let i=0;i<d.length;i++)d[i]=rs()*2-1},2),
    zumbido:()=>coro(4,16000,.18,[[60,.5],[120,1],[180,.22],[240,.5,1],[360,.3,3],[480,.16,2],[720,.12,5],[1080,.07,7],[1800,.05,9],[2520,.04,11]]),
    // estática: ruído em faixas que somem e voltam, com estalos
    estatica:()=>laco(6.1,TX,.2,(d,tx)=>{const A=filtro(tx,2600,.6),B=filtro(tx,900,2);let g=.5,alvo=.5,c=0;for(let i=0;i<d.length;i++){if(!(i%1600))alvo=rs()<.16?.1:ale(.35,1);g+=(alvo-g)*.004;if(!(i&127))B.f(1000+500*Math.sin(i/tx*5)+300*Math.sin(i/tx*13));if(rs()<.0009)c=ale(-3,3);const r=rs()*2-1;d[i]=(A.p(r)+B.p(r)*.8)*g+c;c*=.88}},2),
    // voz do Chiado: sílabas sem língua, faixa de rádio AM, apito de sintonia e modulação em anel
    fala:()=>laco(9.7,16000,.17,(d,tx)=>{const v=new Float32Array(d.length),V='aeoui';let t=.1;const T=d.length/tx;while(t<T-.3){const n=1+rs()*5|0,b=ale(70,165);for(let k=0;k<n&&t<T-.35;k++){const s=ale(.09,.3);voz(v,t,s,b*ale(.85,1.3),b*ale(.7,1.15),1,V[rs()*5|0],ale(.12,.5),tx);t+=s*ale(.75,1.1)}t+=ale(.15,.95)}
      const A=filtro(tx,430,.8,'a'),B=filtro(tx,2500,.8,'g');let ap=0,anel=1,f=0,m=0;for(let i=0;i<d.length;i++){if(!(i&15)){const s=i/tx;anel=.55+.45*Math.sin(TAU*39*s)*Math.sin(TAU*.31*s);f=TAU/tx*(1250+650*Math.sin(TAU*.13*s)+240*Math.sin(TAU*.71*s));m=.035*(1+Math.sin(TAU*.23*s))}ap+=f;const x=v[i]*2.4;d[i]=B.p(A.p(x/(1+Math.abs(x))))*anel+Math.sin(ap)*m}}),
    // três camadas de tensão: base que bate, segunda menor rouca, cordas de metal
    base:()=>coro(9,8000,.2,[[36.7,.5],[37.05,.4],[73.4,.5,2],[74.1,.45,1],[110.3,.5,3],[147.1,.36,4],[220.4,.26,5],[294,.14,3],[441,.07,7]]),
    rouca:()=>coro(11,8000,.18,[[55,.25],[58.3,.25],[110,.42,3],[116.5,.42,2],[165,.4,5],[174.8,.4,4],[233,.36,7],[277,.3,6],[330,.28,9],[349.6,.26,8],[494,.16,5],[523,.15,7]]),
    cordas:()=>coro(7,12000,.14,[[622.3,.5,5],[659.3,.5,7],[698.5,.35,4],[932.3,.28,9],[987.8,.28,6],[1318.5,.14,11],[1396.9,.12,13],[311,.3,3]]),
    alivio:()=>coro(8,8000,.15,[[110,.7,1],[164.8,.5,2],[220,.45,1],[277.2,.25,3],[329.6,.2,2],[440,.08,3]])};

  // nome: [ganho, prioridade, alcance em m, envio à reverberação, variações, HRTF]
  const TAB={passo:[.26,2,16,.22,4],passo_corre:[.46,3,24,.3,4],passo_agacha:[.09,1,6,.12,3],passo_monstro:[.85,7,28,.5,5,1],arrasto_monstro:[.42,5,22,.45,4,1],pulo:[.3,3,14,.2,2],pouso:[.5,4,20,.35,3],golpe:[.42,5,18,.25,3],impacto:[.8,7,28,.4,3],defesa:[.75,7,30,.5,3],
    ferido:[.7,8,28,.4,3],caiu:[.75,8,30,.45,2],levantou:[.36,4,14,.2,2],armario_abre:[.5,5,22,.35,2],armario_fecha:[.55,5,24,.4,2],estante_queda:[1,9,46,.7,2],estante_quebra:[1,9,46,.7,2],valvula:[.5,6,18,.35,2],lanterna:[.24,3,9,.1,3],
    porta_abre:[.6,6,34,.55,2],porta_fecha:[.7,6,38,.6,2],porta_bate:[.95,8,46,.7,3],porta_quebra:[1,9,46,.7,1],visto:[.8,10,60,.4,2,1],interface:[.18,9,1e3,0,2],tum:[.6,6,1e3,0,1],tam:[.45,6,1e3,0,1],tambor:[.62,4,1e3,.12,3],gemido:[.3,1,60,.9,3],gota:[.16,0,24,.6,4],estalo:[.12,0,30,.3,3],tranco:[.4,1,60,.95,3]};
  const COM_PE=new Set(['passo','passo_corre','passo_agacha','pulo','pouso','golpe','ferido','caiu','levantou']),TETO=24;

  // ---------- aparelho ----------
  let ctx=null,N=null,vol=1,fila=[],nLacos=0,rodando=0,acc=0;const cache=new Map(),ult={},vozes=[];
  // último quadro recebido, copiado para não guardar referência
  const O={x:0,z:0,yaw:0,s:0,c:1},E={tensao:0,dist:99,folego:1,arf:0,perto:0,esc:0,paz:0,mx:0,mz:0,mv:0,modo:'dorme'},L={tensao:0,resp:0,cans:0,bat:0,dob:0,comp:0,prox:12,pisca:9,ar:.5,arA:.5};
  const buf=o=>{const b=ctx.createBuffer(o.L.length,o.L[0].length,o.tx);o.L.forEach((d,i)=>b.getChannelData(i).set(d));return b};
  const peca=(nome,id,v)=>{const pe=COM_PE.has(nome)?PES[id]?id:'_':'',k=nome+pe+v;let b=cache.get(k);if(!b)cache.set(k,b=buf({L:[FEITIO[nome](PES[id]||PE0)],tx:TX}));return b};
  const laB=n=>{let b=cache.get('~'+n);if(!b)cache.set('~'+n,b=buf(LACOS[n]()));return b};
  // só mexe no parâmetro quando muda de verdade
  const vai=(p,v,tau=.08)=>{const a=p.ult;if(a!==undefined&&(a===v||v&&Math.abs(v-a)<Math.abs(a)*.012))return;p.ult=v;p.setTargetAtTime(v,ctx.currentTime,tau)};
  const G=(v,para)=>{const g=ctx.createGain();g.gain.value=v;if(para)g.connect(para);return g},BQ=(tipo,f,q,para)=>{const b=ctx.createBiquadFilter();b.type=tipo;b.frequency.value=f;b.Q.value=q;b.connect(para);return b};
  const PN=(hr,para)=>{const p=ctx.createPanner();p.panningModel=hr?'HRTF':'equalpower';p.distanceModel='linear';p.rolloffFactor=0;p.connect(para);
    // no grave o HRTF quase não separa os lados: um panorâmico leve depois dele reforça
    if(hr&&ctx.createStereoPanner){p.disconnect();p.lado=ctx.createStereoPanner();p.connect(p.lado).connect(para)}return p};
  // direção relativa ao olhar; colado no ouvinte tudo converge para o centro, sem saltar de lado
  const poe=(p,x,z,ja)=>{const dx=x-O.x,dz=z-O.z,r=dx*O.c-dz*O.s,f=-dx*O.s-dz*O.c,Z=(f<0?1:-1)*Math.sqrt(f*f+.7),l=p.lado&&.6*r/Math.hypot(r,Z);if(p.lado){if(ja)p.lado.pan.value=p.lado.pan.ult=l;else vai(p.lado.pan,l,.04)}if(!p.positionX){p.setPosition(r,0,Z);return f}if(ja){p.positionX.value=p.positionX.ult=r;p.positionZ.value=p.positionZ.ult=Z}else{vai(p.positionX,r,.04);vai(p.positionZ,Z,.04)}return f};
  const cai=(d,alc,ref=3)=>d>=alc?0:(1-(d/alc)**2)/(1+(d/ref)**1.35);
  const abafa=(d,f)=>lim(17000*Math.exp(-d/10)*(f<-.4?.6:1),420,16000);

  // impulso do corredor: ecos das paredes (4,6 m), do teto (3,1 m) e das pontas (42 m), depois cauda que escurece
  const impulso=()=>{const tx=ctx.sampleRate,n=1.9*tx|0,b=ctx.createBuffer(2,n,tx);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const s=i/tx,k=lim(.75*Math.exp(-s*2.6)+.04,.03,1);y+=((rs()*2-1)-y)*k;d[i]=y*Math.exp(-s*3.9)*Math.min(1,s/.03)*.5/Math.sqrt(k)}
      for(const[m,g]of[[4.6,.8],[3.1,.7],[42,.35]])for(let k=1;k<9;k++){const i=(m*k/343*(1+(c?.013:-.011)*k)+ale(0,.0006))*tx|0;if(i<n-3){const a=g*.72**k*(k&1?-1:1);d[i]+=a;d[i+1]+=a*.6;d[i+2]+=a*.25}}
      for(let i=n-(.05*tx|0);i<n;i++)d[i]*=(n-i)/(.05*tx)}return b};
  // curva: reta até .7 e joelho suave; nunca passa de .97
  const joelho=()=>{const c=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,a=Math.abs(x);c[i]=Math.sign(x)*(a<.7?a:.7+.27*Math.tanh((a-.7)/.27))}return c};

  const monta=()=>{const n=N={};n.mestre=G(0,ctx.destination);const w=ctx.createWaveShaper();w.curve=joelho();w.connect(n.mestre);
    // limitador; o .55 desfaz o ganho automático do compressor
    const cp=ctx.createDynamicsCompressor();cp.threshold.value=-10;cp.knee.value=6;cp.ratio.value=20;cp.attack.value=.002;cp.release.value=.16;cp.connect(G(.55,w));
    n.mundoF=BQ('lowpass',18000,.5,cp);n.mundo=G(1,n.mundoF);n.corpo=G(1,cp);n.musica=G(1,cp);
    const cv=ctx.createConvolver();cv.buffer=impulso();cv.connect(G(.9,n.mundo));n.rev=G(1,cv);
    const lace=(nome,para,taxa=1,ini=0)=>{const s=ctx.createBufferSource();s.loop=true;s.playbackRate.value=taxa;s.connect(para);fila.push(()=>{if(N!==n)return;s.buffer=laB(nome);s.start(0,ini)});return s};
    // ambiente
    n.zum=G(0,n.mundo);lace('zumbido',n.zum);n.ar=G(0,n.mundo);n.arF=BQ('lowpass',300,.6,n.ar);lace('branco',n.arF);
    // Estática do fim do corredor
    n.est=G(0,n.mundo);n.estF=BQ('lowpass',2000,.7,n.est);lace('estatica',n.estF,.92,2);
    // Chiado: voz e estática no mesmo ponto do espaço
    n.cP=PN(1,n.mundo);n.cG=G(0,n.cP);n.cG.connect(n.cR=G(.35,n.rev));n.cF=BQ('lowpass',6000,.7,n.cG);n.cV=G(0,n.cF);n.cE=G(0,n.cF);n.cS=lace('fala',n.cV);lace('estatica',n.cE,1.15);
    // respiração: boca (sopro grave) e nariz (agudo) sobre o mesmo ruído
    n.reG=G(0,n.corpo);n.reF=BQ('lowpass',5000,.5,n.reG);n.reB=BQ('bandpass',900,1.1,n.reF);n.reN=BQ('bandpass',2300,2.2,G(.5,n.reF));const r=lace('branco',n.reB,1,1.7);r.connect(n.reN);
    // tensão
    n.m1=G(0,n.musica);lace('base',n.m1);n.m2=G(0,n.musica);n.m2F=BQ('lowpass',300,2,n.m2);lace('rouca',n.m2F);n.m3=G(0,n.musica);n.m3.connect(G(.4,n.rev));lace('cordas',n.m3);n.m4=G(0,n.musica);n.m4F=BQ('bandpass',1500,9,n.m4);lace('branco',n.m4F,1,3);n.m5=G(0,n.musica);n.m5.connect(G(.4,n.rev));lace('alivio',n.m5);
    nLacos=fila.length;
    for(const id of['nico','iris','caio','zelia'])for(const nome of['passo','passo_corre'])for(let v=0;v<TAB[nome][4];v++)fila.push(()=>peca(nome,id,v));
    for(const nome in FEITIO)if(!COM_PE.has(nome))for(let v=0;v<TAB[nome][4];v++)fila.push(()=>peca(nome,'',v));
    for(const id in PES)for(const nome of COM_PE)for(let v=0;v<TAB[nome][4];v++)fila.push(()=>peca(nome,id,v))};
  // prepara as ondas em fatias de ~7 ms para não travar o jogo
  const trabalha=()=>{const t=Date.now();while(fila.length&&Date.now()-t<7)fila.shift()();if(fila.length)setTimeout(trabalha,12);else rodando=0};
  const rampa=()=>{const g=N.mestre.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(vol,t+.08)};

  const solta=v=>{const i=vozes.indexOf(v);if(i>=0)vozes.splice(i,1);if(v.n){for(const n of v.n)n.disconnect();v.n=null}};
  // toca uma peça; quando = atraso em s
  const dispara=(nome,{x,z,forca=1,id,quando=0,ganho=1,taxa=1,saida}={})=>{if(!ctx.startRendering&&ctx.state!='running'&&vozes.length>2)return false;   // parado: não acumula sons para a volta
    const T=TAB[nome],t=ctx.currentTime,pos=x!==undefined&&z!==undefined;let d=pos?Math.hypot(x-O.x,z-O.z):0;
    const g=T[0]*lim(+forca||0,0,1.5)*ganho*ale(.82,1.12)*cai(d,T[2],T[1]>7?6:3);if(!(g>.0015))return false;
    for(let i=vozes.length;i--;)if(vozes[i].fim<t-.3)solta(vozes[i]);
    if(vozes.length>=TETO){let p=vozes[0];for(const v of vozes)if(v.p<p.p||v.p===p.p&&v.t<p.t)p=v;if(p.p>T[1])return false;p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.006);p.s.stop(t+.04);vozes.splice(vozes.indexOf(p),1)}
    const ch=nome+(id||'');let k=rs()*T[4]|0;if(k===ult[ch])k=(k+1)%T[4];ult[ch]=k;
    const s=ctx.createBufferSource(),b=peca(nome,id,k),passo=nome.startsWith('passo'),r=taxa*(passo?ale(.91,1.1):nome=='tum'||nome=='tam'||nome=='interface'?ale(.98,1.02):ale(.95,1.06));s.buffer=b;s.playbackRate.value=r;
    const gn=ctx.createGain(),lp=ctx.createBiquadFilter(),v={s,g:gn,p:T[1],t,fim:t+quando+b.duration/r,x,z,pos,n:[s,gn,lp]};gn.gain.value=g;lp.type='lowpass';lp.Q.value=.5;s.connect(lp);lp.connect(gn);
    let f=0;const out=saida||(nome=='interface'?N.corpo:N.mundo);if(pos){const p=v.pn=PN(T[5],out);f=poe(p,x,z,true);gn.connect(p);v.n.push(p);if(p.lado)v.n.push(p.lado)}else gn.connect(out);
    lp.frequency.value=abafa(d,f)*(passo?ale(.55,1):1);
    // longe, o som direto morre antes do eco
    if(T[3]){const e=ctx.createGain();e.gain.value=T[3]*(pos?.6+Math.min(1.6,d*.13):.7);gn.connect(e);e.connect(N.rev);v.n.push(e)}
    vozes.push(v);s.onended=()=>solta(v);s.start(t+quando);return true};

  // ---------- por quadro ----------
  const quadro=(dt,e)=>{if(!N||!e)return;const o=e.ouvinte,m=e.monstro;if(o){O.x=o.x;O.z=o.z;O.yaw=o.yaw||0;O.s=Math.sin(O.yaw);O.c=Math.cos(O.yaw)}
    acc+=dt||0;if(acc<.04)return;const q=Math.min(acc,.25),t=ctx.currentTime,n=N;acc=0;
    E.tensao=lim(+e.tensao||0,0,1);E.dist=e.distM??99;E.folego=lim(e.folego??1,0,1);E.esc=e.escondido?1:0;E.arf=e.arfando?1:0;E.perto=lim(+e.perto||0,0,1);E.paz=lim(+e.paz||0,0,1);if(m){E.mx=m.x;E.mz=m.z;E.mv=m.vel||0;E.modo=m.modo||'dorme'}else E.modo='dorme';
    const viva=1-E.paz,acordado=E.modo!='dorme',caca=E.modo=='caca';
    for(const v of vozes)if(v.pn&&v.fim-v.t>.4)poe(v.pn,v.x,v.z);
    vai(n.mundoF.frequency,E.esc?1300:18000,.12);vai(n.mundo.gain,E.esc?.8:1,.1);
    // ambiente: o ar oscila devagar; a luz falha de vez em quando; o prédio reclama em intervalos sorteados
    if(rs()<q*.25)L.arA=ale(.25,1);L.ar+=(L.arA-L.ar)*q*.4;vai(n.ar.gain,.11*(.5+L.ar)*(1-.4*E.paz),.4);vai(n.arF.frequency,190+230*L.ar,.4);
    L.pisca-=q;vai(n.zum.gain,(L.pisca<.12?.012:.05)*(1-.5*E.perto)*(1-.6*E.paz),L.pisca<.12?.008:.05);if(L.pisca<0){L.pisca=ale(5,19);dispara('estalo',{x:O.x+ale(-1.5,1.5),z:O.z+ale(-7,7)})}
    L.prox-=q;if(L.prox<0){const a=rs(),nome=a<.4?'gemido':a<.62?'tranco':'gota';L.prox=ale(9,34);if(viva>.5||nome=='gota')dispara(nome,{x:ale(-2,2),z:lim(O.z+(rs()<.5?-1:1)*(nome=='gota'?ale(2,9):ale(10,24)),-39,3),forca:ale(.6,1.1)})}
    // Estática
    vai(n.est.gain,.5*E.perto**2*viva);vai(n.estF.frequency,900+5600*E.perto);
    // voz do Chiado: cada modo é uma sintonia
    const dx=E.mx-O.x,dz=E.mz-O.z,dm=Math.hypot(dx,dz);if(acordado&&viva>0){const f=poe(n.cP,E.mx,E.mz);vai(n.cG.gain,cai(dm,30,3.4)*viva,.1);vai(n.cR.gain,.3+Math.min(.9,dm*.07),.2);vai(n.cF.frequency,abafa(dm,f)*(caca?1:.6),.1);
      const inv=E.modo=='investiga',des=E.modo=='descansa';vai(n.cV.gain,caca?1:inv?.72:des?.2:.42,.3);vai(n.cE.gain,(caca?.62:inv?.2:des?.38:.26)+Math.min(.12,E.mv*.04),.25);vai(n.cS.playbackRate,caca?1.34:inv?1.04:des?.62:.82,.35)}else vai(n.cG.gain,0,.3);
    // coração: chega a 12 m e acelera; some com o monstro dormindo
    const pr=acordado?lim(1-E.dist/12,0,1)*viva:0,forte=pr**1.3*(caca?1.25:1)*(E.esc?1.15:1);
    if(forte>.012){if(L.bat<t)L.bat=t+.01;if(L.bat<t+.09){const per=60/(64+82*pr**1.1+(caca?14:0)),w=L.bat-t;dispara('tum',{quando:w,ganho:forte,saida:n.corpo});dispara('tam',{quando:w+Math.min(.27,per*.36),ganho:forte*.8,saida:n.corpo});L.bat+=per*ale(.97,1.03)}}
    // respiração: cansaço sobe a força e o ritmo; escondido, prende e solta pela mão
    const cans=Math.max(1-E.folego,E.arf*.8);L.cans+=(cans-L.cans)*Math.min(1,q*(cans>L.cans?5:1.2));const c=L.cans,medo=Math.max(pr,E.esc*.45);L.resp=(L.resp+q*(.24+.75*c+.22*medo))%1;
    const u=L.resp,puxa=u<.42,h=puxa?Math.sin(Math.PI*u/.42):u<.5?0:Math.sin(Math.PI*((u-.5)/.5)**.6),fr=(.016+.3*c**1.25+.045*medo)*(puxa?.72:1)*(E.esc?.75:1)*(1-.7*E.paz);
    vai(n.reG.gain,h>.03?h*fr:0,.045);vai(n.reB.frequency,puxa?1350+350*c:760+160*c,.05);vai(n.reN.frequency,puxa?2700:1900,.05);vai(n.reF.frequency,E.esc?750:2600+3000*c,.1);
    // tensão: sobe em ~1 s, desce em ~4 s
    L.tensao+=(E.tensao*viva-L.tensao)*Math.min(1,q*(E.tensao*viva>L.tensao?1.6:.4));const k=L.tensao<.004?0:L.tensao,k2=sobe(.28,.65,k),k3=sobe(.52,.88,k),k4=sobe(.78,1,k);
    vai(n.m1.gain,.26*sobe(.02,.4,k),.2);vai(n.m2.gain,.36*k2,.2);vai(n.m2F.frequency,380+1100*k,.2);vai(n.m3.gain,.3*k3,.25);vai(n.m4.gain,.5*k4,.3);vai(n.m4F.frequency,900+1500*k4,.5);vai(n.m5.gain,.22*sobe(.3,1,E.paz),.8);
    // percussão grave só em caça: tempo e contratempo
    if(caca&&k>.35){if(L.dob<t){L.dob=t+.02;L.comp=0}if(L.dob<t+.09){const i=L.comp++%8,a=[1,0,.45,0,.8,.35,0,.6][i];if(a&&!(i==7&&k<.75))dispara('tambor',{quando:L.dob-t,ganho:a*sobe(.3,.95,k),taxa:i==0?.92:1.05,saida:n.musica});L.dob+=60/(88+46*k)/2}}};

  // ---------- fachada ----------
  // ctx injetado (testes) prepara os laços na hora e as peças sob demanda; sem ele, cria o contexto e prepara em fatias
  const ligar=c=>{const g=typeof window!=='undefined'?window:globalThis,AC=g.AudioContext||g.webkitAudioContext;
    if(!c&&ctx&&ctx.state!='closed'){ctx.resume?.()?.catch?.(()=>{});return true}
    if(!c&&!AC)return false;
    try{const novo=c||new AC({latencyHint:'interactive'});ctx=novo;fila=[];vozes.length=0;Object.assign(L,{tensao:0,resp:0,cans:0,bat:0,dob:0,comp:0,prox:ale(7,16),pisca:ale(4,10)});acc=0;monta();rampa()}catch(e){ctx=N=null;fila=[];return false}
    if(c){for(const f of fila.slice(0,nLacos))f();fila=[]}else{ctx.resume?.()?.catch?.(()=>{});if(!rodando){rodando=1;setTimeout(trabalha,0)}}return true};
  const volume=v=>{vol=lim(+v||0,0,1);if(N)rampa()};
  const pausa=v=>{if(ctx&&ctx.state!='closed'&&ctx.suspend)(v?ctx.suspend():ctx.resume()).catch(()=>{})};
  const toca=(nome,o={})=>!!(N&&TAB[nome]&&ctx.state!='closed'&&dispara(nome,{x:o.x,z:o.z,forca:o.forca??1,id:o.id}));
  return Object.freeze({ligar,volume,quadro,toca,pausa,get ligado(){return!!N&&ctx.state!='closed'},get vozes(){return vozes.length},
    // para testes: onda crua de um efeito, sem contexto de áudio
    nomes:Object.freeze(Object.keys(TAB)),onda:(nome,id)=>FEITIO[nome]?.(PES[id]||PE0)||null})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Som;
