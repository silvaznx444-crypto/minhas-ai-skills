import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { TIPOS, type TipoRegistro } from "../lib/conteudo.ts";
import { apagar, gravar, useHoje, useTabela, useUsuario } from "../lib/dados.ts";
import { media } from "../lib/datas.ts";
import type { Area, Registro } from "../lib/tipos.ts";
import { Acao, Carregar, EstadoSalvo, Linha, Marcar, Texto } from "./Base.tsx";

function Editor({ registro, tipo, novo, fechar }: { registro: Registro; tipo: TipoRegistro; novo: boolean; fechar: () => void }) {
  const qc = useQueryClient();
  const usuario_id = useUsuario().id;
  const { hoje } = useHoje();
  const { valor, mudar, estado, enviar, descartar } = useAutosalvar(`registro:${registro.id}`, registro, "registros",
    (v) => (novo && !v.titulo.trim() && !v.texto.trim() ? null : { ...v, usuario_id }));
  return (
    <div className="editor">
      <Linha rotulo={tipo.titulo} maxLength={200} autoFocus value={valor.titulo} onChange={(e) => mudar({ titulo: e.target.value })} />
      <Texto rotulo={tipo.texto} valor={valor.texto} aoMudar={(texto) => mudar({ texto })} linhas={4} />
      <div className="lado-a-lado">
        <Linha rotulo="Data do registro" type="date" max={hoje} value={valor.data} onChange={(e) => e.target.value && mudar({ data: e.target.value })} />
        {tipo.prazo && <Linha rotulo="Para quando (opcional)" type="date" value={valor.prazo ?? ""} onChange={(e) => mudar({ prazo: e.target.value || null })} />}
      </div>
      <footer>
        <Acao fazer={async () => { await enviar(); fechar(); }}>Pronto</Acao>
        <EstadoSalvo estado={estado} />
        <Acao classe="texto fim" confirmar="Excluir este registro? Não dá para desfazer." fazer={async () => {
          await descartar();
          await apagar(qc, "registros", { id: registro.id });
          fechar();
        }}><Trash2 size={16} aria-hidden /> Excluir</Acao>
      </footer>
    </div>
  );
}

export function Registros({ area }: { area: Area }) {
  const qc = useQueryClient();
  const usuario_id = useUsuario().id;
  const { hoje } = useHoje();
  const registros = useTabela("registros");
  const [aba, setAba] = useState(TIPOS[area][0].id);
  const [novo, setNovo] = useState<Registro | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const tipo = TIPOS[area].find((t) => t.id === aba)!;
  const lista = registros.linhas.filter((r) => r.area === area && r.tipo === aba && r.id !== novo?.id)
    .sort((a, b) => Number(!!a.concluido_em) - Number(!!b.concluido_em) || b.data.localeCompare(a.data));
  const trocar = (id: string) => {
    setAba(id);
    setNovo(null);
    setEditando(null);
  };
  return (
    <section className="registros">
      <div className="pilulas" role="group" aria-label="Tipo de registro">
        {TIPOS[area].map((t) => <button key={t.id} type="button" aria-pressed={t.id === aba} onClick={() => trocar(t.id)}>{t.nome}</button>)}
      </div>
      <p className="ajuda">{tipo.ajuda}</p>
      {novo ? (
        <Editor key={novo.id} registro={novo} tipo={tipo} novo fechar={() => setNovo(null)} />
      ) : (
        <button type="button" className="secundario" onClick={() => setNovo({
          id: crypto.randomUUID(), area, tipo: aba, titulo: "", texto: "", data: hoje, prazo: null, concluido_em: null,
        })}><Plus size={16} aria-hidden /> {tipo.novo}</button>
      )}
      <Carregar de={[registros]}>
        {!lista.length && !novo && <p className="vazio">Nenhum registro aqui ainda.</p>}
        <ul className="itens">
          {lista.map((r) => (
            <li key={r.id} className={r.concluido_em ? "concluido" : ""}>
              {editando === r.id ? <Editor registro={r} tipo={tipo} novo={false} fechar={() => setEditando(null)} /> : (
                <>
                  <button type="button" className="abrir" onClick={() => setEditando(r.id)}>
                    <strong>{r.titulo || r.texto.slice(0, 80)}</strong>
                    {r.titulo && r.texto && <p>{r.texto}</p>}
                    <small>{media(r.data)}{r.prazo && `, para ${media(r.prazo)}`}</small>
                  </button>
                  {tipo.concluir && (
                    <Marcar marcado={!!r.concluido_em} aoMudar={(v) => void gravar(qc, "registros", { ...r, usuario_id, concluido_em: v ? new Date().toISOString() : null } as Registro).catch(() => alert("Não foi possível salvar. Confira a conexão."))}>{tipo.concluir}</Marcar>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </Carregar>
    </section>
  );
}
