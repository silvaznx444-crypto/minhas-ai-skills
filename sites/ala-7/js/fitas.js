// ---------- fitas: seis gravações escondidas que contam a história da ala (sem DOM nem THREE) ----------
const Fitas=(()=>{
  const LISTA=Object.freeze([
    {id:'f1',titulo:'Turno 1, dra. Helena Prado',texto:'“Os receptores captaram uma voz antes de ligarmos a antena. Era a minha, dizendo esta mesma frase.”'},
    {id:'f2',titulo:'Manutenção, bloco C',texto:'“Quem cala o corredor passa por ele. Agachado e de lanterna apagada, a coisa quase encostou em mim e não me viu.”'},
    {id:'f3',titulo:'Sala de escuta, 3h12',texto:'“Ele não caça pessoas. Caça som. Deixamos um rádio ligado na enfermaria e ele ficou lá a noite inteira.”'},
    {id:'f4',titulo:'Recado para Zélia',texto:'“Você avisou que a fiação puxava mais energia do que a ala gastava. Alguém está do outro lado da tomada.”'},
    {id:'f5',titulo:'Fita sem etiqueta',texto:'“Fechem as portas. Ele abre todas, mas cada uma custa dois segundos. Dois segundos é muita coisa.”'},
    {id:'f6',titulo:'Última gravação, dra. Helena Prado',texto:'“O Chiado é tudo o que já foi gravado aqui, tentando falar ao mesmo tempo. Se as três válvulas tocarem juntas, ele enfim ouve silêncio.”'}].map(Object.freeze));
  // lugares fixos por partida: os pontos que as válvulas não usam, bem espalhados
  const lugares=(pontos,ocupados)=>{const livres=pontos.filter(p=>!ocupados.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.4)).sort((a,b)=>(a.sala==='corredor')-(b.sala==='corredor')||a.x*7.3%1-b.x*7.3%1);
    const s=[],usadas={};for(const volta of[1,2,9])for(const p of livres)if(s.length<LISTA.length&&!s.includes(p)&&(usadas[p.sala]||0)<volta){usadas[p.sala]=(usadas[p.sala]||0)+1;s.push(p)}
    return LISTA.map((f,i)=>s[i]?{...f,x:s[i].x,z:s[i].z}:null).filter(Boolean)};
  return Object.freeze({LISTA,lugares})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fitas;
