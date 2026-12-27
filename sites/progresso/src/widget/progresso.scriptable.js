// PROGRESSO: widget para o app Scriptable (iPhone).
// Contém a sua chave pessoal: não compartilhe este texto. Para cancelar: PROGRESSO > Configurações > Widget.
const URL_API = "__URL__";
const CHAVE_API = "__CHAVE_API__";
const CHAVE = "__CHAVE_WIDGET__";
const SITE = "__SITE__";

const GRAFITE = new Color("#20211F");
const PAPEL = new Color("#F5F3ED");
const OLIVA = new Color("#A9B299");
const SUAVE = new Color("#F5F3ED", 0.7);
const APAGADO = new Color("#F5F3ED", 0.2);

const PERGUNTAS = [
  ["pensei_antes", "Consegui pensar antes de falar?"],
  ["brincadeiras", "Controlei minhas brincadeiras nos momentos inadequados?"],
  ["obrigacoes", "Fui responsável com minhas obrigações?"],
  ["carinho", "Demonstrei carinho e consideração?"],
  ["atencao", "Prestei atenção nas conversas?"],
  ["promessas", "Cumpri aquilo que prometi?"],
  ["espiritual", "Dediquei tempo à minha vida espiritual?"],
];

// ---------- dados ----------
const fm = FileManager.local();
const COPIA = fm.joinPath(fm.cacheDirectory(), "progresso-widget.json");

async function chamar(funcao, corpo) {
  const r = new Request(`${URL_API}/rest/v1/rpc/${funcao}`);
  r.method = "POST";
  r.timeoutInterval = 12;
  r.headers = { apikey: CHAVE_API, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_chave: CHAVE, ...corpo });
  const dados = await r.loadJSON();
  if (!dados || !dados.hoje) {
    const e = new Error(dados && dados.message ? dados.message : "resposta inesperada");
    e.cancelada = Boolean(dados && dados.code === "28000");
    throw e;
  }
  fm.writeString(COPIA, JSON.stringify(dados));
  return dados;
}

// Sem internet, mostra a última cópia, mas só se ela for de hoje.
async function carregar() {
  try {
    return await chamar("widget_resumo", {});
  } catch (e) {
    if (e.cancelada) return { aviso: "Widget desconectado. Gere um novo no PROGRESSO." };
    const agora = new Date();
    const hoje = [agora.getFullYear(), String(agora.getMonth() + 1).padStart(2, "0"), String(agora.getDate()).padStart(2, "0")].join("-");
    if (fm.fileExists(COPIA)) {
      const d = JSON.parse(fm.readString(COPIA));
      if (d.hoje === hoje) return { ...d, offline: true };
    }
    return { aviso: "Sem conexão agora." };
  }
}

// Um hábito pendente de cada pilar primeiro; ao marcar, aparece o próximo.
function escolherHabitos(habitos, n) {
  const filas = {};
  for (const h of habitos) if (!h.feito) (filas[h.pilar] = filas[h.pilar] || []).push(h);
  const lista = [];
  while (lista.length < n && Object.values(filas).some((f) => f.length)) {
    for (const p of ["autocontrole", "atencao", "relacionamento", "espiritual"]) {
      if (filas[p] && filas[p].length && lista.length < n) lista.push(filas[p].shift());
    }
  }
  return lista;
}

// ---------- desenho ----------
const link = (acao, extra) =>
  `scriptable:///run/${encodeURIComponent(Script.name())}?acao=${acao}${extra ? `&${extra}` : ""}`;

function texto(em, t, fonte, cor, linhas) {
  const x = em.addText(String(t));
  x.font = fonte;
  x.textColor = cor || PAPEL;
  x.lineLimit = linhas || 1;
  x.minimumScaleFactor = 0.8;
  return x;
}
function simbolo(em, nome, tamanho, cor) {
  const i = em.addImage(SFSymbol.named(nome).image);
  i.imageSize = new Size(tamanho, tamanho);
  i.tintColor = cor;
}

