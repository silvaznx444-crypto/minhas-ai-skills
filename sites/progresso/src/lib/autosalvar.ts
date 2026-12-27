import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { gravar, type NomeTabela, type Tabelas, useUsuario } from "./dados.ts";

export type Estado = "parado" | "salvando" | "salvo" | "erro";
const PREFIXO = "progresso-rascunho:";
type Guardado = { valor: object; tabela: NomeTabela; linha: object };
/** Rascunhos com a tela aberta: quem cuida deles é a própria tela. */
const abertos = new Set<string>();

function lerGuardado(k: string): Guardado | null {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null");
  } catch {
    return null;
  }
}

/** Reenvia o que ficou no aparelho em telas que já foram fechadas (por exemplo, escrito sem internet). */
export async function reenviarRascunhos(qc: QueryClient, usuario: string) {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(`${PREFIXO}${usuario}:`) || abertos.has(k)) continue;
    const texto = localStorage.getItem(k);
    const g = lerGuardado(k);
    if (!g) continue;
    try {
      await gravar(qc, g.tabela, g.linha);
      if (localStorage.getItem(k) === texto) localStorage.removeItem(k);
    } catch { /* tenta de novo na próxima vez */ }
  }
}

export function limparRascunhos() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXO)) localStorage.removeItem(k);
}

/**
 * Salva sozinho enquanto a pessoa escreve. O que ainda não chegou ao servidor fica guardado no aparelho e
 * é reenviado quando a conexão volta ou quando a tela é aberta de novo, então nada se perde.
 * O componente que usa este gancho deve ter `key` igual à `chave`.
 */
export function useAutosalvar<V extends object, N extends NomeTabela>(
  chave: string, inicial: V, tabela: N,
  /** Converte o formulário na linha do banco; null enquanto não há o que salvar. */
  paraLinha: (v: V) => Partial<Tabelas[N]> | null,
) {
  const qc = useQueryClient();
  const local = `${PREFIXO}${useUsuario().id}:${chave}`;
  const [rascunho] = useState(() => lerGuardado(local)?.valor as V | undefined);
  const [valor, setValor] = useState<V>(() => ({ ...inicial, ...rascunho }));
  const [estado, setEstado] = useState<Estado>("parado");
  const atual = useRef(valor);
  const versao = useRef(rascunho ? 1 : 0);
  const salva = useRef(0);
  const fila = useRef<Promise<void> | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const vivo = useRef(true);
  const fn = useRef(paraLinha);
  fn.current = paraLinha;

  const enviar = useCallback((): Promise<void> => {
    clearTimeout(relogio.current);
    if (fila.current) return fila.current;
    fila.current = (async () => {
      while (versao.current !== salva.current) {
        const v = versao.current;
        const linha = fn.current(atual.current);
        if (!linha) {
          salva.current = v;
          return;
        }
        setEstado("salvando");
        try {
          await gravar(qc, tabela, linha);
        } catch (e) {
          setEstado("erro");
          if (vivo.current) relogio.current = setTimeout(() => void enviar().catch(() => {}), 8000);
          throw e;
        }
        salva.current = v;
        if (versao.current === v) localStorage.removeItem(local);
      }
      setEstado((e) => (e === "parado" ? e : "salvo"));
    })().finally(() => {
      fila.current = null;
    });
    return fila.current;
  }, [local, qc, tabela]);

  const mudar = useCallback((parte: Partial<V>) => {
    atual.current = { ...atual.current, ...parte };
    versao.current++;
    setValor(atual.current);
    try {
      const linha = fn.current(atual.current);
      if (linha) localStorage.setItem(local, JSON.stringify({ valor: atual.current, tabela, linha } satisfies Guardado));
    } catch { /* sem espaço no aparelho: segue só com o servidor */ }
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => void enviar().catch(() => {}), 700);
  }, [enviar, local, tabela]);

  /** Esquece o que não foi enviado (usado ao excluir o registro). */
  const descartar = useCallback(async () => {
    clearTimeout(relogio.current);
    salva.current = versao.current;
    localStorage.removeItem(local);
    await fila.current?.catch(() => {});
  }, [local]);

  useEffect(() => {
    vivo.current = true;
    abertos.add(local);
    const tentar = () => void enviar().catch(() => {});
    const saiu = () => document.visibilityState === "hidden" && tentar();
    if (versao.current !== salva.current) tentar();
    window.addEventListener("online", tentar);
    document.addEventListener("visibilitychange", saiu);
    return () => {
      vivo.current = false;
      abertos.delete(local);
      window.removeEventListener("online", tentar);
      document.removeEventListener("visibilitychange", saiu);
      tentar();
    };
  }, [enviar, local]);

  return { valor, mudar, estado, enviar, descartar };
}
