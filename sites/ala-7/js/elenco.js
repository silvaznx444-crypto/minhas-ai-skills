// ---------- elenco: cada pessoa tem corpo, ritmo e habilidade próprios ----------
// passada/cadência/braço/quadril/postura alimentam a animação; rapidez/fôlego/vida/ruído alimentam as regras.
const ELENCO=[
  {id:'nico',nome:'Nico',sobre:'Radioamador. A mochila mede a distância do Chiado.',luz:[.3852,.4449,.8085],dobra:[[.4671,-.5418,-.6988],[.4671,.5418,.6988]],
    vida:2,rapidez:1,folego:1,agil:1.08,ruido:1,interagir:1,atordoa:1.7,transpor:1,passada:.94,braco:1.2,quadril:.9,ginga:1,curva:.05,abre:.17,base:1,cabeca:1.7,respira:1.15,gesto:'oculos'},
  {id:'iris',nome:'Íris',sobre:'Repórter. Faz metade do barulho e é mais difícil de notar.',luz:[.3818,.377,.8439],dobra:[[.4635,-.4816,-.7438],[.4635,.4816,.7438]],
    vida:2,rapidez:1.03,folego:1.1,agil:1.15,ruido:.5,interagir:1,atordoa:1.5,transpor:1.05,passada:.98,braco:.6,quadril:1.25,ginga:.7,curva:.03,abre:.10,base:.72,cabeca:1.1,respira:.85,gesto:'alca'},
  {id:'caio',nome:'Caio',sobre:'Salva-vidas. O golpe dele atordoa o Chiado por mais tempo.',luz:[.3837,.4453,.809],dobra:[[.4654,-.5429,-.699],[.4654,.5429,.699]],
    vida:2,rapidez:1.06,folego:1.35,agil:1,ruido:1.1,interagir:.9,atordoa:3.2,transpor:1.3,passada:1.08,braco:.95,quadril:.6,ginga:1.3,curva:-.05,abre:.27,base:1.2,cabeca:.7,respira:1,gesto:'ombros'},
  {id:'zelia',nome:'Zélia',sobre:'Eletricista-chefe. Aguenta um golpe a mais e mexe nas válvulas mais rápido.',luz:[.3879,.4358,.8122],dobra:[[.4703,-.5315,-.7046],[.4703,.5315,.7046]],
    vida:3,rapidez:.94,folego:.85,agil:.82,ruido:1.2,interagir:2,atordoa:2.2,transpor:.8,passada:.86,braco:.75,quadril:1.5,ginga:2,curva:.09,abre:.30,base:1.4,cabeca:.6,respira:1.3,gesto:'cinto'}];
const CHIADO={id:'chiado',nome:'Chiado',monstro:true,escala:.80,golpeEm:.55,dobra:[[.4143,-.4738,-.7771],[.4143,.4738,.7771]],
  vida:9,rapidez:1,folego:9,agil:.8,passada:1.05,braco:.55,quadril:1.1,ginga:1.6,curva:.34,abre:.20,base:1.1,cabeca:.5,respira:.6};
