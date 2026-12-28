const L=42,W=4.6,H=3.1,Z0=3,Z1=Z0-L,mid=(Z0+Z1)/2, hall=new T.Group();
// Junta as malhas de um grupo por material (menos chamadas de desenho). Filhos com userData.fixo ficam de fora.
const fundir=raiz=>{raiz.updateMatrixWorld(true);const inv=raiz.matrixWorld.clone().invert(),lotes=new Map();
  const colhe=o=>{for(const f of o.children){if(f.userData.fixo)continue;if(f.isMesh){const k=f.material.uuid+f.castShadow;if(!lotes.has(k))lotes.set(k,[]);lotes.get(k).push(f)}colhe(f)}};colhe(raiz);
  const prontas=[];for(const ms of lotes.values()){let nv=0,ni=0;for(const m of ms){const a=m.geometry;nv+=a.attributes.position.count;ni+=a.index?a.index.count:a.attributes.position.count}
    const cor=ms.some(m=>m.geometry.attributes.color),P3=new Float32Array(nv*3),N3=new Float32Array(nv*3),U2=new Float32Array(nv*2),C3=cor&&new Float32Array(nv*3).fill(1),I=new Uint32Array(ni);let v=0,i=0;
    for(const m of ms){const a=m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)),n=a.attributes.position.count;P3.set(a.attributes.position.array,v*3);N3.set(a.attributes.normal.array,v*3);U2.set(a.attributes.uv.array,v*2);if(a.attributes.color)C3.set(a.attributes.color.array,v*3);
      const q=a.index?a.index.array:null,c=q?q.length:n;for(let k=0;k<c;k++)I[i+k]=v+(q?q[k]:k);v+=n;i+=c}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P3,3));g.setAttribute('normal',new T.BufferAttribute(N3,3));g.setAttribute('uv',new T.BufferAttribute(U2,2));if(cor)g.setAttribute('color',new T.BufferAttribute(C3,3));g.setIndex(new T.BufferAttribute(I,1));
    const m=new T.Mesh(g,ms[0].material);m.castShadow=ms[0].castShadow;m.receiveShadow=true;prontas.push(m)}
  for(const f of[...raiz.children])if(!f.userData.fixo)raiz.remove(f);if(prontas.length)raiz.add(...prontas)};
// cabo ou tubo flexível passando por uma lista de pontos
const cabo=(p,pts,r,m,n=18)=>add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),n,r,6),m);
// Conjunto PBR em canvas: draw recebe os contextos de cor, altura e aspereza; a altura vira mapa normal.
// No three 0.149 todos os mapas usam a repetição do mapa de cor.
const pbr=(w,h,draw,f=2,rx=1,ry=1)=>{const cs=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}),[c,b,r]=cs.map(q=>q.getContext('2d',{willReadFrequently:true}));draw(c,b,r,w,h);
  const a=b.getImageData(0,0,w,h).data,o=b.createImageData(w,h),d=o.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(X,Y)=>a[((Y+h)%h*w+(X+w)%w)*4]/255,nx=(q(x-1,y)-q(x+1,y))*f,ny=(q(x,y+1)-q(x,y-1))*f,l=1/Math.hypot(nx,ny,1),i=(y*w+x)*4;d[i]=(nx*l*.5+.5)*255;d[i+1]=(ny*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}b.putImageData(o,0,0);
  const t=cs.map((q,i)=>{const t=new T.CanvasTexture(q);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=i?4:8;if(!i)t.encoding=T.sRGBEncoding;return t});return{map:t[0],normalMap:t[1],roughnessMap:t[2]}};
const cinza=v=>`rgb(${v|0},${v|0},${v|0})`;
const trinca=(ctxs,x,y,n,p,cores,l)=>{const q=[[x,y]];let a=rnd()*6.3;for(let i=0;i<n;i++){a+=(rnd()-.5)*1.3;q.push([x+=Math.cos(a)*p,y+=Math.sin(a)*p])}ctxs.forEach((g,i)=>{g.strokeStyle=cores[i];g.lineWidth=l;g.beginPath();q.forEach(k=>g.lineTo(...k));g.stroke()})};
const casca=(g,x,y,rx,ry,cor,s)=>{let k=s;g.fillStyle=cor;g.beginPath();for(let a=0;a<22;a++){k=(k*9301+49297)%233280;const q=.55+k/233280*.6;g.lineTo(x+Math.cos(a*.2856)*rx*q,y+Math.sin(a*.2856)*ry*q)}g.fill()};

// parede: reboco descascado em cima, azulejo esmaltado com rejunte áspero embaixo
const wallP=pbr(1024,1024,(c,b,r,w,h)=>{const top=h*.52,s=64;
  c.fillStyle='#a89d78';c.fillRect(0,0,w,h);b.fillStyle=cinza(170);b.fillRect(0,0,w,h);r.fillStyle=cinza(215);r.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){const x=rnd()*w,y=rnd()*top;b.fillStyle=rnd()>.5?'#ffffff16':'#00000016';b.fillRect(x,y,3,3);c.fillStyle=rnd()>.5?'#ffffff0a':'#0000000c';c.fillRect(x,y,4,3)}
  grime(c,w,top,40,.3);
  for(let i=0;i<7;i++)trinca([c,b,r],rnd()*w,rnd()*top*.8,16,16,['#40382699','#000000aa','#fff'],1.6);
  c.fillStyle='#4c4a3c';c.fillRect(0,top,w,h);b.fillStyle=cinza(105);b.fillRect(0,top,w,h);r.fillStyle=cinza(240);r.fillRect(0,top,w,h);
  for(let y=top|0;y<h;y+=s)for(let x=0;x<w;x+=s){const k=rnd();if(k<.035){c.fillStyle='#6f6753';c.fillRect(x+2,y+2,s-4,s-4);for(let i=0;i<9;i++){b.fillStyle=cinza(40+rnd()*70);b.fillRect(x+rnd()*50,y+rnd()*50,12,8)}continue}
    c.fillStyle=`hsl(${165+rnd()*7} 26% ${27+rnd()*8}%)`;c.fillRect(x+2,y+2,s-4,s-4);c.fillStyle='#ffffff14';c.fillRect(x+2,y+2,s-4,3);b.fillStyle=cinza(165);b.fillRect(x+2,y+2,s-4,s-4);b.fillStyle=cinza(196+rnd()*10);b.fillRect(x+4,y+4,s-8,s-8);r.fillStyle=cinza(52+rnd()*45);r.fillRect(x+3,y+3,s-6,s-6);
    if(k<.15)trinca([c,b,r],x+s/2,y+6,5,12,['#131b17','#000','#fff'],1.6);if(k>.93){const q=(rnd()*9999)|0;casca(c,x+s-6,y+s-6,16,14,'#7d745e',q);casca(b,x+s-6,y+s-6,16,14,cinza(90),q);casca(r,x+s-6,y+s-6,16,14,'#fff',q)}}
  c.fillStyle='#96492f';c.fillRect(0,top-34,w,30);b.fillStyle=cinza(205);b.fillRect(0,top-34,w,30);r.fillStyle=cinza(120);r.fillRect(0,top-34,w,30);
  grime(c,w,h,34,.5);const q=c.createLinearGradient(0,h*.86,0,h);q.addColorStop(0,'#1a160c00');q.addColorStop(1,'#1a160caa');c.fillStyle=q;c.fillRect(0,h*.86,w,h)},2.2,13,1);
