const t=require('node:test'),a=require('node:assert'),D=require('../js/diretor.js');
const roda=(d,e,s,f)=>{for(let i=0;i<s*30;i++){D.quadro(d,typeof e=='function'?e(i/30):e,1/30,()=>.5);f?.(d)}return d};
const b={x:0,z:-10,itens:1,ativo:true,distM:20,cacando:false};
t('depois de calmaria, aperta e dá só uma região vaga',()=>{const d=D.criar(),dicas=[];roda(d,b,60,d=>d.dica&&dicas.push(d.dica));a.equal(d.fase,'aperta');a.ok(dicas.length>=2&&dicas.length<8)});
t('pressão alta leva a folga, e a folga manda o monstro embora uma vez',()=>{const d=D.criar();roda(d,b,40);roda(d,{...b,distM:3,cacando:true},25);a.ok(d.pressao>.8);let n=0;roda(d,{...b,distM:5},2,d=>{if(d.dica?.longe){n++;d.mandou=true}});a.equal(d.fase,'folga');a.equal(n,1);roda(d,b,45);a.notEqual(d.fase,'folga')});
t('desligado, zera',()=>{const d=D.criar();d.pressao=.5;roda(d,{...b,ativo:false},10);a.equal(d.pressao,0)});
