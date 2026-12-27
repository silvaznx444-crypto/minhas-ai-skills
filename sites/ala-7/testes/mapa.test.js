const t=require('node:test'),a=require('node:assert'),Mapa=require('../js/mapa.js');
const F=.2,P=.22,L=Mapa.limites,movel=(x,z,f)=>Mapa.solidos.some(([X,Z,w,d])=>Math.abs(x-X)<w+f&&Math.abs(z-Z)<d+f),livre=(x,z,f=F)=>Mapa.dentro(x,z,f)&&!movel(x,z,f);
const portas=v=>Mapa.PORTAS.forEach(p=>{p.aberta=typeof v=='function'?v(p):v}),fecha=(...ids)=>portas(p=>!ids.includes(p.id));
// inunda a partir do corredor; fase desloca a grade, para o resultado não depender de onde ela começa
const inunda=(fase=0)=>{const X0=L.x0+fase,Z0=L.z0+fase,NX=Math.ceil((L.x1-X0)/P),NZ=Math.ceil((L.z1-Z0)/P),v=new Uint8Array(NX*NZ),ok=(i,j)=>i>=0&&j>=0&&i<NX&&j<NZ&&livre(X0+i*P,Z0+j*P);
  const i0=Math.round(-X0/P),j0=Math.round((-2-Z0)/P),f=[[i0,j0]];a.ok(ok(i0,j0));v[j0*NX+i0]=1;while(f.length){const[i,j]=f.pop();for(const[u,w]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+u,y=j+w;if(ok(x,y)&&!v[y*NX+x]){v[y*NX+x]=1;f.push([x,y])}}}
  const salas=new Set();for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)if(v[j*NX+i])salas.add(Mapa.sala(X0+i*P,Z0+j*P));
  // há célula visitada a até meio passo diagonal do ponto?
  return{salas,perto:(x,z,r=.24)=>{for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)if(v[j*NX+i]&&Math.hypot(X0+i*P-x,Z0+j*P-z)<r)return true;return false}}};
const FASES=[0,.055,.11,.165];
t('salas têm de 4 a 6 m, duas de cada lado, sem sobreposição',()=>{const s=Mapa.SALAS;a.equal(s.length,4);for(const q of s){for(const d of[q.x1-q.x0,q.z1-q.z0])a.ok(d>=4&&d<=6,q.id+d);a.ok(q.x0>2.3||q.x1<-2.3)}a.equal(s.filter(q=>q.x0>0).length,2);
  for(const p of s)for(const q of s)if(p!==q)a.ok(p.x1<=q.x0||q.x1<=p.x0||p.z1<=q.z0||q.z1<=p.z0)});
t('com as portas abertas toda sala é alcançada, em qualquer fase da grade',()=>{portas(true);for(const f of FASES)a.deepEqual([...inunda(f).salas].sort(),['arquivo','corredor','enfermaria','escuta','maquinas'])});
t('com as portas fechadas nenhuma sala é alcançada',()=>{portas(false);for(const f of FASES)a.deepEqual([...inunda(f).salas],['corredor'])});
t('há circuito: cada sala ainda é alcançada com a própria porta do corredor fechada',()=>{for(const[p,s]of[['p-enfermaria','enfermaria'],['p-escuta','escuta'],['p-arquivo','arquivo'],['p-maquinas','maquinas']])for(const f of FASES){fecha(p);a.ok(inunda(f).salas.has(s),s);fecha(p,p=='p-enfermaria'||p=='p-escuta'?'i-direita':'i-esquerda');a.ok(!inunda(f).salas.has(s),s)}});
t('vãos têm pelo menos 1,1 m de largura e passam 2,35 m de altura',()=>{portas(true);for(const p of Mapa.PORTAS){a.ok(p.larg>=1.1&&p.alt>=2.35);const l=q=>p.eixo=='x'?livre(p.x,p.z+q,0):livre(p.x+q,p.z,0);a.ok(l(-.55)&&l(0)&&l(.55)&&!l(.7)&&!l(-.7),p.id)}});
t('PONTOS: ao menos 10, livres e alcançáveis',()=>{portas(true);a.ok(Mapa.PONTOS.length>=10);const g=FASES.map(inunda);for(const p of Mapa.PONTOS){a.equal(Mapa.sala(p.x,p.z),p.sala);a.ok(livre(p.x,p.z,.12),JSON.stringify(p));for(const q of g)a.ok(q.perto(p.x,p.z,.32),JSON.stringify(p))}
  for(const s of Mapa.SALAS)a.ok(Mapa.PONTOS.filter(p=>p.sala==s.id).length>=2)});