// desgaste sem repetição: R = campo do descascado, G = sujeira larga, B = escorridos
const macroT=(()=>{const w=2048,h=160,q=document.createElement('canvas');q.width=w;q.height=h;const g=q.getContext('2d'),o=g.createImageData(w,h),d=o.data;
  const rede=(nx,ny)=>{const v=new Float32Array((nx+1)*(ny+1)).map(()=>rnd());return(x,y)=>{x*=nx;y*=ny;const i=x|0,j=y|0,s=t=>t*t*(3-2*t),a=s(x-i),b=s(y-j),k=(I,J)=>v[Math.min(J,ny)*(nx+1)+Math.min(I,nx)];return(k(i,j)*(1-a)+k(i+1,j)*a)*(1-b)+(k(i,j+1)*(1-a)+k(i+1,j+1)*a)*b}};
  const P=[[34,3,.5],[80,7,.26],[210,18,.15],[560,50,.09]].map(([a,b,c])=>[rede(a,b),c]),G=[[22,2,.6],[90,8,.4]].map(([a,b,c])=>[rede(a,b),c]),E=rede(620,2),E2=rede(60,1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,i=(y*w+x)*4,sm=(f)=>f.reduce((t,[n,c])=>t+n(u,v)*c,0);d[i]=sm(P)*255;d[i+1]=sm(G)*255;d[i+2]=Math.max(0,E(u,v*.6)*1.5-.55)*E2(u,0)*Math.max(0,1.15-v*1.5)*255;d[i+3]=255}
  g.putImageData(o,0,0);const t=new T.CanvasTexture(q);t.wrapS=T.RepeatWrapping;t.anisotropy=4;return t})();
const gasta=m=>{m.onBeforeCompile=q=>{q.uniforms.macro={value:macroT};const troca=n=>T.ShaderChunk[n].replace(/vUv/g,'uvP');
  q.fragmentShader='uniform sampler2D macro;\n'+q.fragmentShader
  // cada trecho desloca os azulejos em número inteiro de peças: a emenda cai no rejunte
  .replace('#include <map_fragment>',`vec2 uvP=vUv;if(vUv.y<.48)uvP+=vec2(floor(vUv.x)*5./16.,0.);vec2 uvM=vec2(vUv.x/13.,vUv.y);vec3 mk=texture2D(macro,uvM).rgb;float campo=mk.r-(1.-smoothstep(.47,.62,vUv.y))*.5;float dy=mk.r-texture2D(macro,uvM+vec2(0.,.006)).r;
    float nu=smoothstep(.575,.583,campo),tijolo=smoothstep(.655,.665,campo),borda=smoothstep(.555,.575,campo)*(1.-nu);\n`+troca('map_fragment')+`
    float fino=texture2D(roughnessMap,uvP*vec2(3.,2.3)).b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.135,.1)*(.75+fino*.4),nu);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.07,.045),tijolo*.8);
    diffuseColor.rgb*=1.+borda*.5;diffuseColor.rgb*=1.-smoothstep(.012,.05,dy)*nu*.5;diffuseColor.rgb*=mix(.5,1.12,smoothstep(.25,.7,mk.g));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.03,.014),mk.b*.75);`)
  .replace('#include <roughnessmap_fragment>',troca('roughnessmap_fragment')+'\nroughnessFactor=mix(roughnessFactor,1.,nu);roughnessFactor=mix(roughnessFactor,.45,mk.b*.5);')
  .replace('#include <normal_fragment_maps>',troca('normal_fragment_maps')+'\nnormal=normalize(normal+(dFdx(campo)*(dFdx(-vViewPosition)/max(length(dFdx(vViewPosition)),1e-5))+dFdy(campo)*(dFdy(-vViewPosition)/max(length(dFdy(vViewPosition)),1e-5)))*borda*6.);')};return m};
// metal pintado: riscos, lascas e ferrugem subindo da base (multiplica a cor do material)
const metalP=pbr(512,512,(c,b,r,w,h)=>{c.fillStyle='#e2e2dc';c.fillRect(0,0,w,h);b.fillStyle=cinza(180);b.fillRect(0,0,w,h);r.fillStyle=cinza(150);r.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){b.fillStyle=rnd()>.5?'#ffffff10':'#00000010';b.fillRect(rnd()*w,rnd()*h,3,3)}
  for(let i=0;i<60;i++){const x=rnd()*w,y=h*(.25+rnd()*.7),d=rnd()*90-20,e=rnd()*16-8;[[c,'#4a4a4466'],[b,'#00000066'],[r,'#30303088']].forEach(([g,k])=>{g.strokeStyle=k;g.lineWidth=1+(i%3)*.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+e);g.stroke()})}
  for(let i=0;i<30;i++){const x=rnd()<.25?rnd()*w:(rnd()<.5?rnd()*22:w-rnd()*22),y=h*(1-rnd()*rnd()*.9),a=2+rnd()*rnd()*17,k=(rnd()*9999)|0;casca(c,x,y,a*1.7,a*1.7,'#a8825a44',k+3);casca(c,x,y,a*1.25,a*1.25,'#8a5a3888',k);casca(c,x,y,a,a,'#6e4526',k);casca(b,x,y,a,a,cinza(110),k);casca(r,x,y,a*1.2,a*1.2,cinza(245),k);const q=c.createLinearGradient(0,y,0,y+70);q.addColorStop(0,'#6b3a1c77');q.addColorStop(1,'#6b3a1c00');c.fillStyle=q;c.fillRect(x-2,y,4+rnd()*5,70)}grime(c,w,h,10,.5)},1.6);
// piso vinílico gasto; a poça é uma máscara à parte, sem repetição
const floorP=pbr(1024,1024,(c,b,r,w,h)=>{const s=128;b.fillStyle=cinza(120);b.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const e=(x+y)%2;c.fillStyle=e?`hsl(44 17% ${43+rnd()*7}%)`:`hsl(168 17% ${20+rnd()*5}%)`;c.fillRect(x*s,y*s,s,s);c.strokeStyle='#14181580';c.lineWidth=2;c.strokeRect(x*s,y*s,s,s);b.fillStyle=cinza(172+rnd()*12);b.fillRect(x*s+2,y*s+2,s-4,s-4);r.fillStyle=cinza(125+rnd()*40);r.fillRect(x*s,y*s,s,s);
    if(rnd()<.14){const k=(rnd()*9999)|0,X=x*s+(rnd()<.5?14:s-14),Y=y*s+(rnd()<.5?14:s-14),a=16+rnd()*26;casca(c,X,Y,a,a,'#4b4436',k);casca(b,X,Y,a,a,cinza(95),k);casca(r,X,Y,a,a,'#fff',k)}}
  for(let i=0;i<5000;i++){c.fillStyle=rnd()>.5?'#ffffff0b':'#00000016';c.fillRect(rnd()*w,rnd()*h,2+rnd()*4,2)}
  for(let i=0;i<120;i++){const x=rnd()*w,y=rnd()*h,d=rnd()*60-30,e=20+rnd()*110;c.strokeStyle='#0d100e'+(i%3?'28':'50');c.lineWidth=1+rnd()*3;c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+e);c.stroke();r.strokeStyle=cinza(210);r.lineWidth=2;r.beginPath();r.moveTo(x,y);r.lineTo(x+d,y+e);r.stroke()}
  for(let i=0;i<12;i++)trinca([c,b,r],rnd()*w,rnd()*h,12,20,['#12161488','#000','#fff'],1.7);grime(c,w,h,90,.5)},1.6,1,9);
