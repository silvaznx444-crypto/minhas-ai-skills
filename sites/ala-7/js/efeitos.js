// Luz volumétrica, poeira e acabamento de imagem. Sem a biblioteca de pós-processamento, o jogo cai no render direto.
const FX=(()=>{
  const beamMat=(color,power)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{c:{value:new T.Color(color)},k:{value:power},t:{value:0}},
    vertexShader:`varying vec2 u;varying vec3 n,v,w;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform vec3 c;uniform float k,t;varying vec2 u;varying vec3 n,v,w;
      void main(){vec3 N=n/max(length(n),1e-4),V=v/max(length(v),1e-4);float y=clamp(u.y,1e-4,1.);float edge=pow(clamp(abs(dot(N,V)),1e-4,1.),2.2);float len=pow(y,1.7)*(1.-smoothstep(.93,1.,y));
      float smoke=.72+.28*sin(w.x*2.3+w.z*1.7+t*.35)*sin(w.y*2.9-t*.22+w.z*.6);
      gl_FragColor=vec4(c*k*edge*len*smoke,1.);}`});
  // ConeGeometry tem o vértice em cima e uv.y=1 nele: é de lá que a luz sai
  const lampG=new T.CylinderGeometry(.16,1.25,2.85,40,1,true),beams=lamps.map(l=>{const m=new T.Mesh(lampG,beamMat(0xcfe6bd,.2));m.position.set(0,H-.13-1.425,l.z);m.scale.z=1.35;S.add(m);return m});
  const from=torch.position,dir=tt.position.clone().sub(from).normalize(),len=6,tg=new T.CylinderGeometry(.03,1.75,len,44,1,true);
  const beam=new T.Mesh(tg,beamMat(0xffdca2,.34));beam.position.copy(from).addScaledVector(dir,len/2);beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir);N.g.add(beam);
  // poeira suspensa
  const n=520,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(rnd()-.5)*(W-.3);pos[i*3+1]=rnd()*H;pos[i*3+2]=Z0-rnd()*L}
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(pos,3));
  const dm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},px:{value:1}},
    vertexShader:`uniform float t,px;varying float a;void main(){vec3 p=position;p.x+=sin(t*.17+p.z*3.)*.16;p.y+=sin(t*.23+p.x*4.+p.z)*.14;vec4 q=modelViewMatrix*vec4(p,1.);a=smoothstep(.5,1.6,-q.z)*(1.-smoothstep(3.,13.,-q.z));gl_PointSize=clamp(px*.011/max(-q.z,.01),1.,6.*px/900.);gl_Position=projectionMatrix*q;}`,
    fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.85,.9,.7)*(1.-smoothstep(.1,.5,d))*a*.3,1.);}`});
  const dust=new T.Points(dg,dm);dust.frustumCulled=false;S.add(dust);

  const PP=window.POSTPROCESSING;let comp=null,simples=false,high=!matchMedia('(pointer:coarse)').matches,cw=1,ch=1;
  const build=()=>{comp?.dispose();comp=null;
    if(!PP||simples){R.toneMappingExposure=1.25;R.toneMapping=T.ACESFilmicToneMapping;return}
    try{
      R.toneMapping=T.NoToneMapping;R.toneMappingExposure=.72;
      const grade=new PP.Effect('Grade',`uniform float perigo;
        void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=i.rgb;float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(c*vec3(.80,1.04,1.02),c*vec3(1.09,1.01,.88),smoothstep(.02,.55,l));   // sombra petróleo, luz âmbar
        c=mix(vec3(l),c,1.08-perigo*.45);o=vec4(c,i.a);}`,{uniforms:new Map([['perigo',new T.Uniform(0)]])});
      comp=new PP.EffectComposer(R,{frameBufferType:T.HalfFloatType,multisampling:high?4:0});
      comp.addPass(new PP.RenderPass(S,cam));
      // um único ponto inválido se espalharia pelo brilho e deixaria a tela inteira preta: ele é barrado aqui
      comp.addPass(new PP.ShaderPass(new T.ShaderMaterial({uniforms:{inputBuffer:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,
        vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
        fragmentShader:'uniform sampler2D inputBuffer;varying vec2 u;void main(){vec3 c=texture2D(inputBuffer,u).rgb;bool ok=c.r>-1.&&c.r<6e4&&c.g>-1.&&c.g<6e4&&c.b>-1.&&c.b<6e4;gl_FragColor=vec4(ok?clamp(c,0.,60.):vec3(0.),1.);}'}),'inputBuffer'));
      const bloom=new PP.BloomEffect({mipmapBlur:true,luminanceThreshold:.9,luminanceSmoothing:.25,intensity:high?1.05:.8,radius:.72});
      const tone=new PP.ToneMappingEffect({mode:PP.ToneMappingMode.ACES_FILMIC}),vig=new PP.VignetteEffect({offset:.22,darkness:.8});
      const fx=[bloom,grade,tone,vig];
      if(high&&!calm){const g=new PP.NoiseEffect({premultiply:true,blendFunction:PP.BlendFunction.SCREEN});g.blendMode.opacity.value=.28;fx.push(g)}
      comp.addPass(new PP.EffectPass(cam,...fx));comp.grade=grade;comp.setSize(cw,ch,false);
    }catch(e){console.warn('Efeitos desligados:',e);comp=null;R.toneMapping=T.ACESFilmicToneMapping}
  };
  build();
  // monta os programas da placa aos poucos, para a página não congelar numa tela preta
  const prepara=async passo=>{const vistos=new Set(),l=[];S.traverse(o=>{const m=[].concat(o.material||[]);if(m.some(q=>!vistos.has(q))){m.forEach(q=>vistos.add(q));l.push(o)}});
    const antes=R.getRenderTarget();try{for(let i=0;i<l.length;i+=6){const parte=l.slice(i,i+6);S.traverse=f=>parte.forEach(f);R.setRenderTarget(comp?comp.inputBuffer:null);try{R.compile(S,cam)}finally{delete S.traverse;R.setRenderTarget(antes)}passo(Math.min(1,(i+6)/l.length));await new Promise(r=>setTimeout(r))}}catch(e){console.warn('Preparo da imagem:',e)}};
  // confere se a imagem saiu: olha uma miniatura logo depois de desenhar
  const mini=document.createElement('canvas');mini.width=32;mini.height=18;const mg=mini.getContext('2d',{willReadFrequently:true});
  const claro=()=>{try{mg.fillStyle='#000';mg.fillRect(0,0,32,18);mg.drawImage(R.domElement,0,0,32,18);const d=mg.getImageData(0,0,32,18).data;let m=0;for(let i=0;i<d.length;i+=4)m=Math.max(m,d[i],d[i+1],d[i+2]);return m}catch{return 255}};
  let nq=0,estado='ok';const checa=()=>{if(++nq!=4&&nq!=40&&nq!=200)return;if(claro()>=10)return;if(comp){simples=true;build();S.traverse(o=>{for(const m of[].concat(o.material||[]))m.needsUpdate=true});nq=3;estado='simples'}else estado='preta'};
  // quadros muito lentos por alguns segundos: baixa a resolução e o acabamento sozinho
  let lento=0;const ritmo=dt=>{if(nq<20||document.hidden)return;lento=dt>.045?lento+dt:Math.max(0,lento-dt*2);if(lento>4){lento=-1e9;if(R.getPixelRatio()>1||high){R.setPixelRatio(Math.min(1,devicePixelRatio));high=false;build();R.setSize(cw,ch,false);comp?.setSize(cw,ch,false);dm.uniforms.px.value=ch*R.getPixelRatio()}}};
  return{get high(){return high},get estado(){return estado},prepara,claro,
    quality(v){high=!!v;simples=false;estado='ok';nq=0;build();S.traverse(o=>{for(const m of[].concat(o.material||[]))m.needsUpdate=true})},
    size(w,h){cw=w;ch=h;comp?.setSize(w,h,false);dm.uniforms.px.value=h*R.getPixelRatio()},
    render(dt,t,near){const m=calm?0:t;dm.uniforms.t.value=m;
      lamps.forEach((l,i)=>{beams[i].material.uniforms.k.value=l.v*.2;beams[i].material.uniforms.t.value=m});
      beam.visible=P.on;beam.material.uniforms.t.value=m;beam.material.uniforms.k.value=.34*(1-near*.6);
      if(comp){comp.grade.uniforms.get('perigo').value=near;comp.render(dt)}else R.render(S,cam);checa();ritmo(dt)}};
})();
