// ---------- personagens: modelos do Blender (ver blender/) montados sobre Corpo + Rig ----------
const brass=M(0xb58b45,.35,.8),glow=M(0x331008,.3,0,{emissive:0xff6a30,emissiveIntensity:1.6});
// N é o suporte da lanterna: acompanha quem você controla
const N={g:new T.Group(),b:{visible:true}};S.add(N.g);
const torch=new T.SpotLight(0xffe2ae,5,20,.42,.55,1.1);torch.position.set(.23,1.02,-.5);const tt=new T.Object3D();tt.position.set(.1,.72,-7);torch.target=tt;N.g.add(torch,tt);
const under=new T.Group();under.scale.y=-1;S.add(under);
const sombraT=tex(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}),sombraM=new T.MeshBasicMaterial({map:sombraT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const telaChiado=new T.MeshBasicMaterial({map:nt,fog:false}),carregador=new T.GLTFLoader();

const cria=(perfil,x,z)=>{const g=new T.Group(),b=new T.Group();g.add(b);S.add(g);
  const mancha=add(g,new T.PlaneGeometry(1,1),sombraM,0,.012,0,-Math.PI/2);mancha.castShadow=false;mancha.scale.setScalar(perfil.monstro?1.3:.95);
  return{perfil,c:Movimento.criar(x,z,perfil),g,b,an:{},bulbo:M(0xffffff,.2,0,{emissive:0xfff0c4}),mats:{},rig:null,ia:{},luz:!perfil.monstro}};
const TURMA=ELENCO.map((p,i)=>cria(p,[.35,-.55,1.15,.3][i],[-3.4,-2.5,-2.2,-1.5][i])),MONSTRO=cria(CHIADO,0,-34.5);
const espelhos=new Map();
const veste=(e,raiz,destino,sombra)=>{const casca=new T.Group();casca.userData.raizRig=true;casca.rotation.y=Math.PI;casca.scale.setScalar(e.perfil.escala||1);casca.add(raiz);
  const solto=[];raiz.traverse(m=>{if(!m.isMesh)return;const n=m.material.name.replace(/\.\d+$/,'');m.frustumCulled=false;m.castShadow=sombra;m.receiveShadow=true;
    if(n=='valvula')m.material=glow;else if(n=='facho')m.material=e.bulbo;else if(n=='estatica')m.material=telaChiado;else if(e.mats[n])m.material=e.mats[n];
    else{const k=e.mats[n]=m.material;if(['cabelo','cilios','sobrancelha','olhos'].includes(n)){k.transparent=n=='cilios';k.alphaTest=n=='cilios'?.05:.38;k.depthWrite=n!='cilios';k.side=n=='olhos'?T.FrontSide:T.DoubleSide}
      if(n=='tira'||n=='preto')k.side=T.DoubleSide}
    solto.push(m)});
  const r=new Rig(casca);destino.add(casca);return{rig:r,malhas:solto,casca}};
const bufs={};
const baixa=async p=>{if(!bufs[p.id]){const r=await fetch(`modelos/${p.id}.glb`);if(!r.ok)throw Error(p.id+' HTTP '+r.status);bufs[p.id]=await r.arrayBuffer()}return new Promise((ok,no)=>carregador.parse(bufs[p.id].slice(0),'',ok,no))};
const carrega=async e=>{const g=await baixa(e.perfil),v=veste(e,g.scene,e.b,true);e.rig=v.rig;e.malhas=v.malhas;return e};
// reflexo no piso molhado: só de quem você controla e do monstro
const espelha=async e=>{if(espelhos.has(e))return;const g2=new T.Group(),b2=new T.Group();g2.add(b2);espelhos.set(e,{g:g2,b:b2,rig:null});const g=await baixa(e.perfil),v=veste(e,g.scene,b2,false);espelhos.get(e).rig=v.rig;under.add(g2)};
const copiaPose=(de,para)=>{for(const k in de.o){const a=de.o[k].m,b=para.o[k]?.m;if(b){b.quaternion.copy(a.quaternion);b.position.copy(a.position)}}de.piscam.forEach(([m,i],n)=>{const q=para.piscam[n];if(q)q[0].morphTargetInfluences[q[1]]=m.morphTargetInfluences[i]})};
const desenha=(e,lider,t,dt,sombra)=>{const c=e.c;e.g.position.set(c.x,0,c.z);e.g.rotation.y=c.r;if(!e.rig)return;
  e.g.visible=c.estado!=='escondido'&&c.estado!=='levado'&&!e.some;anima(e,c,t,dt);
  e.bulbo.emissiveIntensity=e.luz&&c.vida>0?3:0;for(const m of e.malhas)m.castShadow=sombra;
  const s=espelhos.get(e);if(s?.rig){s.g.visible=e.g.visible&&(lider||e.perfil.monstro);if(s.g.visible){s.g.position.copy(e.g.position);s.g.rotation.copy(e.g.rotation);s.b.position.copy(e.b.position);s.b.rotation.copy(e.b.rotation);copiaPose(e.rig,s.rig)}}};