const poca=(()=>{const w=256,h=2304,q=document.createElement('canvas');q.width=w;q.height=h;const g=q.getContext('2d');g.fillStyle=cinza(246);g.fillRect(0,0,w,h); // claro = seco, escuro = água
  const mancha=(x,y,r)=>{const d=g.createRadialGradient(x,y,r*.35,x,y,r);d.addColorStop(0,'rgba(82,82,82,1)');d.addColorStop(.72,'rgba(92,92,92,.92)');d.addColorStop(.86,'rgba(150,150,150,.4)');d.addColorStop(1,'rgba(200,200,200,0)');g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r)};
  // [x em m, z em m, tamanho]
  for(const[x,z,k]of[[.9,-.2,.55],[-.7,-4.9,.75],[.75,-7.6,.6],[.5,-10.5,.95],[-1,-14,.6],[.3,-17,.8],[1.1,-20.2,.6],[-.6,-25.4,1],[.7,-29,.8],[-.2,-33.5,1.1],[0,-37.4,1.2]])for(let i=0;i<13;i++){const a=rnd()*6.3,d=rnd()*k;mancha((x+Math.cos(a)*d*.75+W/2)/W*w,(z+Math.sin(a)*d*1.25-Z1)/L*h,(.16+rnd()*.3)*k*w/W)}
  const t=new T.CanvasTexture(q);t.anisotropy=4;return t})();

// ---------- corredor ----------
cam.near=.15;cam.updateProjectionMatrix(); // com pós-processamento a profundidade tem 16 bits: near maior evita listras ao longe
const steel=M(0x737c77,.75,.7,metalP),dark=M(0x1d2422,.7),doorM=M(0x64857a,1,.15,metalP),frame=M(0x424f49,1,.3,metalP),wallM=gasta(M(0xffffff,1,0,wallP));
// parede de A a B no plano do chão (a frente é a normal (-dz, dx)), recortada em vãos
// [início, fim, altura] medidos a partir de A. A textura corre em metros: um azulejo tem o mesmo tamanho em qualquer parede.
// luz(u, y) opcional devolve [r,g,b] por vértice e subdivide a malha.
const parede=(p,mat,ax,az,bx,bz,vaos=[],o={})=>{const c=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/c,dz=(bz-az)/c,P3=[],N3=[],U2=[],C3=[],I=[],des=o.des||0,
    trecho=(a,b,y0,y1)=>{if(b-a<.001)return;const nx=o.luz?Math.max(1,Math.round((b-a)/.45)):1,ny=o.luz?Math.max(1,Math.round((y1-y0)/.45)):1,v=P3.length/3;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=a+(b-a)*i/nx,y=y0+(y1-y0)*j/ny;P3.push(ax+dx*u,y,az+dz*u);N3.push(-dz,0,dx);U2.push((des+u)/L,y/H);if(o.luz)C3.push(...o.luz(u,y,c))}
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=v+j*(nx+1)+i;I.push(k,k+1,k+nx+2,k,k+nx+2,k+nx+1)}};
  let u=0;for(const[a,b,h]of[...vaos].sort((a,b)=>a[0]-b[0])){trecho(u,a,0,H);trecho(a,b,h,H);u=b}trecho(u,c,0,H);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P3,3));g.setAttribute('normal',new T.Float32BufferAttribute(N3,3));g.setAttribute('uv',new T.Float32BufferAttribute(U2,2));if(o.luz)g.setAttribute('color',new T.Float32BufferAttribute(C3,3));g.setIndex(I);return add(p,g,mat)};
