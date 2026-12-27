// ---------- movimento (sem DOM nem THREE; roda também em Node) ----------
// Corpo = física e máquina de estados de quem anda pelo corredor. Não sabe nada de ossos: quem anima é animacao.js.
const Movimento=(()=>{
  const G=9.8,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // prioridade: um estado só é interrompido por outro de prioridade maior (ou quando termina)
  const PRIO={chao:0,pouso:1,interagir:2,defesa:2,ataque:3,ar:4,transpor:5,atingido:6,atordoado:7,caido:8,escondido:8,levantar:8,levado:9};
  const LIVRES=new Set(['chao','defesa','pouso','atingido']);   // estados em que ainda dá para andar
  const VEL={agachado:.85,andar:1.4,trote:2.4,correr:3.6};
  const criar=(x,z,perfil={})=>({x,z,y:0,vx:0,vz:0,vy:0,r:0,giro:0,estado:'chao',te:0,dur:0,agachado:false,folego:1,arfando:false,correndo:0,vida:perfil.vida||2,impacto:0,andado:0,perfil});
  const entra=(c,e,dur=0,forca=false)=>{if(!forca&&c.estado!==e&&PRIO[e]<PRIO[c.estado])return false;c.estado=e;c.te=0;c.dur=dur;return true};
  const sai=c=>{c.estado='chao';c.te=0;c.dur=0};
  // mundo: {livre(x,z), barreira(x,z,dx,dz)->{x,z,h}|null}
  const passo=(c,q,mundo,dt)=>{
    const p=c.perfil,ev=[];c.te+=dt;
    const rapidez=(p.rapidez||1)*(c.impulsoAte>0?1.22:1);if(c.impulsoAte>0)c.impulsoAte-=dt;
    if(q.agachar!==undefined&&c.estado==='chao')c.agachado=q.agachar;
    // ações novas
    if(q.pular&&(c.estado==='chao'||c.estado==='defesa')){
      const b=mundo.barreira?.(c.x,c.z,-Math.sin(c.r),-Math.cos(c.r));
      if(b){entra(c,'transpor',.78/(p.transpor||1));c.de=[c.x,c.z];c.para=[b.x,b.z];c.altura=b.h;c.agachado=false;ev.push('transpor')}
      else if(c.folego>.12){entra(c,'ar',0);c.fase='impulso';c.agachado=false;c.folego-=.10}}
    if(q.atacar&&c.estado==='chao'&&c.folego>.2){entra(c,'ataque',.72);c.bateu=false;c.agachado=false;c.folego-=.2}
    if(q.defender&&c.estado==='chao')entra(c,'defesa');else if(!q.defender&&c.estado==='defesa')sai(c);
    // velocidade desejada: aceleração e frenagem limitadas dão peso e inércia
    let mx=q.dx||0,mz=q.dz||0,n=Math.hypot(mx,mz);if(n>1){mx/=n;mz/=n;n=1}
    const corre=q.correr&&n>.5&&!c.agachado&&c.estado==='chao'&&!c.arfando;
    c.correndo=corre?Math.min(1,c.correndo+dt*1.6):Math.max(0,c.correndo-dt*3);
    c.folego=lim(c.folego+(corre?-.13/(p.folego||1):c.estado==='defesa'?-.03:.12)*dt,0,1);if(c.folego<=0)c.arfando=true;if(c.folego>.35)c.arfando=false;
    let v=c.agachado?VEL.agachado:corre?VEL.trote+(VEL.correr-VEL.trote)*c.correndo:VEL.andar;
    if(q.v)v=q.v;if(q.mirar)v=Math.min(v,1.05);if(c.estado==='defesa')v=1;if(c.estado==='pouso')v*=c.impacto>.6?.25:.8;if(c.vida===1&&(p.vida||2)>1)v*=.93;
    const anda=LIVRES.has(c.estado);let tx=anda?mx*v*rapidez:0,tz=anda?mz*v*rapidez:0;
    // sem mira, primeiro vira e depois acelera: ninguém dá meia-volta deslizando de lado
    if(anda&&n>.1&&!(q.encara!==undefined&&(q.mirar||c.estado==='defesa'))){const k=lim((-Math.sin(c.r)*mx-Math.cos(c.r)*mz)/n*.75+.35,.08,1);tx*=k;tz*=k}
    if(c.estado==='ataque'&&c.te>(p.golpeEm||.28)-.14&&c.te<(p.golpeEm||.28)+.06){tx=-Math.sin(c.r)*1.5;tz=-Math.cos(c.r)*1.5}
    if(c.estado!=='ar'&&c.estado!=='transpor'){const ex=tx-c.vx,ez=tz-c.vz,e=Math.hypot(ex,ez),freia=n<.1||!anda,a=(freia?(anda?7:11):corre?6:5.5)*(p.agil||1)*dt,k=e>a?a/e:1;c.vx+=ex*k;c.vz+=ez*k}
    // corpo gira para onde vai; com mira ou defesa, encara a câmera e anda de lado
    const antes=c.r,vel=Math.hypot(c.vx,c.vz);let quer=c.r;
    if(q.encara!==undefined&&(q.mirar||c.estado==='defesa'))quer=q.encara;else if(anda&&n>.1)quer=Math.atan2(-mx,-mz);
    const falta=ang(quer-c.r),taxa=(vel>2.6?5:6.5)*(p.agil||1);if(anda)c.r+=lim(falta*Math.min(1,dt*10),-taxa*dt,taxa*dt);
    c.giro+=(ang(c.r-antes)/Math.max(dt,1e-4)-c.giro)*Math.min(1,dt*10);
    // deslocamento e colisão
    const px=c.x,pz=c.z;
    if(c.estado==='transpor'){const k=lim(c.te/c.dur,0,1),s=k*k*(3-2*k);c.x=c.de[0]+(c.para[0]-c.de[0])*s;c.z=c.de[1]+(c.para[1]-c.de[1])*s;c.y=Math.sin(Math.PI*lim(k*1.08,0,1))*Math.max(0,c.altura-.28);
      if(k>=1){c.y=0;const f=1.4;c.vx=-Math.sin(c.r)*f;c.vz=-Math.cos(c.r)*f;c.impacto=.35;c.estado='chao';entra(c,'pouso',.16);ev.push('pouso')}}
    else{const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;if(mundo.livre(nx,c.z))c.x=nx;else c.vx*=.2;if(mundo.livre(c.x,nz))c.z=nz;else c.vz*=.2}
    if(c.estado==='ar'){
      if(c.fase==='impulso'){if(c.te>.11){c.fase='voo';c.vy=3.25;ev.push('salto')}}
      else{c.vy-=G*dt;c.y+=c.vy*dt;if(c.y<=0){c.impacto=lim(-c.vy/5,0,1);c.y=0;c.vy=0;c.estado='chao';entra(c,'pouso',.12+c.impacto*.18);ev.push('pouso')}}}
    c.vel=dt?Math.hypot(c.x-px,c.z-pz)/dt:0;c.andado+=c.vel*dt;
    if(c.estado==='ataque'&&!c.bateu&&c.te>(p.golpeEm||.28)){c.bateu=true;ev.push('golpe')}
    if(c.dur&&c.te>=c.dur&&['pouso','ataque','atingido','atordoado','interagir','levantar'].includes(c.estado)){const era=c.estado;sai(c);ev.push('fim:'+era)}
    return ev};
  // golpe recebido: defesa de frente segura; senão perde vida, e sem vida cai
  const ferir=(c,dx,dz)=>{const frente=(-Math.sin(c.r)*-dx+-Math.cos(c.r)*-dz)>.2;
    if(c.estado==='defesa'&&frente&&c.folego>.15){c.folego=Math.max(0,c.folego-.45);entra(c,'atordoado',.5);c.vx=dx*2.2;c.vz=dz*2.2;return'defendeu'}
    c.vida--;c.vx=dx*3;c.vz=dz*3;c.y=0;c.vy=0;if(c.vida<=0){c.vida=0;entra(c,'caido',0,true);return'caiu'}
    entra(c,'atingido',.55,true);c.impulsoAte=2.2;c.folego=Math.max(c.folego,.5);return'ferido'};
  const levanta=c=>{c.vida=1;c.folego=.6;c.estado='levantar';c.te=0;c.dur=1.1};
  // campo de distâncias numa grade: cada agente desce o campo até o destino, contornando os móveis
  // `livre.lim` dá os limites do mapa e `livre.versao` avisa quando algo mudou; assim a grade de obstáculos é calculada uma vez só
  const campo=(ax,az,livre)=>{const P=.22,L=livre.lim||{x0:-2.2,x1:2.2,z0:-37.6,z1:2.6},X0=L.x0,Z0=L.z1,NX=Math.ceil((L.x1-L.x0)/P)+1,NZ=Math.ceil((L.z1-L.z0)/P)+1,d=new Int16Array(NX*NZ).fill(-1),cel=(x,z)=>[lim(Math.round((x-X0)/P),0,NX-1),lim(Math.round((Z0-z)/P),0,NZ-1)];
    let gr=livre.grade;if(!gr||gr.v!==livre.versao||gr.m.length!==NX*NZ||livre.versao===undefined){gr={v:livre.versao,m:new Int8Array(NX*NZ)};livre.grade=gr}
    const ok=(i,j)=>{if(i<0||j<0||i>=NX||j>=NZ)return false;const n=j*NX+i;if(!gr.m[n])gr.m[n]=livre(X0+i*P,Z0-j*P)?1:2;return gr.m[n]===1};
    let[gi,gj]=cel(ax,az);if(!ok(gi,gj)){let m=1e9,bi=gi,bj=gj;for(let j=Math.max(0,gj-6);j<=Math.min(NZ-1,gj+6);j++)for(let i=Math.max(0,gi-12);i<=Math.min(NX-1,gi+12);i++)if(ok(i,j)){const q=(i-gi)**2+(j-gj)**2;if(q<m){m=q;bi=i;bj=j}}gi=bi;gj=bj}
    const fila=new Int32Array(NX*NZ);let a=0,b=1;fila[0]=gj*NX+gi;d[fila[0]]=0;
    while(a<b){const k=fila[a++],i=k%NX,j=(k/NX)|0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+u,y=j+v;if(x<0||y<0||x>=NX||y>=NZ)continue;const m=y*NX+x;if(d[m]<0&&ok(x,y)){d[m]=d[k]+1;fila[b++]=m}}}
    return{dist:(x,z)=>{const[i,j]=cel(x,z);return d[j*NX+i]*P},
      rumo:(x,z)=>{const[i,j]=cel(x,z);let m=1e9,r=null;for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const X=i+u,Y=j+v;if((!u&&!v)||X<0||Y<0||X>=NX||Y>=NZ)continue;const e=d[Y*NX+X];if(e<0)continue;
          let reto=true;for(let k=1;k<4&&reto;k++)reto=ok(i+Math.round(u*k/3),j+Math.round(v*k/3))||(k<2&&!ok(i,j));if(!reto)continue;
          const c=e+Math.hypot(u,v)*.35;if(c<m){m=c;r=[X0+X*P-x,Z0-Y*P-z]}}if(!r)return[0,0];const n=Math.hypot(...r)||1;return[r[0]/n,r[1]/n]}}};
  return Object.freeze({criar,passo,ferir,levanta,entra,sai,campo,ang,lim,VEL,PRIO});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Movimento;
