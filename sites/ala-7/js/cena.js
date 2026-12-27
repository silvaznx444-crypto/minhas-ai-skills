// ---------- corredor ----------
const L=42,W=4.6,H=3.1,Z0=3,Z1=Z0-L,mid=(Z0+Z1)/2, hall=new T.Group();
const steel=M(0x8e9994,.35,.75),dark=M(0x1d2422,.7),doorM=M(0x5f7a70,.6),frame=M(0x39443f,.6,.3),wallM=M(0xffffff,.62,0,{map:wallT,bumpMap:wallT,bumpScale:.012});
for(const s of[-1,1])add(hall,new T.PlaneGeometry(L,H),wallM,s*W/2,H/2,mid,0,-s*Math.PI/2,0);
const ceil=add(hall,new T.PlaneGeometry(W,L),M(0xffffff,.95,0,{map:ceilT}),0,H,mid,Math.PI/2);ceil.castShadow=false;
add(hall,new T.PlaneGeometry(W,H),M(0x8b8a70,.9),0,H/2,Z0,0,Math.PI,0);
for(const s of[-1,1]){add(hall,box(.05,.16,L),dark,s*(W/2-.02),.08,mid);add(hall,box(.07,.1,L),M(0x6d5038,.5),s*(W/2-.05),1.02,mid)}
[[-1.75,.075,0x93583f],[-1.52,.05,0x7d8780],[1.8,.06,0x4f6f69]].forEach(([x,r,c])=>{add(hall,cyl(r,r,L),M(c,.5,.5),x,H-.17,mid,Math.PI/2);for(let z=Z0-2;z>Z1;z-=4)add(hall,cyl(r*1.35,r*1.35,.12),steel,x,H-.17,z,Math.PI/2)});
const names=['RAIO X','SALA 71','ESCUTA','SALA 73','ARQUIVO','SALA 75','ONDAS','SALA 77'];let ni=0;
const door=(s,z,ajar)=>{const g=new T.Group();g.position.set(s*(W/2-.03),0,z);g.rotation.y=-s*Math.PI/2;hall.add(g);
  add(g,box(1.24,2.3,.1),frame,0,1.15,0);add(g,box(1.04,2.16,.02),M(0x030505,1),0,1.09,.05);
  const d=new T.Group();d.position.set(-.51,0,.07);d.rotation.y=ajar?-.6:0;g.add(d);
  add(d,box(1.02,2.14,.05),doorM,.51,1.08,0);add(d,box(.34,.46,.06),frame,.51,1.6,0);add(d,box(.27,.39,.07),M(0x9fc4b8,.15,.1,{emissive:0x0b1a17}),.51,1.6,0);
  add(d,box(.86,.26,.06),steel,.51,.2,0);add(d,cyl(.02,.02,.16),steel,.92,1.02,.07,0,0,Math.PI/2);
  add(g,box(.62,.2,.02),M(0xffffff,.6,0,{map:sign(names[ni++%8],'#d9cfa9','#24312d')}),0,2.45,.05)};
[-3,-10,-17,-25].forEach((z,i)=>{door(-1,z,i==2);door(1,z-3,i==1)});
// porta dupla do fim, entreaberta
const end=new T.Group();end.position.z=Z1+.02;hall.add(end);
add(end,box((W-2.5)/2,H,.2),M(0x71806f,.8),-(2.5+W)/4,H/2,0);add(end,box((W-2.5)/2,H,.2),M(0x71806f,.8),(2.5+W)/4,H/2,0);add(end,box(2.5,H-2.4,.2),M(0x71806f,.8),0,(H+2.4)/2,0);
for(const s of[-1,1]){const d=new T.Group();d.position.set(s*1.25,0,0);d.rotation.y=s*.75;end.add(d);add(d,box(1.22,2.38,.07),doorM,-s*.61,1.19,0);add(d,box(.3,.7,.09),dark,-s*.75,1.55,0);add(d,box(.7,.07,.1),steel,-s*.65,1.02,.05)}
add(end,box(1.7,.42,.04),M(0xffffff,.6,0,{map:sign('ALA 7  SINAIS','#a8472f','#f1e6c6',768,190,96),emissive:0x2a0d06}),0,2.72,.13);

// objetos
const gurney=(x,z,r)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=r;hall.add(g);const c=M(0xb9bca9,.9);
  add(g,box(.74,.05,1.95),steel,0,.74,0);add(g,box(.68,.12,1.3),c,0,.83,.28);add(g,box(.68,.12,.62),c,0,.98,-.62,.5);add(g,box(.5,.1,.3),M(0xd5d2bd,.95),0,1.14,-.72,.5);
  add(g,box(.72,.4,.7),M(0x55736a,1),0,.71,.5,0,0,.02);
  for(const a of[-1,1]){add(g,cyl(.014,.014,1.1),steel,a*.39,1.05,.1,Math.PI/2);for(const b of[-1,1]){add(g,cyl(.02,.02,.66),steel,a*.32,.42,b*.8);add(g,cyl(.075,.075,.035),dark,a*.32,.08,b*.8,0,0,Math.PI/2)}add(g,cyl(.015,.015,1.75),steel,a*.32,.3,0,Math.PI/2+.25)}};
