window.claude?.hot?.snapshot?.(()=>({...P}));

const solids=[[-1.72,-7.2,.55,1.15],[1.55,-23.6,.72,1.15],[1.45,-9.6,.5,.5],[-1.98,-13.55,.4,.8],[1.98,-31,.4,.45]];
const free=(x,z)=>Math.abs(x)<W/2-.32&&z<Z0-.5&&z>Z1+1.6&&!solids.some(([a,b,w,d])=>Math.abs(x-a)<w+.12&&Math.abs(z-b)<d+.12);
const pose=(o,t)=>{const s=Math.sin(ph),k=Math.min(1,spd/1.5),run=Math.max(0,(spd-1.7)/1.6);o.g.position.set(P.x,0,P.z);o.g.rotation.y=P.r;
  o.b.position.y=Math.abs(Math.cos(ph))*.022*k-.012*k;o.b.rotation.x=-.03*k-.1*run;o.b.scale.y=1+Math.sin(t*1.8)*.003;o.h.rotation.y=Math.sin(t*.5)*.22*(1-k);
  [-1,1].forEach((q,i)=>{const w=s*q*k;o.leg[i][0].rotation.x=w*(.48+.25*run)+.02;o.leg[i][1].rotation.x=-Math.max(0,Math.cos(ph)*q)*(.7+.6*run)*k-.03;o.leg[i][0].rotation.z=q*.035;
    const f=i==1&&P.on;o.arm[i][0].rotation.x=f?.38-w*.1:-w*(.42+.3*run)+.04;o.arm[i][1].rotation.x=f?1.15:.22+.35*run*k})};
const fit=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?64:52;cam.updateProjectionMatrix()};addEventListener('resize',fit);fit();
let last=performance.now(),nTick=0;const look=new T.Vector3();
const frameFn=now=>{requestAnimationFrame(frameFn);const dt=Math.min(.05,(now-last)/1000),t=now/1000;last=now;
  let mx=(keys.r||0)-(keys.l||0)+jx,mz=(keys.d||0)-(keys.u||0)+jy;const n=Math.hypot(mx,mz),go=n>.12;
  spd+=((go?(keys.s?3.3:1.55)*Math.min(1,n):0)-spd)*Math.min(1,dt*9);
  if(go){mx/=n;mz/=n;const c=Math.cos(P.yaw),s=Math.sin(P.yaw),dx=mx*c+mz*s,dz=-mx*s+mz*c,want=Math.atan2(-dx,-dz);let d=want-P.r;d=Math.atan2(Math.sin(d),Math.cos(d));P.r+=d*Math.min(1,dt*9);
    const nx=P.x+dx*spd*dt,nz=P.z+dz*spd*dt;if(free(nx,P.z))P.x=nx;if(free(P.x,nz))P.z=nz}
  ph+=spd*dt*4.3;pose(N,t);pose(N2,t);
  const near=Math.max(0,Math.min(1,1-(P.z-Z1-1.6)/15));
  // câmera sobre o ombro, sempre dentro do corredor
  const D=2.75,cp=Math.cos(P.pit),ex=P.x+.42*Math.cos(P.yaw),ez=P.z-.42*Math.sin(P.yaw);
  cam.position.set(Math.max(-W/2+.2,Math.min(W/2-.2,ex+Math.sin(P.yaw)*D*cp)),Math.max(.25,Math.min(H-.3,1.42+Math.sin(P.pit)*D)),Math.max(Z1+.5,Math.min(Z0-.2,ez+Math.cos(P.yaw)*D*cp)));
  look.set(ex,1.32,ez);cam.lookAt(look);if(!calm&&near>.5)cam.rotation.z+=Math.sin(t*31)*.003*near;
  // luzes
  let best=lamps[0];for(const l of lamps){let v=l.broken?(calm?.35:(Math.sin(t*3+l.z)+Math.sin(t*17.3+l.z*2)>.7?.9:.1)):1;const dd=Math.abs(l.z-P.z);if(near>.25&&l.z<P.z+4)v*=1-near*.85;l.v+=(v-l.v)*Math.min(1,dt*22);l.p.intensity=l.v*.85;l.mat.emissiveIntensity=.05+l.v*2.2;if(dd<Math.abs(best.z-P.z))best=l}
  over.position.set(0,H-.15,best.z);over.target.position.set(P.x*.6,0,P.z);over.intensity=best.v*1.9;torch.intensity=P.on?5-near*3:0;N.bulb.material.emissiveIntensity=N2.bulb.material.emissiveIntensity=P.on?3:0;
  glow.emissiveIntensity=1.2+near*3;sl.intensity=.7+near*.35;
  if(!calm&&(nTick+=dt)>.09){nTick=0;noise()}
  if(!calm)for(const s of stat){s.m.position.y=s.y+Math.sin(t*.7+s.k)*.13;s.m.rotation.set(t*.13+s.k,t*.2+s.k,0)}
  if(hiss)hiss.gain.value=.004+near*near*.09;
  say(near>.9?'Nico: “O sinal vem daqui. E está repetindo a minha voz.”':near>.4?'As válvulas da mochila acenderam sozinhas.':P.z<-12?'Tem alguma coisa chiando no fim do corredor.':'Siga o sinal até o fim do corredor.');
  R.render(S,cam)};
const start=d=>{Object.assign(P,d||{});$('lan').setAttribute('aria-pressed',P.on);requestAnimationFrame(frameFn)};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
