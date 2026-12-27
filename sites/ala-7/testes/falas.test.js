const t=require('node:test'),a=require('node:assert'),F=require('../js/falas.js'),{Script}=require('node:vm');
t('todo evento tem fala para os quatro',()=>{for(const k in F.F)for(const q of['nico','iris','caio','zelia'])a.ok(F.F[k][q]?.length,k+q)});
t('conversa espera o silêncio e não repete até esgotar',()=>{const s=F.criar(),v=[];for(let i=0;i<3;i++)v.push(F.diz(s,'quieto','iris',i*10,()=>0).texto);a.equal(new Set(v).size,3);a.equal(F.diz(s,'quieto','iris',21,()=>0),null)});
t('imitação só com o Chiado rondando a média distância',()=>{const s=F.criar(),e={vivos:['nico'],calmo:false,distM:10,ronda:true};a.equal(F.quadro(s,10,e,()=>0),null);a.equal(F.quadro(s,46,{...e,distM:2},()=>0),null);a.ok(F.quadro(s,46,e,()=>0).falso);a.equal(F.quadro(s,60,e,()=>0),null)});
