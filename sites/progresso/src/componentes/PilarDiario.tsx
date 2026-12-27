import { useQueryClient } from "@tanstack/react-query";
import { Archive, Plus } from "lucide-react";
import { useState } from "react";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { PILARES } from "../lib/conteudo.ts";
import { gravar, useHoje, useMarcarHabito, useTabela, useUsuario } from "../lib/dados.ts";
import { media } from "../lib/datas.ts";
import type { Pilar } from "../lib/tipos.ts";
import { Acao, Carregar, EstadoSalvo, Marcar, Texto } from "./Base.tsx";

export function Habitos({ pilar }: { pilar: Pilar }) {
  const { hoje } = useHoje();
  const qc = useQueryClient();
  const habitos = useTabela("habitos");
  const registros = useTabela("habito_registros");
  const marcar = useMarcarHabito();
  const [editando, setEditando] = useState(false);
  const [novo, setNovo] = useState("");
  const lista = habitos.linhas.filter((h) => h.pilar === pilar && h.ativo).sort((a, b) => a.ordem - b.ordem);
  const feitos = new Set(registros.linhas.filter((r) => r.data === hoje).map((r) => r.habito_id));
  const adicionar = async () => {
    const titulo = novo.trim();
    if (!titulo) return;
    await gravar(qc, "habitos", { id: crypto.randomUUID(), pilar, titulo, ordem: Math.max(0, ...lista.map((h) => h.ordem)) + 1, ativo: true });
    setNovo("");
  };
  return (
    <section>
      <header className="titulo-secao">
        <h2>Hábitos de hoje</h2>
        <button type="button" className="texto" onClick={() => setEditando(!editando)}>{editando ? "Concluir edição" : "Editar"}</button>
      </header>
      {marcar.isError && <p className="erro" role="alert">Não foi possível salvar. Confira a conexão e marque de novo.</p>}
      <Carregar de={[habitos, registros]}>
        <ul className="habitos">
          {lista.map((h) => (
            <li key={h.id}>
              {editando ? (
                <>
                  <span>{h.titulo}</span>
                  <Acao classe="texto" fazer={() => gravar(qc, "habitos", { ...h, ativo: false })}><Archive size={16} aria-hidden /> Arquivar</Acao>
                </>
              ) : (
                <Marcar marcado={feitos.has(h.id)} aoMudar={(v) => marcar.mutate({ habito_id: h.id, data: hoje, marcar: v })}>{h.titulo}</Marcar>
              )}
            </li>
          ))}
        </ul>
        {editando && (
          <div className="em-linha">
            <input aria-label="Novo hábito" placeholder="Novo hábito" maxLength={140} value={novo} onChange={(e) => setNovo(e.target.value)} />
            <Acao classe="secundario" fazer={adicionar} desativado={!novo.trim()}><Plus size={16} aria-hidden /> Adicionar</Acao>
          </div>
        )}
      </Carregar>
    </section>
  );
}

function Pergunta({ pilar, data, inicial }: { pilar: Pilar; data: string; inicial: string }) {
  const { id } = useUsuario();
  const { valor, mudar, estado } = useAutosalvar(`reflexao:${pilar}:${data}`, { texto: inicial }, "reflexoes",
    (v) => ({ usuario_id: id, pilar, data, texto: v.texto }));
  return (
    <>
      <Texto grande rotulo={PILARES[pilar].pergunta} valor={valor.texto} aoMudar={(texto) => mudar({ texto })} linhas={4} />
      <EstadoSalvo estado={estado} />
    </>
  );
}

export function PerguntaDoDia({ pilar }: { pilar: Pilar }) {
  const { hoje } = useHoje();
  const reflexoes = useTabela("reflexoes");
  const doPilar = reflexoes.linhas.filter((r) => r.pilar === pilar);
  const anteriores = doPilar.filter((r) => r.data < hoje && r.texto.trim());
  return (
    <section>
      <Carregar de={[reflexoes]}>
        <Pergunta key={`${pilar}${hoje}`} pilar={pilar} data={hoje} inicial={doPilar.find((r) => r.data === hoje)?.texto ?? ""} />
        {anteriores.length > 0 && (
          <details>
            <summary>Respostas anteriores ({anteriores.length})</summary>
            <ol className="linha-do-tempo">
              {anteriores.map((r) => <li key={r.data}><time dateTime={r.data}>{media(r.data)}</time><p>{r.texto}</p></li>)}
            </ol>
          </details>
        )}
      </Carregar>
    </section>
  );
}
