// ---------- falas: cada pessoa comenta o que acontece, e o Chiado imita (sem DOM nem THREE) ----------
const Falas=(()=>{
  const F={
    quieto:{nico:['Esse chiado tem ritmo. Parece até respiração.','Canal nove, alguém na escuta? Não. Melhor assim.','Se eu sair daqui, vendo o rádio e compro uma bicicleta.'],
      iris:['Estou gravando tudo. Alguém precisa acreditar na gente.','As datas nas fichas pulam uma semana inteira.','Pisem onde eu piso. Vidro faz barulho.'],
      caio:['Já tirei gente do mar à noite. Isto aqui é pior.','Fiquem juntos. Quem se separa afunda.','Dezessete segundos sem barulho. Estou contando.'],
      zelia:['Trinta anos de fiação e nunca vi tomada com pulso.','Essa parede está quente. Não encostem.','Lâmpada que pisca eu conserto. Essa aí está piscando para alguém.']},
    visto:{nico:['Ele viu a gente! Corre!'],iris:['Corram, corram!'],caio:['Comigo, agora!'],zelia:['Pernas, minha gente!']},
    ferido:{nico:['Ai! Minhas costas!'],iris:['Ele me pegou de raspão!'],caio:['Aguento. Continuem!'],zelia:['Já levei choque pior!']},
    caiu:{nico:['Não consigo levantar… alguém!'],iris:['Me ajudem, por favor!'],caio:['Perdi as pernas. Venham rápido.'],zelia:['Caí. E não foi de velha!']},
    socorrido:{nico:['Valeu. Te devo um rádio.'],iris:['Obrigada. Vamos sair daqui.'],caio:['De pé. Segue o plano.'],zelia:['Mão firme, a sua. Obrigada.']},
    valvula:{nico:['Essa vibra na mesma nota das outras!'],iris:['Mais uma. Está esfriando aqui ou sou eu?'],caio:['Peguei. Ele ouviu isso, com certeza.'],zelia:['Encaixe antigo. Ainda dá luz.']},
    fuga:{nico:['A porta do fim! É agora!'],iris:['Não olhem para trás!'],caio:['Todo mundo para a saída!'],zelia:['Anda, que essa luz não dura!']},
    isca:{nico:['Boa, Íris!'],iris:['Que ele fique com a minha voz.'],caio:['Ele caiu na isca. Vai!'],zelia:['Esperta, essa menina.']}};
  // o Chiado copia a voz de alguém; quem presta atenção percebe que a pessoa está do seu lado
  const IMITA=['Vem cá, achei a saída.','Pode vir. Ele já foi embora.','Me ajuda, estou aqui na sala.','Por que vocês me deixaram?','Apaga a lanterna e vem.','Está tudo bem. Chega mais perto.'];
  const criar=()=>({livre:0,usadas:{},prox:25,imita:45});
  const sorteia=(s,l,k,r)=>{const u=s.usadas[k]||(s.usadas[k]=[]);let o=l.filter(x=>!u.includes(x));if(!o.length){u.length=0;o=l}const f=o[Math.floor(r()*o.length)];u.push(f);return f};
  // evento urgente fala na hora; conversa só quando há silêncio
  const diz=(s,tipo,quem,t,r=Math.random)=>{const l=F[tipo]?.[quem];if(!l||tipo==='quieto'&&t<s.livre)return null;if(tipo!=='quieto'&&t<s.livre-3)return null;s.livre=t+5;return{quem,texto:sorteia(s,l,tipo+quem,r)}};
  const quadro=(s,t,{vivos,calmo,distM,ronda,ritmo=1},r=Math.random)=>{
    if(ronda&&t>s.imita&&distM>5&&distM<20&&vivos.length&&t>s.livre){s.imita=t+(50+r()*50)*ritmo;s.livre=t+5;return{quem:vivos[Math.floor(r()*vivos.length)],texto:sorteia(s,IMITA,'imita',r),falso:true}}
    if(calmo&&t>s.prox&&vivos.length){s.prox=t+32+r()*30;return diz(s,'quieto',vivos[Math.floor(r()*vivos.length)],t,r)}
    return null};
  return Object.freeze({F,IMITA,criar,diz,quadro})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Falas;
