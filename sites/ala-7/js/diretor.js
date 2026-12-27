// ---------- diretor de tensão (sem DOM nem THREE) ----------
// Mede a pressão sobre quem joga e decide quando o Chiado aperta e quando dá folga.
// Ele sabe onde a turma está, mas só entrega ao monstro uma região vaga, nunca a posição exata.
const Diretor=(()=>{
  const criar=()=>({pressao:0,fase:'calma',tf:0,dica:null,quieto:0,quedas:0});
  // e: {distM, visto (o monstro vê alguém), cacando, itens 0..3, ativo, ferido}
  const quadro=(d,e,dt,sorte=Math.random)=>{d.tf+=dt;d.dica=null;if(!e.ativo){d.pressao=Math.max(0,d.pressao-dt*.1);d.fase='calma';d.tf=0;return d}
    const perto=Math.max(0,1-e.distM/11),sobe=e.cacando?.055+.06*perto:perto>0?.012+.05*perto:0,desce=e.distM>13?.035:.008;
    d.pressao=Math.max(0,Math.min(1,d.pressao+(sobe||-desce)*dt));d.quieto=e.distM>12&&!e.cacando?d.quieto+dt:0;
    const vai=f=>{d.fase=f;d.tf=0};
    if(d.fase==='calma'){if(d.quieto>22-e.itens*4||d.tf>34-e.itens*5)vai('aperta')}
    else if(d.fase==='aperta'){d.mandou=false;if(d.pressao>.82&&!e.cacando||d.pressao>.97||d.tf>75&&!e.cacando)vai('folga');
      else if(!e.cacando&&(d.prox=(d.prox||0)-dt)<=0){d.prox=9-e.itens*1.5+sorte()*5;const erro=(6.5-e.itens*1.2)*Math.max(.12,1-d.tf/40);d.dica={x:e.x+(sorte()-.5)*erro,z:e.z+(sorte()-.5)*erro*1.6}}}
    else if(d.fase==='folga'){if(!d.mandou&&(d.prox=(d.prox||0)-dt)<=0){d.prox=.5;d.dica={longe:true}}if(d.tf>16+8*(e.ferido?1:0)&&d.pressao<.45||d.tf>38){d.mandou=false;vai('calma')}}
    return d};
  // quanto o monstro enxerga e corre: aprende com as válvulas, alivia depois de quedas seguidas
  const ajuste=d=>({vista:(d.fase==='folga'?.55:1)*(1-.12*Math.min(3,d.quedas)),passo:1-.05*Math.min(3,d.quedas)});
  return Object.freeze({criar,quadro,ajuste})})();
if(typeof module!=='undefined'&&module.exports)module.exports=Diretor;
