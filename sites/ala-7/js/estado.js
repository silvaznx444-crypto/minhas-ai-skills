// ---------- regras e progresso (sem DOM nem THREE; roda também em Node) ----------
const Estado=(()=>{
  const CHAVE='ala7:v1',INICIO={x:.35,z:-3.4},LIM={x:9,zMin:-37.4,zMax:2.5},RAIO=1.3,FIM_Z=-36;
  const PISTAS=Object.freeze([
    {id:'v1',nome:'Válvula âmbar',x:-1.5,z:-5,texto:'Etiqueta do Instituto Vale Cinza: “Turno da noite. Não responda se o chiado disser o seu nome.”'},
    {id:'v2',nome:'Válvula verde',x:1.6,z:-15.5,texto:'Ficha da sala de escuta: “A Estática não vem de fora. Ela começou quando ligamos os receptores.”'},
    {id:'v3',nome:'Válvula rubra',x:-1.5,z:-29.5,texto:'Bilhete queimado: “Três válvulas na mesma frequência abrem passagem. Ela vai ouvir você chegar.”'}
  ].map(Object.freeze));
  const num=v=>typeof v==='number'&&Number.isFinite(v);

  // aberta é sempre deduzida dos itens: um salvo adulterado não destrava o fim.
  const criar=salvo=>{
    const s=salvo&&typeof salvo==='object'&&salvo.v===1?salvo:{};
    const itens=Array.isArray(s.itens)?PISTAS.map(p=>p.id).filter(id=>s.itens.includes(id)):[];
    const aberta=itens.length===PISTAS.length;
    const ok=num(s.x)&&num(s.z)&&Math.abs(s.x)<LIM.x&&s.z>LIM.zMin&&s.z<LIM.zMax;
    // lugar sorteado de cada válvula nesta partida; sem sorteio valem os lugares de PISTAS
    const lugares={};for(const p of PISTAS){const l=s.lugares?.[p.id];if(Array.isArray(l)&&l.length===2&&l.every(num)&&Math.abs(l[0])<LIM.x&&l[1]>LIM.zMin&&l[1]<LIM.zMax)lugares[p.id]=[l[0],l[1]]}
    const noite=Number.isInteger(s.noite)&&s.noite>0&&s.noite<100?s.noite:1,tempo=num(s.tempo)&&s.tempo>0?Math.min(s.tempo,1e6):0;
    const fitas=Array.isArray(s.fitas)?[...new Set(s.fitas.filter(f=>typeof f==='string'&&/^f[1-6]$/.test(f)))]:[];
    return{v:1,noite,tempo,fitas,lugares,itens,aberta,fim:aberta&&s.fim===true,x:ok?s.x:INICIO.x,z:ok?s.z:INICIO.z};
  };
  const lugar=(e,p)=>{const l=e.lugares?.[p.id];return l?{...p,x:l[0],z:l[1]}:p};
  const faltam=e=>PISTAS.filter(p=>!e.itens.includes(p.id)).map(p=>lugar(e,p));
  // espalha as válvulas: uma em cada terço do mapa, de preferência em salas diferentes
  const sortear=(e,pontos,sorte=Math.random)=>{const l={},usadas=new Set();PISTAS.forEach((p,i)=>{const a=2-i*13,b=a-13,no=pontos.filter(q=>q.z<=a&&q.z>b),c=no.filter(q=>q.sala!=='corredor'&&!usadas.has(q.sala)),op=c.length&&sorte()<.75?c:no;if(op.length){const q=op[Math.floor(sorte()*op.length)];usadas.add(q.sala);l[p.id]=[q.x,q.z]}});return criar({...e,lugares:l})};
  const perto=(e,x,z)=>{
    let melhor=null,d=RAIO;
    for(const p of faltam(e)){const q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;melhor=p}}
    return melhor;
  };
  const coletar=(e,id)=>faltam(e).some(p=>p.id===id)?criar({...e,itens:[...e.itens,id]}):e;
  const concluir=(e,z)=>e.aberta&&!e.fim&&z<FIM_Z?{...e,itens:[...e.itens],fim:true}:e;
  const objetivo=(e,z)=>{
    if(e.fim)return'Você atravessou a Estática. A Ala 7 ficou em silêncio.';
    if(e.aberta)return z<FIM_Z+8?'A Estática cedeu. Atravesse a porta do fim.':'As três válvulas estão em sintonia. Siga até a porta do fim.';
    const f=faltam(e),d=p=>Math.abs(p.z-z),alvo=f.reduce((a,b)=>d(b)<d(a)?b:a);
    const onde=!num(z)||d(alvo)<3?'Há uma por perto.':alvo.z<z?'O sinal vem mais do fundo.':'O sinal vem do lado da entrada.';
    return`Encontre as válvulas de rádio (${e.itens.length}/${PISTAS.length}). ${onde}`;
  };

  // Só acessar localStorage já pode lançar (navegação privada, iframe), por isso fica dentro do try.
  const salvar=e=>{try{localStorage.setItem(CHAVE,JSON.stringify(criar(e)));return true}catch{return false}};
  const carregar=()=>{try{return criar(JSON.parse(localStorage.getItem(CHAVE)))}catch{return criar()}};
  const apagar=()=>{try{localStorage.removeItem(CHAVE);return true}catch{return false}};
  return Object.freeze({PISTAS,criar,lugar,sortear,perto,coletar,objetivo,concluir,salvar,carregar,apagar});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Estado;
