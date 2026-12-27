// ---------- mapa: corredor, salas, portas e raios (sem DOM nem THREE; roda também em Node) ----------
const Mapa=(()=>{
  // corredor: paredes em x = ±2,3 e z de 3 a -39. As salas ficam atrás de uma parede de 15 cm.
  const CX=2.3,ESP=.15,FACE=CX+ESP,Z0=3,Z1=-39,ALT=3.1,VAO=2.42,MARGEM=.2;
  const SALAS=[
    {id:'enfermaria',nome:'Enfermaria',x0:FACE,x1:7.35,z0:-9.4,z1:-4},
    {id:'escuta',nome:'Sala de escuta',x0:FACE,x1:7.35,z0:-15.2,z1:-9.55},
    {id:'arquivo',nome:'Arquivo de fitas',x0:-7.35,x1:-FACE,z0:-20.1,z1:-14.6},
    {id:'maquinas',nome:'Sala de máquinas',x0:-7.35,x1:-FACE,z0:-26.2,z1:-20.25}];
  // eixo = direção de quem atravessa; corre = para que lado a folha desliza quando abre; lado = face da parede onde ela corre
  const porta=(id,x,z,eixo,a,b,aberta,corre,lado,trancavel)=>({id,x,z,eixo,larg:1.3,alt:VAO,aberta,k:aberta?1:0,trancavel,trancada:false,salas:[a,b],corre,lado});
  const PORTAS=[
    porta('p-enfermaria',FACE-ESP/2,-6,'x','corredor','enfermaria',false,-1,1,true),
    porta('p-escuta',FACE-ESP/2,-13,'x','corredor','escuta',true,-1,1,true),
    porta('p-arquivo',ESP/2-FACE,-17,'x','corredor','arquivo',true,1,-1,true),
    porta('p-maquinas',ESP/2-FACE,-25,'x','corredor','maquinas',false,1,-1,true),
    porta('i-direita',5.9,-9.475,'z','enfermaria','escuta',true,-1,1,false),
    porta('i-esquerda',-5.9,-20.175,'z','arquivo','maquinas',true,1,1,false)];
  // móveis das salas: x, z, meia largura, meia profundidade, altura
  const solidos=[
    // enfermaria: dois leitos na parede do fundo, bancada com pia, mesa da plantonista, carrinho
    [6.3,-4.72,1.02,.48,.95],[6.3,-6.72,1.02,.48,.95],[3.75,-4.28,.75,.28,1.0],[3.02,-8.98,.52,.4,1.1],[6.98,-7.75,.3,.3,1.35],
    // escuta: console no fundo, gravadores na parede, mesa de transcrição, cadeira
    [6.92,-12.9,.4,1.85,1.35],[4.1,-14.87,1.12,.32,2.05],[4.35,-11.3,.62,.4,1.05],
    // arquivo: estante de parede, duas ilhas, mesa de leitura, fichário, caixas
    [-6.05,-14.87,1.25,.26,2.25],[-5.2,-16.5,1.0,.27,2.25],[-5.2,-18.2,1.0,.27,2.25],[-3.3,-14.98,.6,.37,1.1],[-2.95,-19.8,.45,.27,1.3],[-6.93,-19.47,.24,.42,.6],
    // máquinas: gerador, painéis, caldeira, bancada, tambores
    [-4.85,-23.3,.95,.55,1.45],[-7.05,-24.1,.29,1.7,2.2],[-3.15,-20.95,.52,.52,2.5],[-5.3,-25.88,.85,.31,1.05],[-6.93,-21.06,.3,.64,.9]];
  // lugares onde uma válvula pode surgir (flutua a 1,05 m), sempre com piso livre
  const p=(sala,x,z)=>({x,z,sala}),PONTOS=[
    p('corredor',-1.5,-5),p('corredor',1.6,-15.5),p('corredor',-1.5,-29.5),p('corredor',1.6,-19.4),p('corredor',1.5,-29.6),
    p('enfermaria',6.3,-7.75),p('enfermaria',3.95,-8.9),p('enfermaria',3.9,-4.95),
    p('escuta',6.2,-10.6),p('escuta',6.1,-13.6),p('escuta',4.3,-14.15),
    p('arquivo',-6.75,-17.35),p('arquivo',-5.2,-17.35),p('arquivo',-3.0,-18.9),
    p('maquinas',-4.8,-22.3),p('maquinas',-6.35,-21.4),p('maquinas',-5.3,-25.15)];
  // x,z = onde o corpo fica; px,pz = onde se entra e sai; r = giro de quem espia para fora
  const e=(sala,tipo,x,z,px,pz)=>({sala,tipo,x,z,px,pz,r:Math.atan2(-(px-x),-(pz-z))}),ESCONDE=[
    e('enfermaria','cortina',6.7,-5.72,5.75,-5.72),e('enfermaria','mesa',3.02,-8.98,3.95,-8.75),
    e('escuta','mesa',6.92,-12.6,6.2,-12.6),
    e('arquivo','mesa',-3.3,-14.98,-3.3,-15.72),
    e('maquinas','bancada',-5.3,-25.88,-5.3,-25.2)];
  const limites={x0:-7.35,x1:7.35,z0:Z1,z1:Z0};

  const naSala=(x,z)=>{for(const s of SALAS)if(x>s.x0-ESP/2&&x<s.x1+ESP/2&&z>s.z0-ESP/2&&z<s.z1+ESP/2)return s;return null};
  const sala=(x,z)=>naSala(x,z)?.id||'corredor';
  // a porta aberta emenda os dois pisos: o vão cobre a espessura da parede mais a folga dos dois lados
  const noVao=(p,x,z,f)=>p.eixo=='x'?Math.abs(z-p.z)<p.larg/2-f&&Math.abs(x-p.x)<ESP/2+MARGEM+f+.02:Math.abs(x-p.x)<p.larg/2-f&&Math.abs(z-p.z)<ESP/2+MARGEM+f+.02;
  const dentro=(x,z,f=0)=>{
    if(Math.abs(x)<CX-MARGEM-f&&z<2.5&&z>-37.4)return true;const m=MARGEM+f;
    for(const s of SALAS)if(x>s.x0+m&&x<s.x1-m&&z>s.z0+m&&z<s.z1-m)return true;
    for(const p of PORTAS)if(p.aberta&&noVao(p,x,z,f))return true;
    return false};

  // paredes, vergas e portas viram caixas [x0,x1,y0,y1,z0,z1,porta|null], separadas por lado do corredor
  const G=.6,caixas={1:[],[-1]:[]},pontas=[[-CX,CX,0,ALT,Z0,Z0+G,null],[-CX,CX,0,ALT,Z1-G,Z1,null]];
  for(const s of[1,-1]){const L=caixas[s],minhas=SALAS.filter(q=>Math.sign(q.x0+q.x1)==s),poe=(a,b,y0,y1,z0,z1,p=null)=>L.push([Math.min(a,b),Math.max(a,b),y0,y1,z0,z1,p]);
    // parede do corredor, recortada nas portas
    let z=Z1;for(const p of PORTAS.filter(p=>p.eixo=='x'&&Math.sign(p.x)==s).sort((a,b)=>a.z-b.z)){const a=p.z-p.larg/2,b=p.z+p.larg/2;poe(s*CX,s*FACE,0,ALT,z,a);poe(s*CX,s*FACE,VAO,ALT,a,b);poe(s*CX,s*FACE,0,VAO,a,b,p);z=b}poe(s*CX,s*FACE,0,ALT,z,Z0);
    const zs=[Math.min(...minhas.map(q=>q.z0)),Math.max(...minhas.map(q=>q.z1))],fundo=Math.max(...minhas.map(q=>Math.max(Math.abs(q.x0),Math.abs(q.x1))));
    poe(s*fundo,s*(fundo+G),0,ALT,zs[0]-G,zs[1]+G);poe(s*FACE,s*fundo,0,ALT,zs[0]-G,zs[0]);poe(s*FACE,s*fundo,0,ALT,zs[1],zs[1]+G);
    for(const p of PORTAS.filter(p=>p.eixo=='z'&&Math.sign(p.x)==s)){const a=p.z-ESP/2,b=p.z+ESP/2,m=Math.min(s*FACE,s*fundo),n=Math.max(s*FACE,s*fundo),l=p.larg/2;
      poe(m,p.x-l,0,ALT,a,b);poe(p.x+l,n,0,ALT,a,b);poe(p.x-l,p.x+l,VAO,ALT,a,b);poe(p.x-l,p.x+l,0,VAO,a,b,p)}}
  // fração do segmento até a caixa (1 = não bate). As paredes engordam MARGEM, para a câmera não encostar;
  // se a origem já está dentro dessa margem, vale a parede nua.
  const bate=(c,ox,oy,oz,dx,dy,dz,k)=>{
    const m=ox>c[0]-MARGEM&&ox<c[1]+MARGEM&&oz>c[4]-MARGEM&&oz<c[5]+MARGEM&&oy>c[2]-MARGEM&&oy<c[3]+MARGEM?.01:MARGEM;let e=0,s=k,a,b;
    if(dx>1e-7||dx<-1e-7){a=(c[0]-m-ox)/dx;b=(c[1]+m-ox)/dx;if(a>b){const t=a;a=b;b=t}if(a>e)e=a;if(b<s)s=b;if(e>=s)return k}else if(ox<c[0]-m||ox>c[1]+m)return k;
    if(dz>1e-7||dz<-1e-7){a=(c[4]-m-oz)/dz;b=(c[5]+m-oz)/dz;if(a>b){const t=a;a=b;b=t}if(a>e)e=a;if(b<s)s=b;if(e>=s)return k}else if(oz<c[4]-m||oz>c[5]+m)return k;
    if(dy>1e-7||dy<-1e-7){a=(c[2]-m-oy)/dy;b=(c[3]+m-oy)/dy;if(a>b){const t=a;a=b;b=t}if(a>e)e=a;if(b<s)s=b;if(e>=s)return k}else if(oy<c[2]-m||oy>c[3]+m)return k;
    return e};
  const raio=(o,d)=>{const ox=o[0],oy=o[1],oz=o[2],dx=d[0],dy=d[1],dz=d[2];let k=1;
    if(dy>0&&oy+dy>2.8)k=Math.max(0,(2.8-oy)/dy);else if(dy<0&&oy>.25&&oy+dy<.25)k=(.25-oy)/dy;
    const fx=ox+dx,ate=CX-MARGEM;
    for(const c of pontas)k=bate(c,ox,oy,oz,dx,dy,dz,k);
    for(let s=-1;s<2;s+=2)if(ox*s>ate||fx*s>ate)for(const c of caixas[s])if(!c[6]||!c[6].aberta)k=bate(c,ox,oy,oz,dx,dy,dz,k);
    return k<0?0:k};

  // ---- portas ----
  const portaPerto=(x,z,r=1.25)=>{let m=null,d=r;for(const p of PORTAS){const q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;m=p}}return m};
  const ocupada=(p,corpos)=>{for(const c of corpos)if(noVao(p,c.x,c.z,-.15))return true;return false};
  // abre ou fecha; não fecha em cima de ninguém (corpos = [{x,z}]) nem abre trancada. Devolve se mudou.
  const muda=(p,abre,corpos=[])=>{if(typeof p=='string')p=PORTAS.find(q=>q.id==p);if(!p||p.aberta==abre||(abre?p.trancada:ocupada(p,corpos)))return false;p.aberta=abre;return true};
  const passo=dt=>{for(const p of PORTAS){const a=p.aberta?1:0;if(p.k!=a)p.k=a?Math.min(1,p.k+dt*2.1):Math.max(0,p.k-dt*2.8)}};
  const INICIAL=PORTAS.map(p=>p.aberta),reinicia=()=>PORTAS.forEach((p,i)=>{p.aberta=INICIAL[i];p.k=p.aberta?1:0;p.trancada=false});
  return Object.freeze({SALAS,PORTAS,solidos,PONTOS,ESCONDE,limites,ESP,dentro,raio,sala,portaPerto,muda,passo,reinicia});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Mapa;
