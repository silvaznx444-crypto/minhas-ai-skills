// ---------- Nico Faísca ----------
const fab=(c,n)=>tex(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=rnd()>.5?'#ffffff0d':'#00000018';g.fillRect(rnd()*w,rnd()*h,n,1)}grime(g,w,h,7,.3)});
const jk=M(0xffffff,.62,0,{map:fab('#d8a13a',5)}),nv=M(0xffffff,.8,0,{map:fab('#5b2f45',3)}),pn=M(0xffffff,.95,0,{map:fab('#4c5a4a',2)}),skin=M(0x9a6242,.62),hair=M(0x17120f,.75),cream=M(0xe6dcc0,.7),sole=M(0x2b2521,.9),pack=M(0xffffff,.9,0,{map:fab('#35504f',4)}),brass=M(0xb58b45,.35,.8),glow=M(0x331008,.3,0,{emissive:0xff6a30,emissiveIntensity:1.6});
const limb=(p,a,b,len,m)=>{add(p,cyl(a,b,len),m,0,-len/2,0);add(p,sph(a,18),m);add(p,sph(b,18),m,0,-len,0)};
const lathe=(pts)=>new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),36);
const nico=()=>{const g=new T.Group(),b=new T.Group();g.add(b);const o={g,b};
  // tronco: jaqueta de cadarço alto com ombros cor de vinho
  add(b,lathe([[0,.84],[.165,.84],[.19,.88],[.182,.95],[.185,1.08],[.205,1.24],[.2,1.35],[.15,1.43],[.07,1.47],[0,1.47]]),jk,0,0,0,0,0,0,1,1,.68);
  add(b,lathe([[.209,1.25],[.206,1.35],[.156,1.437],[.075,1.475]]),nv,0,0,0,0,0,0,1.01,1,.7);
  add(b,lathe([[.17,.83],[.197,.84],[.2,.9],[.187,.91]]),nv,0,0,0,0,0,0,1,1,.7);
  add(b,new T.TorusGeometry(.082,.034,12,28),nv,0,1.475,0,Math.PI/2+.12,0,0,1,1,1.3);
  add(b,box(.012,.5,.012),brass,0,1.12,-.134);for(const s of[-1,1])add(b,box(.1,.12,.02),nv,s*.1,1.0,-.125);
  add(b,sph(.17),pn,0,.85,0,0,0,0,1,.6,.7);add(b,cyl(.05,.057,.12),skin,0,1.51,0);
  // cabeça
  const h=o.h=new T.Group();h.position.y=1.655;b.add(h);
  add(h,sph(.108,32),skin,0,.012,0,0,0,0,.93,1.1,1.02);add(h,sph(.078),skin,0,-.052,-.022,0,0,0,.94,.92,1);
  add(h,sph(.0165,14),skin,0,-.018,-.112,0,0,0,.95,1.25,1.1);
  for(const s of[-1,1]){add(h,sph(.0175,16),cream,s*.038,.014,-.092,0,0,0,1.05,.72,.7);add(h,sph(.009,12),hair,s*.037,.014,-.103);add(h,box(.04,.0085,.012),hair,s*.039,.039,-.102,0,s*-.3,s*-.12);add(h,sph(.026,14),skin,s*.1,0,.004,0,0,0,.4,1.15,.75)}
  add(h,box(.042,.007,.008),M(0x5f3127,.8),0,-.063,-.094);
  // cabelo raspado dos lados com topete alto, óculos de solda na testa
  add(h,new T.SphereGeometry(.112,32,18,0,6.29,0,1.45),hair,0,.02,.012,.32,0,0,.95,1.08,1.02);
  for(let i=0;i<26;i++){const u=(i%5-2)/2,v=Math.floor(i/5)/5;add(h,new T.ConeGeometry(.026,.085,7),hair,u*.058,.135+.012*Math.cos(u*2)-v*v*.035,-.066+v*.15,-.75+v*.9,0,-u*.45)}
  add(h,new T.TorusGeometry(.108,.009,8,36),sole,0,.072,0,Math.PI/2+.12,0,0,.97,1.04,1.6);
  for(const s of[-1,1]){add(h,cyl(.027,.03,.03),brass,s*.034,.082,-.108,Math.PI/2-.25);add(h,cyl(.022,.022,.034),M(0x284b49,.1,.3),s*.034,.083,-.11,Math.PI/2-.25)}
  // mochila-rádio artesanal
  add(b,box(.31,.4,.15),pack,0,1.17,.205);add(b,box(.32,.1,.17),nv,0,1.36,.205);add(b,box(.23,.15,.05),pack,0,1.05,.3);
  add(b,box(.2,.1,.03),brass,0,1.23,.29);add(b,sph(.018),glow,-.055,1.24,.31);add(b,sph(.018),glow,0,1.24,.31);add(b,cyl(.022,.022,.02),dark,.06,1.24,.31,Math.PI/2);
  add(b,new T.TorusGeometry(.12,.007,8,36),brass,-.15,1.55,.24,0,.35,0);add(b,cyl(.006,.006,.12),brass,-.13,1.42,.23);
  add(b,cyl(.055,.055,.34),cream,0,.93,.21,0,0,Math.PI/2);
  for(const s of[-1,1])add(b,new T.TorusGeometry(.13,.017,8,24,Math.PI*1.1),pack,s*.115,1.28,.02,0,Math.PI/2,-.1,1,1.2,1.4);
  // braços e pernas articulados
  o.arm=[];o.leg=[];for(const s of[-1,1]){
    const a=new T.Group();a.position.set(s*.212,1.355,0);a.rotation.z=s*.13;b.add(a);limb(a,.066,.052,.27,nv);const e=new T.Group();e.position.y=-.27;a.add(e);limb(e,.053,.041,.22,jk);add(e,cyl(.046,.046,.045),nv,0,-.225,0);
    add(e,sph(.04,16),skin,0,-.29,0,0,0,0,.62,1.15,.95);for(let f=0;f<4;f++)add(e,new T.CapsuleGeometry(.0095,.045,3,8),skin,0,-.34,-.026+f*.017,.12);add(e,new T.CapsuleGeometry(.011,.035,3,8),skin,-s*.012,-.295,-.04,-.5);
    if(s>0){add(e,cyl(.021,.021,.17),steel,0,-.36,-.035);add(e,cyl(.024,.036,.055),steel,0,-.465,-.035);o.bulb=add(e,sph(.029,14),M(0xffffff,.2,0,{emissive:0xfff0c4}),0,-.49,-.035,0,0,0,1,.35,1)}
    o.arm.push([a,e]);
    const l=new T.Group();l.position.set(s*.088,.82,0);b.add(l);limb(l,.092,.066,.38,pn);const k=new T.Group();k.position.y=-.38;l.add(k);limb(k,.066,.058,.27,pn);add(k,cyl(.066,.068,.055),pn,0,-.29,0);add(k,box(.012,.15,.12),pn,s*.08,.12,0);
    add(k,cyl(.052,.056,.1),cream,0,-.335,.005);add(k,sph(.066,20),cream,0,-.375,.01,0,0,0,.88,.85,1.05);add(k,new T.CapsuleGeometry(.05,.13,8,18),cream,0,-.388,-.06,Math.PI/2,0,0,1.02,1,.86);add(k,new T.CapsuleGeometry(.056,.15,6,18),sole,0,-.424,-.045,Math.PI/2,0,0,1,1,.32);add(k,new T.CapsuleGeometry(.045,.05,6,14),nv,0,-.366,-.045,Math.PI/2+.25,0,0,.8,1,.8);o.leg.push([l,k])}
  return o};
const N=nico(),N2=nico();S.add(N.g);const under=new T.Group();under.scale.y=-1;under.add(N2.g);S.add(under);N2.g.traverse(o=>o.castShadow=false);
const torch=new T.SpotLight(0xffe2ae,5,20,.42,.55,1.1);torch.position.set(.25,1.2,-.5);const tt=new T.Object3D();tt.position.set(.1,.75,-7);torch.target=tt;N.g.add(torch,tt);