// vãos das salas laterais (mapa.js). Sem ele, o corredor continua fechado e com as portas de enfeite.
const portasSala=typeof Mapa==='undefined'?[]:Mapa.PORTAS.filter(p=>p.eixo=='x'),vaoDe=s=>portasSala.filter(p=>Math.sign(p.x)==s).sort((a,b)=>b.z-a.z);
const VAO_FOLGA=.05,vaoAlt=p=>p.alt+.05;
for(const s of[-1,1])parede(hall,wallM,s*W/2,s>0?Z1:Z0,s*W/2,s>0?Z0:Z1,vaoDe(s).map(p=>{const u=s>0?p.z-Z1:Z0-p.z,l=p.larg/2+VAO_FOLGA;return[u-l,u+l,vaoAlt(p)]}));
// peça comprida encostada na parede (rodapé, corrimão), interrompida nas portas
const aoLongo=(s,f)=>{let a=Z0;for(const p of vaoDe(s)){f(a,p.z+p.larg/2+.13);a=p.z-p.larg/2-.13}f(a,Z1)};
const ceilM=M(0xffffff,.95,0,{map:ceilT}),ceil=add(hall,new T.PlaneGeometry(W,L),ceilM,0,H,mid,Math.PI/2);ceil.castShadow=false;
const railM=M(0x6d5038,.5),voidM=M(0x030505,1),creamM=M(0x74766a,.95),redM=M(0x8a2c1c,.38,.25),blackM=M(0x121514,.45,.2),brassM=M(0x9a7a42,.4,.7);
// parede do início: mesmo reboco e azulejo do corredor, com o elevador interditado
{const m=wallP.map.clone();m.needsUpdate=true;m.repeat.set(13*W/L,1);m.offset.x=.35;add(hall,new T.PlaneGeometry(W,H),gasta(M(0xffffff,1,0,{...wallP,map:m})),0,H/2,Z0,0,Math.PI,0)}
for(const s of[-1,1])aoLongo(s,(a,b)=>{add(hall,box(.05,.16,a-b),dark,s*(W/2-.02),.08,(a+b)/2);add(hall,box(.07,.1,a-b),railM,s*(W/2-.05),1.02,(a+b)/2)});
[[-1.75,.075,0x93583f],[-1.52,.05,0x7d8780],[1.8,.06,0x4f6f69]].forEach(([x,r,c])=>{add(hall,cyl(r,r,L,14),M(c,.5,.5),x,H-.17,mid,Math.PI/2);for(let z=Z0-2;z>Z1;z-=4)add(hall,cyl(r*1.35,r*1.35,.12),steel,x,H-.17,z,Math.PI/2)});
const names=['RAIO X','SALA 71','ESCUTA','SALA 73','ARQUIVO','SALA 75','ONDAS','SALA 77'];let ni=0;
// vidro aramado das portas e rótulos pequenos, desenhados uma vez só
const glassM=M(0xffffff,.18,.1,{emissive:0x050c0a,map:tex(128,192,(g,w,h)=>{g.fillStyle='#34463f';g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#b9c9b433');q.addColorStop(.5,'#0b161477');q.addColorStop(1,'#0b1614bb');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#17241f99';g.lineWidth=1.5;for(let i=-h;i<w+h;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i,0);g.lineTo(i-h,h);g.stroke()}grime(g,w,h,8,.8)})});
const chartM=M(0xffffff,.9,0,{side:T.DoubleSide,map:tex(128,170,(g,w,h)=>{g.fillStyle='#bdb391';g.fillRect(0,0,w,h);g.fillStyle='#4b2b22';g.font='700 15px Arial';g.fillText('FICHA DE SALA',8,22);g.fillStyle='#39413c99';for(let y=36;y<160;y+=11)g.fillRect(8,y,40+rnd()*70,2);grime(g,w,h,5,.6)})});
const okM=M(0x07130c,.3,0,{emissive:0x55d08c,emissiveIntensity:2.2}),alertM=M(0x1a0604,.3,0,{emissive:0xff4a2a,emissiveIntensity:2.4});
// placa luminosa: o próprio desenho emite luz
const placa=(txt,bg,fg,i,w=512,h=160,f=100)=>{const t=sign(txt,bg,fg,w,h,f);return M(0x555555,.5,0,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:i})};
const door=(s,z,ajar)=>{const g=new T.Group();g.position.set(s*(W/2-.03),0,z);g.rotation.y=-s*Math.PI/2;hall.add(g);
  add(g,box(1.24,2.3,.1),frame,0,1.15,0);add(g,box(1.04,2.16,.02),voidM,0,1.09,.05);add(g,box(1.3,.05,.13),frame,0,2.31,0);
  const d=new T.Group();d.position.set(-.51,0,.07);d.rotation.y=ajar?-.6:0;g.add(d);
  add(d,box(1.02,2.14,.05),doorM,.51,1.08,0);add(d,box(.34,.46,.06),frame,.51,1.6,0);add(d,box(.27,.39,.07),glassM,.51,1.6,0);
  // chapa da maçaneta, fechadura, dobradiças, grade de ventilação, prancheta e lâmpada de ocupação
  add(d,box(.085,.27,.058),steel,.93,1.03,0);add(d,cyl(.012,.012,.064,10),blackM,.93,.95,0,Math.PI/2);for(const y of[.32,1.08,1.86])add(d,cyl(.014,.014,.13,8),steel,-.004,y,.03);
  for(let i=0;i<5;i++)add(d,box(.44,.018,.03),frame,.51,.44+i*.036,.025,.5);
  add(d,box(.24,.3,.012),frame,.27,1.2,.03);add(d,box(.2,.265,.008),chartM,.27,1.2,.039,0,0,(ni%3-1)*.05);add(d,box(.09,.025,.02),steel,.27,1.34,.042);
  add(g,box(.09,.13,.05),frame,.78,1.72,.02);add(g,sph(.024,10),ni%3?okM:alertM,.78,1.74,.05);
  add(d,box(.86,.24,.06),steel,.51,.19,0);add(d,cyl(.02,.02,.16),steel,.92,1.02,.07,0,0,Math.PI/2);
  add(g,box(.62,.2,.02),M(0xffffff,.6,0,{map:sign(names[ni++%8],'#d9cfa9','#24312d')}),0,2.45,.05)};
const temVao=(s,z)=>vaoDe(s).some(p=>Math.abs(p.z-z)<.6);
[-3,-10,-17,-25].forEach((z,i)=>{if(temVao(-1,z))ni++;else door(-1,z,i==2);if(temVao(1,z-3))ni++;else door(1,z-3,i==1)});
// batentes das salas de verdade: aço dos dois lados, soleira gasta e placa com o nome
const placaSala={enfermaria:'ENFERMARIA',escuta:'ESCUTA',arquivo:'ARQUIVO',maquinas:'MÁQUINAS'};
const batente=(g,p,f=frame)=>{const l=p.larg/2,h=p.alt;for(const e of[-1,1]){add(g,box(.09,h,.21),f,e*(l+.045),h/2,0);add(g,box(.13,h+.02,.025),f,e*(l+.055),h/2,.108);add(g,box(.13,h+.02,.025),f,e*(l+.055),h/2,-.108)}
  add(g,box(p.larg+.18,.09,.21),f,0,h+.045,0);for(const e of[-1,1])add(g,box(p.larg+.24,.12,.025),f,0,h+.05,e*.108);add(g,box(p.larg,.012,.23),steel,0,.007,0)};
for(const p of portasSala){const s=Math.sign(p.x),g=new T.Group();g.position.set(p.x,0,p.z);g.rotation.y=-s*Math.PI/2;hall.add(g);batente(g,p);
  add(g,box(.66,.2,.02),M(0xffffff,.6,0,{map:sign(placaSala[p.salas[1]],'#d9cfa9','#24312d')}),0,2.61,.1);
  add(g,box(.12,.17,.05),frame,.84,1.3,.09);add(g,cyl(.02,.02,.02,12),p.aberta?okM:alertM,.84,1.34,.12,Math.PI/2);add(g,cyl(.026,.026,.03,12),blackM,.84,1.26,.12,Math.PI/2)}
// porta dupla do fim, entreaberta
const endM=M(0x4d594a,1,0,metalP),end=new T.Group();end.position.z=Z1+.02;hall.add(end);
add(end,box((W-2.5)/2,H,.2),endM,-(2.5+W)/4,H/2,0);add(end,box((W-2.5)/2,H,.2),endM,(2.5+W)/4,H/2,0);add(end,box(2.5,H-2.4,.2),endM,0,(H+2.4)/2,0);
for(const s of[-1,1]){const d=new T.Group();d.position.set(s*1.25,0,0);d.rotation.y=s*.75;end.add(d);add(d,box(1.22,2.38,.07),doorM,-s*.61,1.19,0);add(d,box(.3,.7,.09),dark,-s*.75,1.55,0);add(d,box(.7,.07,.1),steel,-s*.65,1.02,.05)}
add(end,box(1.7,.42,.04),placa('ALA 7  SINAIS','#8e2f1c','#ffe9bd',1.25,768,190,96),0,2.72,.13);

// objetos
const gurney=(x,z,r)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=r;hall.add(g);const c=creamM;
  add(g,box(.74,.05,1.95),steel,0,.74,0);add(g,box(.68,.12,1.3),c,0,.83,.28);add(g,box(.68,.12,.62),c,0,.98,-.62,.5);add(g,box(.5,.1,.3),creamM,0,1.14,-.72,.5);
  add(g,box(.72,.4,.7),M(0x55736a,1),0,.71,.5,0,0,.02);
  for(const a of[-1,1]){add(g,cyl(.014,.014,1.1),steel,a*.39,1.05,.1,Math.PI/2);for(const b of[-1,1]){add(g,cyl(.02,.02,.66),steel,a*.32,.42,b*.8);add(g,cyl(.075,.075,.035),dark,a*.32,.08,b*.8,0,0,Math.PI/2)}add(g,cyl(.015,.015,1.75),steel,a*.32,.3,0,Math.PI/2+.25)}};
gurney(-1.72,-7.2,.06);gurney(1.55,-23.6,-.35);
const chair=new T.Group();chair.position.set(1.45,0,-9.6);chair.rotation.y=-2.2;hall.add(chair);
add(chair,box(.46,.05,.44),dark,0,.5,0);add(chair,box(.46,.5,.04),dark,0,.78,-.22,-.12);
for(const a of[-1,1]){add(chair,new T.TorusGeometry(.29,.018,8,36),dark,a*.28,.31,-.08,0,Math.PI/2);for(let k=0;k<4;k++)add(chair,cyl(.004,.004,.56,5),steel,a*.28,.31,-.08,k*Math.PI/4);add(chair,box(.04,.03,.4),steel,a*.25,.7,0);add(chair,cyl(.07,.07,.03),dark,a*.2,.07,.32,0,0,Math.PI/2);add(chair,box(.16,.02,.14),steel,a*.12,.14,.42)}
const cab=(x,z,s)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=s;hall.add(g);add(g,box(.62,1.35,.5),M(0x646d55,.9,.3,metalP),0,.68,0);for(let i=0;i<4;i++){const o=i==1?.16:0;add(g,box(.56,.29,.03),M(0x707a5e,.9,.3,metalP),0,.2+i*.32,.26+o);if(o)add(g,box(.52,.24,.2),dark,0,.2+i*.32,.17);add(g,box(.16,.03,.03),steel,0,.24+i*.32,.29+o)}};
cab(-1.98,-13.2,Math.PI/2);cab(-1.98,-13.9,Math.PI/2);cab(1.98,-31,-Math.PI/2);
add(hall,box(.03,.7,.95),M(0xffffff,.8,0,{map:sign('SILÊNCIO|ESCUTA EM CURSO','#d8cda4','#8c3a26',512,380,62)}),-2.27,1.95,-6.4);
// extintor no nicho
add(hall,box(.03,.72,.42),railM,2.28,1.36,-3.2);{const g=new T.Group();g.position.set(2.17,1.3,-3.2);hall.add(g);add(g,cyl(.075,.075,.4),redM);add(g,sph(.075,18),redM,0,.2,0,0,0,0,1,.7,1);add(g,cyl(.02,.026,.07,10),steel,0,.275,0);add(g,box(.03,.018,.15),blackM,0,.325,-.03,.2);add(g,box(.03,.014,.13),steel,0,.295,-.04);cabo(g,[[0,.28,.03],[-.04,.27,.12],[-.03,.08,.13],[-.02,-.1,.1]],.011,blackM);add(g,cyl(.012,.024,.08,10),blackM,-.02,-.14,.1);add(g,box(.02,.17,.1),chartM,-.07,-.02,0);add(g,box(.1,.02,.17),steel,.03,.06,0)}

// ---------- marcas do tempo e mobília da ala ----------
{const wg=(s,z,y=0)=>{const g=new T.Group();g.position.set(s*W/2,y,z);g.rotation.y=-s*Math.PI/2;hall.add(g);return g}; // z local aponta para dentro do corredor
const flat=(p,w,h,m,...a)=>{const q=add(p,new T.PlaneGeometry(w,h),m,...a);q.castShadow=false;return q};
const decal=(w,h,d,o={})=>M(0xffffff,.85,0,{map:tex(w,h,d),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...o});
// pilares e vigas quebram a repetição do corredor
const pil=M(0x807d64,.85),pilB=M(0x2b5047,.5);
for(const z of[-4.55,-14.95,-21.9,-32.6]){for(const s of[-1,1]){add(hall,box(.1,H,.34),pil,s*(W/2-.05),H/2,z);add(hall,box(.115,1.44,.355),pilB,s*(W/2-.05),.72,z);add(hall,box(.125,.05,.37),railM,s*(W/2-.05),1.45,z)}add(hall,box(W,.2,.34),pil,0,H-.1,z)}
// placas luminosas de saída, penduradas nas vigas
const saida=placa('SAÍDA','#0c3a26','#c9ffdc',1.7);
for(const[z,x]of[[-14.95,-.5],[-32.6,.9]]){add(hall,box(.66,.24,.1),frame,x,H-.38,z);for(const e of[-1,1]){flat(hall,.6,.19,saida,x,H-.38,z+e*.052,0,e<0?Math.PI:0);add(hall,cyl(.008,.008,.1,6),steel,x+e*.24,H-.23,z)}}
// elevador interditado
{const g=new T.Group();g.position.set(.35,0,Z0);g.rotation.y=Math.PI;hall.add(g);
  add(g,box(1.86,2.42,.12),frame,0,1.21,0);add(g,box(1.56,2.2,.04),voidM,0,1.1,.05);
  add(g,box(.75,2.18,.05),steel,-.39,1.09,.075);add(g,box(.72,2.18,.05),steel,.43,1.09,.07,0,0,-.012);
  for(const[y,r]of[[.82,.11],[1.42,-.15]])add(g,box(1.95,.17,.035),railM,0,y,.14,0,0,r);
  flat(g,.72,.4,M(0xffffff,.8,0,{map:sign('INTERDITADO|USE A ESCADA','#a87d2c','#241d14',512,284,78)}),-.05,1.13,.18,0,0,.05);
  add(g,box(.62,.2,.05),blackM,0,2.58,.03);for(let i=0;i<5;i++)add(g,cyl(.022,.022,.02,10),i==1?alertM:steel,-.2+i*.1,2.58,.06,Math.PI/2);
  add(g,box(.13,.26,.03),steel,1.12,1.2,.02);add(g,cyl(.022,.022,.02,12),alertM,1.12,1.25,.04,Math.PI/2);add(g,cyl(.022,.022,.02,12),blackM,1.12,1.15,.04,Math.PI/2);
  // relógio parado
  const rel=M(0xffffff,.5,0,{map:tex(128,128,(c)=>{c.fillStyle='#b9b49b';c.fillRect(0,0,128,128);c.strokeStyle='#1c211e';for(let i=0;i<12;i++){c.lineWidth=i%3?2:5;c.beginPath();c.moveTo(64+Math.sin(i*.5236)*46,64-Math.cos(i*.5236)*46);c.lineTo(64+Math.sin(i*.5236)*56,64-Math.cos(i*.5236)*56);c.stroke()}c.lineWidth=5;c.beginPath();c.moveTo(64,64);c.lineTo(42,48);c.stroke();c.lineWidth=3;c.beginPath();c.moveTo(64,64);c.lineTo(88,28);c.stroke();grime(c,128,128,5,.6)})});
  add(g,cyl(.19,.19,.05,28),blackM,-1.55,2.35,.03,Math.PI/2);add(g,new T.CircleGeometry(.17,28),rel,-1.55,2.35,.058).castShadow=false}
// quadros de avisos: cortiça, escalas e um registro de sinal
const note=(c,x,y,w,h,r,t,k)=>{c.save();c.translate(x,y);c.rotate(r);c.fillStyle='#0006';c.fillRect(4,5,w,h);c.fillStyle=k;c.fillRect(0,0,w,h);c.fillStyle='#2b2a24';c.font='700 20px Arial';c.fillText(t,10,27,w-20);c.fillStyle='#2b2a2488';for(let q=42;q<h-14;q+=13)c.fillRect(10,q,(w-20)*(.45+rnd()*.55),3);c.fillStyle='#a63c28';c.beginPath();c.arc(w/2,6,6,0,7);c.fill();c.restore()};
const corkM=M(0xffffff,.95,0,{map:tex(1024,640,(c,w,h)=>{c.fillStyle='#7a5836';c.fillRect(0,0,w,h);for(let i=0;i<6000;i++){c.fillStyle=rnd()>.5?'#5a3d2255':'#c49a6444';c.fillRect(rnd()*w,rnd()*h,4,3)}
  note(c,40,40,210,270,-.04,'PLANTÃO ALA 7','#c4bb99');note(c,290,60,200,150,.05,'RAMAL 71 MUDO','#b8934d');note(c,55,350,230,220,.03,'NÃO RESPONDER','#bdb59b');note(c,320,270,190,280,-.06,'ACHADOS','#a6b19c');note(c,770,50,200,250,.04,'TURNO DA NOITE','#c4bb99');note(c,800,350,170,200,-.08,'CHAVES','#b8934d');
  c.fillStyle='#c0c7b4';c.fillRect(540,110,210,340);c.strokeStyle='#33524a55';for(let y=120;y<450;y+=16){c.beginPath();c.moveTo(540,y);c.lineTo(750,y);c.stroke()}c.strokeStyle='#8c2f20';c.lineWidth=3;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<210;x+=3)c.lineTo(540+x,180+k*100+Math.sin(x*.4)*(x>80&&x<150?38:5)*rnd());c.stroke()}grime(c,w,h,18,.6)})});
