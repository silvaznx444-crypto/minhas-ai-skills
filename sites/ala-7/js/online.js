// ---------- online: sala com até 4 pessoas usando a capacidade `room` da página ----------
(()=>{
  const R_=Rede,PASSO=50,agora=()=>performance.now();
  let lobby=null,sala=null,codigo='',tentou=false,eu='',n=0,enviou=0,seq=[0,0,0,0],sig=['','','',''],log=[],nl=0,fora={},ult={},pedidos={},atos=[],na=0,pedido=[0,0];
  let mundo_=null,chegou=0,ack=-1,meu=-1,estK='',ultLog=0,semHost=0,ocupado=false;
  const cli=()=>R_.papel=='cli',host=()=>R_.papel=='host',pub=p=>{sala?.presence(p).catch(()=>{})},anuncia=p=>{lobby?.presence(p).catch(()=>{})};
  // ---- movimento de quem está em outro aparelho: segue o último dado recebido, sem tranco ----
  const segue=(e,k,novo,dt,idade)=>{const c=e.c,a=Math.min(.15,idade),x=k.x+k.vx*a,z=k.z+k.vz*a,d=Math.hypot(x-c.x,z-c.z);
    if(d>2.2){c.x=k.x;c.z=k.z;c.r=k.r;e.an={}}else{const q=Math.min(1,dt*13);c.x+=(x-c.x)*q;c.z+=(z-c.z)*q}
    const g=Movimento.ang(k.r-c.r)*Math.min(1,dt*12);c.r+=g;c.giro+=(g/Math.max(dt,.001)-c.giro)*Math.min(1,dt*10);c.y+=(k.y-c.y)*Math.min(1,dt*20);
    c.te+=dt;if(novo&&(c.estado!==k.estado||Math.abs(c.te-k.te)>.3))c.te=k.te;
    c.estado=k.estado;c.dur=k.dur;c.agachado=k.agachado;c.folego=k.folego;c.fase=k.fase;c.vx=k.vx;c.vz=k.vz;c.impacto=k.impacto;c.vel+=(k.vel-c.vel)*Math.min(1,dt*12)};
  const assume=(c,k)=>{Object.assign(c,k,{vy:0,giro:0});c.agachado=k.agachado};
  // ---- anfitrião ----
  const marca=i=>{seq[i]++};
  R_.forca=()=>{if(host())for(let i=0;i<4;i++)marca(i)};
  R_.eco=(nome_,o)=>{if(host()&&o)poe(['s',nome_,R_.r2(o.x),R_.r2(o.z),R_.r2(o.forca??1),o.id||'',R_.fonte])};
  R_.fala=f=>{if(host())poe(['f',f.quem,f.texto,f.falso?1:0])};
  const poe=l=>{log.push([++nl,...l]);if(log.length>12)log.shift()};
  const faz=(e,a)=>{const c=e.c,[,tipo,x,y]=a,perto=(q,d)=>q&&Math.hypot(q.x-c.x,q.z-c.z)<d;
    if(tipo=='golpe'||tipo=='salto'||tipo=='pouso'){R_.fonte=R_.dono[TURMA.indexOf(e)];eventos_(e,[tipo]);R_.fonte='';return}
    if(tipo=='poder'){efeito(e);return}
    if(tipo=='porta'){const p=PORTAS[x];if(perto(p,2.4))porta(p,y===1,e);return}
    if(x=='valvula'){const f=Estado.PISTAS.find(p=>!est.itens.includes(p.id)),v=f&&f.id===y?Estado.lugar(est,f):null;if(perto(v,2.4))termina(e,{t:x,v,x:v.x,z:v.z})}
    if(x=='fita'){const f=fitaL.find(f=>f.id===y&&!est.fitas.includes(f.id));if(perto(f,2.4))termina(e,{t:x,f,x:f.x,z:f.z})}
    if(x=='socorro'){const q=TURMA[y];if(q&&q!==e&&perto(q.c,2.4))termina(e,{t:x,e:q,x:q.c.x,z:q.c.z})}
    if(x=='estante'){const s=estantes[y];if(s&&!s.caida&&Math.hypot(s.s*1.35-c.x,s.z-c.z)<2.4)termina(e,{t:x,s,x:s.s*1.8,z:s.z})}};
  const antesHost=dt=>{const ps=sala.peers().filter(p=>!p.sameTab&&p.kind=='viewer'&&p.presence.j===1),t=agora();for(const p of ps)fora[p.peer]=t;
    const vivos=Object.keys(fora).filter(p=>t-fora[p]<4000);for(const p in fora)if(t-fora[p]>=4000){delete fora[p];delete ult[p]}
    const antes=R_.dono.join();R_.dono=R_.vagas(R_.dono,vivos,TURMA.indexOf(A),i=>TURMA[i].rig&&TURMA[i].c.vida>0);
    if(R_.dono.join()!=antes){const v=antes.split(',');R_.dono.forEach((p,i)=>{if(p==v[i])return;marca(i);const e=TURMA[i];e.ia={t:0};pend.delete(e);if(p)avisa(`Outra pessoa entrou e assumiu ${nome(e)}.`,5);else{if(['escondido','interagir','defesa','ar','transpor'].includes(e.c.estado))Movimento.sai(e.c);e.c.y=0;avisa(`${nome(e)} voltou a andar com a turma.`,5)}})}
    for(const p of ps){const i=R_.dono.indexOf(p.peer);if(i<0)continue;const e=TURMA[i],q=p.presence,u=ult[p.peer]||(ult[p.peer]={a:-1,q:-1,k:null,t:0});
      if(u.a<0)u.a=Array.isArray(q.a)&&q.a.length?q.a[q.a.length-1][0]|0:0;
      if(q.k!==u.bruto){u.bruto=q.k;const k=R_.leCorpo(q.k);if(k&&comAbertas(()=>piso(k.x,k.z,-.1)))u.novo=u.k=k;u.t=t}
      if(q.c===i&&q.s===seq[i]&&u.k){segue(e,u.k,!!u.novo,dt,(t-u.t)/1000);e.luzOn=q.l!==0;if(e.c.estado=='escondido')e.arm=esconde.reduce((m,a)=>Math.hypot(a.px-e.c.x,a.pz-e.c.z)<Math.hypot(m.px-e.c.x,m.pz-e.c.z)?a:m);
        for(const a of R_.leAtos(q.a,u.a)){u.a=a[0];if(e.c.vida>0&&!est.fim)faz(e,a)}}
      else{e.c.te+=dt;e.c.vel=0;if(Array.isArray(q.a))for(const a of R_.leAtos(q.a,u.a))u.a=a[0]}
      u.novo=null;
      if(Array.isArray(q.q)&&Number.isInteger(q.q[0])&&q.q[0]>u.q){u.q=q.q[0];const j=q.q[1];if(j!==i&&TURMA[j]?.rig&&TURMA[j]!==A&&!R_.dono[j]&&TURMA[j].c.vida>0)R_.passa(i,j)}}
    TURMA.forEach((e,i)=>sig[i]=R_.dono[i]?e.c.estado+e.c.vida:'')};
  R_.passa=(i,j)=>{R_.dono[j]=R_.dono[i];R_.dono[i]='';marca(i);marca(j);TURMA[i].ia={t:0};pend.delete(TURMA[j])};
  const depoisHost=()=>{TURMA.forEach((e,i)=>{if(sig[i]&&R_.dono[i]&&e.c.estado+e.c.vida!=sig[i])marca(i)});
    const t=agora();if(t-enviou<PASSO)return;enviou=t;const{x,z,tempo:tp,lugares,...e}=est,lg={};for(const k in lugares)lg[k]=lugares[k].map(R_.r2);
    pub({w:{n:++n,t:TURMA.map(e=>R_.corpo(e.c)),m:[R_.corpo(MONSTRO.c),MONSTRO.ia.modo||'dorme',MONSTRO.some?1:0,MONSTRO.ia.alvo?TURMA.indexOf(MONSTRO.ia.alvo):-1],e:{...e,lugares:lg},tp:Math.round(tp),dn:R_.dono,h:TURMA.indexOf(A),sq:seq,
      p:PORTAS.reduce((s,p,i)=>s|(p.aberta?1<<i:0),0),s:estantes.reduce((s,e,i)=>s|(e.caida?1<<i*2:0)|(e.some?2<<i*2:0),0),i:isca?[R_.r2(isca.x),R_.r2(isca.z),R_.r2(iscaG.rotation.y)]:0,c:R_.r2(clarao),d:R_.r2(dir.pressao),f:derrota||$('dd').open?1:0,l:log}});
    const q=1+R_.dono.filter(Boolean).length;if(anunciado!=q){anunciado=q;anuncia({sala:{c:codigo,q}});quadroSala()}};
  let anunciado=0;
  // ---- visitante ----
  R_.ato=(tipo,a,b)=>{if(!cli())return;atos.push([++na,tipo,...(a===undefined?[]:b===undefined?[a]:[a,b])]);if(atos.length>10)atos.shift()};
  R_.pede=i=>{pedido=[pedido[0]+1,i]};
  const mudaEst=w=>{const k=JSON.stringify(w.e);if(k==estK){est.tempo=w.tempo;return}estK=k;const a=est,primeiro=!a.rede;est=Estado.criar({...w.e,v:1,tempo:w.tempo,x:P.x,z:P.z});est.rede=true;sincroniza();
    if(est.fim){if(!a.fim||primeiro){aviso='';finalEm=relogio+2.6;contaFim();$('clarao').classList.remove('vai');void $('clarao').offsetWidth;$('clarao').classList.add('vai')}}else{paz=0;finalEm=0;if($('df').open)$('df').close()}
    if(primeiro)return;if(est.noite!=a.noite)return avisa(`Noite ${est.noite}: ${regra().nome}. ${regra().aviso}`,8);
    const v=est.itens.find(i=>!a.itens.includes(i)),f=est.fitas.find(i=>!a.fitas.includes(i));if(est.aberta&&!a.aberta)avisa('As três válvulas entraram em sintonia. A saída abriu. CORRAM para o fim do corredor!',9);else if(v)avisa(Estado.PISTAS.find(p=>p.id==v).texto,9);else if(f){const q=Fitas.LISTA.find(p=>p.id==f);avisa(`${q.titulo}: ${q.texto}`,11)}};
  const recebe=(w,dt,novo)=>{const id=(agora()-chegou)/1000;
    if(novo){mudaEst(w);let mudou=false;PORTAS.forEach((p,i)=>{const a=!!(w.portas>>i&1);if(p.aberta!==a){p.aberta=a;mudou=true}});
      if(estantes.some((e,i)=>e.caida&&!(w.est>>i*2&1))){restauraEstantes();mudou=true}estantes.forEach((e,i)=>{if(w.est>>i*2&1&&!e.caida)e.caida=mudou=true;if(w.est>>i*2&2&&!e.some){e.some=mudou=true;e.k=1}});if(mudou)versao();
      if(w.isca){isca={x:w.isca[0],z:w.isca[1],ate:1e12,prox:1e12};iscaG.position.set(isca.x,0,isca.z);iscaG.rotation.y=w.isca[2];iscaG.visible=true}else if(isca){isca=null;iscaG.visible=false}
      if(w.clarao>clarao+.1)clarao=w.clarao;dir.pressao=w.pressao;MONSTRO.some=w.m.some;MONSTRO.ia.modo=w.m.modo;MONSTRO.ia.alvo=TURMA[w.m.alvo]||null;
      if(w.caiu&&!caiuAntes)avisa('A Estática levou a turma. Quem criou a sala pode tentar de novo.',12);caiuAntes=w.caiu;
      if(ultLog<0)ultLog=Math.max(0,...R_.leLog(w.log,0).map(l=>l[0]));
      for(const l of R_.leLog(w.log,ultLog)){ultLog=l[0];if(l[1]=='s'){if(l[7]!==eu)tocaL(l[2],{x:+l[3]||0,z:+l[4]||0,forca:Math.max(0,Math.min(1.5,+l[5]||0)),id:String(l[6]||'')});if(l[2]=='visto')susto=Math.max(susto,.4)}else if(TURMA.some(e=>e.perfil.id==l[2]))mostraFala({quem:l[2],texto:l[3].slice(0,160),falso:l[4]===1})}}
    const i=w.dono.indexOf(eu),e=TURMA[i];R_.dono=w.dono;if(novo)texto('onl',`Sala ${1+w.dono.filter(Boolean).length}/4`);
    if(i<0){if(meu>=0||!lotada&&agora()-entrou>5000){lotada=true;avisa('A sala está cheia. Assim que sobrar um personagem, ele é seu.',6)}meu=-1}
    else if((i!=meu||w.seq[i]!=ack)&&e.rig){const k=w.t[i],v=e.c.vida,era=meu;if(i!=meu){troca(i,0,true);meu=i}else if(k.vida<v){susto=1;avisa(k.estado=='caido'?'Você caiu. Espere alguém ajudar.':'O Chiado acertou você. Corra!',4)}else if(k.estado=='atordoado')susto=1;
      assume(e.c,k);pend.delete(e);if(era<0||Math.hypot(P.x-k.x,P.z-k.z)>3){e.an={};camK=.4}ack=w.seq[i]}
    if(novo&&meu>=0)A.c.vida=w.t[meu].vida;
    TURMA.forEach((q,j)=>{if(j==meu)return;segue(q,w.t[j],novo,dt,id);q.c.vida=w.t[j].vida});segue(MONSTRO,w.m.c,novo,dt,id)};
  let caiuAntes=false,lotada=false,entrou=0;
  const antesCli=dt=>{const h=R_.anfitriao(sala.peers().filter(p=>!p.sameTab)),t=agora();
    if(!h){if(!semHost)semHost=t;if(t-semHost>(mundo_?5000:9000))sair('Quem criou a sala saiu. Você voltou para o seu jogo.');return}semHost=0;
    let novo=false;if(h.presence.w&&h.presence.w!==mundo_?.bruto){const w=R_.leMundo(h.presence.w);if(w&&(!mundo_||w.n!==mundo_.n)){w.bruto=h.presence.w;mundo_=w;chegou=t;novo=true}}
    if(!mundo_)return;if(t-chegou>2500)avisa('Sem sinal de quem criou a sala. Peça para deixar a aba do jogo na frente.',1);if(t-chegou>45000)return sair('A sala ficou sem sinal. Você voltou para o seu jogo.');
    recebe(mundo_,dt,novo)};
  R_.lider=()=>mundo_?mundo_.host:-1;R_.meu=()=>!cli()||meu>=0;
  R_.eventos=ev=>{for(const x of ev){if(x=='fim:interagir'){const a=pend.get(A);pend.delete(A);if(a)R_.ato('usa',a.t,a.t=='valvula'?a.v.id:a.t=='fita'?a.f.id:a.t=='socorro'?TURMA.indexOf(a.e):estantes.indexOf(a.s))}
    else if(x=='golpe'||x=='salto'||x=='pouso'){R_.ato(x);tocaL({golpe:'golpe',salto:'pulo',pouso:'pouso'}[x],{x:A.c.x,z:A.c.z,forca:.6,id:A.perfil.id})}}};
  const depoisCli=()=>{const t=agora();if(t-enviou<PASSO)return;enviou=t;pub({j:1,c:meu,s:ack,k:meu>=0?R_.corpo(A.c):null,l:P.on?1:0,a:atos,q:pedido})};
  R_.antes=dt=>{if(host())antesHost(dt);else if(cli())antesCli(dt)};R_.depois=()=>{if(host())depoisHost();else if(cli())depoisCli()};
  R_.zFim=z=>host()?Math.min(z,...TURMA.filter((e,i)=>R_.dono[i]&&e.c.vida>0).map(e=>e.c.z)):z;
  // ---- entrar, criar, sair ----
  const zera=()=>{R_.dono=['','','',''];seq=[0,0,0,0];sig=['','','',''];log=[];nl=n=na=enviou=anunciado=semHost=0;fora={};ult={};atos=[];pedido=[0,0];mundo_=null;ack=meu=-1;estK='';ultLog=-1;caiuAntes=lotada=false;R_.fonte=''};
  const papel=p=>{R_.papel=p;document.body.classList.toggle('rede',!!p);for(const id of['dnv','rec','mon'])$(id).hidden=p=='cli';texto('dpt',p?'Menu':'Pausa');texto('pau',p?'Menu':'Pausa');quadroSala()};
  const entra=async(c,h)=>{if(ocupado||!lobby)return;ocupado=true;quadroSala();try{salva();const s=await lobby.join('ala7-'+c.toLowerCase());zera();sala=s;codigo=c;entrou=agora();eu=lobby.peers().find(p=>p.sameTab)?.peer||'';if(h)await s.presence({h:Date.now()});papel(h?'host':'cli');
      s.onConnection(()=>{},()=>sair('A conexão com a sala terminou. Você voltou para o seu jogo.'));if(!h&&passeio){passeio=false;rotM()}$('do').close();avisa(h?`Sala ${c} aberta. Quem abrir esta página pode entrar em Online.`:`Entrando na sala ${c}…`,8)}
    catch(e){recado=e?.code=='limit_reached'?'Não coube mais uma sala agora. Tente de novo em instantes.':'Não consegui entrar na sala. Tente de novo.'}ocupado=false;quadroSala()};
  const sair=m=>{if(!R_.papel)return;const era=cli(),s=sala;sala=null;papel('');zera();anuncia({sala:null});s?.leave?.().catch(()=>{});TURMA.forEach(e=>{if(e!==A&&!['caido','levado','chao'].includes(e.c.estado))Movimento.sai(e.c)});
    if(era){est=Estado.carregar();if(!Object.keys(est.lugares).length)est=sorteia(est);paz=est.fim?1:0;finalEm=0;if($('df').open)$('df').close();recolhe();sincroniza();if(est.itens.length&&!est.fim)acorda()}avisa(m||'Você saiu da sala. O jogo segue só com você.',6);quadroSala()};
  let recado='';
  const quadroSala=()=>{const l=$('dol');if(!l)return;l.replaceChildren();const dentro=!!R_.papel;$('doc').hidden=dentro||!lobby;$('dos').hidden=!dentro;$('doc').disabled=ocupado;texto('onl',dentro?`Sala ${1+R_.dono.filter(Boolean).length}/4`:'Online');
    let t=recado;if(dentro)t=`Você está na sala ${codigo}. ${host()?'Mantenha esta aba na frente: é ela que move o Chiado para todo mundo.':'O jogo não para enquanto o menu está aberto.'}`;
    else if(!lobby)t=t||(tentou?'O modo online funciona com esta página aberta no Claude, com a conta conectada. Aqui você joga com a turma controlada pelo computador.':'Conectando…');
    else{const s=lobby.peers().filter(p=>!p.sameTab&&p.presence.sala&&/^[A-Z]{4}$/.test(p.presence.sala.c));for(const p of s){const q=Math.max(1,Math.min(4,p.presence.sala.q|0)),b=document.createElement('button');b.textContent=q>3?`Sala ${p.presence.sala.c} (cheia)`:`Entrar na sala ${p.presence.sala.c} (${q} de 4)`;b.disabled=q>3||ocupado;b.onclick=()=>entra(p.presence.sala.c,false);l.append(b)}
      t=t||(s.length?'Escolha uma sala ou abra a sua.':'Nenhuma sala aberta agora. Crie a sua e peça para seus amigos abrirem esta mesma página.')}
    texto('dot',t);recado=dentro?'':recado};
  $('onl').onclick=()=>{recado='';quadroSala();abre($('do'))};$('dos').onclick=()=>{sair();$('do').close()};
  $('doc').onclick=()=>entra(Array.from({length:4},()=>'ABCDEFGHJKLMNPRSTUVXZ'[Math.random()*21|0]).join(''),true);
  addEventListener('pagehide',()=>{if(sala)sala.leave?.()});
  (async()=>{try{lobby=await window.claude?.use?.('room')||null;lobby?.onPeers(()=>{if($('do').open)quadroSala()},()=>{lobby=null;quadroSala()})}catch{lobby=null}tentou=true;quadroSala()})();
  quadroSala();
})();
