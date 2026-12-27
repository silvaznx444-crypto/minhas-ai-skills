// ---------- noites: cada noite muda uma regra da ala (sem DOM nem THREE) ----------
const Noites=(()=>{
  const BASE={luz:1,passos:1,recarga:1,imita:1,vista:1,trancas:false};
  const LISTA=Object.freeze([
    {nome:'Primeira escuta',aviso:'Achem as três válvulas de rádio. Façam pouco barulho.'},
    {nome:'Apagão',aviso:'A força caiu. No escuro o Chiado também enxerga menos.',luz:.3,vista:.8},
    {nome:'Vidro no chão',aviso:'Hoje todo passo ecoa mais longe. Agachem perto dele.',passos:1.45},
    {nome:'Vozes emprestadas',aviso:'O Chiado vai imitar vocês o tempo todo. Desconfiem.',imita:.35},
    {nome:'Portas fechadas',aviso:'Todas as portas amanheceram fechadas, e os aparelhos demoram mais a voltar.',trancas:true,recarga:1.35}].map(n=>Object.freeze({...BASE,...n})));
  // depois da quinta, as regras voltam a girar sem repetir a noite de estreia
  const de=n=>LISTA[n<=LISTA.length?Math.max(0,n-1):1+(n-2)%(LISTA.length-1)];
  return Object.freeze({LISTA,de})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Noites;