const board=g=>{add(g,box(1.42,.92,.04),railM,0,0,.02);flat(g,1.34,.84,corkM,0,0,.042);flat(g,.18,.25,chartM,.5,-.36,.06,-.25,0,.12)};
board(wg(1,-8.35,1.85));{const g=new T.Group();g.position.set(-1.55,1.62,Z0);g.rotation.y=Math.PI;hall.add(g);board(g)}
// suporte de soro
{const g=new T.Group();g.position.set(-1.72,0,-5.72);hall.add(g);add(g,cyl(.012,.014,1.95,10),steel,0,1.02,0);for(let i=0;i<5;i++){const a=i*1.2566;add(g,box(.26,.022,.03),steel,Math.cos(a)*.13,.07,-Math.sin(a)*.13,0,a);add(g,sph(.026,8),blackM,Math.cos(a)*.25,.028,-Math.sin(a)*.25)}
  add(g,box(.3,.014,.014),steel,0,1.98,0);add(g,cyl(.022,.022,.07,10),blackM,0,1.15,0);const bag=M(0xaab292,.25,0,{transparent:true,opacity:.72});add(g,sph(.075,14),bag,-.13,1.8,0,0,0,0,.85,1.6,.38);add(g,box(.1,.1,.004),chartM,-.13,1.8,-.031);add(g,cyl(.012,.008,.06,8),bag,-.13,1.65,0);cabo(g,[[-.13,1.63,0],[-.15,1.3,.03],[-.06,.95,-.05],[.04,1.12,-.04],[.06,.8,-.03]],.004,creamM)}
