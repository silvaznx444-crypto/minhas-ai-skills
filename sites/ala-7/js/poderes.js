// ---------- poderes: uma habilidade ativa por personagem (sem DOM nem THREE) ----------
const Poderes=(()=>{
  const LISTA={
    nico:{nome:'Interferência',espera:45,sobre:'Nico embaralha o sinal: o Chiado perde vocês de vista.'},
    iris:{nome:'Gravador',espera:35,sobre:'Íris deixa a fita tocando no chão. O Chiado vai atrás da voz.'},
    caio:{nome:'Fôlego extra',espera:30,sobre:'Caio corre mais por alguns segundos, sem cansar.'},
    zelia:{nome:'Curto-circuito',espera:50,sobre:'Zélia estoura as luzes: tudo clareia e o Chiado fica cego.'}};
  // devolve o efeito, ou null se ainda estiver recarregando ou se a pessoa não puder agir
  const usa=(e,t,ritmo=1)=>{const p=LISTA[e.perfil.id];if(!p||e.c.vida<=0||!['chao','defesa','pouso','escondido'].includes(e.c.estado)||(e.recarga||0)>t)return null;if(e.c.estado==='escondido'&&e.perfil.id!=='nico')return null;e.recarga=t+p.espera*ritmo;return{id:e.perfil.id,...p}};
  const falta=(e,t)=>Math.max(0,Math.ceil((e.recarga||0)-t));
  return Object.freeze({LISTA,usa,falta})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Poderes;