function numeros(em, d) {
  const l = em.addStack();
  l.bottomAlignContent();
  texto(l, d.sequencia, Font.semiboldRoundedSystemFont(34));
  l.addSpacer(5);
  texto(l, d.sequencia === 1 ? "dia seguido" : "dias seguidos", Font.systemFont(13), SUAVE);
  em.addSpacer(8);
  const s = em.addStack();
  s.spacing = 4;
  const dow = new Date(`${d.hoje}T12:00:00Z`).getUTCDay();
  d.semana.forEach((feito, i) => {
    const q = s.addStack();
    q.size = new Size(14, 7);
    q.cornerRadius = 2.5;
    if (feito) q.backgroundColor = OLIVA;
    else if (i === dow) {
      q.borderColor = OLIVA;
      q.borderWidth = 1;
    } else q.backgroundColor = APAGADO;
  });
}

function botaoCheckin(em, d) {
  const b = em.addStack();
  b.centerAlignContent();
  b.setPadding(8, 12, 8, 12);
  b.cornerRadius = 10;
  b.spacing = 6;
  b.url = link("checkin");
  if (d.checkin) {
    b.borderColor = APAGADO;
    b.borderWidth = 1;
    simbolo(b, "checkmark", 12, OLIVA);
    texto(b, "Check-in feito", Font.semiboldSystemFont(12));
  } else {
    b.backgroundColor = PAPEL;
    texto(b, "Fazer check-in", Font.semiboldSystemFont(12), GRAFITE);
  }
}

function linhasDeHabitos(em, d, n, altura) {
  const lista = escolherHabitos(d.habitos, n);
  if (!lista.length) {
    texto(em, d.habitos.length ? "Todos os hábitos de hoje estão marcados." : "Nenhum hábito ativo.", Font.systemFont(13), SUAVE, 3);
    return;
  }
  for (const h of lista) {
    const l = em.addStack();
    l.centerAlignContent();
    l.size = new Size(0, altura);
    l.spacing = 8;
    l.url = link("habito", `id=${h.id}`);
    simbolo(l, "circle", 17, OLIVA);
    texto(l, h.titulo, Font.systemFont(13), PAPEL, 2);
    l.addSpacer();
  }
}

function montar(d, familia) {
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  w.url = SITE;

  if (familia.startsWith("accessory")) {
    if (d.aviso) texto(w, familia === "accessoryCircular" ? "–" : d.aviso, Font.systemFont(12), Color.white(), 2);
    else if (familia === "accessoryCircular") {
      w.addAccessoryWidgetBackground = true;
      const n = texto(w, d.sequencia, Font.semiboldRoundedSystemFont(22), Color.white());
      n.centerAlignText();
      const r = texto(w, d.checkin ? "feito" : "dias", Font.systemFont(10), Color.white());
      r.centerAlignText();
    } else {
      texto(w, d.checkin ? "Check-in feito" : "Check-in pendente", Font.semiboldSystemFont(14), Color.white());
      if (familia !== "accessoryInline") texto(w, `${d.sequencia} ${d.sequencia === 1 ? "dia seguido" : "dias seguidos"}`, Font.systemFont(13), Color.white());
    }
    if (!d.aviso && !d.checkin) w.url = link("checkin");
    return w;
  }

  w.backgroundColor = GRAFITE;
  w.setPadding(16, 16, 16, 16);
  if (d.aviso) {
    texto(w, "PROGRESSO", Font.semiboldSystemFont(12), SUAVE);
    w.addSpacer(8);
    texto(w, d.aviso, Font.systemFont(14), PAPEL, 4);
    return w;
  }
  const feitos = d.habitos.filter((h) => h.feito).length;
  const desafio = d.desafio ? (d.desafio > 7 ? "Avaliar os 7 dias" : `Desafio: dia ${d.desafio} de 7`) : null;

  if (familia === "small") {
    // No tamanho pequeno o iPhone aceita um único toque: o check-in.
    if (!d.checkin) w.url = link("checkin");
    numeros(w, d);
    w.addSpacer();
    if (d.checkin) texto(w, `${feitos} ${feitos === 1 ? "hábito" : "hábitos"} hoje`, Font.systemFont(12), SUAVE);
    else botaoCheckin(w, d);
    if (d.checkin) {
      w.addSpacer(4);
      texto(w, "Check-in feito", Font.semiboldSystemFont(13));
    }
    return w;
  }

  if (familia === "medium") {
    const corpo = w.addStack();
    const a = corpo.addStack();
    a.layoutVertically();
    a.size = new Size(128, 0);
    numeros(a, d);
    a.addSpacer();
    botaoCheckin(a, d);
    corpo.addSpacer(16);
    const b = corpo.addStack();
    b.layoutVertically();
    linhasDeHabitos(b, d, 3, 40);
    b.addSpacer();
    return w;
  }

  const topo = w.addStack();
  const a = topo.addStack();
  a.layoutVertically();
  numeros(a, d);
  topo.addSpacer();
  botaoCheckin(topo, d);
  w.addSpacer(18);
  const t = w.addStack();
  texto(t, "Hábitos de hoje", Font.semiboldSystemFont(14));
  t.addSpacer();
  texto(t, `${feitos} de ${d.habitos.length}`, Font.systemFont(13), SUAVE);
  w.addSpacer(4);
  linhasDeHabitos(w, d, 5, 34);
  w.addSpacer();
  const rodape = d.offline ? "Sem conexão: última atualização de hoje" : desafio;
  if (rodape) texto(w, rodape, Font.systemFont(12), SUAVE);
  return w;
}