t('ESCONDE: um ou dois por sala, entrada livre e alcançável, corpo na mesma sala',()=>{portas(true);const g=inunda();for(const s of Mapa.SALAS){const n=Mapa.ESCONDE.filter(e=>e.sala==s.id).length;a.ok(n>=1&&n<=2)}
  for(const e of Mapa.ESCONDE){a.ok(livre(e.px,e.pz,.12),JSON.stringify(e));a.ok(g.perto(e.px,e.pz,.32),JSON.stringify(e));a.equal(Mapa.sala(e.x,e.z),e.sala);a.ok(Math.hypot(e.x-e.px,e.z-e.pz)<1.1);
    // olha de dentro para a entrada
    const d=Math.hypot(e.px-e.x,e.pz-e.z);a.ok((-Math.sin(e.r)*(e.px-e.x)-Math.cos(e.r)*(e.pz-e.z))/d>.99)}});
t('móveis ficam dentro das salas e fora dos vãos',()=>{for(const[x,z,w,d,h]of Mapa.solidos){const s=Mapa.SALAS.find(s=>x-w>=s.x0&&x+w<=s.x1&&z-d>=s.z0&&z+d<=s.z1);a.ok(s&&h>0,x+','+z);for(const p of Mapa.PORTAS){const X=p.eixo=='x'?.9:.65,Z=p.eixo=='x'?.65:.9;a.ok(Math.abs(x-p.x)>w+X||Math.abs(z-p.z)>d+Z,p.id)}}});
t('raio: parede bloqueia, porta fechada bloqueia, aberta deixa passar',()=>{const r=(x,z,X,Z,y=1.3,Y=1.3)=>Mapa.raio([x,y,z],[X-x,Y-y,Z-z]);
  portas(false);a.ok(r(0,-8,5,-8)<.45);a.ok(r(0,-6,5,-6)<.45);a.ok(r(0,-17,-5,-17)<.45);a.ok(r(5.9,-8,5.9,-11)<.5);a.equal(r(0,0,0,-30),1);
  portas(true);a.equal(r(0,-6,5,-6),1);a.equal(r(0,-17,-5,-17),1);a.equal(r(5.9,-8,5.9,-11),1);a.equal(r(-5.9,-19,-5.9,-22),1);
  a.ok(r(0,-8,5,-8)<.45,'parede ao lado da porta');a.ok(r(0,-6,5,-6,2.6,2.6)<.45,'verga');a.ok(Math.abs(r(0,0,0,0,1,4)-.6)<.01,'teto');a.ok(Math.abs(r(4,-7,4,-7,1.25,-.75)-.5)<.01,'piso');
  a.ok(Math.abs(r(0,-1,4,-1)-2.1/4)<.01,'folga da câmera no corredor');a.ok(r(5,-6,9,-6)<.6,'parede do fundo');a.ok(r(2.37,-6.5,5,-6.5)>.9,'rente ao batente');a.equal(r(3,-6,3,-6),1);
  // da enfermaria para a sala de escuta, atravessando a parede divisória
  a.ok(r(3.5,-8,3.5,-11)<.6)});
t('raio nunca atravessa paredes: por amostra, o trecho livre fica todo no piso',()=>{portas(true);let s=9;const n=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<4000;i++){const x=L.x0+n()*(L.x1-L.x0),z=L.z0+n()*(L.z1-L.z0);if(!Mapa.dentro(x,z,.1))continue;const d=[(n()-.5)*9,0,(n()-.5)*12],k=Mapa.raio([x,1.3,z],d);a.ok(k>=0&&k<=1);for(let q=0;q<=20;q++){const X=x+d[0]*k*q/20,Z=z+d[2]*k*q/20;a.ok(Mapa.dentro(X,Z,-.18)||Z<-37||Z>2.4,`${x},${z} -> ${X},${Z}`)}}});
t('raio é rápido',()=>{const o=[.3,1.4,-12],d=[4,.2,-1.5],T=process.hrtime.bigint();for(let i=0;i<1e5;i++)Mapa.raio(o,d);a.ok(Number(process.hrtime.bigint()-T)/1e6<600)});
t('porta: não fecha sobre alguém, não abre trancada, anima e reinicia',()=>{Mapa.reinicia();const p=Mapa.PORTAS[1];a.equal(p.aberta,true);a.equal(Mapa.muda(p,false,[{x:p.x,z:p.z}]),false);a.equal(Mapa.muda(p.id,false,[{x:0,z:0}]),true);a.equal(p.k,1);Mapa.passo(.1);a.ok(p.k<1&&p.k>0);for(let i=0;i<20;i++)Mapa.passo(.1);a.equal(p.k,0);
  p.trancada=true;a.equal(Mapa.muda(p,true),false);Mapa.reinicia();a.equal(p.aberta,true);a.equal(Mapa.portaPerto(1.8,-13),p);a.equal(Mapa.portaPerto(0,0),null)});
