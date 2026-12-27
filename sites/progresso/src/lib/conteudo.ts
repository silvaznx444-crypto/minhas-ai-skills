import type { Area, Pergunta, Pilar, Resposta } from "./tipos.ts";

export const PERGUNTAS: { id: Pergunta; texto: string; curto: string }[] = [
  { id: "pensei_antes", texto: "Consegui pensar antes de falar?", curto: "Pensar antes de falar" },
  { id: "brincadeiras", texto: "Controlei minhas brincadeiras nos momentos inadequados?", curto: "Controlar brincadeiras" },
  { id: "obrigacoes", texto: "Fui responsável com minhas obrigações?", curto: "Obrigações" },
  { id: "carinho", texto: "Demonstrei carinho e consideração?", curto: "Carinho e consideração" },
  { id: "atencao", texto: "Prestei atenção nas conversas?", curto: "Atenção nas conversas" },
  { id: "promessas", texto: "Cumpri aquilo que prometi?", curto: "Cumprir o que prometi" },
  { id: "espiritual", texto: "Dediquei tempo à minha vida espiritual?", curto: "Vida espiritual" },
];
export const RESPOSTAS: { id: Resposta; texto: string }[] = [
  { id: "sim", texto: "Sim" },
  { id: "parcial", texto: "Parcialmente" },
  { id: "nao", texto: "Não" },
];

export const PILARES: Record<Pilar, { nome: string; objetivo: string; pergunta: string; rota?: string; area?: string }> = {
  autocontrole: {
    nome: "Autocontrole",
    objetivo: "Aprender a controlar impulsos sem perder a personalidade engraçada e espontânea.",
    pergunta: "Em quais situações consegui controlar minha impulsividade?",
  },
  atencao: {
    nome: "Atenção e presença",
    objetivo: "Melhorar a capacidade de ouvir, compreender, memorizar e executar instruções.",
    pergunta: "Em quais conversas estive realmente presente?",
    rota: "/atencao", area: "Ouvir, entender e executar",
  },
  relacionamento: {
    nome: "Responsabilidade emocional e relacionamentos",
    objetivo: "Desenvolver consideração, confiança, presença e consistência nos relacionamentos.",
    pergunta: "Como demonstrei consideração hoje?",
    rota: "/relacionamento", area: "Meu relacionamento",
  },
  espiritual: {
    nome: "Vida espiritual",
    objetivo: "Retomar a proximidade com Deus e desenvolver sensibilidade, paciência, bondade e domínio próprio.",
    pergunta: "O que minhas atitudes de hoje me mostraram?",
    rota: "/espiritual", area: "Minha caminhada com Deus",
  },
};
export const ORDEM_PILARES = Object.keys(PILARES) as Pilar[];
export const NOME_CURTO: Record<Pilar, string> = {
  autocontrole: "Autocontrole", atencao: "Atenção", relacionamento: "Relacionamento", espiritual: "Espiritual",
};

export type TipoRegistro = { id: string; nome: string; novo: string; ajuda: string; titulo: string; texto: string; prazo?: boolean; concluir?: string };
export const TIPOS: Record<Area, TipoRegistro[]> = {
  relacionamento: [
    { id: "momento", nome: "Momentos especiais", novo: "Registrar momento", ajuda: "O que vocês viveram e vale guardar.", titulo: "O momento", texto: "Como foi" },
    { id: "encontro", nome: "Ideias de encontros", novo: "Anotar ideia", ajuda: "Uma ideia anotada na hora vira um plano depois.", titulo: "A ideia", texto: "Detalhes, lugar, o que preparar", prazo: true, concluir: "Aconteceu" },
    { id: "carinho", nome: "Atitudes carinhosas", novo: "Registrar atitude", ajuda: "O que você fez por vontade própria, sem esperar reconhecimento.", titulo: "A atitude", texto: "O que me levou a fazer isso" },
    { id: "conversa", nome: "Conversas importantes", novo: "Refletir sobre conversa", ajuda: "Escreva sobre o que você ouviu, entendeu e pode fazer diferente.", titulo: "Sobre o que conversamos", texto: "O que eu ouvi, como reagi e o que aprendi" },
    { id: "compromisso", nome: "Compromissos", novo: "Assumir compromisso", ajuda: "Anote só o que você pretende mesmo cumprir.", titulo: "O que me comprometi a fazer", texto: "O que preciso para cumprir", prazo: true, concluir: "Cumprido" },
  ],
  espiritual: [
    { id: "diario", nome: "Diário espiritual", novo: "Escrever no diário", ajuda: "Um espaço livre, do seu jeito.", titulo: "Título", texto: "Escreva" },
    { id: "oracao", nome: "Orações", novo: "Registrar oração", ajuda: "Pedidos, agradecimentos e pessoas por quem você orou.", titulo: "Motivo da oração", texto: "Minha oração" },
    { id: "leitura", nome: "Leituras bíblicas", novo: "Registrar leitura", ajuda: "O que você leu e o que ficou com você.", titulo: "Livro, capítulo e versículos", texto: "O que me marcou" },
    { id: "reflexao", nome: "Reflexões pessoais", novo: "Escrever reflexão", ajuda: "Sobre atitudes, paciência, bondade e domínio próprio.", titulo: "Tema", texto: "Minha reflexão" },
    { id: "gratidao", nome: "Gratidão", novo: "Registrar gratidão", ajuda: "Pode ser algo pequeno.", titulo: "Pelo que sou grato hoje", texto: "Por quê" },
  ],
};

