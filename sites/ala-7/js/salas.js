// ---------- salas laterais: enfermaria, escuta, arquivo e máquinas (posições e portas vêm de mapa.js) ----------
const Salas=(()=>{
const semente=seed,PI=Math.PI,HP=PI/2,sala=id=>Mapa.SALAS.find(s=>s.id==id),suave=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

// ---- cor por vértice: peças de cores diferentes cabem na mesma malha fundida ----
const cT=new T.Color(),tinta=(geo,hex,k=1)=>{cT.set(hex).multiplyScalar(k);const n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=cT.r;a[i*3+1]=cT.g;a[i*3+2]=cT.b}geo.setAttribute('color',new T.BufferAttribute(a,3));return geo};
const VC={vertexColors:true};
const panoP=pbr(256,256,(c,b,r,w,h)=>{c.fillStyle='#d8d4c4';c.fillRect(0,0,w,h);b.fillStyle=cinza(128);b.fillRect(0,0,w,h);r.fillStyle=cinza(238);r.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){b.fillStyle='#ffffff18';b.fillRect(0,y,w,1)}for(let x=0;x<w;x+=2){b.fillStyle='#00000018';b.fillRect(x,0,1,h)}
  grime(c,w,h,16,.5);for(let i=0;i<5;i++){const x=rnd()*w,y=rnd()*h,q=10+rnd()*30;c.strokeStyle='rgba(92,66,30,.28)';c.lineWidth=2;c.beginPath();c.ellipse(x,y,q,q*.7,rnd()*3,0,7);c.stroke();c.fillStyle='rgba(110,84,44,.16)';c.fill()}},1.2);
const madP=pbr(512,512,(c,b,r,w,h)=>{c.fillStyle='#8a8274';c.fillRect(0,0,w,h);b.fillStyle=cinza(150);b.fillRect(0,0,w,h);r.fillStyle=cinza(150);r.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){const y=rnd()*h,a=rnd()*6,k=rnd()*.05+.02,n=rnd();c.strokeStyle=n>.5?'rgba(255,240,210,.10)':'rgba(24,12,4,.22)';c.lineWidth=.6+rnd()*2.4;c.beginPath();for(let x=-8;x<=w+8;x+=16)c.lineTo(x,y+Math.sin(x*k*.35+a)*(3+rnd()*2));c.stroke();if(i%3==0){b.strokeStyle=cinza(118);b.lineWidth=1;b.beginPath();b.moveTo(0,y);b.lineTo(w,y);b.stroke()}}
  for(let i=0;i<4;i++){c.strokeStyle='rgba(20,12,6,.35)';c.lineWidth=3;c.beginPath();c.arc(rnd()*w,rnd()*h,24+rnd()*8,0,7);c.stroke()}for(let i=0;i<30;i++){const x=rnd()*w,y=rnd()*h,d=rnd()*70-35;[[c,'#d8c9a855'],[b,'#000'],[r,'#fff']].forEach(([g,k])=>{g.strokeStyle=k;g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+d*.3);g.stroke()})}grime(c,w,h,16,.5)},1.3);
const concP=pbr(1024,1024,(c,b,r,w,h)=>{c.fillStyle='#6f6d62';c.fillRect(0,0,w,h);b.fillStyle=cinza(150);b.fillRect(0,0,w,h);r.fillStyle=cinza(205);r.fillRect(0,0,w,h);
  for(let i=0;i<14000;i++){const x=rnd()*w,y=rnd()*h,k=rnd();c.fillStyle=k>.5?'#ffffff0e':'#00000018';c.fillRect(x,y,1+rnd()*4,1+rnd()*4);b.fillStyle=k>.5?'#ffffff14':'#00000020';b.fillRect(x,y,3,3)}
  for(let i=0;i<9;i++)trinca([c,b,r],rnd()*w,rnd()*h,18,22,['#1b1a16aa','#000','#fff'],2);
  for(let i=0;i<22;i++){const x=rnd()*w,y=rnd()*h,q=20+rnd()*70,k=(rnd()*9999)|0;casca(c,x,y,q,q*.7,'#2a261c44',k);casca(r,x,y,q,q*.7,cinza(70+rnd()*60),k)}
  c.strokeStyle='#26241d';b.strokeStyle='#000';for(const g of[c,b]){g.lineWidth=5;g.strokeRect(0,0,w,h)}grime(c,w,h,60,.6)},1.8);
const espP=pbr(128,128,(c,b,r,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);r.fillStyle='#fff';r.fillRect(0,0,w,h);const s=32;for(let y=0;y<4;y++)for(let x=0;x<4;x++)for(let k=0;k<16;k++){const v=k*16;b.fillStyle=cinza(v);b.fillRect(x*s+k,y*s+k,s-2*k,s-2*k);c.fillStyle=`rgba(${v},${v},${v},.5)`;c.fillRect(x*s+k,y*s+k,s-2*k,s-2*k)}},1.6);
const paredeM=gasta(M(0xffffff,1,0,{...wallP,...VC})),pisoM=M(0xffffff,1,.03,{...floorP,...VC}),concM=M(0xffffff,1,.03,{...concP,...VC}),tetoM=M(0xffffff,.95,0,{map:ceilT,...VC}),
  pint=M(0xffffff,1,.25,{...metalP,...VC}),liso=M(0xffffff,.8,0,VC),bril=M(0xffffff,.28,.15,VC),pano=M(0xffffff,1,0,{...panoP,...VC,side:T.DoubleSide}),mad=M(0xffffff,1,0,{...madP,...VC}),esp=M(0xffffff,1,0,{...espP,...VC}),
  vidroM=M(0x9fc4b8,.08,.1,{transparent:true,opacity:.2,depthWrite:false});

