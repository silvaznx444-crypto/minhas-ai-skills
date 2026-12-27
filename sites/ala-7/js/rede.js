// ---------- rede: formato das mensagens e papel de cada aba (sem DOM nem THREE; roda também em Node) ----------
// Quem cria a sala ('host') simula mundo, Chiado e IA. Cada visitante ('cli') simula só o próprio corpo.
// Tudo que chega de outra pessoa é dado não confiável: passa por leCorpo/leAtos/leMundo antes de entrar no jogo.
const Rede=(()=>{
  const Mv=typeof Movimento!=='undefined'?Movimento:require('./movimento.js'),ESTADOS=Object.keys(Mv.PRIO);
  const num=(v,a,b,p=0)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):p,int=(v,a,b,p=0)=>Math.round(num(v,a,b,p)),r2=v=>Math.round((v||0)*100)/100;
  const MODOS=['dorme','ronda','investiga','caca','descansa','procura','escuta','espreita'];
  const corpo=c=>[r2(c.x),r2(c.z),r2(c.y),r2(Mv.ang(c.r)),r2(c.vx),r2(c.vz),ESTADOS.indexOf(c.estado),r2(c.te),r2(c.dur),c.agachado?1:0,c.vida,r2(c.folego),c.fase==='voo'?1:0,r2(c.vel),r2(c.impacto)];
  const leCorpo=a=>{if(!Array.isArray(a)||a.length!==15||!a.every(v=>typeof v==='number'&&Number.isFinite(v)))return null;const e=ESTADOS[a[6]];if(!e||Math.abs(a[0])>9||a[1]>3||a[1]<-39)return null;
    return{x:a[0],z:a[1],y:num(a[2],0,2.5),r:a[3],vx:num(a[4],-6,6),vz:num(a[5],-6,6),estado:e,te:num(a[7],0,600),dur:num(a[8],0,60),agachado:a[9]===1,vida:int(a[10],0,5),folego:num(a[11],0,1),fase:a[12]===1?'voo':'impulso',vel:num(a[13],0,7),impacto:num(a[14],0,1)}};
  // atos: [número crescente, tipo, a, b]; a lista leva os últimos, então perder uma mensagem não perde a ação
  const TIPOS=['golpe','salto','pouso','usa','poder','porta'],USOS=['valvula','fita','socorro','estante'];
  const leAtos=(l,ult)=>Array.isArray(l)?l.slice(-12).filter(a=>Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>ult&&TIPOS.includes(a[1])).sort((a,b)=>a[0]-b[0]):[];
  // sons e falas do anfitrião: [número, 's', nome, x, z, força, id] ou [número, 'f', quem, texto, falso]
  const leLog=(l,ult)=>Array.isArray(l)?l.slice(-16).filter(a=>Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>ult&&(a[1]==='s'&&/^[a-z_]{2,24}$/.test(a[2])||a[1]==='f'&&typeof a[3]==='string')).sort((a,b)=>a[0]-b[0]):[];
  const leMundo=m=>{if(!m||typeof m!=='object'||!Number.isInteger(m.n)||!Array.isArray(m.t)||m.t.length!==4||!Array.isArray(m.m)||!m.e||typeof m.e!=='object')return null;const t=m.t.map(leCorpo),mc=leCorpo(m.m[0]);if(!mc||t.some(c=>!c))return null;
    return{n:m.n,t,m:{c:mc,modo:MODOS.includes(m.m[1])?m.m[1]:'ronda',some:m.m[2]===1,alvo:int(m.m[3],-1,3,-1)},e:m.e,tempo:num(m.tp,0,1e6),
      dono:Array.isArray(m.dn)?[0,1,2,3].map(i=>typeof m.dn[i]==='string'?m.dn[i].slice(0,64):''):['','','',''],seq:[0,1,2,3].map(i=>int(m.sq?.[i],0,1e9)),
      portas:int(m.p,0,65535),est:int(m.s,0,63),isca:Array.isArray(m.i)?[num(m.i[0],-9,9),num(m.i[1],-39,3),num(m.i[2],-7,7)]:null,clarao:num(m.c,0,1),pressao:num(m.d,0,1),caiu:m.f===1,host:int(m.h,-1,3,-1),log:m.l}};
  // vagas: mantém quem já tem personagem, solta quem saiu e dá um livre a quem chegou
  const vagas=(dono,peers,hostI,serve)=>{const d=dono.map(p=>p&&peers.includes(p)?p:'');for(const p of peers)if(!d.includes(p)){const i=[1,2,3,0].find(i=>i!==hostI&&!d[i]&&serve(i));if(i!==undefined)d[i]=p}return d};
  // sala mais antiga vence se duas pessoas disserem que são o anfitrião
  const anfitriao=l=>l.filter(p=>Number.isFinite(p.presence?.h)).sort((a,b)=>a.presence.h-b.presence.h||(a.peer<b.peer?-1:1))[0]||null;
  const R={ESTADOS,corpo,leCorpo,leAtos,leLog,leMundo,vagas,anfitriao,USOS,r2,papel:'',dono:['','','',''],fonte:''};
  // ganchos: vazios até js/online.js ligar; assim o jogo sozinho não depende da rede
  const nada=()=>{};Object.assign(R,{antes:nada,depois:nada,eco:nada,fala:nada,forca:nada,ato:nada,pede:nada});return R})();
if(typeof module!=='undefined'&&module.exports)module.exports=Rede;
