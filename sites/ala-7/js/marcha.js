// ---------- marcha: mistura passadas gravadas de pessoas reais (passadas.js) ----------
// Tudo sai em eixos do modelo (x esquerda, y cima, z frente) e em comprimentos de perna; animacao.js aplica nos ossos.
const Marcha=(()=>{
  const NQ=19,TAM=NQ*4+11,clipes={};
  for(const n in PASSADAS){const c=PASSADAS[n],b=atob(c.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const s=new Int16Array(u.buffer),f=new Float32Array(s.length);for(let i=0;i<s.length;i++)f[i]=s[i]/8000;const ap=[9,10].map(z=>{const g=i=>f[(((i%c.n)+c.n)%c.n)*TAM+NQ*4+z]>.5;let a=0,d=0;for(let i=0;i<c.n;i++)if(g(i)&&!g(i-1)){let k=0;while(k<c.n&&g(i+k))k++;if(k>d){d=k;a=i}}return{meio:((a+(d-1)/2)/c.n)%1,d:d/c.n}});clipes[n]={...c,f,ap,v:c.L/c.T}}
  // pernas: na corrida mais rápida o pé fica menos tempo no chão (mais voo), em vez de esticar o apoio
  const PE=[[13,14,15],[16,17,18]];
  const amostra=(c,fase,z)=>{const x=((fase%1)+1)%1*c.n,i=Math.floor(x)%c.n,j=(i+1)%c.n,k=x-Math.floor(x);return[c.f[i*TAM+z],c.f[j*TAM+z],k]};
  const torce=(c,fase,i,rz)=>{const{meio,d}=c.ap[i],d1=d*rz;let x=((fase-meio)%1+1.5)%1-.5;const a=Math.abs(x),s=Math.sign(x);return meio+(a<d1/2?x/rz:s*(d/2+(a-d1/2)*(1-d)/(1-d1)))};
  // soma um clipe, com peso w, ao acumulador (giros alinhados no mesmo hemisfério)
  const soma=(o,c,fase,w,kx,kz,rz=1)=>{if(w<.001)return;const fp=rz===1?null:[torce(c,fase,0,rz),torce(c,fase,1,rz)],dono=z=>z>=NQ*4?(z<NQ*4+3?-1:z<NQ*4+6?0:z<NQ*4+9?1:z-NQ*4-9):z>=16*4?1:z>=13*4?0:-1;const x=((fase%1)+1)%1*c.n,i=Math.floor(x)%c.n,j=(i+1)%c.n,k=x-Math.floor(x),a=i*TAM,b=j*TAM,f=c.f;
    for(let q=0;q<NQ;q++){const n=q*4,D=fp?dono(n):-1,P=[0,0,0,0].map((_,z)=>D<0?[f[a+n+z],f[b+n+z],k]:amostra(c,fp[D],n+z));let d=0,e=0;for(let z=0;z<4;z++)d+=P[z][0]*P[z][1];const sg=d<0?-1:1;const X=[0,0,0,0];for(let z=0;z<4;z++){X[z]=P[z][0]*(1-P[z][2])+P[z][1]*sg*P[z][2];e+=X[z]*o[n+z]}const S=e<0?-w:w;for(let z=0;z<4;z++)o[n+z]+=X[z]*S}
    const kk=Math.sqrt(Math.min(1.25,Math.max(kx,kz)));for(let z=0;z<11;z++){const D=fp?dono(NQ*4+z):-1,[g0,g1,kq]=D<0?[f[a+NQ*4+z],f[b+NQ*4+z],k]:amostra(c,fp[D],NQ*4+z),v=g0*(1-kq)+g1*kq,m=z<9?(z%3==0?(z?kx:1):z%3==2?kz:z<3?1:kk):1;
      // pés: só o deslocamento na direção do passo estica; a largura fica
      o[NQ*4+z]+=w*v*(z%3==0&&z<9&&kx===1?1:m)}};
  const POT=.5;
  // e: {ph}, v em pernas/s, ux/uz direção, w mover, cor correr, ag agachado
  const pose=(p,e,o,t,{v,ux,uz,w,cor,ag},perna)=>{o.fill(0);const N=ELENCO_CLIPES[p.id],C=n=>clipes[n],W=[],bota=(n,peso,lado)=>{if(peso>.001)W.push([C(n),peso,lado])};
    const f=Math.max(0,uz)**2,b=Math.max(0,-uz)**2,l=Math.max(0,ux)**2,r=Math.max(0,-ux)**2;
    bota(N[0],w*f*(1-cor)*(1-ag),0);bota(N[1],w*f*cor*(1-ag),0);bota('Crouched_FW',w*f*ag,0);bota('Neutral_BW',w*b,0);bota('Neutral_SW+',w*l,1);bota('Neutral_SW-',w*r,1);
    let L=0,s=0;for(const c of W){c[3]=Math.max(.35,Math.min(c[0]===C(N[1])?1.75:c[2]?1.08:1.5,(v/c[0].v)**(c[0]===C(N[1])?.62:POT)));L+=c[0].L*c[3]*c[1];s+=c[1]}
    for(const c of W){const corre=c[0]===C(N[1])&&c[3]>1,k=corre?1+(c[3]-1)*.3:c[3];soma(o,c[0],e.ph,c[1],c[2]?k:1,c[2]?1:k,corre?k/c[3]:1)}
    const id=1-s;if(id>.001){const T=C(N[2]),A=C('Crouched_ID');soma(o,T,t/T.T+(p.base||1),id*(1-ag),1,1);soma(o,A,t/A.T,id*ag,1,1)}
    for(let q=0;q<NQ;q++){const n=q*4,h=Math.hypot(o[n],o[n+1],o[n+2],o[n+3])||1;for(let z=0;z<4;z++)o[n+z]/=h}
    return s>.001?L/s:1};
  return{pose,TAM,NQ,clipes}})();