export const CATEGORIAS: Record<string, string> = {
  geral: "Geral", trabalho: "Trabalho e estudos", relacionamento: "Relacionamento",
  familia: "Família e amigos", espiritual: "Vida espiritual", saude: "Saúde",
};
export const HUMORES = ["Muito difícil", "Difícil", "Neutro", "Bom", "Muito bom"];
export const NIVEIS = ["Muito baixo", "Baixo", "Médio", "Alto", "Muito alto"];

export const DESAFIO: { titulo: string; objetivo: string; atividades: string[]; reflexao: string }[] = [
  {
    titulo: "Autoconhecimento e observação",
    objetivo: "Observar como você age hoje, sem tentar corrigir tudo de uma vez.",
    atividades: [
      "Notar três momentos em que falei ou agi por impulso",
      "Perceber em quais situações eu mais me distraio",
      "Anotar uma qualidade minha que quero preservar",
      "Fazer o check-in do dia com sinceridade",
    ],
    reflexao: "Como eu me descreveria hoje, sem exagerar os defeitos nem escondê-los?",
  },
  {
    titulo: "Controle da impulsividade verbal",
    objetivo: "Criar um intervalo entre o que você pensa e o que você diz.",
    atividades: [
      "Respirar uma vez antes de responder em conversas importantes",
      "Deixar passar pelo menos uma piada que não cabia no momento",
      "Ouvir alguém até o fim sem interromper",
      "Ficar em silêncio quando não houver nada útil a acrescentar",
    ],
    reflexao: "Quando consegui segurar o impulso, e o que mudou na conversa?",
  },
  {
    titulo: "Responsabilidade e cumprimento de compromissos",
    objetivo: "Fazer com que a sua palavra corresponda ao que você entrega.",
    atividades: [
      "Listar tudo o que prometi e ainda está em aberto",
      "Cumprir um compromisso que eu vinha adiando",
      "Avisar com antecedência se não conseguir cumprir algo",
      "Não prometer nada novo sem ter certeza",
    ],
    reflexao: "O que me faz adiar o que prometi?",
  },
  {
    titulo: "Sensibilidade e demonstração de carinho",
    objetivo: "Mostrar consideração por iniciativa própria, sem esperar retorno.",
    atividades: [
      "Fazer um elogio sincero e específico",
      "Perguntar como alguém importante está e ouvir a resposta inteira",
      "Fazer um gesto de carinho sem ninguém pedir",
      "Não comentar nem cobrar reconhecimento pelo que fiz",
    ],
    reflexao: "Como a outra pessoa se sentiu perto de mim hoje? O que me faz pensar isso?",
  },
  {
    titulo: "Postura, comunicação e maturidade",
    objetivo: "Comunicar-se com clareza e reconhecer o tom que cada situação pede.",
    atividades: [
      "Identificar um momento sério e me comportar de acordo com ele",
      "Confirmar com minhas palavras uma instrução que recebi",
      "Reconhecer um erro sem começar pela justificativa",
      "Dizer o que penso com calma, sem ironia",
    ],
    reflexao: "Em que situação minha postura ajudou, e em qual atrapalhou?",
  },
  {
    titulo: "Vida espiritual e reflexão",
    objetivo: "Reservar um tempo tranquilo com Deus, no seu ritmo.",
    atividades: [
      "Separar alguns minutos para orar, sem o celular por perto",
      "Ler um trecho da Bíblia e anotar o que ficou",
      "Escrever três motivos de gratidão",
      "Pensar em uma atitude que pede mais paciência ou domínio próprio",
    ],
    reflexao: "O que percebi quando parei para refletir?",
  },
  {
    titulo: "Avaliação e planejamento da próxima semana",
    objetivo: "Reler o que você registrou e escolher com calma o próximo passo.",
    atividades: [
      "Reler as reflexões dos dias anteriores",
      "Escolher um hábito para manter",
      "Escolher um ponto para trabalhar na próxima semana",
      "Definir quando e como vou praticar",
    ],
    reflexao: "O que meus registros mostram sobre esta semana, e o que quero levar para a próxima?",
  },
];

// Material do exercício de memória. Não são registros da pessoa.
export const INSTRUCOES_TREINO = [
  "Responder o e-mail da reunião", "Comprar pão e leite", "Levar o documento assinado", "Ligar para confirmar o horário",
  "Separar a roupa de amanhã", "Pagar a conta de luz", "Buscar a encomenda na portaria", "Trocar a lâmpada da sala",
  "Guardar o carregador na mochila", "Marcar a consulta", "Imprimir duas cópias", "Regar as plantas",
];
