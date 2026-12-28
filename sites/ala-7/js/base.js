// Renderizador, texturas e atalhos de malha. Scripts comuns: os const de topo são compartilhados entre os arquivos.
const $=i=>document.getElementById(i), T=THREE, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const say=t=>{if($('m').textContent!==t)$('m').textContent=t};
let R;try{R=new T.WebGLRenderer({canvas:$('c'),antialias:true})}catch(e){say('Este navegador não conseguiu abrir o 3D (WebGL).');throw e}
R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.debug.checkShaderErrors=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
const S=new T.Scene();S.background=new T.Color(0x0b1211);S.fog=new T.FogExp2(0x0e1a18,.042);
const cam=new T.PerspectiveCamera(52,1,.05,80);
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

// ---------- texturas desenhadas em canvas ----------
const tex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
const grime=(g,w,h,n,a)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*w*.12,q=g.createRadialGradient(x,y,0,x,y,r);
  q.addColorStop(0,`rgba(38,28,14,${a*rnd()})`);q.addColorStop(1,'rgba(38,28,14,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}};
const wallT=tex(1024,1024,(g,w,h)=>{
  g.fillStyle='#b9ae87';g.fillRect(0,0,w,h);grime(g,w,h,50,.25);
  const top=h*.52,s=64;                                   // azulejo na metade de baixo
  for(let y=top;y<h;y+=s)for(let x=0;x<w;x+=s){const l=30+rnd()*7;g.fillStyle=`hsl(168 24% ${l}%)`;g.fillRect(x+2,y+2,s-4,s-4);
    g.fillStyle='#ffffff16';g.fillRect(x+2,y+2,s-4,5);g.fillStyle='#0003';g.fillRect(x+2,y+s-8,s-4,6)}
  g.fillStyle='#a8573c';g.fillRect(0,top-34,w,30);
  for(let i=0;i<30;i++){const x=rnd()*w,l=60+rnd()*330,q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'#3a2a1688');q.addColorStop(1,'#3a2a1600');g.fillStyle=q;g.fillRect(x,0,3+rnd()*14,l)}
  for(let i=0;i<9;i++){g.fillStyle='#7d7763';g.beginPath();const x=rnd()*w,y=rnd()*top*.8;for(let a=0;a<9;a++)g.lineTo(x+Math.cos(a*.7)*(12+rnd()*32),y+Math.sin(a*.7)*(10+rnd()*26));g.fill()}
  grime(g,w,h,30,.5)},13,1);
const floorT=tex(1024,1024,(g,w,h)=>{const s=128;for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?`hsl(45 16% ${50+rnd()*6}%)`:`hsl(170 16% ${25+rnd()*5}%)`;g.fillRect(x*s,y*s,s,s);g.strokeStyle='#1a1f1b';g.strokeRect(x*s,y*s,s,s)}
  grime(g,w,h,110,.55);g.strokeStyle='#12161466';for(let i=0;i<26;i++){g.beginPath();let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);for(let k=0;k<5;k++)g.lineTo(x+=rnd()*70-35,y+=rnd()*60);g.stroke()}},1,9);
const ceilT=tex(512,512,(g,w,h)=>{g.fillStyle='#8f8d7c';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle='#0002';g.fillRect(rnd()*w,rnd()*h,2,2)}grime(g,w,h,16,.7);g.strokeStyle='#4c4f47';g.lineWidth=9;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()},2,18);
const sign=(txt,bg,fg,w=512,h=160,f=84)=>tex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';txt.split('|').forEach((s,i,a)=>{g.font=`700 ${f}px "Arial Narrow",Arial,sans-serif`;g.fillText(s,w/2,h/2+(i-(a.length-1)/2)*f*1.05,w-50)});grime(g,w,h,8,.5)});

const M=(color,rough=.8,metal=0,o={})=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,...o});
const add=(p,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,s=20)=>new T.CylinderGeometry(a,b,h,s),sph=(r,s=24)=>new T.SphereGeometry(r,s,Math.round(s*.7));