gurney(-1.72,-7.2,.06);gurney(1.55,-23.6,-.35);
const chair=new T.Group();chair.position.set(1.45,0,-9.6);chair.rotation.y=-2.2;hall.add(chair);
add(chair,box(.46,.05,.44),dark,0,.5,0);add(chair,box(.46,.5,.04),dark,0,.78,-.22,-.12);
for(const a of[-1,1]){add(chair,new T.TorusGeometry(.29,.018,8,36),dark,a*.28,.31,-.08,0,Math.PI/2);for(let k=0;k<4;k++)add(chair,cyl(.004,.004,.56,5),steel,a*.28,.31,-.08,k*Math.PI/4);add(chair,box(.04,.03,.4),steel,a*.25,.7,0);add(chair,cyl(.07,.07,.03),dark,a*.2,.07,.32,0,0,Math.PI/2);add(chair,box(.16,.02,.14),steel,a*.12,.14,.42)}
const cab=(x,z,s)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=s;hall.add(g);add(g,box(.62,1.35,.5),M(0x7a8468,.55,.4),0,.68,0);for(let i=0;i<4;i++){const o=i==1?.16:0;add(g,box(.56,.29,.03),M(0x8a9474,.5,.4),0,.2+i*.32,.26+o);if(o)add(g,box(.52,.24,.2),dark,0,.2+i*.32,.17);add(g,box(.16,.03,.03),steel,0,.24+i*.32,.29+o)}};
cab(-1.98,-13.2,Math.PI/2);cab(-1.98,-13.9,Math.PI/2);cab(1.98,-31,-Math.PI/2);
const paper=M(0xcfc7a6,1,0,{side:T.DoubleSide});for(let i=0;i<46;i++){const m=add(hall,new T.PlaneGeometry(.21,.29),paper,(rnd()-.5)*4,.012+i*.0002,-4-rnd()*32,-Math.PI/2,0,rnd()*6);m.castShadow=false}
add(hall,box(.03,.7,.95),M(0xffffff,.8,0,{map:sign('SILÊNCIO|ESCUTA EM CURSO','#d8cda4','#8c3a26',512,380,62)}),-2.27,1.95,-6.4);
add(hall,box(.03,.66,.5),M(0x9c3a26,.4,.3),2.27,1.35,-3.2);add(hall,cyl(.07,.07,.42),M(0xb8452c,.35,.3),2.16,1.33,-3.2);
S.add(hall);

// luminárias
const lamps=[];for(let i=0;i<7;i++){const z=-1-i*5.6,broken=i==2||i==5,mat=M(0x111111,.4,0,{emissive:0xe5f2cf});
  const g=new T.Group();g.position.set(0,H-.07,z);g.rotation.z=i==5?.22:0;hall.add(g);
  add(g,box(.42,.08,1.5),frame);for(const x of[-.1,.1]){const t=add(g,cyl(.028,.028,1.4),mat,x,-.06,0,Math.PI/2);t.castShadow=false}
  const p=new T.PointLight(0xdcecc4,1,9,1.6);p.position.set(0,H-.45,z);S.add(p);lamps.push({z,broken,mat,p,v:1})}
S.add(new T.HemisphereLight(0x6f8d84,0x2b2015,.34));
const over=new T.SpotLight(0xe4efcc,1.5,8,.95,.8,1.2);over.castShadow=true;over.shadow.mapSize.set(1024,1024);over.shadow.bias=-.0008;over.shadow.normalBias=.02;S.add(over,over.target);

// piso molhado: a cena é espelhada embaixo de um piso quase opaco
const mir=hall.clone();mir.scale.y=-1;mir.traverse(o=>{o.castShadow=false});S.add(mir);
const floor=add(S,new T.PlaneGeometry(W,L),M(0xffffff,.38,.05,{map:floorT,transparent:true,opacity:.8}),0,0,mid,-Math.PI/2);floor.castShadow=false;

// ---------- a Estática (anomalia original) ----------
const nc=document.createElement('canvas');nc.width=nc.height=64;const ng=nc.getContext('2d'),nt=new T.CanvasTexture(nc);nt.magFilter=T.NearestFilter;
const noise=()=>{const d=ng.createImageData(64,64);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=v*.75;d.data[i+1]=v;d.data[i+2]=v*.92;d.data[i+3]=255}ng.putImageData(d,0,0);nt.needsUpdate=true};noise();
const nm=new T.MeshBasicMaterial({map:nt,fog:false}),stat=[];
add(S,new T.PlaneGeometry(2.5,2.4),new T.MeshBasicMaterial({map:nt,color:0x5d8f88,fog:false}),0,1.2,Z1-.5).castShadow=false;
for(let i=0;i<34;i++){const s=.05+rnd()*rnd()*.42,m=add(S,box(s,s*(.3+rnd()*1.6),s*.25),nm,(rnd()-.5)*3.4,.3+rnd()*2.4,Z1+.6+rnd()*rnd()*6);m.castShadow=false;stat.push({m,y:m.position.y,k:rnd()*6})}
const sl=new T.PointLight(0x8fe0d2,.8,11,1.5);sl.position.set(0,1.5,Z1+1);S.add(sl);