// armário de vidro com frascos
{const g=wg(1,-16.6),w=M(0x9aa38d,1,.3,metalP);add(g,box(.95,.75,.42),w,0,.44,.22);add(g,box(.95,1.02,.03),w,0,1.32,.03);for(const s of[-1,1]){add(g,box(.03,1.02,.38),w,s*.46,1.32,.21);add(g,box(.45,.68,.02),doorM,s*.23,.44,.435);add(g,box(.02,.13,.02),steel,s*.04,.48,.455);add(g,box(.04,.07,.04),blackM,s*.42,.035,.38)}
  add(g,box(.95,.03,.42),w,0,1.84,.22);const pot=[M(0x5a3218,.2),M(0x365c4c,.2),creamM];for(let k=0;k<3;k++){add(g,box(.9,.015,.34),steel,0,.84+k*.33,.2);for(let i=0;i<7;i++){if(rnd()<.25)continue;const hh=.09+rnd()*.11,x=-.38+i*.125;add(g,cyl(.034,.034,hh,10),pot[(i*2+k)%3],x,.85+k*.33+hh/2,.2);add(g,cyl(.018,.018,.03,8),blackM,x,.865+k*.33+hh,.2)}}
  add(g,box(.44,1,.01),M(0x9fc4b8,.08,.1,{transparent:true,opacity:.2}),-.23,1.33,.41).castShadow=false;for(const y of[.84,1.82])add(g,box(.45,.03,.02),steel,-.23,y,.415);for(const x of[-.44,-.02])add(g,box(.025,1,.02),steel,x,1.33,.415)}
// cadeiras de espera presas numa barra
{const g=wg(-1,-20.2),sh=M(0x94602f,.45);add(g,box(1.75,.05,.05),blackM,0,.36,.34);for(const s of[-1,1]){add(g,box(.05,.36,.05),blackM,s*.7,.18,.34);add(g,box(.05,.04,.5),blackM,s*.7,.02,.34)}for(let i=0;i<3;i++){if(i==2){add(g,box(.5,.045,.46),sh,.62,.3,.42,.5,0,.25);continue}const x=-.58+i*.58;add(g,box(.5,.045,.46),sh,x,.43,.36,-.06);add(g,box(.5,.44,.04),sh,x,.7,.12,-.17);add(g,box(.5,.06,.06),sh,x,.46,.14)}}
// telefone de parede fora do gancho
{const g=wg(-1,-15.75,1.45);add(g,box(.28,.4,.03),steel,0,0,.02);add(g,box(.21,.3,.1),blackM,0,0,.07);add(g,cyl(.062,.062,.02,20),creamM,0,-.03,.125,Math.PI/2);add(g,cyl(.026,.026,.03,14),blackM,0,-.03,.13,Math.PI/2);for(let i=0;i<9;i++)add(g,cyl(.009,.009,.026,6),blackM,Math.cos(i*.6)*.043,-.03+Math.sin(i*.6)*.043,.126,Math.PI/2);
  const q=[];for(let i=0;i<=60;i++)q.push([.12+Math.cos(i*1.3)*.012+Math.sin(i/60*3)*.05,-.12-i*.0105,.1+Math.sin(i*1.3)*.012]);cabo(g,q,.004,blackM,160);add(g,box(.045,.2,.035),blackM,.14,-.85,.1,0,0,.15);for(const s of[-1,1])add(g,cyl(.032,.032,.04,12),blackM,.14-s*.013,-.85+s*.085,.125,Math.PI/2)}
// quadro de força arrombado
{const g=wg(-1,-22.9,1.62);add(g,box(.6,.8,.05),voidM,0,0,.03);for(const s of[-1,1]){add(g,box(.03,.8,.12),steel,s*.3,0,.06);add(g,box(.6,.03,.12),steel,0,s*.4,.06)}const d=new T.Group();d.position.set(-.31,0,.12);d.rotation.y=-1.9;g.add(d);add(d,box(.6,.8,.02),steel,.3,0,0);
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){add(g,box(.065,.11,.05),blackM,-.2+i*.08,.18-j*.2,.08);add(g,box(.02,.035,.03),creamM,-.2+i*.08,.18-j*.2+(i*j%3?.015:-.015),.11);add(g,sph(.008,8),(i+j)%4?okM:alertM,-.2+i*.08,.265-j*.2,.08)}
  [redM,brassM,creamM,blackM].forEach((m,i)=>cabo(g,[[-.18+i*.1,-.1,.09],[-.16+i*.09,-.28,.15],[-.1+i*.05,-.55-i*.07,.2],[-.13+i*.11,-.75-i*.05,.16+i*.03]],.006,m));cabo(g,[[0,.4,.05],[0,.8,.05],[0,1.3,.05]],.02,steel,4)}
// carrinho com gravador de rolo (equipamento de escuta do Instituto)
{const g=wg(1,-26.3);for(const x of[-.36,.36])for(const z of[.1,.5]){add(g,cyl(.014,.014,.78,8),steel,x,.47,z);add(g,cyl(.05,.05,.03,14),blackM,x,.05,z,0,0,Math.PI/2)}for(const y of[.26,.84])add(g,box(.8,.03,.48),steel,0,y,.3);
  add(g,box(.62,.5,.24),frame,0,1.11,.26);add(g,box(.58,.46,.02),creamM,0,1.11,.385);for(const s of[-1,1]){add(g,cyl(.115,.115,.012,24),steel,s*.145,1.2,.41,Math.PI/2);add(g,cyl(.08,.08,.02,20),railM,s*.145,1.2,.412,Math.PI/2);add(g,cyl(.02,.02,.04,10),blackM,s*.145,1.2,.42,Math.PI/2)}
  add(g,box(.1,.06,.03),blackM,0,1.03,.4);add(g,box(.12,.06,.02),M(0x1a1206,.4,0,{emissive:0xffa640,emissiveIntensity:1.6}),.2,1.0,.4);for(let i=0;i<5;i++)add(g,box(.05,.03,.03),i==1?alertM:blackM,-.22+i*.08,.93,.4);add(g,box(.5,.22,.32),blackM,-.05,.39,.3);cabo(g,[[.31,1,.25],[.5,.7,.3],[.46,.2,.4],[.6,.02,.6],[1.1,.015,.75],[1.6,.015,.5]],.009,blackM,30)}
