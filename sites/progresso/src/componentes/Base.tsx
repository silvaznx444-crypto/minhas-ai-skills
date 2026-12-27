import { Check, CloudOff, LoaderCircle } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import type { Estado } from "../lib/autosalvar.ts";
import { mensagemDeErro } from "../lib/supabase.ts";

export function Cabecalho({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <header className="cabecalho">
      <div>
        <h1>{titulo}</h1>
        {children && <p>{children}</p>}
      </div>
      {acao}
    </header>
  );
}

type Consulta = { pronto: boolean; erro: boolean; recarregar: () => unknown };
export function Carregar({ de, children }: { de: Consulta[]; children: ReactNode }) {
  if (de.every((c) => c.pronto)) return children;
  if (de.some((c) => c.erro)) {
    return (
      <div className="vazio" role="alert">
        <p>Não foi possível carregar seus registros agora.</p>
        <button type="button" className="secundario" onClick={() => de.forEach((c) => c.erro && c.recarregar())}>Tentar de novo</button>
      </div>
    );
  }
  return <p className="vazio" aria-busy="true">Carregando…</p>;
}

export function EstadoSalvo({ estado }: { estado: Estado }) {
  return (
    <span className="estado" role="status">
      {estado === "salvando" && <><LoaderCircle size={15} className="gira" aria-hidden /> Salvando</>}
      {estado === "salvo" && <><Check size={15} aria-hidden /> Salvo</>}
      {estado === "erro" && <><CloudOff size={15} aria-hidden /> Guardado no aparelho, enviando depois</>}
    </span>
  );
}

export function Texto({ rotulo, valor, aoMudar, linhas = 3, ajuda, grande }: {
  rotulo: string; valor: string; aoMudar: (v: string) => void; linhas?: number; ajuda?: string; grande?: boolean;
}) {
  const id = useId();
  return (
    <div className={grande ? "campo grande" : "campo"}>
      <label htmlFor={id}>{rotulo}</label>
      {ajuda && <p className="ajuda" id={`${id}a`}>{ajuda}</p>}
      <textarea id={id} rows={linhas} value={valor} aria-describedby={ajuda ? `${id}a` : undefined} onChange={(e) => aoMudar(e.target.value)} />
    </div>
  );
}

export function Linha({ rotulo, ...p }: { rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} {...p} />
    </div>
  );
}

/** Escolha única em botões lado a lado (rádio de verdade por baixo). */
export function Escolha<T extends string | number>({ rotulo, opcoes, valor, aoMudar, compacta }: {
  rotulo: string; opcoes: { id: T; texto: string }[]; valor: T | null; aoMudar: (v: T) => void; compacta?: boolean;
}) {
  const nome = useId();
  return (
    <fieldset className={compacta ? "escolha compacta" : "escolha"}>
      <legend>{rotulo}</legend>
      <div>
        {opcoes.map((o) => (
          <label key={o.id}>
            <input type="radio" name={nome} checked={valor === o.id} onChange={() => aoMudar(o.id)} />
            <span>{o.texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Marcar({ marcado, aoMudar, children }: { marcado: boolean; aoMudar: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="marcar">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} />
      <span className="caixa" aria-hidden><Check size={14} strokeWidth={3} /></span>
      <span>{children}</span>
    </label>
  );
}

/** Botão que espera a ação terminar e mostra o erro ao lado, se houver. */
export function Acao({ fazer, children, classe = "primario", confirmar, desativado }: {
  fazer: () => Promise<unknown>; children: ReactNode; classe?: string; confirmar?: string; desativado?: boolean;
}) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const clicar = async () => {
    if (confirmar && !window.confirm(confirmar)) return;
    setOcupado(true);
    setErro("");
    try {
      await fazer();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <>
      <button type="button" className={classe} disabled={ocupado || desativado} onClick={() => void clicar()}>{children}</button>
      {erro && <span className="erro" role="alert">{erro}</span>}
    </>
  );
}
