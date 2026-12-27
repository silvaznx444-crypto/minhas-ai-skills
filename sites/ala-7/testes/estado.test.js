const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const js=f=>path.join(__dirname,'../js',f),E=require(js('estado.js'));
const NOVO={v:1,noite:1,tempo:0,fitas:[],lugares:{},itens:[],aberta:false,fim:false,x:.35,z:-3.4};
const todas=()=>E.PISTAS.reduce((e,p)=>E.coletar(e,p.id),E.criar());
const comStorage=(desc,fn)=>{const antes=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,...desc});
  try{fn()}finally{if(antes)Object.defineProperty(globalThis,'localStorage',antes);else delete globalThis.localStorage}};
const memoria=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};

test('criar: estado novo é JSON simples',()=>{assert.deepEqual(E.criar(),NOVO);assert.deepEqual(JSON.parse(JSON.stringify(E.criar())),NOVO)});
test('criar: descarta salvos corrompidos',()=>{
  for(const s of[null,undefined,7,'x',[],{},{v:2,itens:['v1']},{v:1,itens:'v1',x:'1',z:null},{v:1,x:NaN,z:-5},{v:1,x:0,z:-999},{v:1,x:50,z:-5},{v:1,itens:[null,{},'nada'],aberta:true,fim:true}])
    assert.deepEqual(E.criar(s),NOVO,JSON.stringify(s));
  assert.deepEqual(E.criar({v:1,itens:['v2','v2','zz'],aberta:true,fim:true,x:1,z:-9,lixo:1}),{v:1,noite:1,tempo:0,fitas:[],lugares:{},itens:['v2'],aberta:false,fim:false,x:1,z:-9})});
test('PISTAS: três, únicas e alcançáveis a partir do início',()=>{
  assert.equal(E.PISTAS.length,3);assert.equal(new Set(E.PISTAS.map(p=>p.id)).size,3);
  const fonte=['controles.js','jogo.js'].map(f=>fs.readFileSync(js(f),'utf8')).join('\n'),m=fonte.match(/solids=(\[\[[\d.,\-\[\]\s]+\]\])/);
  assert.ok(m,'solids não encontrado');const solids=JSON.parse(m[1].replace(/(^|[\[,\-])\./g,'$10.'));
  const livre=(x,z)=>Math.abs(x)<1.98&&z<2.5&&z>-37.4&&!solids.some(([a,b,w,d])=>Math.abs(x-a)<w+.12&&Math.abs(z-b)<d+.12);
  const visto=new Set(['0,-34']),fila=[[0,-34]];                    // busca em grade de 10 cm
  while(fila.length){const[i,k]=fila.pop();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const c=[i+a,k+b],id=c.join();if(!visto.has(id)&&livre(c[0]/10,c[1]/10)){visto.add(id);fila.push(c)}}}
  for(const p of E.PISTAS){assert.ok(p.nome&&p.texto&&Math.abs(p.x)<=1.9&&p.z<=2&&p.z>=-36);assert.ok(visto.has([Math.round(p.x*10),Math.round(p.z*10)].join()),p.id)}
  assert.ok([...visto].some(s=>+s.split(',')[1]<-360),'fim inalcançável')});
test('perto: raio de 1.3 m e só a válvula em sintonia',()=>{let e=E.criar();
  E.PISTAS.forEach((p,i)=>{const d=E.PISTAS[i+1];if(d)assert.equal(E.perto(e,d.x,d.z),null);assert.equal(E.perto(e,p.x,p.z+1.29),p);assert.equal(E.perto(e,p.x,p.z+1.31),null);e=E.coletar(e,p.id);assert.equal(E.perto(e,p.x,p.z),null)});e=E.criar();
  assert.equal(E.perto(e,NaN,0),null)});
test('coletar: imutável, idempotente e abre com três',()=>{const e=Object.freeze({...E.criar(),itens:Object.freeze([])}),a=E.coletar(e,'v1');assert.deepEqual(E.coletar(e,'v3'),e);
  assert.deepEqual(e.itens,[]);assert.deepEqual(a.itens,['v1']);assert.equal(a.aberta,false);
  assert.deepEqual(E.coletar(a,'v1'),a);assert.deepEqual(E.coletar(a,'xx'),a);assert.equal(E.coletar(E.coletar(a,'v2'),'v3').aberta,true)});
test('concluir: exige aberta e z < -36',()=>{const e=todas();
  assert.equal(E.concluir(E.criar(),-37).fim,false);assert.equal(E.concluir(e,-36).fim,false);
  assert.equal(E.concluir(e,-36.1).fim,true);assert.equal(e.fim,false);assert.equal(E.concluir(E.concluir(e,-37),0).fim,true)});
test('objetivo: acompanha o progresso',()=>{const e=E.criar(),t=todas();
  assert.match(E.objetivo(e,2),/âmbar.*0 de 3.*fundo/);assert.match(E.objetivo(e,-5),/por perto/);assert.match(E.objetivo(e,-36),/entrada/);
  assert.match(E.objetivo(t,-10),/porta do fim/);assert.match(E.objetivo(t,-35),/Atravesse/);assert.match(E.objetivo(E.concluir(t,-37),-37),/silêncio/)});
test('salvar, carregar e apagar',()=>comStorage({value:memoria()},()=>{const e={...E.concluir(todas(),-37),x:1,z:-37};
  assert.deepEqual(E.carregar(),NOVO);assert.equal(E.salvar(e),true);assert.deepEqual(E.carregar(),e);
  localStorage.setItem('ala7:v1','{quebrado');assert.deepEqual(E.carregar(),NOVO);
  E.salvar(e);assert.equal(E.apagar(),true);assert.equal(localStorage.getItem('ala7:v1'),null)}));
test('localStorage que lança não derruba o jogo',()=>{const erro=()=>{throw new Error('bloqueado')};
  for(const d of[{get:erro},{value:{getItem:erro,setItem:erro,removeItem:erro}},{value:undefined}])
    comStorage(d,()=>{assert.equal(E.salvar(E.criar()),false);assert.deepEqual(E.carregar(),NOVO);assert.equal(E.apagar(),false)})});
test('carrega como script comum e expõe só Estado',()=>{const c=vm.createContext({});vm.runInContext(fs.readFileSync(js('estado.js'),'utf8'),c);
  assert.equal(vm.runInContext('typeof Estado.criar',c),'function');assert.equal(vm.runInContext('typeof PISTAS+typeof CHAVE+typeof module',c),'undefined'.repeat(3))});

test('sorteio espalha válvulas, sobrevive ao salvo e ignora lugar inválido',()=>{
  const Estado=require('../js/estado.js'),pts=[{x:4,z:-6,sala:'a'},{x:-4,z:-15,sala:'b'},{x:4,z:-30,sala:'c'},{x:1,z:-20,sala:'corredor'}];
  const e=Estado.sortear(Estado.criar(),pts,()=>.1);assert.equal(Object.keys(e.lugares).length,3);
  const p=Estado.lugar(e,Estado.PISTAS[0]);assert.equal(Estado.perto(e,p.x+.3,p.z).id,'v1');
  const v=Estado.criar(JSON.parse(JSON.stringify(e)));assert.deepEqual(v.lugares,e.lugares);assert.deepEqual(Estado.coletar(v,'v1').lugares,e.lugares);
  assert.deepEqual(Estado.criar({v:1,lugares:{v1:[99,0],v2:'x'}}).lugares,{});
});