// cilindro de oxigênio e balde com esfregão
{const g=new T.Group();g.position.set(-2.08,0,-30.2);hall.add(g);add(g,cyl(.11,.11,1.15),pilB,0,.6,0);add(g,sph(.11,18),pilB,0,1.175,0);add(g,cyl(.03,.03,.13,10),brassM,0,1.32,0);add(g,cyl(.045,.045,.03,12),steel,0,1.41,0);add(g,cyl(.035,.035,.03,12),creamM,.07,1.34,0,0,0,Math.PI/2);add(g,cyl(.118,.118,.04),steel,0,.85,0);add(g,cyl(.13,.13,.04),blackM,0,.02,0)}
{const g=new T.Group();g.position.set(1.95,0,-18.3);hall.add(g);add(g,cyl(.17,.13,.3),brassM,0,.17,0);add(g,cyl(.155,.155,.01),voidM,0,.32,0).castShadow=false;add(g,cyl(.013,.013,1.45,8),railM,.13,.88,.02,0,0,-.17);for(let i=0;i<7;i++)cabo(g,[[.02,.24,.02],[-.05+i*.02,.34,.06],[-.15+i*.05,.29,.16],[-.17+i*.055,.14,.19]],.011,creamM,8)}
// eletrodutos, caixas de passagem, alto-falantes e fios soltos
for(const s of[-1,1]){add(hall,cyl(.014,.014,L,8),steel,s*(W/2-.02),2.72,mid,Math.PI/2);for(const z of[-1.2,-7.9,-14.2,-19,-26.8,-33.5]){const g=wg(s,z,2.72);add(g,box(.15,.15,.07),frame,0,0,.035);add(g,cyl(.011,.011,.24,6),steel,.04,.18,.02)}}
for(const[s,z]of[[1,-1.4],[-1,-12],[1,-24.6],[-1,-33.8]]){const g=wg(s,z,2.42);add(g,box(.34,.24,.13),railM,0,0,.09,.2);for(let i=0;i<5;i++)add(g,box(.28,.016,.02),blackM,0,-.075+i*.037,.158+i*.0075,.2)}
const tile=M(0x7f7d6d,.95);
for(const[x,z,k]of[[.575,-10.42,1],[-.575,-25.58,-1]]){flat(hall,1.1,1.12,voidM,x,H-.006,z,Math.PI/2);for(const e of[-1,1]){add(hall,box(1.16,.025,.025),steel,x,H-.012,z+e*.57);add(hall,box(.025,.025,1.16),steel,x+e*.56,H-.012,z)}
  add(hall,box(.55,.02,.95),tile,x+k*.36,H-.26,z,.05,0,k*1.12);
  [blackM,redM,blackM,brassM].forEach((m,i)=>cabo(hall,[[x-.3*k+i*.07,H,z-.2+i*.1],[x-.28*k+i*.05,H-.3-i*.08,z-.15+i*.08],[x-.2*k+i*.04,H-.55-i*.1,z+.02],[x-.3*k+i*.09,H-.62-i*.06,z+.1-i*.07]],.006,m,12))}
for(const[z,a]of[[-2.2,.25],[-11.5,.4],[-19.4,.3],[-30.6,.45]])cabo(hall,[[-1.45,H-.08,z],[-1.1,H-.1-a*.6,z-.6],[-.6,H-.1-a,z-1.2],[-.2,H-.12-a*.5,z-1.9],[.1,H-.02,z-2.3]],.009,blackM);
// infiltração, riscos de maca, setas pintadas e marcas de rodas
const leak=decal(256,512,(c,w,h)=>{for(let i=0;i<26;i++){const x=w*.15+rnd()*w*.7,l=h*(.3+rnd()*.65),q=c.createLinearGradient(0,0,0,l);q.addColorStop(0,'rgba(44,30,14,.6)');q.addColorStop(1,'rgba(44,30,14,0)');c.fillStyle=q;c.fillRect(x,0,3+rnd()*22,l)}});
const scuff=decal(1024,256,(c,w,h)=>{for(let i=0;i<60;i++){c.strokeStyle=`rgba(18,20,17,${.15+rnd()*.45})`;c.lineWidth=1+rnd()*4;const x=rnd()*w*.8,y=h*(.2+rnd()*.6);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+50,y+rnd()*10-5,x+60+rnd()*200,y+rnd()*16-8);c.stroke()}});
const arrow=decal(1024,200,(c,w,h)=>{c.fillStyle='rgba(38,52,46,.85)';c.font='700 92px "Arial Narrow",Arial';c.textBaseline='middle';c.textAlign='center';c.fillText('ESCUTA   ONDAS   ALA 7',w/2,h/2,w-40);c.globalCompositeOperation='destination-out';for(let i=0;i<900;i++)c.fillRect(rnd()*w,rnd()*h,rnd()*7,rnd()*4)});
for(const[s,z,w]of[[-1,-1,1.2],[1,-4,.9],[-1,-8.6,1.5],[1,-10.6,1.3],[-1,-14.2,1],[1,-18.4,1.4],[-1,-23.6,1.2],[1,-25.6,1.2],[-1,-31.4,1.5],[1,-34,1.4]])flat(wg(s,z),w,1.9,leak,0,H-.95,.004);
for(const[s,z]of[[-1,-7],[1,-9.4],[-1,-12.8],[1,-15.9],[-1,-20],[1,-23.4],[-1,-28.6],[1,-31]])flat(wg(s,z),2.4,.6,scuff,0,.72,.005);
flat(wg(1,-10.7),1.6,.3,arrow,0,1.95,.006);flat(wg(-1,-27.4),1.6,.3,arrow,0,1.95,.006);
const track=decal(256,1024,(c,w,h)=>{c.lineCap='round';for(const x0 of[70,176])for(let k=0;k<3;k++){c.strokeStyle=`rgba(14,16,12,${.18+k*.06})`;c.lineWidth=9-k*3;c.beginPath();for(let y=0;y<=h;y+=32)c.lineTo(x0+Math.sin(y*.006)*34+rnd()*3,y);c.stroke()}});
for(const[x,z,l,r]of[[-.9,-7,5,.07],[.8,-12,6,-.1],[-.5,-19.5,6,.12],[.9,-23,5,.05],[-.3,-30,7,-.08]])flat(hall,1.1,l,track,x,.004,z,-Math.PI/2,0,r);

