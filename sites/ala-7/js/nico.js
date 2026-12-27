// ---------- Nico Faísca ----------
// Modelo original feito no Blender (ver blender/), sobre base humana CC0 do MakeHuman.
// pose() em jogo.js gira articulações simples; aqui elas viram rotações dos ossos do modelo.
const brass=M(0xb58b45,.35,.8),glow=M(0x331008,.3,0,{emissive:0xff6a30,emissiveIntensity:1.6});
const bulbM=M(0xffffff,.2,0,{emissive:0xfff0c4});
const nico=()=>{const g=new T.Group(),b=new T.Group(),j=()=>new T.Object3D();g.add(b);
  return{g,b,h:j(),arm:[[j(),j()],[j(),j()]],leg:[[j(),j()],[j(),j()]],bulb:{material:bulbM}}};
const N=nico(),N2=nico();S.add(N.g);const under=new T.Group();under.scale.y=-1;under.add(N2.g);S.add(under);
const torch=new T.SpotLight(0xffe2ae,5,20,.42,.55,1.1);torch.position.set(.23,1.02,-.5);const tt=new T.Object3D();tt.position.set(.1,.72,-7);torch.target=tt;N.g.add(torch,tt);

const veste=(o,raiz,mats,sombra)=>{
  raiz.rotation.y=Math.PI;o.b.add(raiz);raiz.updateMatrixWorld(true);
  const osso={},piscam=[],inv=new T.Matrix4().copy(raiz.matrixWorld).invert(),V=(x,y,z)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
  raiz.traverse(m=>{
    if(m.isBone){const w=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),q=Q(),p=V();w.decompose(p,q,V());osso[m.name]={m,p,q}}
    if(!m.isMesh)return;const n=m.material.name;m.frustumCulled=false;m.castShadow=sombra;m.receiveShadow=sombra;
    if(n=='valvula')m.material=glow;else if(n=='facho')m.material=bulbM;else if(mats[n])m.material=mats[n];
    else{const k=mats[n]=m.material;if(['cabelo','cilios','sobrancelha','olhos'].includes(n)){k.transparent=n=='cilios';k.alphaTest=n=='cilios'?.05:.38;k.depthWrite=n!='cilios';k.side=n=='olhos'?T.FrontSide:T.DoubleSide}}
    const i=m.morphTargetDictionary?.piscar;if(i!==undefined)piscam.push([m,i])});
  for(const k in osso){const p=osso[k].m.parent;osso[k].pi=(osso[p.name]?.q||Q()).clone().invert()}
  // gira o osso k por r, expresso nos eixos do corpo (x para o lado, y para cima, z para a frente)
  const gira=(k,r)=>{const o=osso[k];if(o)o.m.quaternion.copy(o.pi).multiply(r).multiply(o.q)};
  const X=V(1,0,0),Y=V(0,1,0),Zz=V(0,0,1),rx=a=>Q().setFromAxisAngle(X,a),ry=a=>Q().setFromAxisAngle(Y,a),rz=a=>Q().setFromAxisAngle(Zz,a);
  const alinha=(a,c,d)=>Q().setFromUnitVectors(osso[c].p.clone().sub(osso[a].p).normalize(),d.normalize());
  const luz=V(.3852,.4449,.8085).normalize(),dobra={L:V(.4671,-.5418,-.6988).normalize(),R:V(.4671,.5418,.6988).normalize()};
  const lado={};for(const s of'LR'){const q=s=='L'?1:-1;lado[s]={up:alinha('braco_'+s,'antebraco_'+s,V(q*.17,-1,0)),fo:alinha('antebraco_'+s,'mao_'+s,V(q*.05,-1,.06))}}
  const perna={};for(const s of'LR'){const q=s=='L'?1:-1;perna[s]={co:alinha('coxa_'+s,'canela_'+s,V(q*.035,-1,.02)),ca:alinha('canela_'+s,'pe_'+s,V(q*.02,-1,-.03))}}
  let piscar=0,prox=2;
  return t=>{const acesa=P.on;
    ['R','L'].forEach((s,n)=>{   // no modelo antigo o índice 1 é a mão direita, a da lanterna
      const i=s=='R'?1:0,a=o.arm[i],l=o.leg[i],L=lado[s],G=perna[s],seg=s=='R'&&acesa;
      const A=rx(seg?-.12-a[0].rotation.x*.25:-a[0].rotation.x).multiply(L.up),F=rx(seg?-.98:-a[1].rotation.x);
      gira('braco_'+s,A);
      // antebraço: desfaz o giro do braço no repouso e dobra o cotovelo em torno do eixo do corpo
      const f=L.up.clone().invert().multiply(F).multiply(L.fo);gira('antebraco_'+s,f);
      if(seg){const w=A.clone().multiply(f);gira('mao_'+s,w.invert().multiply(Q().setFromUnitVectors(luz,V(.03,-.05,1).normalize())))}else gira('mao_'+s,Q());
      const c=seg?1.15:.3;gira('dedos_'+s,Q().setFromAxisAngle(dobra[s],c));gira('pontas_'+s,Q().setFromAxisAngle(dobra[s],c*1.2));
      gira('coxa_'+s,rx(-l[0].rotation.x).multiply(G.co));gira('canela_'+s,G.co.clone().invert().multiply(rx(-l[1].rotation.x)).multiply(G.ca));
      gira('pe_'+s,G.ca.clone().invert().multiply(rx(l[1].rotation.x*.35+l[0].rotation.x*.5)))});
    const sw=o.leg[1][0].rotation.x,r=Math.sin(t*1.7)*.012;
    gira('quadril',ry(sw*.09));gira('tronco',ry(-sw*.16).multiply(rx(.03+r)));gira('peito',rx(-r*.6));
    gira('pescoco',rx(.02));gira('cabeca',ry(o.h.rotation.y+sw*.05).multiply(rx(-.03-r)));
    const e=ry(Math.sin(t*.7)*Math.sin(t*.23)*.16);gira('olho_L',e);gira('olho_R',e);
    if(t>prox){piscar=t;prox=t+2.2+Math.abs(Math.sin(t*7.7))*3.4}
    const f=Math.max(0,1-Math.abs(t-piscar-.08)/.08);for(const[m,i]of piscam)m.morphTargetInfluences[i]=f}};

let animaNico=()=>{};
fetch('modelos/nico.glb').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(buf=>{
  const L=new T.GLTFLoader(),le=()=>new Promise((ok,no)=>L.parse(buf,'',ok,no));
  return Promise.all([le(),le()])}).then(([a,b])=>{const mats={},x=veste(N,a.scene,mats,true),y=veste(N2,b.scene,mats,false);animaNico=t=>{x(t);y(t)}})
  .catch(e=>{console.error('Nico não carregou:',e);falha('O personagem não carregou. Verifique a conexão e tente de novo.')});
