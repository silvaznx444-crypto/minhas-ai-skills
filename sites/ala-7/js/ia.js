// ---------- inteligência: o Chiado caça, a turma acompanha, foge e socorre (sem DOM nem THREE) ----------
const IA=(()=>{
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),{ang,campo,entra,ferir}=Movimento;
  const vai=(e,x,z,livre,cada=.45)=>{const i=e.ia;if(!i.campo||i.t-i.tc>cada||Math.hypot(x-i.ax,z-i.az)>1.4){i.campo=campo(x,z,livre);i.tc=i.t;i.ax=x;i.az=z}return i.campo.rumo(e.c.x,e.c.z)};
  // ouve: {x,z,forca} é o último barulho feito pela turma
  const nota=(m,alvo,mundo)=>{const c=alvo.c;if(c.vida<=0||c.estado==='escondido'||c.estado==='levado')return 0;const d=dist(m.c,c);
    let raio=c.agachado?(alvo.luz?3.6:2.4):alvo.luz?9:6;raio*=alvo.perfil.ruido<1?.75:1;const dx=c.x-m.c.x,dz=c.z-m.c.z,frente=(-Math.sin(m.c.r)*dx-Math.cos(m.c.r)*dz)/(d||1);
    raio*=(mundo.vista||1)*(mundo.lider&&alvo!==mundo.lider?.6:1);if(d<1.5&&mundo.ve(m.c,c))return 3;if(frente<-.15||d>raio||!mundo.ve(m.c,c))return 0;return 1+1/d};
  const monstro=(e,turma,mundo,som,dt)=>{const i=e.ia,c=e.c;i.t=(i.t||0)+dt;i.modo=i.modo||'dorme';i.tm=(i.tm||0)+dt;const muda=m=>{if(i.modo!==m){i.modo=m;i.tm=0;i.campo=null}},q={},ev=[];
    if(i.modo==='dorme')return{q,ev};
    if(c.estado==='atordoado'){i.preso=null;return{q,ev}}
    if(i.preso&&i.preso.eixo&&i.preso.aberta){i.preso=null;i.quebra=0;i.campo=null}
    if(i.preso){i.quebra=(i.quebra||0)+dt;c.r+=ang(Math.atan2(-(i.preso.x-c.x)*(i.preso.eixo?1:.2),-(i.preso.z-c.z))-c.r)*Math.min(1,dt*6);if(c.estado==='chao'&&i.quebra%1.1<dt)entra(c,'ataque',1);if(i.quebra>(i.preso.eixo?1.9:2.7)){ev.push(['quebrou',i.preso]);i.preso=null;i.quebra=0;i.campo=null}return{q,ev}}
    if(i.modo==='caca'&&!i.alvo)muda('ronda');
    // depois de acertar alguém ele recua para longe, meio cego: a turma ganha tempo para se levantar
    if(i.modo==='descansa'){if(i.tm>2.6){muda('ronda');const p=mundo.longe?mundo.longe():{x:0,z:c.z<-18?0:-34};i.rx=p.x;i.rz=p.z;i.para=0;i.cego=i.t+7}return{q,ev}}
    // o que segura o monstro pode ser uma estante caída ou uma porta fechada
    // escolhe quem perseguir: prefere continuar no mesmo alvo
    const cego=i.cego>i.t;let best=null,m=0;if(!cego)for(const a of turma){let n=nota(e,a,mundo);if(n&&a===i.alvo)n+=.6;if(n>m){m=n;best=a}}
    if(best){if(i.modo!=='caca')ev.push(['viu',best]);muda('caca');i.alvo=best;i.visto=i.t;i.ux=best.c.x;i.uz=best.c.z}
    else if(!cego&&som&&som.t>(i.ouviu||-1)&&dist(c,som)<som.forca&&i.modo!=='caca'){i.ouviu=som.t;i.sx=som.x;i.sz=som.z;muda('investiga')}
    if(i.modo==='caca'){const a=i.alvo.c;if(a.estado==='escondido'&&i.t-i.visto<.9&&dist(c,a)<3){/* viu entrar */i.ux=a.x;i.uz=a.z;if(dist(c,a)<1.35){ev.push(['arrancou',i.alvo]);i.visto=i.t}}
      if(i.t-i.visto>3.2||a.vida<=0){muda('investiga');i.sx=i.ux;i.sz=i.uz}
      else{const d=dist(c,{x:i.ux,z:i.uz});if(d>.9){const[x,z]=vai(e,i.ux,i.uz,mundo.livreM,.3);q.dx=x;q.dz=z}q.v=2.85*(mundo.passo||1);
        if(best&&dist(c,a)<1.55&&c.estado==='chao'){entra(c,'ataque',1.15);c.r=Math.atan2(-(a.x-c.x),-(a.z-c.z));c.bateu=false}}}
    if(i.modo==='investiga'){const d=dist(c,{x:i.sx,z:i.sz});if(d<1||i.tm>9){if(i.tm>1.5&&(i.olhou=(i.olhou||0)+dt)>2){i.olhou=0;muda('ronda')}}else{const[x,z]=vai(e,i.sx,i.sz,mundo.livreM);q.dx=x;q.dz=z}q.v=1.7}
    if(i.modo==='ronda'){if(i.rx===undefined||dist(c,{x:i.rx,z:i.rz})<.9||i.tm>18){const p=mundo.ponto?mundo.ponto(c):{x:(mundo.sorte()-.5)*2,z:1-mundo.sorte()*36};i.rx=p.x;i.rz=p.z;i.tm=0;i.para=mundo.sorte()*1.6}
      if((i.para=(i.para||0)-dt)<=0){const[x,z]=vai(e,i.rx,i.rz,mundo.livreM);q.dx=x;q.dz=z}q.v=cego?2.1:1.15}
    if((q.dx||q.dz)){const b=mundo.barra(c.x,c.z,q.dx,q.dz,.75);if(b){i.preso=b;i.quebra=0}}
    return{q,ev}};
  // o diretor fala com o monstro só por aqui: uma região vaga para rondar, ou "vá para longe"
  const dica=(m,d,mundo)=>{const i=m.ia;if(!d||i.modo==='dorme'||i.modo==='descansa'||i.preso||i.modo==='caca'&&!(d.longe&&i.alvo&&dist(m.c,i.alvo.c)>3))return false;if(d.longe){i.cego=i.t+9;i.alvo=null}i.modo='ronda';i.tm=0;i.para=0;i.campo=null;if(d.longe){const p=mundo.longe();i.rx=p.x;i.rz=p.z}else{i.rx=d.x;i.rz=d.z}return true};
  const golpeia=(m,turma)=>{const c=m.c,ev=[];for(const a of turma){const d=dist(c,a.c);if(d>1.75||a.c.vida<=0||['escondido','caido','levado','transpor','levantar'].includes(a.c.estado))continue;const dx=(a.c.x-c.x)/(d||1),dz=(a.c.z-c.z)/(d||1);if(-Math.sin(c.r)*dx-Math.cos(c.r)*dz<.35)continue;
      const r=ferir(a.c,dx,dz);ev.push([r,a]);if(r==='defendeu')entra(c,'atordoado',1.1,true);else{m.ia.modo='descansa';m.ia.tm=0;m.ia.alvo=null;m.ia.preso=null}break}return ev};
  const parceiro=(e,lider,turma,m,mundo,ordem,dt)=>{const i=e.ia,c=e.c,q={};i.t=(i.t||0)+dt;if(c.vida<=0||c.estado==='levado')return q;const n=turma.indexOf(e),dm=m.some?99:dist(c,m.c),caca=m.ia.modo==='caca'&&!m.some;
    const ferido=turma.find(a=>a!==e&&a.c.estado==='caido');
    // quem está mais perto e longe do monstro vai socorrer
    if(ferido&&dist(m.c,ferido.c)>6.5&&!turma.some(b=>b!==e&&b!==lider&&b.c.vida>0&&b.c.estado!=='caido'&&dist(b.c,ferido.c)<dist(c,ferido.c)-.05)){const d=dist(c,ferido.c);if(d<1){q.socorre=ferido;return q}const[x,z]=vai(e,ferido.c.x,ferido.c.z,mundo.livre);return{dx:x,dz:z,correr:d>3,agachar:false}}
    if(caca&&dm<6.5){i.foge=i.t+1.6}
    if(i.foge>i.t){if(!i.fz||i.t>i.tf){const p=mundo.fuga?mundo.fuga(c,m.c):null;if(p){i.fx=p.x;i.fz=p.z}else{const s=c.z<m.c.z?-1:1;let z=c.z+s*9;if(z>1.6||z<-35)z=m.c.z-s*8;i.fz=Math.max(-35,Math.min(1.6,z));i.fx=(m.c.x>0?-1:1)*1.1}i.tf=i.t+2.2}
      const[x,z]=vai(e,i.fx,i.fz,mundo.livre,.4);q.dx=x;q.dz=z;q.correr=true;q.agachar=false;if(dm<1.9&&e.perfil.id==='caio'&&c.folego>.5&&m.c.estado==='chao')q.atacar=true;if(mundo.barra(c.x,c.z,x,z,.8))q.pular=true;return q}
    i.fz=null;
    if(ordem==='espera')return{agachar:true};
    const lug=[[-.75,1.25],[.8,1.45],[-.55,2.5],[.6,2.9]][n],s=Math.sin(lider.c.r),k=Math.cos(lider.c.r),ax=lider.c.x+lug[0]*k+lug[1]*s,az=lider.c.z-lug[0]*s+lug[1]*k,pt=mundo.junto?mundo.junto(lider.c,ax,az):{x:Math.max(-1.6,Math.min(1.6,ax)),z:Math.max(-35,Math.min(2,az))},X=pt.x,Z=pt.z,d=dist(c,pt);
    i.anda=i.anda?d>.45:d>1.15;q.agachar=lider.c.agachado;
    if(i.anda){const[x,z]=vai(e,X,Z,mundo.livre),f=Math.min(1,.45+d*.3);q.dx=x*f;q.dz=z*f;q.correr=d>4||(lider.c.correndo>.3&&d>1.8);if(d>4)q.agachar=false;if(mundo.barra(c.x,c.z,x,z,.8))q.pular=true}
    return q};
  // empurra corpos que se sobrepõem
  const separa=(l,livre)=>{for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const p=l[a],q=l[b];if([p,q].some(e=>['escondido','levado','caido','transpor'].includes(e.c.estado)||e.some))continue;const r=p.perfil.monstro||q.perfil.monstro?.78:.52,dx=q.c.x-p.c.x,dz=q.c.z-p.c.z,d=Math.hypot(dx,dz)||.01;if(d<r){const f=(r-d)/2/d,A=q.perfil.monstro?2:p.perfil.monstro?0:1;for(const[e,s]of[[p,-A],[q,2-A]]){const x=e.c.x+dx*f*s,z=e.c.z+dz*f*s;if(livre(x,e.c.z))e.c.x=x;if(livre(e.c.x,z))e.c.z=z}}}};
  return Object.freeze({monstro,golpeia,dica,parceiro,separa,dist});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=IA;