// ---------- toques ----------
async function avisar(titulo, mensagem, acao) {
  const a = new Alert();
  a.title = titulo;
  if (mensagem) a.message = mensagem;
  if (acao) a.addAction(acao);
  a.addCancelAction(acao ? "Fechar" : "OK");
  return (await a.presentAlert()) === 0 && Boolean(acao);
}

async function marcarHabito(id) {
  const d = await chamar("widget_habito", { p_habito: id, p_feito: true });
  const h = d.habitos.find((x) => x.id === id);
  if (await avisar("Hábito marcado", h ? h.titulo : "", "Desfazer")) {
    return await chamar("widget_habito", { p_habito: id, p_feito: false });
  }
  return d;
}

async function fazerCheckin(d) {
  if (d.checkin && !(await avisar("O check-in de hoje já foi feito", "Responder de novo substitui as sete respostas. Suas reflexões continuam como estão.", "Responder de novo"))) return d;
  const respostas = {};
  for (let i = 0; i < PERGUNTAS.length; i++) {
    const a = new Alert();
    a.title = PERGUNTAS[i][1];
    a.message = `${i + 1} de ${PERGUNTAS.length}`;
    a.addAction("Sim");
    a.addAction("Parcialmente");
    a.addAction("Não");
    a.addCancelAction("Cancelar");
    const r = await a.presentAlert();
    if (r < 0) return d;
    respostas[PERGUNTAS[i][0]] = ["sim", "parcial", "nao"][r];
  }
  const novo = await chamar("widget_checkin", { p_data: d.hoje, p_respostas: respostas });
  if (await avisar("Check-in registrado", "Quer escrever uma reflexão? Ela é opcional.", "Abrir o PROGRESSO")) Safari.open(`${SITE}/checkin`);
  return novo;
}

// ---------- início ----------
let dados = await carregar();
if (config.runsInWidget || config.runsInAccessoryWidget) {
  Script.setWidget(montar(dados, config.widgetFamily || "medium"));
} else {
  const { acao, id } = args.queryParameters || {};
  try {
    if (dados.aviso) await avisar("PROGRESSO", dados.aviso);
    else if (acao === "habito" && id) dados = await marcarHabito(id);
    else if (acao === "checkin") dados = await fazerCheckin(dados);
    else await montar(dados, "medium").presentMedium();
  } catch (e) {
    await avisar("Não foi possível salvar", "Confira a conexão e tente de novo.");
  }
  Script.setWidget(montar(dados, "medium"));
}
Script.complete();
