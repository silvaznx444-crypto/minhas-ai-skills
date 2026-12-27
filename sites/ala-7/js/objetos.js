// ---------- objetos interativos: armários (esconder) e estantes (derrubar no caminho do Chiado) ----------
const ferro=M(0x2c3f3b,.62,.35),ferroE=M(0x24302d,.7,.4),papelao=M(0x6f5433,.95),frasco=M(0x3a5c4c,.2,.1),listra=M(0x8f3b22,.6,.2);
const armarios=[[-1,-11.75],[1,-21.55],[-1,-27.1],[-1,-33]].map(([s,z])=>{const g=new T.Group();g.position.set(s*2.02,0,z);g.rotation.y=-s*Math.PI/2;S.add(g);
  add(g,box(.78,2.05,.5),ferro,0,1.03,0);for(const k of[-1,1]){add(g,box(.36,1.92,.03),ferro,k*.19,1.03,.26);for(let i=0;i<4;i++)add(g,box(.2,.012,.012),ferroE,k*.19,1.62+i*.05,.28);add(g,box(.02,.16,.03),steel,k*.045,1.05,.285)}
  add(g,box(.7,.09,.012),listra,0,1.9,.28);return{x:s*2.02,z,s,px:s*1.42}});
const estantes=[[1,-11.35],[-1,-22.75],[1,-33.4]].map(([s,z])=>{const g=new T.Group(),mv=new T.Group();g.position.set(s*1.78,0,z);S.add(g);g.add(mv);
  for(const a of[.02,.4])for(const b of[-.42,.42])add(mv,box(.04,2.15,.04),ferroE,s*a,1.075,b);
  for(let i=0;i<5;i++){add(mv,box(.44,.025,.9),ferroE,s*.21,.12+i*.48,0);if(i<4)for(let k=0;k<3;k++){const h=.14+rnd()*.2;rnd()<.55?add(mv,box(.26+rnd()*.1,h,.2+rnd()*.06),papelao,s*.21,.135+i*.48+h/2,-.28+k*.28):add(mv,cyl(.05,.05,h,12),frasco,s*.21,.135+i*.48+h/2,-.28+k*.28)}}
  const ent=new T.Group();S.add(ent);for(let k=0;k<11;k++){const h=.2+rnd()*.24,m=add(ent,box(.26+rnd()*.22,h,.24+rnd()*.2),k%4?papelao:ferroE,-s*(.1+rnd()*1.9)+(k%3?0:s*.9),h/2+(k%3==2?.26:0),z+(rnd()-.5)*.55,0,rnd()*3,(k%3==2?.25:0))}ent.visible=false;
  return{x:0,z,s,g,mv,ent,k:0,caida:false,some:false}});
const estanteQueda=dt=>{for(const e of estantes){if(e.some){if(e.k>-1){e.k=Math.max(-1,e.k-dt*1.6);e.g.position.y=e.ent.position.y=-(1-(e.k+1)/2)*1.6;if(e.k<=-1)e.g.visible=e.ent.visible=false}continue}
  if(e.caida&&e.k<1){e.k=Math.min(1,e.k+dt*(.7+e.k*4.5));e.mv.rotation.z=e.s*e.k*e.k*1.36;e.ent.visible=e.k>.75}}};
const restauraEstantes=()=>estantes.forEach(e=>{e.k=0;e.caida=e.some=false;e.g.visible=true;e.ent.visible=false;e.g.position.y=e.ent.position.y=0;e.mv.rotation.z=0});