// ---------- entulho instanciado: uma chamada de desenho por tipo ----------
const dm=new T.Object3D(),cc=new T.Color(),inst=(geo,mat,n,fn,sombra)=>{const m=new T.InstancedMesh(geo,mat,n);for(let i=0;i<n;i++){dm.position.set(0,0,0);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);cc.set(0xffffff);fn(i,dm,cc);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);m.setColorAt(i,cc)}m.userData.fixo=true;m.frustumCulled=false;m.castShadow=!!sombra;m.receiveShadow=true;hall.add(m)};
const zz=()=>Z0-.4-rnd()*(L-2.5),beira=()=>(rnd()<.5?-1:1)*(W/2-.08-rnd()*rnd()*.75),buracos=[[.575,-10.42],[-.575,-25.58]];
const folha=new T.PlaneGeometry(.21,.29,3,4);folha.rotateX(-Math.PI/2);{const a=folha.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,Math.pow(Math.abs(a.getX(i)*.6+a.getZ(i))/.2,3)*.02);folha.computeVertexNormals()}
inst(folha,chartM,150,(i,o,c)=>{const g=i<60;o.position.set(g?beira():(rnd()-.5)*3.9,.007+(i%12)*.0007,zz());o.rotation.y=rnd()*6.3;o.scale.setScalar(.85+rnd()*.3);c.setScalar(.62+rnd()*.38)});
const lasca=new T.CylinderGeometry(.5,.56,1,5,1);{const a=lasca.attributes.position;for(let i=0;i<a.count;i++){const k=Math.round(Math.atan2(a.getZ(i),a.getX(i))*3);a.setX(i,a.getX(i)*(1+.35*Math.sin(k*2.1)));a.setZ(i,a.getZ(i)*(1+.3*Math.cos(k*3.7)))}lasca.computeVertexNormals()}
inst(lasca,M(0xffffff,.95),620,(i,o,c)=>{const b=i<150&&buracos[i%2];if(b)o.position.set(b[0]+(rnd()+rnd()-1)*1.1,.012,b[1]+(rnd()+rnd()-1)*1.1);else o.position.set(beira(),.008,zz());const s=.015+rnd()*rnd()*(b?.16:.1);o.scale.set(s,.008+rnd()*.016,s*(.6+rnd()*.6));o.rotation.set((rnd()-.5)*.3,rnd()*6.3,(rnd()-.5)*.3);c.set(rnd()<.6?0x9c9272:0x716a58).multiplyScalar(.75+rnd()*.35)},true);
inst(lasca,M(0xffffff,.22),320,(i,o,c)=>{o.position.set(beira(),.008,zz());const s=.015+rnd()*.055;o.scale.set(s,.009,s);o.rotation.set((rnd()-.5)*.5,rnd()*6.3,(rnd()-.5)*.5);c.setHSL(.465,.26,.16+rnd()*.14)});
inst(new T.LatheGeometry([[0,0],[.008,0],[.008,.004],[.0032,.005],[.003,.03],[0,.034]].map(q=>new T.Vector2(...q)),7),steel,130,(i,o,c)=>{const b=i<40&&buracos[i%2];o.position.set(b?b[0]+(rnd()-.5)*1.6:(rnd()-.5)*4.2,.008,b?b[1]+(rnd()-.5)*1.6:zz());o.rotation.set(Math.PI/2,0,rnd()*6.3);c.setScalar(.6+rnd()*.4)});
// pastas de arquivo, em pilhas caídas perto dos arquivos e das macas
const pilhas=[[-1.35,-12.9],[-1.3,-14.1],[1.45,-31.7],[1.2,-7.4],[-1.75,-24.1],[1.6,-27.3],[-1.6,-1.2]];
inst(box(.24,.012,.32),M(0xffffff,.85),46,(i,o,c)=>{const p=pilhas[i%7],n=(i/7)|0;o.position.set(p[0]+(rnd()-.5)*(n>3?1:.14),n>3?.009:.009+n*.0135,p[1]+(rnd()-.5)*(n>3?1:.14));o.rotation.y=rnd()*(n>3?6.3:.8);c.set([0x9a7c48,0x7d8a6c,0x8d4b36][i%3]).multiplyScalar(.8+rnd()*.25)},true)}

// luminárias
const lamps=[];for(let i=0;i<7;i++){const z=-1-i*5.6,broken=i%2==1, // uma sim, uma não: a lanterna conduz nos trechos escuros
    mat=M(0x111111,.4,0,{emissive:0xe5f2cf});
  const g=new T.Group();g.position.set(0,H-.07,z);g.rotation.z=i==5?.22:0;hall.add(g);
  add(g,box(.42,.08,1.5),frame);for(const e of[-1,1])add(g,box(.32,.05,.05),blackM,0,-.055,e*.71);for(const x of[-.1,.1]){const t=add(g,cyl(.028,.028,1.4),mat,x,-.06,0,Math.PI/2);t.castShadow=false}
  const p=new T.PointLight(0xb9c8a4,1,6.2,1.7);p.position.set(0,H-.45,z);S.add(p);lamps.push({z,broken,mat,p,v:1})}
S.add(new T.HemisphereLight(0x6f8d84,0x2b2015,.2));
const over=new T.SpotLight(0xb4bfa0,1.5,8,.95,.9,1.2);over.castShadow=true;over.shadow.mapSize.set(1024,1024);over.shadow.bias=-.0008;over.shadow.normalBias=.02;S.add(over,over.target);

// tudo no corredor é estático: uma malha por material, mais os instanciados
fundir(hall);S.add(hall);
// piso molhado: a cena é espelhada embaixo; o piso é quase opaco no seco e bem transparente na poça
const mir=hall.clone();mir.scale.y=-1;mir.traverse(o=>{o.castShadow=false});S.add(mir);
const floorM=M(0xffffff,1,.03,{...floorP,alphaMap:poca,transparent:true});
floorM.onBeforeCompile=q=>{const uv='vUv*vec2(1.,1./9.)';q.fragmentShader=q.fragmentShader
  .replace('#include <alphamap_fragment>',`float seco=texture2D(alphaMap,${uv}).g,agua=1.-smoothstep(.42,.86,seco);float rasante=pow(clamp(1.-abs(normalize(vViewPosition).y),1e-4,1.),3.);diffuseColor.a*=mix(seco,seco*(1.-.35*rasante),agua);diffuseColor.rgb*=mix(1.,.5,smoothstep(0.,.25,agua));`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,agua);')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,geometryNormal,agua));')};
const floor=add(S,new T.PlaneGeometry(W,L),floorM,0,0,mid,-Math.PI/2);floor.castShadow=false;

// ---------- a Estática (anomalia original) ----------
const nc=document.createElement('canvas');nc.width=nc.height=64;const ng=nc.getContext('2d'),nt=new T.CanvasTexture(nc);nt.magFilter=T.NearestFilter;
const noise=()=>{const d=ng.createImageData(64,64);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=v*.75;d.data[i+1]=v;d.data[i+2]=v*.92;d.data[i+3]=255}ng.putImageData(d,0,0);nt.needsUpdate=true};noise();
const nm=new T.MeshBasicMaterial({map:nt,fog:false}),stat=[];
const telaG=new T.PlaneGeometry(2.5,2.4),telaM=new T.MeshBasicMaterial({map:nt,color:0x5d8f88,fog:false}),refl=new T.Group();
add(S,telaG,telaM,0,1.2,Z1-.5).castShadow=false;add(refl,telaG,telaM,0,-1.2,Z1-.5,0,0,Math.PI).castShadow=false;S.add(refl);
// cada item de stat guarda só a pose (jogo.js anima s.m); quem desenha é uma malha instanciada, com o reflexo junto
for(let i=0;i<34;i++){const s=.05+rnd()*rnd()*.42,m=new T.Object3D();m.position.set((rnd()-.5)*3.4,.3+rnd()*2.4,Z1+.6+rnd()*rnd()*6);stat.push({m,y:m.position.y,k:rnd()*6,d:[s,s*(.3+rnd()*1.6),s*.25]})}
const statI=new T.InstancedMesh(box(1,1,1),nm,68),statO=new T.Object3D();statI.frustumCulled=false;refl.add(statI);
const poeStat=()=>{stat.forEach((s,i)=>{const m=s.m,k=m.visible?m.scale.x:0;for(const e of[1,-1]){statO.position.set(m.position.x,m.position.y*e,m.position.z);statO.rotation.set(m.rotation.x*e,m.rotation.y,0);statO.scale.set(s.d[0]*k,s.d[1]*k,s.d[2]*k);statO.updateMatrix();statI.setMatrixAt(e>0?i:34+i,statO.matrix)}});statI.instanceMatrix.needsUpdate=true};poeStat();
const antesCena=[poeStat];S.onBeforeRender=()=>{for(const f of antesCena)f()};
const sl=new T.PointLight(0x8fe0d2,.8,11,1.5);sl.position.set(0,1.5,Z1+1);S.add(sl);