// ---- atlas: rótulos, painéis e telas desenhados uma vez; cada placa usa um recorte ----
const atlas=(W_,H_,itens)=>{const c=document.createElement('canvas');c.width=W_;c.height=H_;const g=c.getContext('2d'),R_={};let x=0,y=0,l=0;for(const[n,w,h,d]of[...itens].sort((a,b)=>b[2]-a[2])){if(x+w>W_){x=0;y+=l+4;l=0}if(y+h>H_)throw Error('atlas cheio: '+n);
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);d(g,w,h);g.restore();R_[n]=[(x+1)/W_,1-(y+h-1)/H_,(x+w-1)/W_,1-(y+1)/H_];x+=w+4;l=Math.max(l,h)}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return{t,R:R_}};
const txt=(g,s,x,y,f,cor,al='left',max)=>{g.font=`700 ${f}px "Arial Narrow",Arial,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=cor;g.fillText(s,x,y,max)};
const parafusos=(g,w,h)=>{for(const x of[9,w-9])for(const y of[9,h-9]){g.fillStyle='#141815';g.beginPath();g.arc(x,y,4,0,7);g.fill();g.strokeStyle='#8a8f86';g.lineWidth=1;g.beginPath();g.moveTo(x-3,y-1);g.lineTo(x+3,y+1);g.stroke()}};
const chapa=(g,w,h,cor)=>{g.fillStyle=cor;g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#ffffff1c');q.addColorStop(1,'#00000044');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#0008';g.lineWidth=4;g.strokeRect(1,1,w-2,h-2)};
const botao=(g,x,y,r,a)=>{g.strokeStyle='#d8cfae88';g.lineWidth=1.5;for(let i=0;i<=10;i++){const t=2.3+i*.48;g.beginPath();g.moveTo(x+Math.cos(t)*r*1.25,y+Math.sin(t)*r*1.25);g.lineTo(x+Math.cos(t)*r*1.5,y+Math.sin(t)*r*1.5);g.stroke()}g.fillStyle='#0f1210';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#2c312d';g.beginPath();g.arc(x-r*.1,y-r*.1,r*.75,0,7);g.fill();g.strokeStyle='#e8e0c4';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);g.stroke()};
const lombadas=(n,cores)=>(g,w,h)=>{g.fillStyle='#0b0d0b';g.fillRect(0,0,w,h);let x=2;while(x<w-10){const l=14+rnd()*12,alt=h*(.86+rnd()*.1);if(rnd()<.09){x+=l;continue}g.fillStyle=cores[(rnd()*cores.length)|0];g.fillRect(x,h-alt,l,alt);g.fillStyle='#0004';g.fillRect(x+l-3,h-alt,3,alt);g.fillStyle='#fff2';g.fillRect(x,h-alt,2,alt);
    g.fillStyle='#cfc6a4';const e=h-alt+alt*.12;g.fillRect(x+3,e,l-7,alt*.42);g.fillStyle='#2c2a22';for(let k=0;k<4;k++)g.fillRect(x+5,e+5+k*alt*.09,l-12,2);g.fillStyle=['#a3412c','#3f6f62','#c08a34'][(rnd()*3)|0];g.fillRect(x+3,h-alt*.22,l-7,6);x+=l+1.5}grime(g,w,h,n,.7)};
const papel=(tit,linhas,cor='#c3ba98')=>(g,w,h)=>{g.fillStyle=cor;g.fillRect(0,0,w,h);txt(g,tit,8,16,14,'#4b2b22','left',w-16);g.fillStyle='#39413caa';for(let y=32;y<h-10;y+=9)if(rnd()>.08)g.fillRect(8,y,(w-16)*(.4+rnd()*.6),linhas);if(rnd()>.4){g.strokeStyle='#8c2f20bb';g.lineWidth=2;g.beginPath();g.ellipse(w*.6,h*.6,w*.25,10,-.1,0,7);g.stroke()}grime(g,w,h,5,.6)};
const A1=atlas(2048,1024,[
  ['painel',384,512,(g,w,h)=>{chapa(g,w,h,'#5c6a5c');parafusos(g,w,h);g.fillStyle='#c9bf98';g.fillRect(70,22,w-140,38);txt(g,'QUADRO 3  RECEPTORES',w/2,42,24,'#2a2a22','center',w-160);
    for(let i=0;i<3;i++){const x=72+i*120;g.fillStyle='#0e1110';g.beginPath();g.arc(x,122,46,0,7);g.fill();g.fillStyle='#cfc7a6';g.beginPath();g.arc(x,122,40,0,7);g.fill();g.strokeStyle='#23251f';g.lineWidth=2;for(let k=0;k<=8;k++){const a=PI*.85+k*PI*.1625;g.beginPath();g.moveTo(x+Math.cos(a)*30,128+Math.sin(a)*30);g.lineTo(x+Math.cos(a)*37,128+Math.sin(a)*37);g.stroke()}g.strokeStyle='#a3301c';g.lineWidth=3;const a=PI*(1+.2+i*.27);g.beginPath();g.moveTo(x,130);g.lineTo(x+Math.cos(a)*32,130+Math.sin(a)*32);g.stroke();txt(g,['kV','A','Hz'][i],x,144,15,'#2a2a22','center')}
    for(let j=0;j<3;j++)for(let i=0;i<6;i++){const x=34+i*56,y=192+j*76;g.fillStyle='#131614';g.fillRect(x,y,40,54);g.fillStyle=(i*7+j)%5?'#8d8f80':'#9c3a26';g.fillRect(x+13,y+((i+j)%3?6:28),14,20);g.fillStyle='#cfc7a6';g.fillRect(x+2,y+57,36,9)}
    g.fillStyle='#b8862c';g.beginPath();g.moveTo(w/2,428);g.lineTo(w/2+44,498);g.lineTo(w/2-44,498);g.fill();txt(g,'!',w/2,472,48,'#1d1a12','center');grime(g,w,h,14,.7);for(let i=0;i<8;i++){const x=rnd()*w,q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#6b3a1c00');q.addColorStop(1,'#6b3a1c88');g.fillStyle=q;g.fillRect(x,h*.6,4+rnd()*8,h*.4)}}],
  ['gravador',384,384,(g,w,h)=>{chapa(g,w,h,'#7d806f');parafusos(g,w,h);g.strokeStyle='#23282466';g.lineWidth=3;for(const x of[104,280]){g.beginPath();g.arc(x,120,94,0,7);g.stroke()}g.fillStyle='#1a1e1b';g.fillRect(120,226,144,52);g.fillStyle='#3a403b';g.fillRect(132,234,32,36);g.fillRect(176,234,32,36);g.fillRect(220,234,32,36);
    g.strokeStyle='#3a1f10';g.lineWidth=4;g.beginPath();g.moveTo(24,160);g.lineTo(126,252);g.lineTo(258,252);g.lineTo(360,160);g.stroke();for(let i=0;i<6;i++){g.fillStyle='#d2caa8';g.fillRect(28+i*56,348,46,12);txt(g,['REB','PARA','TOCA','GRAVA','AVAN','ZERA'][i],51+i*56,354,11,'#22261f','center')}txt(g,'VALE CINZA  MOD. 71',w/2,300,17,'#23281f','center');grime(g,w,h,12,.6)}],
  ['receptor',384,192,(g,w,h)=>{chapa(g,w,h,'#3f4a44');parafusos(g,w,h);g.fillStyle='#0d100e';g.fillRect(24,20,230,52);for(let i=0;i<3;i++)botao(g,54+i*66,126,20,1+i*1.7);botao(g,316,64,36,4.1);botao(g,316,150,17,2.6);txt(g,'SINTONIA',316,116,13,'#d8cfae','center');for(let i=0;i<3;i++)txt(g,['GANHO','FILTRO','ECO'][i],54+i*66,168,12,'#d8cfae','center');for(let i=0;i<2;i++){g.fillStyle='#b9bdb0';g.fillRect(226+i*22,104,7,24)}grime(g,w,h,8,.6)}],
  ['fitasA',512,160,lombadas(10,['#5b3b2a','#3d4c45','#6f6447','#2c3330','#7a4a30'])],['fitasB',512,160,lombadas(12,['#2f3a36','#6b5a3a','#4a2f26','#54605a'])],
  ['caixas',512,160,(g,w,h)=>{g.fillStyle='#0b0d0b';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){const x=4+i*127,k=.9+rnd()*.25;g.fillStyle=`rgb(${118*k|0},${92*k|0},${58*k|0})`;g.fillRect(x,14,121,146);g.fillStyle='#0003';g.fillRect(x,14,121,16);g.fillStyle='#cfc6a4';g.fillRect(x+22,52,76,50);txt(g,'LOTE '+(71+i*3),x+60,68,17,'#4b2b22','center');txt(g,'1986',x+60,88,15,'#2c2a22','center');g.fillStyle='#120d08';g.beginPath();g.ellipse(x+60,126,18,8,0,0,7);g.fill()}grime(g,w,h,14,.7)}],
  ['gavetas',256,256,(g,w,h)=>{g.fillStyle='#4c3a24';g.fillRect(0,0,w,h);for(let j=0;j<5;j++)for(let i=0;i<4;i++){const x=4+i*63,y=4+j*50.5;g.fillStyle=['#7a5f3a','#6e5534','#846843'][(i*3+j)%3];g.fillRect(x,y,58,46);g.fillStyle='#fff1';g.fillRect(x,y,58,3);g.fillStyle='#0004';g.fillRect(x,y+42,58,4);g.fillStyle='#cfc6a4';g.fillRect(x+13,y+8,32,13);g.fillStyle='#b08b45';g.fillRect(x+21,y+27,16,7)}grime(g,w,h,10,.6)}],
  ['higiene',192,272,(g,w,h)=>{g.fillStyle='#c4bb99';g.fillRect(0,0,w,h);g.fillStyle='#2f5f55';g.fillRect(0,0,w,54);txt(g,'LAVE AS MÃOS',w/2,28,27,'#e4dcbb','center',w-16);g.fillStyle='#2f5f55';for(let i=0;i<3;i++){g.beginPath();g.arc(48,96+i*52,18,0,7);g.fill();txt(g,''+(i+1),48,97+i*52,22,'#e4dcbb','center');g.fillStyle='#39413caa';for(let k=0;k<3;k++)g.fillRect(78,84+i*52+k*10,90-k*18,3);g.fillStyle='#2f5f55'}txt(g,'e não atenda o ramal 71',w/2,h-18,16,'#8c2f20','center',w-14);grime(g,w,h,10,.6)}],
  ['freq',512,320,(g,w,h)=>{g.fillStyle='#b9b698';g.fillRect(0,0,w,h);g.strokeStyle='#33524a55';g.lineWidth=1;for(let x=20;x<w;x+=22){g.beginPath();g.moveTo(x,40);g.lineTo(x,h-16);g.stroke()}for(let y=40;y<h-10;y+=22){g.beginPath();g.moveTo(16,y);g.lineTo(w-16,y);g.stroke()}txt(g,'MAPA DE ESCUTA  FAIXA 3 A 30 MHz',w/2,20,22,'#2b2a24','center');
    for(let k=0;k<4;k++){g.strokeStyle=['#2f5f55','#33524a','#7a5836','#a3301c'][k];g.lineWidth=k==3?3:2;g.beginPath();for(let x=20;x<w-20;x+=4)g.lineTo(x,86+k*56-(k==3?Math.exp(-(((x-330)/26)**2))*78:0)+Math.sin(x*.11*(k+1))*6*rnd()+rnd()*7);g.stroke()}g.strokeStyle='#a3301c';g.lineWidth=4;g.beginPath();g.ellipse(330,190,54,64,0,0,7);g.stroke();txt(g,'DE ONDE VEM?',396,140,19,'#a3301c');grime(g,w,h,16,.6)}],
  ['lousa',384,256,(g,w,h)=>{g.fillStyle='#1f2e29';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.fillStyle='#ffffff08';g.fillRect(rnd()*w,rnd()*h,60,10)}txt(g,'TRANSCRIÇÃO  FITA 71',20,30,24,'#d6d8c4');['22:10  portão (voz de homem)','22:14  silêncio','22:15  a mesma voz, dentro','22:15  a mesma voz','22:15  a mesma'].forEach((s,i)=>txt(g,s,24,72+i*34,21,i>1?'#d8b49a':'#c4c9b8','left',w-40));grime(g,w,h,8,.5)}],
  ['escala',256,192,(g,w,h)=>{g.fillStyle='#c0b893';g.fillRect(0,0,w,h);txt(g,'ESCALA DA NOITE',w/2,20,20,'#2b2a24','center');g.strokeStyle='#2b2a2488';g.lineWidth=1.5;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(12,40+i*23);g.lineTo(w-12,40+i*23);g.stroke()}for(const x of[12,100,172,w-12]){g.beginPath();g.moveTo(x,40);g.lineTo(x,178);g.stroke()}for(let i=0;i<6;i++){g.fillStyle='#39413c99';g.fillRect(20,50+i*23,50+rnd()*20,3);g.fillRect(108,50+i*23,40+rnd()*16,3);if(i>1){g.strokeStyle='#a3301c';g.lineWidth=3;g.beginPath();g.moveTo(16,52+i*23);g.lineTo(94,50+i*23);g.stroke()}}grime(g,w,h,8,.6)}],
  ['perigo',256,128,(g,w,h)=>{g.fillStyle='#b8862c';g.fillRect(0,0,w,h);g.strokeStyle='#1d1a12';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);txt(g,'ALTA TENSÃO',w/2,44,36,'#1d1a12','center',w-30);txt(g,'só pessoal da ala 7',w/2,90,22,'#1d1a12','center',w-30);grime(g,w,h,10,.8)}],
  ['calendario',160,192,(g,w,h)=>{g.fillStyle='#c4bb99';g.fillRect(0,0,w,h);g.fillStyle='#8c2f20';g.fillRect(0,0,w,38);txt(g,'NOVEMBRO 1986',w/2,20,17,'#e4dcbb','center',w-10);for(let i=0;i<30;i++){const x=16+(i%7)*21,y=60+((i/7)|0)*26;txt(g,''+(i+1),x,y,13,i%7?'#2b2a24':'#8c2f20','center');if(i<13){g.strokeStyle='#2f5f55';g.lineWidth=2;g.beginPath();g.moveTo(x-7,y-7);g.lineTo(x+7,y+7);g.stroke()}}g.strokeStyle='#a3301c';g.lineWidth=3;g.beginPath();g.arc(16+6*21,60+26,12,0,7);g.stroke();grime(g,w,h,6,.6)}],
  ['papelA',112,152,papel('LAUDO DE SINAL',2)],['papelB',112,152,papel('PRONTUÁRIO',2,'#b9b698')],['papelC',112,152,papel('CIRCULAR 7',3,'#bda877')]]);
const papM=M(0xffffff,.85,0,{map:A1.t,side:T.DoubleSide});
const tubo=(g,w,h,cor)=>{g.fillStyle='#020403';g.fillRect(0,0,w,h);const q=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w*.6);q.addColorStop(0,cor);q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,w,h)};
const A2=atlas(1024,1024,[
  ['persiana',320,384,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#8fb3b4');q.addColorStop(.6,'#48666a');q.addColorStop(1,'#1c2c2f');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#16201f';for(let i=0;i<9;i++){const x=rnd()*w;g.beginPath();g.moveTo(x,h);g.lineTo(x+rnd()*60-30,h*.25);g.lineTo(x+14,h);g.fill()}
    for(let y=0;y<h;y+=17){g.save();g.translate(0,y);g.rotate(y>200&&y<290?(y-240)*.0011:0);g.fillStyle='#0b1110';g.fillRect(-8,0,w+16,y>200&&y<250?6:11);g.fillStyle='#5f7a76';g.fillRect(-8,0,w+16,1.5);g.restore()}g.fillStyle='#050807';for(const x of[0,w/2-6,w-10])g.fillRect(x,0,12,h);g.fillRect(0,0,w,10);g.fillRect(0,h-10,w,10)}],
  ['radiografia',384,288,(g,w,h)=>{g.fillStyle='#c4d6cf';g.fillRect(0,0,w,h);for(const x0 of[14,200]){g.fillStyle='#0d1718';g.fillRect(x0,14,170,h-28);const cx=x0+85;g.lineCap='round';g.strokeStyle='#a9c4c0aa';if(x0<100){g.lineWidth=13;g.beginPath();g.moveTo(cx,34);g.lineTo(cx,h-34);g.stroke();for(let i=0;i<8;i++){g.lineWidth=6;for(const s of[-1,1]){g.beginPath();g.moveTo(cx,52+i*22);g.quadraticCurveTo(cx+s*(56+i*2),42+i*22,cx+s*(50+i*2.4),78+i*22);g.stroke()}}}
      else{for(let i=0;i<5;i++){g.lineWidth=9;const a=-2.45+i*.42;for(let k=0;k<4;k++){const r0=46+k*32,r1=r0+25-k*3;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,190+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r1,190+Math.sin(a)*r1);g.stroke()}}g.lineWidth=20;g.beginPath();g.moveTo(cx-8,205);g.lineTo(cx-6,250);g.moveTo(cx+18,205);g.lineTo(cx+14,250);g.stroke()}}g.fillStyle='#0a0f0e';g.fillRect(188,0,8,h)}],
  ['osc',256,192,(g,w,h)=>{tubo(g,w,h,'#0a3a22');g.strokeStyle='#2c8f5544';g.lineWidth=1;for(let x=16;x<w;x+=28){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=12;y<h;y+=28){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}g.strokeStyle='#8dffb0';g.lineWidth=3;g.shadowColor='#4dff8a';g.shadowBlur=10;g.beginPath();for(let x=0;x<=w;x+=2)g.lineTo(x,h/2+Math.sin(x*.16)*(14+46*Math.exp(-(((x-150)/36)**2)))*Math.cos(x*.021));g.stroke()}],
  ['pulso',256,192,(g,w,h)=>{tubo(g,w,h,'#0b3330');g.strokeStyle='#9dffe4';g.lineWidth=3;g.shadowColor='#5dffd0';g.shadowBlur=9;g.beginPath();[[0,96],[60,96],[68,84],[76,96],[84,110],[92,30],[102,140],[110,96],[126,84],[140,96],[256,96]].forEach(q=>g.lineTo(...q));g.stroke();txt(g,'-- bpm',w-14,26,22,'#9dffe4','right')}],
  ['leitor',256,192,(g,w,h)=>{const q=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.65);q.addColorStop(0,'#d9c98a');q.addColorStop(1,'#4a3d18');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#2a2108';for(let y=20;y<h-16;y+=11)g.fillRect(24,y,(w-50)*(.4+rnd()*.6),4);g.fillStyle='#000';g.fillRect(24,86,130,14)}],
  ['dial',320,80,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#e8a03c');q.addColorStop(1,'#8a4a10');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#1d0f02';for(let i=0;i<40;i++)g.fillRect(10+i*7.7,i%5?34:22,2,i%5?14:26);for(let i=0;i<8;i++)txt(g,''+(3+i*4),14+i*39,62,17,'#1d0f02','center');g.fillStyle='#b01808';g.fillRect(222,8,4,h-16)}],
  ['vu',192,96,(g,w,h)=>{const q=g.createRadialGradient(w/2,h,10,w/2,h,w*.6);q.addColorStop(0,'#ffd27a');q.addColorStop(1,'#a86820');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#1d0f02';g.lineWidth=3;g.beginPath();g.arc(w/2,h+12,74,PI*1.2,PI*1.8);g.stroke();g.strokeStyle='#b01808';g.lineWidth=6;g.beginPath();g.arc(w/2,h+12,74,PI*1.65,PI*1.8);g.stroke();g.strokeStyle='#120802';g.lineWidth=3;g.beginPath();g.moveTo(w/2,h);g.lineTo(w/2+34,28);g.stroke();txt(g,'VU',26,h-14,16,'#1d0f02')}],
  ['gravando',320,96,(g,w,h)=>{g.fillStyle='#5a0d04';g.fillRect(0,0,w,h);g.strokeStyle='#ff8a5a';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);txt(g,'GRAVANDO',w/2,h/2+2,56,'#ffd9b0','center',w-40)}],
  ['relogio',192,72,(g,w,h)=>{g.fillStyle='#0c0302';g.fillRect(0,0,w,h);g.font='700 58px "Courier New",monospace';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff3a10';g.shadowBlur=12;g.fillStyle='#ff5a30';g.fillText('22:15',w/2,h/2+3)}],
  ['luzes',256,64,(g,w,h)=>{g.fillStyle='#070908';g.fillRect(0,0,w,h);for(let j=0;j<2;j++)for(let i=0;i<10;i++){const c=['#ff5a30','#3a120a','#ffb04a','#6fe39a','#12261a'][(i*3+j*2+((i*i)%4))%5];g.fillStyle=c;g.shadowColor=c;g.shadowBlur=6;g.beginPath();g.arc(18+i*24.5,18+j*28,7,0,7);g.fill()}}],
  ['branco',32,32,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h)}]]);
const telaS=M(0x202020,.3,0,{map:A2.t,emissive:0xffffff,emissiveMap:A2.t,emissiveIntensity:1.15});
const A3=atlas(1024,768,[
  ['sombra',256,256,(g,w,h)=>{g.filter='blur(20px)';g.fillStyle='rgba(0,0,0,.92)';g.fillRect(44,44,w-88,h-88);g.filter='none'}],
  ['mancha',256,256,(g,w,h)=>{for(let i=0;i<26;i++){const a=rnd()*6.3,d=rnd()*70,r=10+rnd()*42,x=w/2+Math.cos(a)*d,y=h/2+Math.sin(a)*d,q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,'rgba(46,16,10,.5)');q.addColorStop(.7,'rgba(38,14,9,.35)');q.addColorStop(1,'rgba(30,12,8,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}for(let i=0;i<40;i++){const a=rnd()*6.3,d=60+rnd()*60;g.fillStyle='rgba(46,16,10,.6)';g.beginPath();g.arc(w/2+Math.cos(a)*d,h/2+Math.sin(a)*d,1+rnd()*4,0,7);g.fill()}}],
  ['arrasto',512,160,(g,w,h)=>{for(let k=0;k<44;k++){const y=h*.2+rnd()*h*.6,x=rnd()*w*.3;g.strokeStyle=`rgba(42,15,10,${.08+rnd()*.26})`;g.lineWidth=2+rnd()*9;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.bezierCurveTo(w*.35,y+rnd()*24-12,w*.6,y+rnd()*30-15,x+w*(.4+rnd()*.3),y+rnd()*26-13);g.stroke()}}],
  ['escorrido',256,320,(g,w,h)=>{for(let i=0;i<24;i++){const x=w*.12+rnd()*w*.76,l=h*(.3+rnd()*.65),q=g.createLinearGradient(0,0,0,l);q.addColorStop(0,'rgba(40,26,12,.6)');q.addColorStop(1,'rgba(40,26,12,0)');g.fillStyle=q;g.fillRect(x,0,3+rnd()*20,l)}}],
  ['oleo',256,256,(g,w,h)=>{for(let i=0;i<20;i++){const a=rnd()*6.3,d=rnd()*70,r=18+rnd()*38,x=w/2+Math.cos(a)*d,y=h/2+Math.sin(a)*d,q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,'rgba(5,6,5,.8)');q.addColorStop(.8,'rgba(5,6,5,.6)');q.addColorStop(1,'rgba(5,6,5,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}}],
  ['garras',256,160,(g,w,h)=>{for(let i=0;i<4;i++)for(let m=0;m<3;m++){const x0=26+i*30+rnd()*8,y0=8+i*5+rnd()*14,cx=104+rnd()*22-m*9,cy=112+rnd()*14;for(const[c,e,d]of[['rgba(196,186,150,.4)',3.4,1],['rgba(12,9,6,.9)',2.2,0]]){g.fillStyle=c;for(let k=0;k<70;k++){const t=k/70,l=e*Math.sin(PI*Math.min(1,t*1.15+.05))*(.45+rnd()*.75);if(l<=0||rnd()<.06)continue;g.fillRect(x0+cx*t+Math.sin(t*5+i)*3+d+(m-1)*2.5,y0+cy*t*t*.8+cy*t*.2,1.9,l)}}}}],
  ['zebra',512,64,(g,w,h)=>{g.fillStyle='rgba(168,120,36,.85)';g.fillRect(0,0,w,h);g.fillStyle='rgba(20,18,12,.9)';for(let x=-64;x<w;x+=64){g.beginPath();g.moveTo(x,h);g.lineTo(x+32,h);g.lineTo(x+64+32,0);g.lineTo(x+64,0);g.fill()}g.globalCompositeOperation='destination-out';for(let i=0;i<700;i++)g.fillRect(rnd()*w,rnd()*h,rnd()*9,rnd()*5)}]]);
const decM=M(0xffffff,.7,0,{map:A3.t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const placaA=(a,m)=>(p,n,w,h,x=0,y=0,z=0,rx=0,ry=0,rz=0,espelha=0)=>{const r=a.R[n],g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(espelha?1-u.getX(i):u.getX(i))*(r[2]-r[0])+r[0],u.getY(i)*(r[3]-r[1])+r[1]);const q=add(p,g,m,x,y,z,rx,ry,rz);q.castShadow=false;return q};
const pap=placaA(A1,papM),tel=placaA(A2,telaS),dec=placaA(A3,decM);
const chao=(p,n,x,z,w,d,r=0,y=.006)=>dec(p,n,w,d,x,y,z,-HP,0,r),sombra=(p,x,z,w,d,r=0)=>chao(p,'sombra',x,z,w*1.75,d*1.75,r,.004);

// ---- atalhos: peça colorida, grupo posicionado, tampa sem sombra ----
const pc=(p,geo,hex,m,...a)=>add(p,tinta(geo,hex),m,...a),em=(p,x,z,ry,f,y=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);f(g);return g};
const tuboT=(p,pts,r,hex,m,n=18)=>{const q=cabo(p,pts,r,m,n);tinta(q.geometry,hex);return q};
const COR={esmalte:0x8f9a86,verde:0x4b6156,cinza:0x5d645c,escuro:0x1b211e,creme:0x8b8468,osso:0xa39b7c,lona:0x6d6a55,madeira:0x6b4a2c,madEsc:0x3d2a1a,couro:0x3a2519,ferrug:0x6a3b22,oliva:0x5a5f42,preto:0x0f1210,cobre:0x8f5228,sangue:0x3a1510};
// tecido pendurado, com pregas; rasgo encurta a barra de um lado
const cortina=(p,w,h,hex,x,y,z,ry,o={})=>{const g=new T.PlaneGeometry(w,h,Math.round(w*26),6),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i)/h+.5;a.setZ(i,Math.sin(u*(o.f||27))*.045*(1.1-.35*v)+Math.sin(u*7.3+1)*.03*(1-v));if(v<.5)a.setY(i,a.getY(i)+(.5-v)*Math.max(0,Math.sin(u*3.1+(o.k||0)))*(o.rasgo||.12))}
  const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w*1.6,u.getY(i)*h*1.2);g.computeVertexNormals();return pc(p,g,hex,pano,x,y-h/2,z,0,ry,0)};
// pano jogado sobre uma superfície de largura larg: o que passa da borda cai
const manta=(p,w,l,larg,hex,x,y,z,k=.02,s=1)=>{const g=new T.PlaneGeometry(w,l,22,18);g.rotateX(-HP);const a=g.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Z=a.getZ(i),f=Math.abs(X)-larg/2,r=(Math.sin(X*9+Z*4+s)+.8*Math.sin(X*3.5-Z*11+s*2)+.5*Math.sin(Z*17+X*6+s))*k;if(f>0){a.setX(i,Math.sign(X)*(larg/2+.02+Math.abs(r)*1.2));a.setY(i,-f+r*.5)}else a.setY(i,Math.abs(r)+.012)}
  const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w,u.getY(i)*l);g.computeVertexNormals();return pc(p,g,hex,pano,x,y,z)};
const espalha=(p,n,x0,x1,z0,z1)=>{for(let i=0;i<n;i++)pap(p,'papel'+'ABC'[i%3],.21,.29,x0+rnd()*(x1-x0),.009+i*.0006,z0+rnd()*(z1-z0),-HP,0,rnd()*6.3)};
const entulho=(p,n,x0,x1,z0,z1)=>{for(let i=0;i<n;i++){const s=.02+rnd()*rnd()*.1,b=rnd();let x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(b<.35)x=b<.17?x0:x1;else if(b<.7)z=b<.52?z0:z1;pc(p,new T.CylinderGeometry(s*.5,s*.6,s*.4,5),rnd()<.6?0x7c7459:0x5a5546,liso,x+(rnd()-.5)*.2,s*.15,z+(rnd()-.5)*.2,rnd()*.6,rnd()*6,rnd()*.5)}};
const carretel=(p,r,x,y,z,rx,ry=0,hex=0x4f5753)=>em(p,x,z,ry,g=>{const q=new T.Group();q.rotation.x=rx;g.add(q);pc(q,cyl(r,r,.006,24),hex,bril,0,.012,0);pc(q,cyl(r,r,.006,24),hex,bril,0,-.012,0);pc(q,cyl(r*.72,r*.72,.018,24),0x2a1409,bril);pc(q,cyl(.02,.02,.03,10),COR.preto,bril)},y);

// ---- casca de cada sala: paredes, piso e teto com sombra de canto e a mancha da lâmpada pintadas nos vértices ----
const VAOF=.05;
const casa=(g,s,o)=>{const[tr,tg,tb]=o.tom,lz=o.luz,perto=(x,z,f=3.1)=>.78+.5*Math.exp(-((x-lz.x)**2+(z-lz.z)**2)/f),c=[[s.x0,s.z1,s.x1,s.z1],[s.x1,s.z1,s.x1,s.z0],[s.x1,s.z0,s.x0,s.z0],[s.x0,s.z0,s.x0,s.z1]];
  // normal (-dz, dx) para dentro: anda-se no sentido z1:x0->x1 ao contrário
  const lados=c.map(([a,b,d,e])=>[d,e,a,b]);
  lados.forEach(([ax,az,bx,bz],n)=>{const cmp=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/cmp,dz=(bz-az)/cmp,v=Mapa.PORTAS.filter(p=>p.salas.includes(s.id)&&(p.eixo=='x'?Math.abs(dz)>.5&&Math.abs(p.x-ax)<.2:Math.abs(dx)>.5&&Math.abs(p.z-az)<.2)).map(p=>{const u=(p.x-ax)*dx+(p.z-az)*dz,l=p.larg/2+VAOF;return[u-l,u+l,p.alt+.05]});
    parede(g,paredeM,ax,az,bx,bz,v,{des:n*7.3+o.des,luz:(u,y,cc)=>{const k=(.42+.58*suave(Math.min(u,cc-u)/.95))*(.62+.38*suave((H-y)/.7))*(.7+.3*suave(y/.45))*perto(ax+dx*u,az+dz*u);return[tr*k,tg*k,tb*k]}});
    // rodapé e roda-teto
    let a=0;for(const[b,e]of[...v.map(q=>[q[0]-.1,q[1]+.1]).sort((p,q)=>p[0]-q[0]),[cmp,cmp]]){if(b-a>.02){const m=(a+b)/2;pc(g,box(b-a,.15,.03),o.rodape||COR.escuro,liso,ax+dx*m-dz*.012,.075,az+dz*m+dx*.012,0,Math.atan2(-dz,dx))}a=e}
    pc(g,box(cmp,.09,.05),0x5b594a,liso,ax+dx*cmp/2-dz*.02,H-.045,az+dz*cmp/2+dx*.02,0,Math.atan2(-dz,dx))});
  const placaH=(mat,y,cima,uv,t)=>{const w=s.x1-s.x0,d=s.z1-s.z0,q=new T.PlaneGeometry(w,d,12,12);q.rotateX(cima?-HP:HP);q.translate((s.x0+s.x1)/2,y,(s.z0+s.z1)/2);const a=q.attributes.position,n=a.count,C=new Float32Array(n*3);for(let i=0;i<n;i++){const x=a.getX(i),z=a.getZ(i),k=(.42+.58*suave(Math.min(x-s.x0,s.x1-x)/.8))*(.42+.58*suave(Math.min(z-s.z0,s.z1-z)/.8))*perto(x,z);q.attributes.uv.setXY(i,x*uv[0],-z*uv[1]);C.set([t[0]*k,t[1]*k,t[2]*k],i*3)}q.setAttribute('color',new T.BufferAttribute(C,3));const m=add(g,q,mat);m.castShadow=false};
  o.concreto?placaH(concM,0,1,[1/2.6,1/2.6],[1,1,1]):placaH(pisoM,0,1,[1/4.6,1/42],o.piso||[1,1,1]);placaH(tetoM,H,0,[1/4.6,1/42],o.teto||[.9,.9,.85])};

// ---- luz de cada sala ----
const LUZES=[
  {id:'enfermaria',x:4.75,y:2.6,z:-6.75,cor:0xc4dcd2,forca:1.5,alc:7,broken:true},
  {id:'escuta',x:6.15,y:1.75,z:-12.1,cor:0xffa850,forca:1.75,alc:6.5,broken:false},
  {id:'arquivo',x:-3.5,y:2.0,z:-17.4,cor:0xffc987,forca:1.9,alc:7,broken:false},
  {id:'maquinas',x:-4.6,y:2.45,z:-24.75,cor:0xff4a28,em:.55,forca:2.3,alc:7,broken:true}].map(l=>({...l,v:1,mat:M(0x111111,.4,0,{emissive:l.cor,emissiveIntensity:2}),aura:new T.MeshBasicMaterial({map:null,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})}));
const haloS=tex(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.3,'#8a8a8a');q.addColorStop(.65,'#262626');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,128,128)});
for(const l of LUZES){l.aura.map=haloS;l.aura.side=T.DoubleSide}
const luzDe=id=>LUZES.find(l=>l.id==id),brilho=(p,l,hex,k,w,h,...a)=>{const m=add(p,tinta(new T.PlaneGeometry(w,h),hex,k),l.aura,...a);m.castShadow=m.receiveShadow=false;return m};
const grupos={},vivos=[];   // vivos: coisas que se mexem, animadas só quando a sala aparece
const nova=(id,f)=>{const g=new T.Group(),s=sala(id),l=luzDe(id);grupos[id]=g;f(g,s,l);fundir(g);S.add(g)};
const fixo=m=>{m.traverse(o=>o.userData.fixo=true);return m};
const conduite=(p,x0,z0,x1,z1,y,r,hex)=>{const c=Math.hypot(x1-x0,z1-z0),q=pc(p,cyl(r,r,c,12),hex,pint,(x0+x1)/2,y,(z0+z1)/2,HP,0,Math.abs(x1-x0)>.01?HP:0);for(let k=.6;k<c;k+=1.5)pc(p,cyl(r*1.35,r*1.35,.07,12),COR.cinza,pint,x0+(x1-x0)*k/c,y,z0+(z1-z0)*k/c,HP,0,Math.abs(x1-x0)>.01?HP:0);return q};

// ============ ENFERMARIA ============
nova('enfermaria',(g,s,l)=>{casa(g,s,{tom:[.9,1,.94],luz:l,des:3,piso:[.85,1.02,.95]});
  const leito=(z,k)=>em(g,6.3,z,-HP,b=>{sombra(b,0,0,.95,2.05);const E=COR.esmalte;
    for(const e of[-1,1]){const h=e<0?1.12:.86;for(const x of[-.44,.44]){pc(b,cyl(.02,.02,h,10),E,pint,x,h/2+.03,e*.98);pc(b,cyl(.045,.045,.03,12),COR.preto,bril,x,.045,e*.98,0,0,HP)}pc(b,cyl(.02,.02,.9,10),E,pint,0,h+.02,e*.98,0,0,HP);pc(b,cyl(.014,.014,.88,8),E,pint,0,h*.62,e*.98,0,0,HP);for(let i=-3;i<4;i++)pc(b,cyl(.009,.009,h*.4,6),E,pint,i*.125,h*.82,e*.98)}
    for(const x of[-.44,.44])pc(b,box(.03,.06,1.94),E,pint,x,.42,0);pc(b,box(.86,.02,1.92),COR.cinza,pint,0,.42,0);
    pc(b,box(.86,.15,1.88),COR.osso,pano,0,.52,0);for(let i=0;i<9;i++)pc(b,box(.868,.05,.012),0x77705a,liso,0,.52,-.86+i*.215);
    pc(b,sph(.3,16),0xb1aa8e,pano,k?.06:-.04,.65,-.66,0,k*.3,0,.95,.26,.6);
    if(k){manta(b,1.35,1.15,.88,0x6f8578,0,.605,.3,.022,2);manta(b,.8,.5,1,0x9a967e,-.05,.62,-.22,.03,5)}else{manta(b,1.2,1.75,.88,0x9b967d,0,.603,.08,.012,1);em(b,.05,.15,.3,q=>{manta(q,.95,.8,.8,0x566a60,0,.02,0,.034,3)},.61)}
    // correias de contenção e ficha no pé da cama
    for(const zz of[-.15,.55])if(!k){pc(b,box(.92,.012,.06),COR.couro,liso,0,.66,zz);pc(b,box(.07,.02,.08),COR.cobre,bril,.2,.668,zz)}
    pap(b,'papelB',.2,.27,.1,.68,1.005);pc(b,box(.23,.3,.008),COR.madEsc,liso,.1,.68,.998)});
  leito(-4.72,0);leito(-6.72,1);dec(g,'mancha',.75,.7,6.1,.627,-4.7,-HP);
  // trilho e cortinas: a do vão entre os leitos esconde uma pessoa
  const trilho=(x0,z0,x1,z1)=>{const c=Math.hypot(x1-x0,z1-z0),a=Math.abs(x1-x0)>.01;add(g,cyl(.014,.014,c,8),steel,(x0+x1)/2,2.42,(z0+z1)/2,HP,0,a?HP:0);for(let k=0;k<=c;k+=1)add(g,cyl(.007,.007,.68,6),steel,x0+(x1-x0)*k/c,2.76,z0+(z1-z0)*k/c)};
  trilho(5.12,-4.1,5.12,-7.3);trilho(5.12,-7.3,7.3,-7.3);trilho(6.22,-5.22,6.22,-6.22);
  cortina(g,.62,2.08,0x7d8f7c,6.22,2.4,-5.55,HP,{f:33});cortina(g,.36,2.08,0x7d8f7c,6.22,2.4,-6.05,HP,{f:40,k:1});
  cortina(g,.7,2.0,0x8a8d72,5.12,2.4,-4.45,HP,{f:36,rasgo:.5,k:2});cortina(g,.4,2.02,0x8a8d72,5.12,2.4,-7.08,HP,{f:44});cortina(g,1.05,2.02,0x8a8d72,6.75,2.4,-7.3,0,{f:30,k:3});
  dec(g,'mancha',.42,.55,5.075,1.25,-4.45,0,-HP);
  // janela com persiana quebrada: a luz fria do fundo
  em(g,s.x1-.01,-6.72,-HP,w=>{tel(w,'persiana',1.15,1.25,0,1.85,.03);for(const x of[-.62,.62])add(w,box(.09,1.42,.09),frame,x,1.85,.03);for(const y of[1.17,2.53])add(w,box(1.33,.09,.1),frame,0,y,.035);add(w,box(1.4,.04,.17),frame,0,1.12,.06);for(const[x,r]of[[-.18,.06],[.33,-.05]])pc(w,box(.17,1.7,.03),COR.madeira,mad,x,1.85,.1,0,0,r)});
  brilho(g,l,0x5f8a8c,.2,2.6,2.6,s.x1-.16,1.85,-6.72,0,-HP);
  // luminária dupla pendurada torta e outra apagada
  const lum=(x,z,m,rz)=>em(g,x,z,HP,q=>{const t=new T.Group();t.rotation.z=rz;q.add(t);add(t,box(.4,.08,1.35),frame);for(const e of[-1,1]){add(t,box(.3,.05,.05),blackM,0,-.055,e*.64);const b=add(t,cyl(.026,.026,1.25,12),m,e*.1,-.06,0,HP);b.castShadow=false;add(t,cyl(.006,.006,.4,5),steel,0,.22,e*.5)}},2.78);
  lum(l.x,l.z,l.mat,.07);lum(3.9,-8.4,creamM,-.16);
  brilho(g,l,0x9fc0b4,.16,3.4,3.4,l.x,.012,l.z,-HP);brilho(g,l,0xb8d8cc,.55,1.9,.7,l.x,2.7,l.z);brilho(g,l,0xb8d8cc,.3,.7,.7,l.x,2.7,l.z,0,HP);
  // bancada com pia, espelho rachado e vidros
  em(g,3.75,s.z1-.02,PI,b=>{sombra(b,0,.28,1.5,.5);for(const x of[-.5,0,.5]){pc(b,box(.49,.78,.48),COR.esmalte,pint,x,.45,.26);add(b,box(.02,.16,.02),steel,x+.17,.62,.515)}pc(b,box(1.52,.05,.55),0x9a9a88,bril,0,.87,.28);pc(b,cyl(.2,.15,.03,24),0x2a302c,bril,-.35,.885,.3);add(b,new T.TorusGeometry(.2,.018,8,28),steel,-.35,.897,.3,HP);
    cabo(b,[[-.35,.88,.08],[-.35,1.12,.08],[-.35,1.17,.16],[-.35,1.1,.25]],.013,steel);for(const x of[-.47,-.23])add(b,cyl(.022,.022,.04,10),steel,x,.92,.09);
    add(b,box(.62,.8,.03),frame,-.35,1.72,.02);pc(b,box(.55,.73,.01),0x4d5f5a,bril,-.35,1.72,.04);pc(b,box(.58,.62,.2),COR.esmalte,pint,.38,1.7,.1);for(const e of[-1,1]){pc(b,box(.27,.56,.015),0x7d8a78,pint,.38+e*.14,1.7,.205);add(b,box(.015,.09,.02),steel,.38+e*.03,1.65,.222)}pc(b,box(.13,.035,.004),0x8a2f1f,liso,.52,1.8,.215);pc(b,box(.035,.13,.004),0x8a2f1f,liso,.52,1.8,.215);
    for(let i=0;i<8;i++){const h=.08+rnd()*.12;pc(b,cyl(.03,.03,h,10),[0x5a3218,0x2f5a48,0x8b8468][i%3],bril,.02+i*.083,.9+h/2,.12+rnd()*.12);pc(b,cyl(.016,.016,.025,8),COR.preto,bril,.02+i*.083,.91+h,.12+rnd()*.0)}pc(b,box(.3,.02,.2),0x6b736c,bril,.45,.905,.42);pap(b,'papelC',.15,.2,.1,.9,.42,-HP,0,.3)});
  dec(g,'escorrido',.9,1,4.1,.9+.35,s.z1-.004,0,PI);
  // mesa da plantonista, negatoscópio aceso e cadeira
  em(g,3.02,s.z0+.02,0,b=>{sombra(b,0,.4,1.04,.8);pc(b,box(1.04,.04,.78),COR.madeira,mad,0,.76,.4);for(const x of[-.48,.48])pc(b,box(.04,.74,.72),COR.verde,pint,x,.37,.4);pc(b,box(.96,.45,.02),COR.verde,pint,0,.5,.04);
    add(b,box(1.0,.74,.1),frame,.05,1.75,.05);tel(b,'radiografia',.92,.66,.05,1.75,.105);pap(b,'escala',.42,.3,-.2,1.2,.012);
    pc(b,box(.24,.09,.2),COR.preto,bril,-.3,.825,.3);cabo(b,[[-.4,.89,.3],[-.3,.92,.3],[-.18,.885,.3]],.018,blackM,10);pap(b,'papelB',.21,.29,.1,.784,.45,-HP,0,.2);pap(b,'papelA',.21,.29,.3,.786,.35,-HP,0,-.4);pc(b,cyl(.04,.035,.09,14),0x8b8468,bril,-.08,.825,.6)});
  brilho(g,l,0x9fc6bc,.22,2.3,1.9,3.07,1.6,s.z0+.16);
  em(g,3.0,-8.6,.5,c=>{for(let i=0;i<4;i++){const a=i*HP+.7;pc(c,cyl(.012,.014,.46,8),COR.cinza,pint,Math.cos(a)*.15,.23,Math.sin(a)*.15,Math.sin(a)*.16,0,-Math.cos(a)*.16)}pc(c,cyl(.18,.18,.04,20),COR.couro,liso,0,.48,0)});
  // monitor cardíaco sobre o carrinho e suportes de soro
  em(g,6.98,-7.75,-HP-.15,c=>{sombra(c,0,0,.5,.5);for(const x of[-.22,.22])for(const z of[-.2,.2]){add(c,cyl(.012,.012,.86,8),steel,x,.5,z);pc(c,cyl(.035,.035,.025,10),COR.preto,bril,x,.04,z,0,0,HP)}for(const y of[.3,.86])pc(c,box(.52,.03,.48),COR.esmalte,pint,0,y,0);
    pc(c,box(.44,.34,.36),COR.creme,liso,0,1.05,0);tel(c,'pulso',.27,.2,-.06,1.08,.183);for(let i=0;i<3;i++)pc(c,cyl(.018,.018,.03,10),COR.preto,bril,.16,1.15-i*.08,.19,HP);pc(c,box(.3,.2,.26),COR.verde,pint,0,.42,0);cabo(c,[[-.2,.95,.18],[-.3,.7,.35],[-.1,.35,.45],[.2,.62,.8],[.3,.68,1]],.005,blackM,24)});
  for(const[x,z,r]of[[7.05,-5.42,0],[5.3,-6.05,1.2]])em(g,x,z,r,c=>{add(c,cyl(.011,.013,1.9,8),steel,0,1,0);for(let i=0;i<5;i++)add(c,box(.24,.02,.03),steel,Math.cos(i*1.2566)*.12,.06,-Math.sin(i*1.2566)*.12,0,i*1.2566);add(c,box(.28,.012,.012),steel,0,1.94,0);pc(c,sph(.07,12),0x8b9078,bril,-.12,1.77,0,0,0,0,.85,1.6,.4);cabo(c,[[-.12,1.63,0],[-.14,1.25,.03],[.02,.95,.05],[.1,1.1,.02]],.004,creamM)});
  pap(g,'higiene',.46,.65,s.x0+.02,1.65,-4.75,0,HP);pap(g,'calendario',.3,.36,6.98,1.6,s.z0+.012);dec(g,'garras',.8,.5,7.0,1.15,s.z0+.008);
  chao(g,'arrasto',5.0,-7.7,2.6,.8,-1.0);chao(g,'mancha',5.35,-5.75,1.1,1);dec(g,'escorrido',1.3,1.4,s.x1-.006,2.35,-5.1,0,-HP);dec(g,'escorrido',1.1,1.2,5.2,2.45,s.z1-.004,0,PI);
  espalha(g,13,3,5.4,-8.6,-4.8);entulho(g,46,s.x0+.1,s.x1-.1,s.z0+.1,s.z1-.1);
  conduite(g,s.x0+.18,s.z1,s.x0+.18,s.z0,2.93,.05,COR.verde);conduite(g,s.x0+.32,s.z1,s.x0+.32,s.z0,2.95,.03,COR.ferrug)});

// ============ SALA DE ESCUTA ============
let carreteis=null;
nova('escuta',(g,s,l)=>{casa(g,s,{tom:[.8,.76,.64],luz:l,des:11,piso:[.8,.72,.6],teto:[.62,.6,.54]});
  // espuma acústica em placas, com falhas
  const forra=(ax,az,dx,dz,n,ry,pula)=>{for(let j=0;j<3;j++)for(let i=0;i<n;i++){if(pula(i,j))continue;const q=((i*7+j*5)%11)/11,cai=(i*5+j*3)%13==0;pc(g,box(.59,.59,.05),q>.5?0x3a2f22:0x332a20,esp,ax+dx*(i*.61),1.34+j*.61-(cai?.05:0),az+dz*(i*.61),0,ry,cai?.13:0)}};
  forra(s.x1-.03,-14.75,0,1,9,-HP,(i,j)=>j==2&&(i==3||i==4)||j==0&&i==8);forra(6.92,s.z1-.03,-1,0,1,PI,()=>false);
  forra(3.0,s.z0+.03,1,0,8,0,(i,j)=>i<5&&j<2||i==6&&j==1);
  // console de escuta: comprido, com módulos inclinados
  em(g,s.x1-.03,-12.9,-HP,c=>{sombra(c,0,.4,3.7,.8);pc(c,box(3.72,.05,.8),COR.madeira,mad,0,.77,.4);pc(c,box(3.72,.09,.03),COR.madEsc,mad,0,.73,.79);for(const x of[-1.82,-.98,1.02,1.82])pc(c,box(.05,.74,.74),COR.madEsc,mad,x,.37,.4);
    for(const x of[-1.4,1.42])for(let j=0;j<3;j++){pc(c,box(.76,.22,.7),COR.madeira,mad,x,.13+j*.235,.38);add(c,box(.18,.02,.03),brassM,x,.15+j*.235,.745)}
    const mod=['receptor','osc','receptor','receptor','osc2'];mod.forEach((m,i)=>{const x=-1.46+i*.73;em(c,x,.3,0,q=>{pc(q,box(.71,.58,.4),i%2?COR.cinza:COR.verde,pint,0,.29,-.02);const f=new T.Group();f.position.set(0,.3,.19);f.rotation.x=-.09;q.add(f);
        if(m=='receptor'){pap(f,'receptor',.68,.34,0,-.1,.012);tel(f,'dial',.4,.09,-.11,-.015,.016);tel(f,'vu',.19,.1,-.2,.17,.014);tel(f,'vu',.19,.1,.02,.17,.014);tel(f,'luzes',.2,.05,.23,.17,.014);pc(f,cyl(.052,.056,.05,22),COR.preto,bril,.22,-.045,.035,HP);for(let k=0;k<3;k++)pc(f,cyl(.024,.026,.035,14),COR.preto,bril,-.245+k*.117,-.155,.03,HP)}
        else{pc(f,box(.68,.54,.015),COR.escuro,pint);pc(f,box(.4,.32,.03),COR.preto,bril,-.1,.06,.01);tel(f,i==1?'osc':'pulso',.34,.26,-.1,.06,.027);for(let k=0;k<4;k++)pc(f,cyl(.02,.022,.03,12),COR.creme,bril,.21+(k%2)*.07,.13-((k/2)|0)*.1,.025,HP);tel(f,'luzes',.24,.06,-.1,-.18,.012);for(let k=0;k<5;k++)add(f,box(.012,.04,.02),steel,.12+k*.04,-.18,.015)}},.795)});
    // sobre os módulos: caixas de som, relógio e aviso
    for(const x of[-1.35,1.3]){pc(c,box(.42,.3,.26),COR.madEsc,mad,x,1.53,.16);pc(c,cyl(.11,.13,.02,22),COR.preto,liso,x-.07,1.53,.295,HP);pc(c,cyl(.035,.05,.03,16),0x4a4f4a,bril,x-.07,1.53,.3,HP);pc(c,cyl(.04,.045,.02,14),COR.preto,liso,x+.13,1.55,.295,HP)}
    add(c,box(.78,.26,.09),blackM,0,2.62,.06);tel(c,'gravando',.72,.21,0,2.62,.108);pc(c,box(.42,.18,.12),COR.preto,bril,.35,1.47,.2);tel(c,'relogio',.36,.13,.35,1.47,.262);
    // luminária de haste: a luz âmbar da sala
    pc(c,cyl(.09,.1,.025,20),COR.preto,bril,.82,.81,.55);cabo(c,[[.82,.82,.55],[.86,1.1,.5],[.84,1.36,.55],[.8,1.42,.72]],.011,steel);pc(c,new T.CylinderGeometry(.03,.11,.13,20,1,true),0x3b4a3c,bril,.8,1.38,.76,.5);const b=add(c,sph(.045,12),l.mat,.8,1.34,.78);b.castShadow=false;
    // fones, papéis, caneca, cinzeiro, microfone
    pc(c,new T.TorusGeometry(.085,.012,8,22,PI),COR.preto,bril,-.25,.82,.62,-1.1);for(const e of[-1,1])pc(c,cyl(.036,.036,.03,14),COR.preto,liso,-.25+e*.085,.815,.63,.3,0,HP);
    pap(c,'papelA',.21,.29,.25,.798,.62,-HP,0,.15);pap(c,'papelC',.21,.29,.42,.8,.6,-HP,0,-.35);pc(c,cyl(.04,.035,.09,14),0x7c3a26,bril,-.62,.84,.66);pc(c,cyl(.06,.05,.02,16),0x3f5a50,bril,1.2,.805,.62);pc(c,cyl(.012,.02,.22,10),COR.cinza,bril,.02,.9,.6,.4);pc(c,sph(.03,12),COR.preto,liso,.02,1.01,.645);
    cabo(c,[[-.25,.8,.7],[-.4,.78,.82],[-.42,.4,.84],[-.3,.02,.9],[.5,.012,1.3],[1.2,.012,1.0],[1.6,.01,1.7]],.007,blackM,40)});
  brilho(g,l,0xff9a40,.3,2.6,1.2,6.7,.803,-12.05,-HP,0,HP);brilho(g,l,0xffa850,.6,.6,.6,6.52,1.34,-12.1,0,-HP);brilho(g,l,0xff9a40,.17,3,3,6.0,.012,-12,-HP);brilho(g,l,0xff5a30,.3,1.5,.8,s.x1-.2,2.62,-12.9,0,-HP);
  // gravadores de rolo de parede inteira
  const rolos=[];em(g,4.1,s.z0+.01,0,c=>{sombra(c,0,.32,2.25,.62);[-.745,0,.745].forEach((x,i)=>{pc(c,box(.73,2.02,.58),i==1?COR.oliva:COR.cinza,pint,x,1.03,.3);add(c,box(.03,2.0,.03),steel,x-.36,1.03,.595);add(c,box(.03,2.0,.03),steel,x+.36,1.03,.595);
      pap(c,'gravador',.66,.66,x,1.62,.594);tel(c,'vu',.2,.1,x-.17,1.2,.596);tel(c,'vu',.2,.1,x+.06,1.2,.596);tel(c,'luzes',.16,.04,x+.25,1.2,.596);for(let k=0;k<6;k++)pc(c,box(.06,.03,.03),k==3?0x8a2f1f:COR.osso,bril,x-.24+k*.096,1.34,.605);
      pap(c,'receptor',.66,.33,x,.98,.594);tel(c,'dial',.39,.085,x-.105,1.055,.598);pc(c,cyl(.045,.05,.04,20),COR.preto,bril,x+.215,1.04,.615,HP);for(let k=0;k<3;k++)pc(c,cyl(.022,.024,.03,12),COR.preto,bril,x-.237+k*.113,.93,.61,HP);
      for(let k=0;k<11;k++)pc(c,box(.56,.012,.012),COR.preto,pint,x,.3+k*.042,.594,.5);for(const e of[-1,1])if(!(i==2&&e>0))rolos.push([4.1+x+e*.151,1.744,s.z0+.63,e*(i==1?0:1)])})});
  // rolos girando: uma malha instanciada
  const rg=(()=>{const q=new T.Group();for(const z of[-.013,.013])pc(q,cyl(.145,.145,.004,32),0x8d9690,bril,0,0,z,HP);pc(q,cyl(.105,.105,.022,28),0x2a1409,bril,0,0,0,HP);pc(q,cyl(.036,.036,.045,16),COR.preto,bril,0,0,.004,HP);for(let i=0;i<3;i++){const a=i*2.094;pc(q,cyl(.03,.03,.006,14),0x15100c,bril,Math.cos(a)*.075,Math.sin(a)*.075,.014,HP);pc(q,box(.012,.09,.006),0x5c1a10,bril,Math.cos(a+1)*.1,Math.sin(a+1)*.1,.0155,0,0,a+1-HP)}fundir(q);return q.children[0].geometry})();
  carreteis=fixo(new T.InstancedMesh(rg,bril,rolos.length));carreteis.frustumCulled=false;const o=new T.Object3D(),gira=t=>{rolos.forEach(([x,y,z,v],i)=>{o.position.set(x,y,z);o.rotation.z=i-t*v*(v>0?1.15:.8);o.updateMatrix();carreteis.setMatrixAt(i,o.matrix)});carreteis.instanceMatrix.needsUpdate=true};gira(0);g.add(carreteis);vivos.push(['escuta',gira]);
  // a fita do terceiro gravador arrebentou e escorreu até o chão
  tuboT(g,[[4.7,1.7,s.z0+.63],[4.75,1.3,s.z0+.7],[4.95,.6,s.z0+.72],[4.8,.05,s.z0+.85],[5.1,.02,s.z0+1.05],[4.7,.05,s.z0+1.2],[4.9,.02,s.z0+1.0],[5.2,.04,s.z0+1.3],[4.95,.015,s.z0+1.5]],.006,0x2a1409,bril,60);
  // mesa de transcrição: máquina de escrever, pilhas de fita
  em(g,4.35,-11.3,.0,c=>{sombra(c,0,0,1.24,.8);pc(c,box(1.24,.045,.8),COR.madeira,mad,0,.75,0);for(const x of[-.56,.56])for(const z of[-.34,.34])pc(c,box(.05,.74,.05),COR.madEsc,mad,x,.37,z);pc(c,box(1.14,.1,.03),COR.madEsc,mad,0,.68,.35);
    em(c,-.2,.02,PI,q=>{pc(q,box(.36,.1,.3),COR.verde,bril,0,.06,0);pc(q,box(.34,.09,.14),COR.verde,bril,0,.14,-.08);pc(q,cyl(.024,.024,.42,14),COR.preto,bril,0,.2,-.08,0,0,HP);pap(q,'papelA',.21,.24,0,.3,-.1,-.25);for(let j=0;j<3;j++)for(let i=0;i<9;i++)pc(q,cyl(.011,.011,.012,8),COR.osso,bril,-.13+i*.032+j*.008,.116-j*.012,.05+j*.034)},.772);
    for(let i=0;i<4;i++)carretel(c,.13,.38,.79+i*.034,-.12,0,i);pc(c,box(.27,.03,.27),0x6f5433,liso,.4,.787,.22,0,.3);pap(c,'papelC',.21,.29,.12,.776,.22,-HP,0,.5)});
  const cadeira=(x,z,r)=>em(g,x,z,r,c=>{for(let i=0;i<5;i++)pc(c,box(.26,.03,.035),COR.preto,bril,Math.cos(i*1.2566)*.13,.07,-Math.sin(i*1.2566)*.13,0,i*1.2566);pc(c,cyl(.02,.025,.34,10),COR.cinza,bril,0,.25,0);pc(c,box(.44,.07,.42),0x4a2a1c,liso,0,.45,0);pc(c,box(.42,.36,.05),0x4a2a1c,liso,0,.82,-.22,-.12);add(c,box(.05,.3,.02),steel,0,.6,-.24)});
  cadeira(6.62,-13.55,.7);cadeira(4.5,-11.05,PI+.3);
  pap(g,'freq',1.35,.84,3.55,1.75,s.z1-.018,0,PI);pc(g,box(1.42,.91,.02),COR.madEsc,mad,3.55,1.75,s.z1-.004);pc(g,box(.03,.7,1.02),COR.madEsc,mad,s.x0+.012,1.7,-11.6);pap(g,'lousa',.94,.62,s.x0+.032,1.7,-11.6,0,HP);
  tuboT(g,[[5.1,H,-12.6],[5.1,2.7,-12.6]],.012,COR.preto,bril,4);pc(g,cyl(.05,.14,.16,18),COR.preto,bril,5.1,2.65,-12.6);
  chao(g,'mancha',5.3,-13.2,.9,.9);dec(g,'escorrido',1.2,1.3,s.x0+.006,2.4,-10.2,0,HP);espalha(g,18,3,6.2,-14.2,-10);entulho(g,30,s.x0+.1,s.x1-.1,s.z0+.1,s.z1-.1);
  for(let i=0;i<5;i++)carretel(g,.13,3+rnd()*3,.02,-13.9+rnd()*3.4,0,rnd()*6);
  conduite(g,s.x0,s.z1-.15,s.x1,s.z1-.15,2.95,.045,COR.cinza);cabo(g,[[3.3,H,-14.9],[3.3,2.5,-14.95],[3.32,2.04,-14.95]],.022,blackM);cabo(g,[[4.1,H,-14.9],[4.15,2.6,-14.95],[4.1,2.04,-14.95]],.022,blackM);for(const e of[.12,.2,.28])cabo(g,[[4.9,2.04,-15],[5.4,2.6-e,-15.05],[6.4,2.75-e,-15.08],[7.25,2.6-e,-14.9],[7.28,2.4-e,-14.2]],.01,blackM,24)});

// ============ ARQUIVO DE FITAS ============
let pendente=null;
nova('arquivo',(g,s,l)=>{casa(g,s,{tom:[.82,.78,.66],luz:l,des:19,piso:[.72,.68,.58],teto:[.7,.68,.6]});
  const estante=(x,z,comp,lados)=>em(g,x,z,0,e=>{sombra(e,0,0,comp,.52);const n=Math.round(comp/1),v=comp/n,A=COR.verde;for(let i=0;i<=n;i++)for(const d of[-.24,.24])pc(e,box(.04,2.2,.035),A,pint,-comp/2+i*v,1.1,d);
    for(let j=0;j<6;j++)pc(e,box(comp+.02,.025,.52),A,pint,0,.09+j*.42,0);pc(e,box(comp,.03,.02),COR.cinza,pint,0,1.3,0,0,0,.35);
    for(const f of lados)for(let j=0;j<5;j++)for(let i=0;i<n;i++)for(let k=0;k<2;k++){const q=rnd();if(q<.1)continue;const w=v/2-.035,h=.27+rnd()*.06,px=-comp/2+i*v+.02+w/2+.012+k*(w+.012),rec=rnd()*.04,prof=lados.length>1?.2:.42;const cx=q>.72;pc(e,box(w,h,prof),cx?0x4a3a24:0x171512,liso,px,.105+j*.42+h/2,f*(.235-prof/2-rec));pap(e,cx?'caixas':q>.4?'fitasA':'fitasB',w,h,px,.105+j*.42+h/2,f*(.237-rec),0,f>0?0:PI)}
    // laterais fechadas, com ficha da seção
    if(lados.length>1)for(const d of[-1,1]){pc(e,box(.018,2.12,.5),A,pint,d*(comp/2+.03),1.12,0);for(const y of[.4,1.12,1.84])pc(e,box(.012,.03,.5),COR.cinza,pint,d*(comp/2+.044),y,0);pc(e,box(.01,.2,.27),COR.osso,liso,d*(comp/2+.042),1.55,0);pap(e,'papelC',.24,.18,d*(comp/2+.05),1.55,0,0,d*HP)}
    // plaquetas de seção e o que ficou em cima
    for(const f of lados){pc(e,box(.3,.11,.01),COR.osso,liso,-comp/2+.2,2.12,f*.265);pc(e,box(.2,.02,.012),0x8a2f1f,liso,-comp/2+.2,2.12,f*.268)}for(let k=0;k<4;k++)if(rnd()>.25)pc(e,box(.34,.2+rnd()*.12,.36),0x5f492d,liso,-comp/2+.35+k*(comp-.6)/3.2,2.32,0,0,rnd()*.4)});
  estante(-6.05,s.z1-.27,2.5,[-1]);estante(-5.2,-16.5,2,[-1,1]);estante(-5.2,-18.2,2,[-1,1]);
  // mesa de leitura com o leitor de microfilme ligado
  em(g,-3.3,s.z1-.02,PI,c=>{sombra(c,0,.37,1.2,.74);pc(c,box(1.2,.045,.74),COR.madeira,mad,0,.75,.38);for(const x of[-.55,.55])for(const z of[.06,.7])pc(c,box(.05,.74,.05),COR.madEsc,mad,x,.37,z);
    pc(c,box(.56,.1,.5),COR.creme,liso,.2,.82,.34);pc(c,box(.56,.46,.36),COR.creme,liso,.2,1.1,.26);pc(c,box(.48,.36,.02),COR.preto,bril,.2,1.12,.44);tel(c,'leitor',.43,.31,.2,1.12,.452);pc(c,cyl(.05,.05,.05,16),COR.preto,bril,-.02,.89,.52,0,0,HP);pc(c,cyl(.05,.05,.05,16),COR.preto,bril,.42,.89,.52,0,0,HP);
    pap(c,'papelA',.21,.29,-.28,.775,.45,-HP,0,.2);pap(c,'papelB',.21,.29,-.4,.777,.3,-HP,0,-.3);for(let i=0;i<3;i++)carretel(c,.13,-.42,.79+i*.034,.16,0,i);pc(c,cyl(.035,.03,.09,12),0x3f5a50,bril,-.12,.82,.62)});
  brilho(g,l,0xd9b25a,.16,1.9,1.5,-3.5,1.12,s.z1-.5);brilho(g,l,0xd9b25a,.1,1.8,1.6,-3.5,.012,-15.9,-HP);
  // fichário de gavetinhas, uma pilha de caixas e o relógio parado
  em(g,-2.95,s.z0+.02,0,c=>{sombra(c,0,.25,.9,.5);pc(c,box(.9,1.16,.46),COR.madeira,mad,0,.6,.24);pap(c,'gavetas',.84,.98,0,.66,.472);pc(c,box(.96,.04,.5),COR.madEsc,mad,0,1.2,.25);pc(c,box(.18,.12,.3),COR.madeira,mad,.1,.46,.55);pc(c,box(.38,.24,.3),0x5f492d,liso,-.18,1.34,.24,0,.2);pap(c,'papelC',.21,.29,.22,1.224,.26,-HP,0,.4);pap(c,'escala',.5,.38,0,1.85,.012)});
  // escadinha encostada na ilha, à vista de quem entra
  em(g,-4.12,-16.5,0,c=>{for(const z of[-.17,.17])pc(c,box(.03,2.0,.045),COR.madeira,mad,0,1,z,0,0,.07);for(let i=0;i<6;i++)pc(c,box(.05,.025,.32),COR.madeira,mad,.055-i*.022,.28+i*.3,0)});
  // fitas espalhadas e desenroladas
  for(let i=0;i<16;i++)carretel(g,.1+rnd()*.05,-6.6+rnd()*3.7,.02+(i%3)*.012,-19.6+rnd()*4.2,rnd()<.2?.25:0,rnd()*6,[0x4f5753,0x4a3a28,0x2e3633][i%3]);
  for(let k=0;k<4;k++){const x=-5.9+k*.9,z=[-17.35,-19.3,-17.2,-15.7][k],q=[];for(let i=0;i<16;i++)q.push([x+Math.sin(i*1.9+k)*(.16+i*.022)+i*.02,.012+Math.abs(Math.sin(i*2.3))*.03,z+Math.cos(i*1.45+k)*(.12+i*.016)]);tuboT(g,q,.004,0x1c0e08,bril,90)}
  for(const[x,z,r,w]of[[-6.9,-19.7,.2,.44],[-6.85,-19.25,.5,.38]])pc(g,box(w,.3,.34),0x5f492d,liso,x,.15,z,0,r);pc(g,box(.4,.28,.34),0x6a5232,liso,-6.93,.45,-19.68,0,.5);
  espalha(g,20,-6.8,-2.8,-19.6,-15.4);entulho(g,28,s.x0+.1,s.x1-.1,s.z0+.1,s.z1-.1);
  pap(g,'lousa',1,.66,s.x0+.02,1.65,-18.9,0,HP);dec(g,'garras',1.0,.62,s.x1-.008,1.25,-18.75,0,-HP);dec(g,'escorrido',1.4,1.5,s.x0+.006,2.3,-17.2,0,HP);dec(g,'escorrido',1.2,1.4,-4.4,2.35,s.z0+.005);chao(g,'mancha',-3.5,-18,1.1,1.1);
  conduite(g,s.x0,-17.35,s.x1,-17.35,2.95,.04,COR.ferrug);conduite(g,s.x0+.2,s.z0,s.x0+.2,s.z1,2.9,.07,COR.cinza);
  // lâmpada nua: balança de leve
  brilho(g,l,0xffc070,.2,3.6,3.6,l.x,.012,l.z,-HP);
  pendente=fixo(new T.Group());pendente.position.set(l.x,H,l.z);const corpo=new T.Group();pc(corpo,cyl(.006,.006,.86,6),COR.preto,bril,0,-.43,0);pc(corpo,new T.CylinderGeometry(.035,.2,.13,24,1,true),0x33463d,bril,0,-.9,0);pc(corpo,cyl(.024,.024,.07,12),COR.preto,bril,0,-.88,0);fundir(corpo);corpo.children.forEach(m=>{m.castShadow=false;m.material=bril});
  const b=add(corpo,sph(.045,14),l.mat,0,-.965,0);b.castShadow=false;for(const r of[0,HP])brilho(corpo,l,0xffc070,.55,.75,.75,0,-.97,0,0,r);pendente.add(fixo(corpo));g.add(pendente);
  vivos.push(['arquivo',t=>{const a=calm?0:Math.sin(t*1.25)*.07+Math.sin(t*.7)*.02;pendente.rotation.set(a*.6,0,a);l.x=-3.5+Math.sin(a)*1.0}])});

// ============ SALA DE MÁQUINAS ============
let helice=null;
nova('maquinas',(g,s,l)=>{casa(g,s,{tom:[.72,.66,.58],luz:l,des:27,concreto:true,teto:[.5,.48,.44]});
  // gerador: corpo com aletas, tampas, volante e caixa de comando
  em(g,-4.85,-23.3,0,c=>{sombra(c,0,0,1.9,1.1);for(const z of[-.36,.36])pc(c,box(1.9,.14,.14),COR.escuro,pint,0,.12,z);for(const x of[-.6,.6])pc(c,box(.12,.2,.86),COR.escuro,pint,x,.22,0);
    pc(c,cyl(.44,.44,1.15,32),COR.verde,pint,-.12,.76,0,0,0,HP);for(let i=0;i<13;i++)pc(c,cyl(.475,.475,.022,32),COR.verde,pint,-.6+i*.08,.76,0,0,0,HP);for(const x of[-.72,.48])pc(c,cyl(.38,.46,.1,28),COR.oliva,pint,x,.76,0,0,0,x<0?HP:-HP);
    for(let k=0;k<8;k++){const a=k*.785;pc(c,cyl(.018,.018,.03,6),0x9a9a88,bril,-.78,.76+Math.sin(a)*.3,Math.cos(a)*.3,0,0,HP)}
    pc(c,cyl(.05,.05,.4,14),0x8a8f86,bril,.66,.76,0,0,0,HP);pc(c,new T.TorusGeometry(.38,.05,12,36),0x7a2a1a,pint,.8,.76,0,0,HP);for(let k=0;k<3;k++)pc(c,box(.03,.74,.05),0x7a2a1a,pint,.8,.76,0,k*PI/3);
    pc(c,box(.5,.24,.3),COR.cinza,pint,-.12,1.29,0);pap(c,'perigo',.3,.15,-.12,1.29,.152);tel(c,'luzes',.2,.05,-.12,1.425,.0,-HP);for(let k=0;k<5;k++)pc(c,new T.TorusGeometry(.055,.014,8,18),COR.cobre,bril,-.5+k*.04,1.27,.12,0,HP);
    pap(c,'perigo',.34,.17,-.12,.62,.482,.3);tuboT(c,[[-.75,.5,.3],[-1.1,.3,.45],[-1.5,.06,.4],[-2,.03,.1]],.03,COR.preto,bril,24)});
  chao(g,'oleo',-4.2,-22.45,1.3,1.1);chao(g,'oleo',-5.4,-24.3,1.5,.9,1);
  for(const[x,z,w,r]of[[-4.85,-22.5,2.4,0],[-4.85,-24.1,2.4,0],[-3.62,-23.3,1.6,HP]])chao(g,'zebra',x,z,w,.12,r,.008);
  // quatro armários elétricos; o terceiro ficou aberto
  em(g,s.x0+.02,-24.1,HP,c=>{sombra(c,0,.3,3.4,.55);for(let i=0;i<4;i++){const x=-1.275+i*.85;pc(c,box(.83,2.1,.5),i%2?COR.cinza:COR.oliva,pint,x,1.1,.27);pc(c,box(.85,.07,.54),COR.escuro,pint,x,.05,.27);if(i!=2){pap(c,'painel',.74,.98,x,1.45,.524);tel(c,'luzes',.36,.09,x,.86,.526);add(c,box(.03,.16,.04),steel,x+.36,1.05,.54);for(let k=0;k<9;k++)pc(c,box(.6,.012,.012),COR.preto,pint,x,.28+k*.045,.523,.5)}
      else{pc(c,box(.74,1.9,.02),COR.preto,liso,x,1.12,.522);for(let j=0;j<4;j++){pc(c,box(.6,.02,.04),COR.cobre,bril,x,1.85-j*.32,.55);for(let k=0;k<5;k++)pc(c,box(.07,.13,.05),k==j?0x7a2a1a:COR.creme,bril,x-.25+k*.125,1.72-j*.32,.55)}[0x7a2a1a,COR.cobre,COR.creme,COR.preto,0x7a2a1a].forEach((m,k)=>tuboT(c,[[x-.25+k*.12,.72,.54],[x-.28+k*.13,.5,.66],[x-.2+k*.09,.22,.7],[x-.3+k*.16,.02,.72+k*.05]],.009,m,bril));em(c,x+.42,.53,-1.15,q=>{pc(q,box(.8,1.95,.025),COR.oliva,pint,-.0+.4,1.12,0);pap(q,'perigo',.36,.18,.4,1.5,.014)})}
      pc(c,cyl(.045,.045,.92,12),COR.cinza,pint,x-.15,2.6,.22);pc(c,cyl(.03,.03,.92,12),COR.ferrug,pint,x+.12,2.6,.26)}});
  // caldeira
  em(g,-3.15,-20.95,.4,c=>{sombra(c,0,0,1,1);pc(c,cyl(.5,.5,1.75,32),COR.ferrug,pint,0,1.15,0);pc(c,new T.SphereGeometry(.5,32,10,0,PI*2,0,HP),COR.ferrug,pint,0,2.02,0,0,0,0,1,.5,1);for(const y of[.32,.95,1.6,2.0]){pc(c,cyl(.515,.515,.05,32),COR.escuro,pint,0,y,0);for(let k=0;k<20;k++)pc(c,sph(.014,6),0x7a7d72,bril,Math.cos(k*.314)*.518,y,Math.sin(k*.314)*.518)}
    for(let k=0;k<3;k++)pc(c,box(.12,.3,.12),COR.escuro,pint,Math.cos(k*2.09)*.36,.15,Math.sin(k*2.09)*.36);pc(c,cyl(.17,.17,.06,24),COR.escuro,pint,0,.62,-.49,HP);pc(c,box(.03,.03,.2),0x9a9a88,bril,.1,.62,-.55);pc(c,cyl(.1,.1,.05,22),0xa39b7c,bril,0,1.45,-.52,HP);pc(c,new T.TorusGeometry(.1,.014,8,24),COR.preto,bril,0,1.45,-.545);pc(c,box(.012,.08,.008),0x8a2f1f,bril,.015,1.47,-.55,0,0,-.5);
    pc(c,cyl(.09,.09,.95,16),COR.cinza,pint,0,2.68,0)});
  tuboT(g,[[-3.65,1.75,-20.95],[-4.0,1.8,-20.95],[-4.15,2.1,-20.98],[-4.2,2.75,-21.1],[-4.3,2.85,-21.6],[-4.3,2.85,-22.9],[-4.5,2.75,-23.25],[-4.9,2.55,-23.3],[-4.97,2.1,-23.3],[-4.97,1.38,-23.3]],.045,COR.ferrug,pint,60);em(g,-4.02,-20.9,0,c=>{pc(c,new T.TorusGeometry(.11,.016,8,24),0x8a2f1f,pint,0,1.82,.1);pc(c,box(.2,.014,.014),0x8a2f1f,pint,0,1.82,.1);pc(c,box(.014,.2,.014),0x8a2f1f,pint,0,1.82,.1)});
  // bancada com morsa e ferramentas, exaustor aceso por trás
  em(g,-5.3,s.z0+.02,0,c=>{sombra(c,0,.3,1.7,.6);pc(c,box(1.7,.07,.6),COR.madeira,mad,0,.86,.31);for(const x of[-.78,.78])for(const z of[.06,.54])pc(c,box(.06,.83,.06),COR.escuro,pint,x,.42,z);pc(c,box(1.6,.03,.1),COR.madeira,mad,0,.2,.07);
    pc(c,box(.12,.1,.2),COR.verde,pint,.6,.95,.42);pc(c,box(.16,.09,.04),COR.verde,pint,.6,1.02,.5);pc(c,box(.16,.09,.04),COR.verde,pint,.6,1.02,.42);pc(c,cyl(.008,.008,.22,8),0x9a9a88,bril,.6,.98,.6,0,0,HP);
    pc(c,box(.42,.2,.22),0x7a2a1a,pint,-.45,1.0,.24);pc(c,box(.02,.02,.24),COR.preto,bril,-.45,1.13,.24,0,HP);for(let i=0;i<4;i++)pc(c,cyl(.008,.012,.24,8),i%2?0x9a9a88:COR.cobre,bril,-.05+i*.09,.905,.36,HP,0,i*.4-.5);pap(c,'papelC',.21,.29,.22,.897,.2,-HP,0,.3);
    pc(c,box(1.1,.62,.02),COR.madEsc,mad,.0,1.42,.01);for(let i=0;i<7;i++){const h=.16+((i*5)%4)*.05;pc(c,box(.022,h,.015),i%3?0x7a7d72:0x7a2a1a,bril,-.42+i*.14,1.55-h/2+.05,.03);pc(c,box(.05,.04,.018),0x7a7d72,bril,-.42+i*.14,1.6,.032)}});
  em(g,-3.75,s.z0+.02,0,c=>{pc(c,new T.TorusGeometry(.46,.06,10,40),COR.cinza,pint,0,2.05,.06);tel(c,'branco',.62,.62,0,2.05,.006,0,0,.785);for(let i=0;i<5;i++)pc(c,new T.TorusGeometry(.09+i*.085,.005,6,32),COR.preto,bril,0,2.05,.13);pc(c,box(.92,.014,.014),COR.preto,bril,0,2.05,.125);pc(c,box(.014,.92,.014),COR.preto,bril,0,2.05,.125)});
  helice=fixo(new T.Group());helice.position.set(-3.75,2.05,s.z0+.075);{const q=new T.Group();for(let i=0;i<4;i++){const p=new T.Group();p.rotation.z=i*HP;q.add(p);pc(p,box(.2,.36,.012),COR.escuro,pint,0,.24,0,.0,.5)}pc(q,cyl(.075,.075,.06,18),COR.escuro,pint,0,0,.01,HP);fundir(q);helice.add(...q.children)}helice.children.forEach(m=>{m.castShadow=false;m.userData.fixo=true});g.add(helice);let gh=0;vivos.push(['maquinas',(t,dt)=>{if(!calm)helice.rotation.z=(gh+=dt*(1.4+Math.sin(t*.8)*.9))}]);
  brilho(g,l,0x9fc0b4,.2,2.4,2.4,-3.75,2.05,s.z0+.2);
  // luz de emergência gradeada
  em(g,l.x,l.z,0,c=>{pc(c,cyl(.12,.12,.05,20),COR.escuro,pint,0,-.02,0);const b=add(c,cyl(.07,.085,.17,18),l.mat,0,-.13,0);b.castShadow=false;for(let k=0;k<6;k++)pc(c,cyl(.005,.005,.22,5),COR.preto,bril,Math.cos(k*1.047)*.11,-.14,Math.sin(k*1.047)*.11);for(const y of[-.08,-.16,-.24])pc(c,new T.TorusGeometry(.11,.005,5,20),COR.preto,bril,0,y,0,HP)},H-.28);pc(g,cyl(.025,.025,.3,8),COR.escuro,pint,l.x,H-.13,l.z);
  brilho(g,l,0xff4a28,.26,3.8,3.8,l.x,.014,l.z,-HP);for(const r of[0,HP])brilho(g,l,0xff5a38,.6,.9,.9,l.x,H-.41,l.z,0,r);brilho(g,l,0xff4a28,.16,3,2.2,s.x0+.62,1.7,-24.6,0,HP);
  // tubulação no teto
  for(const[z,r,h]of[[-21.0,.09,COR.ferrug],[-21.3,.05,COR.cobre],[-25.3,.12,COR.cinza]])conduite(g,s.x0,z,s.x1,z,2.86,r,h);conduite(g,s.x0+.75,s.z0,s.x0+.75,s.z1,2.72,.06,COR.verde);conduite(g,s.x1-.25,s.z0,s.x1-.25,s.z1,2.9,.05,COR.ferrug);
  pap(g,'perigo',.62,.31,-7.0+.55,1.75,s.z1-.012,0,PI);
  // tambores e estopa no canto
  for(const[x,z,h]of[[-6.95,-20.72,0x3f5a50],[-6.9,-21.4,0x7a4a22]])em(g,x,z,x,c=>{sombra(c,0,0,.6,.6);pc(c,cyl(.28,.28,.84,26),h,pint,0,.43,0);for(const y of[.03,.3,.57,.84])pc(c,cyl(.292,.292,.025,26),h,pint,0,y,0);pc(c,cyl(.03,.03,.02,10),COR.preto,bril,.14,.86,0)});
  dec(g,'escorrido',1.5,1.6,s.x0+.006,2.3,-21.4,0,HP);dec(g,'escorrido',1.3,1.5,-6.4,2.3,s.z0+.005);dec(g,'escorrido',1.3,1.5,s.x1-.006,2.35,-22.4,0,-HP);dec(g,'garras',.9,.6,s.x1-.008,1.35,-22.1,0,-HP);
  espalha(g,7,-6.4,-2.9,-25.4,-21.6);entulho(g,44,s.x0+.1,s.x1-.1,s.z0+.1,s.z1-.1)});

// ============ portas de correr ============
const externas=new T.Group();S.add(externas);   // trilhos e batentes internos
const folhas=Mapa.PORTAS.map(p=>{const ex=p.eixo=='x',s=ex?Math.sign(p.x):1,ry=ex?-s*HP:0,lado=ex?-1:p.lado,vai=ex?p.corre*s:p.corre,g=new T.Group(),f=new T.Group(),q=f;g.position.set(p.x,0,p.z);g.rotation.y=ry;S.add(g);g.add(f);
  em(externas,p.x,p.z,ry,b=>{if(!ex){batente(b,p);for(const e of[-1,1])add(b,box(.64,.19,.02),frame,0,2.63,e*.09)}pc(b,box(2.86,.07,.05),COR.escuro,pint,vai*.68,2.575,lado*.165);pc(b,box(2.86,.02,.1),COR.cinza,pint,vai*.68,2.62,lado*.14);for(const e of[-.72,2.06])pc(b,box(.05,.12,.09),COR.escuro,pint,vai*e,2.56,lado*.16)});
  const F=p.id=='p-maquinas'?0x5c4a32:p.id=='p-arquivo'?0x5f6a55:0x64857a;
  pc(q,box(1.38,2.43,.05),F,pint,0,1.235,0);for(const e of[-1,1]){pc(q,box(1.38,.3,.008),0x737c77,pint,0,.17,e*.029);for(const x of[-.66,.66])pc(q,box(.06,2.43,.012),COR.cinza,pint,x,1.235,e*.028);for(const y of[.36,1.24,2.42])pc(q,box(1.38,.05,.012),COR.cinza,pint,0,y,e*.028);
    pc(q,box(.05,.46,.03),0x737c77,pint,-vai*.55,1.1,e*.062);for(const y of[.9,1.3])pc(q,box(.04,.04,.05),0x737c77,pint,-vai*.55,y,e*.045);pc(q,box(.46,.62,.014),COR.cinza,pint,.1*vai,1.72,e*.028);const v=add(q,new T.PlaneGeometry(.36,.52),glassM,.1*vai,1.72,e*.036,0,e<0?PI:0);v.castShadow=false}
  for(const x of[-.45,.45]){pc(q,box(.06,.2,.03),COR.escuro,pint,x,2.52,-lado*0);pc(q,cyl(.05,.05,.025,16),0x737c77,pint,x,2.6,lado*.03,HP)}
  if(p.id=='p-maquinas')pap(q,'perigo',.5,.25,0,1.16,.034);fundir(f);f.position.z=lado*.165;f.position.x=vai*1.34*p.k;
  // claridade da sala que escapa para o piso do corredor
  let vaza=null;if(ex){const l=luzDe(p.salas[1]);vaza=brilho(S,l,l.cor,.2,1,2.1,s*1.62,.011,p.z,-HP)}
  return{p,g,f,vai,vaza}});
fundir(externas);

// ---- luzes: só dois pontos de luz, emprestados às salas à vista mais próximas ----
const focos=[0,1].map(()=>{const p=new T.PointLight(0xffffff,0,7,1.7);S.add(p);return{p,l:null,k:0}});
// quem pode ser visto: um leque de visão que se estreita a cada porta aberta
const vistas=new Set(),dirV=new T.Vector3(),volta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const olha=(cel,cx,cz,rumo,a0,a1,de,n)=>{if(cel!='corredor')vistas.add(cel);if(n>3)return;for(const p of Mapa.PORTAS){if(p===de||p.k<.01||!p.salas.includes(cel))continue;const ex=p.eixo=='x',l=p.larg/2+.05;let lo=a0,hi=a1;
    if(Math.hypot(p.x-cx,p.z-cz)>1.15){const A=volta(Math.atan2(p.x-(ex?0:l)-cx,p.z-(ex?l:0)-cz)-rumo),B=volta(Math.atan2(p.x+(ex?0:l)-cx,p.z+(ex?l:0)-cz)-rumo);if(Math.abs(A-B)>PI)continue;lo=Math.max(a0,Math.min(A,B)-.03);hi=Math.min(a1,Math.max(A,B)+.03)}
    if(lo<hi)olha(p.salas[0]==cel?p.salas[1]:p.salas[0],cx,cz,rumo,lo,hi,p,n+1)}};
let tQ=0;
// chamar uma vez por quadro. x,z = quem o jogador controla; escuro (0 a 1) abaixa as luzes, como no corredor
const quadro=(dt,x,z,escuro=0)=>{tQ+=dt;Mapa.passo(dt);
  for(const d of folhas){const k=suave(d.p.k);d.f.position.x=d.vai*1.34*k;if(d.vaza){d.vaza.scale.y=Math.max(.001,k);d.vaza.visible=k>.02}}
  vistas.clear();cam.getWorldDirection(dirV);const c=cam.position,meio=Math.min(PI,Math.atan(Math.tan(cam.fov*PI/360)*cam.aspect)/Math.max(.35,Math.hypot(dirV.x,dirV.z))+.22);
  olha(Mapa.sala(c.x,c.z),c.x,c.z,Math.atan2(dirV.x,dirV.z),-meio,meio,null,0);const aqui=Mapa.sala(x,z);if(aqui!='corredor')vistas.add(aqui);
  for(const id in grupos)grupos[id].visible=vistas.has(id);externas.visible=vistas.size>0;
  for(const[id,f]of vivos)if(vistas.has(id))f(tQ,dt);
  for(const l of LUZES){let v=1;if(!calm){if(l.id=='enfermaria')v=Math.sin(tQ*2.3)+Math.sin(tQ*14.7)>-1.15?1:.22;else if(l.id=='maquinas')v=.62+.38*Math.sin(tQ*2.1);else v=Math.sin(tQ*1.7+l.z)+Math.sin(tQ*23+l.x)>1.93?.55:1}v*=1-escuro*.85;l.v+=(v-l.v)*Math.min(1,dt*20);l.mat.emissiveIntensity=.05+l.v*2.6*(l.em||1);l.aura.color.setScalar(l.v)}
  const quer=LUZES.filter(l=>vistas.has(l.id)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).slice(0,2);
  for(const f of focos)if(f.l&&!quer.includes(f.l))f.l=null;for(const l of quer)if(!focos.some(f=>f.l===l)){const f=focos.find(f=>!f.l);f.l=l;f.k=.25;f.p.color.setHex(l.cor);f.p.distance=l.alc}
  for(const f of focos){if(!f.l){f.p.intensity=0;continue}f.k=Math.min(1,f.k+dt*4);f.p.position.set(f.l.x,f.l.y,f.l.z);f.p.intensity=f.l.v*f.l.forca*f.k}};
seed=semente;
return Object.freeze({quadro,LUZES,grupos,visivel:id=>id=='corredor'||vistas.has(id)})})();
