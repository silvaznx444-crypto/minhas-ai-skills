import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState } from "react";
import { diaLocal, FUSO_PADRAO } from "./datas.ts";
import { supabase } from "./supabase.ts";
import type * as T from "./tipos.ts";

export type Tabelas = {
  perfis: T.Perfil; configuracoes: T.Configuracoes; checkins: T.Checkin; habitos: T.Habito;
  habito_registros: T.HabitoRegistro; reflexoes: T.Reflexao; instrucoes: T.Instrucao; registros: T.Registro;
  desafios: T.Desafio; desafio_dias: T.DesafioDia; diario: T.Diario; notificacoes: T.Notificacao; inscricoes_push: T.InscricaoPush;
};
export type NomeTabela = keyof Tabelas;

/** O que identifica uma linha (também é a chave de conflito ao gravar) e a ordem de leitura. */
const CHAVE: Record<NomeTabela, string[]> = {
  perfis: ["id"], configuracoes: ["usuario_id"], checkins: ["usuario_id", "data"], habitos: ["id"],
  habito_registros: ["habito_id", "data"], reflexoes: ["usuario_id", "pilar", "data"], instrucoes: ["id"], registros: ["id"],
  desafios: ["id"], desafio_dias: ["desafio_id", "dia"], diario: ["id"], notificacoes: ["usuario_id", "tipo", "data"], inscricoes_push: ["id"],
};
const RECENTES: NomeTabela[] = ["checkins", "reflexoes", "registros", "diario", "notificacoes", "habito_registros"];

/** A API devolve no máximo 1.000 linhas por vez; aqui buscamos todas as páginas. */
export async function buscarTudo<N extends NomeTabela>(tabela: N): Promise<Tabelas[N][]> {
  const tudo: Tabelas[N][] = [];
  for (let de = 0; ; de += 1000) {
    let q = supabase.from(tabela as string).select("*");
    if (RECENTES.includes(tabela)) q = q.order("data", { ascending: false });
    for (const c of CHAVE[tabela]) if (c !== "data") q = q.order(c);
    const { data, error } = await q.range(de, de + 999);
    if (error) throw error;
    tudo.push(...(data as Tabelas[N][]));
    if (data.length < 1000) return tudo;
  }
}

export function useTabela<N extends NomeTabela>(tabela: N) {
  const q = useQuery({ queryKey: [tabela], queryFn: () => buscarTudo(tabela) });
  return { linhas: q.data ?? ([] as Tabelas[N][]), pronto: q.data !== undefined, erro: q.isError && !q.data, recarregar: q.refetch };
}

const mesma = (tabela: NomeTabela, a: object, b: object) =>
  CHAVE[tabela].every((c) => (a as Record<string, unknown>)[c] === (b as Record<string, unknown>)[c]);

/** Grava (cria ou atualiza) e já reflete nas telas abertas. */
export async function gravar<N extends NomeTabela>(qc: QueryClient, tabela: N, linha: Partial<Tabelas[N]>): Promise<void> {
  const pedido = tabela === "perfis"
    ? supabase.from(tabela).update({ nome: (linha as Partial<T.Perfil>).nome, fuso: (linha as Partial<T.Perfil>).fuso }).eq("id", (linha as Partial<T.Perfil>).id!)
    : supabase.from(tabela as string).upsert(linha as object, { onConflict: CHAVE[tabela].join(",") });
  const { data, error } = await pedido.select().single();
  if (error) throw error;
  await qc.cancelQueries({ queryKey: [tabela] });
  qc.setQueryData<object[]>([tabela], (antes) => {
    if (!antes) return antes;
    return antes.some((l) => mesma(tabela, l, data)) ? antes.map((l) => (mesma(tabela, l, data) ? data : l)) : [data, ...antes];
  });
  void qc.invalidateQueries({ queryKey: [tabela] });
}

export async function apagar(qc: QueryClient, tabela: NomeTabela, filtro: Record<string, string>): Promise<void> {
  const { error } = await supabase.from(tabela as string).delete().match(filtro);
  if (error) throw error;
  await qc.cancelQueries({ queryKey: [tabela] });
  qc.setQueryData<Record<string, unknown>[]>([tabela], (antes) =>
    antes?.filter((l) => !Object.entries(filtro).every(([k, v]) => l[k] === v)));
  void qc.invalidateQueries({ queryKey: [tabela] });
}

/** Marca ou desmarca um hábito no dia, com resposta imediata na tela. */
export function useMarcarHabito() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ habito_id, data, marcar }: T.HabitoRegistro & { marcar: boolean }) => {
      const t = supabase.from("habito_registros");
      const { error } = marcar
        ? await t.upsert({ habito_id, data }, { onConflict: "habito_id,data", ignoreDuplicates: true })
        : await t.delete().match({ habito_id, data });
      if (error) throw error;
    },
    onMutate: async ({ habito_id, data, marcar }) => {
      await qc.cancelQueries({ queryKey: ["habito_registros"] });
      qc.setQueryData<T.HabitoRegistro[]>(["habito_registros"], (l = []) => {
        const outros = l.filter((r) => r.habito_id !== habito_id || r.data !== data);
        return marcar ? [{ habito_id, data }, ...outros] : outros;
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["habito_registros"] }),
  });
}

export const Usuario = createContext<{ id: string; email: string }>({ id: "", email: "" });
export const useUsuario = () => useContext(Usuario);

/** Dia de hoje no fuso da pessoa; vira sozinho à meia-noite. */
export function useHoje() {
  const fuso = useTabela("perfis").linhas[0]?.fuso ?? FUSO_PADRAO;
  const [hoje, setHoje] = useState(() => diaLocal(fuso));
  useEffect(() => {
    const ver = () => setHoje(diaLocal(fuso));
    ver();
    const t = setInterval(ver, 30_000);
    document.addEventListener("visibilitychange", ver);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", ver);
    };
  }, [fuso]);
  return { hoje, fuso };
}
