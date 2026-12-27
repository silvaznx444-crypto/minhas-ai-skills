// Contas do histórico. Só contam o que foi registrado: nada é estimado e nada vira nota.
import { inicioDaSemana, intervalo, somar } from "./datas.ts";
import type { Checkin, Habito, HabitoRegistro, Pergunta, Pilar, Reflexao, Registro, Resposta } from "./tipos.ts";

type Datado = { data: string };
export const concluidos = (cs: Checkin[]) => cs.filter((c) => c.concluido_em);

/** Dias seguidos com check-in. Hoje ainda em aberto não interrompe a sequência. */
export function sequencia(cs: Checkin[], hoje: string): number {
  const dias = new Set(concluidos(cs).map((c) => c.data));
  let dia = dias.has(hoje) ? hoje : somar(hoje, -1);
  let n = 0;
  while (dias.has(dia)) {
    n++;
    dia = somar(dia, -1);
  }
  return n;
}

export function semanas(hoje: string, n: number): string[] {
  const atual = inicioDaSemana(hoje);
  return Array.from({ length: n }, (_, i) => somar(atual, -7 * (n - 1 - i)));
}

export const porSemana = <T extends Datado>(itens: T[], inicios: string[]) =>
  inicios.map((de) => itens.filter((i) => i.data >= de && i.data <= somar(de, 6)));

export function contarRespostas(cs: Checkin[], perguntas: Pergunta[]): Record<Resposta, number> {
  const r = { sim: 0, parcial: 0, nao: 0 };
  for (const c of concluidos(cs)) for (const p of perguntas) if (c[p]) r[c[p]]++;
  return r;
}

export function habitosPraticados(habitos: Habito[], rs: HabitoRegistro[], desde: string) {
  const n = new Map<string, number>();
  for (const r of rs) if (r.data >= desde) n.set(r.habito_id, (n.get(r.habito_id) ?? 0) + 1);
  return habitos.filter((h) => n.has(h.id)).map((h) => ({ habito: h, dias: n.get(h.id)! }))
    .sort((a, b) => b.dias - a.dias || a.habito.titulo.localeCompare(b.habito.titulo, "pt-BR"));
}

/** Dias em que houve algum registro ligado a cada pilar: hábito, reflexão ou anotação da área. */
export function diasPorPilar(habitos: Habito[], hr: HabitoRegistro[], refl: Reflexao[], regs: Registro[]) {
  const dias: Record<Pilar, Set<string>> = {
    autocontrole: new Set(), atencao: new Set(), relacionamento: new Set(), espiritual: new Set(),
  };
  const pilarDe = new Map(habitos.map((h) => [h.id, h.pilar]));
  for (const r of hr) {
    const p = pilarDe.get(r.habito_id);
    if (p) dias[p].add(r.data);
  }
  for (const r of refl) if (r.texto.trim()) dias[r.pilar].add(r.data);
  for (const r of regs) dias[r.area].add(r.data);
  return dias;
}

export const diasDoCiclo = (inicio: string) => intervalo(inicio, 7);
