// Dados e regras do widget. Roda no app Scripting (iPhone), onde fetch e Storage são globais.
export type Habito = { id: string; pilar: string; titulo: string; feito: boolean }
export type Resumo = { hoje: string; checkin: boolean; sequencia: number; semana: boolean[]; desafio: number | null; habitos: Habito[] }
type Conexao = { url: string; api: string; chave: string; site: string }
// O check-in em andamento fica no aparelho até a sétima resposta.
export type Andamento = { data: string; inicio: number; respostas: string[]; falhou?: boolean }
type Lista = { data: string; ids: string[]; manter: string }

export const PERGUNTAS: [string, string][] = [
  ["pensei_antes", "Consegui pensar antes de falar?"],
  ["brincadeiras", "Controlei minhas brincadeiras nos momentos inadequados?"],
  ["obrigacoes", "Fui responsável com minhas obrigações?"],
  ["carinho", "Demonstrei carinho e consideração?"],
  ["atencao", "Prestei atenção nas conversas?"],
  ["promessas", "Cumpri aquilo que prometi?"],
  ["espiritual", "Dediquei tempo à minha vida espiritual?"],
]
const HORA = 3600 * 1000

export const conexao = () => Storage.get<Conexao>("conexao")
export function conectar(c: Conexao) {
  for (const k of ["resumo", "andamento", "lista", "falha"]) Storage.remove(k)
  Storage.set("conexao", c)
}

async function chamar(funcao: string, corpo: object): Promise<Resumo> {
  const c = conexao()
  if (!c) throw new Error("sem conexão com a conta")
  const r = await fetch(`${c.url}/rest/v1/rpc/${funcao}`, {
    method: "POST", timeout: 12,
    headers: { apikey: c.api, "Content-Type": "application/json" },
    body: JSON.stringify({ p_chave: c.chave, ...corpo }),
  })
  const d = await r.json()
  if (!r.ok || !d?.hoje) throw Object.assign(new Error(d?.message ?? "resposta inesperada"), { cancelada: d?.code === "28000" })
  Storage.set("resumo", { d, em: Date.now() })
  return d
}

const copia = () => Storage.get<{ d: Resumo; em: number }>("resumo")
export const resumo = () => chamar("widget_resumo", {})

export async function carregar(): Promise<Resumo | { aviso: string }> {
  if (!conexao()) return { aviso: "Abra o PROGRESSO em Configurações e toque em Conectar." }
  const c = copia()
  // Logo depois de um toque a cópia acabou de ser gravada: redesenhar sem esperar a internet.
  if (c && (andamento() || Date.now() - c.em < 5000)) return c.d
  try {
    return await resumo()
  } catch (e) {
    if ((e as { cancelada?: boolean }).cancelada) return { aviso: "Widget desconectado. Conecte de novo no PROGRESSO." }
    return c && Date.now() - c.em < 2 * HORA ? c.d : { aviso: "Sem conexão agora." }
  }
}

// ---------- check-in ----------
export function andamento(): Andamento | null {
  const a = Storage.get<Andamento>("andamento")
  // Abandonado no meio expira em 3 horas; completo e sem conexão espera até 20 horas para ser salvo.
  return a && Date.now() - a.inicio < (a.respostas.length === PERGUNTAS.length ? 20 : 3) * HORA ? a : null
}

export async function comecar() {
  if (andamento()) return
  try {
    const d = await resumo()
    Storage.remove("falha")
    if (!d.checkin) Storage.set("andamento", { data: d.hoje, inicio: Date.now(), respostas: [] })
  } catch {
    Storage.set("falha", Date.now())
  }
}

// Leva o número da pergunta: um toque repetido não responde a seguinte.
export async function responder(p: { pergunta: number; valor: string }) {
  const a = andamento()
  if (!a || a.respostas.length !== p.pergunta) return
  const novo = { ...a, respostas: [...a.respostas, p.valor] }
  Storage.set("andamento", novo)
  if (novo.respostas.length === PERGUNTAS.length) await salvar()
}

export async function salvar() {
  const a = andamento()
  if (!a || a.respostas.length !== PERGUNTAS.length) return
  try {
    await chamar("widget_checkin", { p_data: a.data, p_respostas: Object.fromEntries(PERGUNTAS.map(([k], i) => [k, a.respostas[i]])) })
    Storage.remove("andamento")
  } catch {
    Storage.set("andamento", { ...a, falhou: true })
  }
}

export function voltar() {
  const a = andamento()
  if (a?.respostas.length) Storage.set("andamento", { ...a, falhou: false, respostas: a.respostas.slice(0, -1) })
  else cancelar()
}
export const cancelar = () => Storage.remove("andamento")

// ---------- hábitos ----------
const PILARES = ["autocontrole", "atencao", "relacionamento", "espiritual"]

// Cada linha guarda o lugar. O último marcado continua na tela, para poder desfazer; os outros feitos dão lugar ao próximo.
export function linhas(d: Resumo, n: number): Habito[] {
  const l = Storage.get<Lista>("lista")
  const salva = l && l.data === d.hoje ? l : { ids: [], manter: "" }
  const filas = PILARES.map((p) => d.habitos.filter((h) => h.pilar === p && !h.feito && !salva.ids.slice(0, n).includes(h.id)))
  const proximos: Habito[] = []
  while (filas.some((f) => f.length)) for (const f of filas) if (f.length) proximos.push(f.shift()!)
  const saida: Habito[] = []
  for (let i = 0; i < n; i++) {
    const h = d.habitos.find((x) => x.id === salva.ids[i])
    const linha = h && (!h.feito || h.id === salva.manter) ? h : proximos.shift()
    if (linha) saida.push(linha)
  }
  return saida
}

export async function marcar(p: { id: string; feito: boolean; tela: string[] }) {
  try {
    const d = await chamar("widget_habito", { p_habito: p.id, p_feito: p.feito })
    Storage.set("lista", { data: d.hoje, ids: p.tela, manter: p.id })
    Storage.remove("falha")
  } catch {
    Storage.set("falha", Date.now())
  }
}
export const falhou = () => Date.now() - (Storage.get<number>("falha") ?? 0) < 60 * 1000
