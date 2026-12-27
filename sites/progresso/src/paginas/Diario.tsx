import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Acao, Cabecalho, Carregar, Escolha, EstadoSalvo, Linha, Texto } from "../componentes/Base.tsx";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { CATEGORIAS, HUMORES, NIVEIS } from "../lib/conteudo.ts";
import { apagar, useHoje, useTabela, useUsuario } from "../lib/dados.ts";
import { maiuscula, porExtenso } from "../lib/datas.ts";
import type { Diario } from "../lib/tipos.ts";

const CAMPOS = [
  ["acontecimentos", "Principais acontecimentos"], ["erros", "Erros cometidos"], ["aprendizados", "Aprendizados"],
  ["positivas", "Atitudes positivas"], ["proximos", "Próximos passos"],
] as const;
const simples = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const escala = (nomes: string[]) => nomes.map((texto, i) => ({ id: i + 1, texto }));

export function DiarioLista() {
  const diario = useTabela("diario");
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const termo = simples(busca.trim());
  const lista = diario.linhas
    .filter((d) => (!categoria || d.categoria === categoria) && (!de || d.data >= de) && (!ate || d.data <= ate)
      && (!termo || simples(CAMPOS.map(([c]) => d[c]).join("\n")).includes(termo)))
    .sort((a, b) => b.data.localeCompare(a.data));
  const filtrando = busca || categoria || de || ate;
  return (
    <>
      <Cabecalho titulo="Diário de evolução" acao={<Link className="primario" to="/diario/novo"><Plus size={16} aria-hidden /> Escrever</Link>}>Privado. Só você lê.</Cabecalho>
      <Carregar de={[diario]}>
        {diario.linhas.length > 0 && (
          <div className="filtros">
            <label className="busca"><Search size={16} aria-hidden /><input type="search" aria-label="Buscar no diário" placeholder="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
            <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Todas as categorias</option>
              {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label>De <input type="date" value={de} onChange={(e) => setDe(e.target.value)} /></label>
            <label>Até <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
          </div>
        )}
        {!lista.length && <p className="vazio">{filtrando ? "Nenhum registro com esses filtros." : "Seu diário está em branco. Comece pelo que aconteceu hoje."}</p>}
        <ul className="itens">
          {lista.map((d) => {
            const [campo, nome] = CAMPOS.find(([c]) => d[c].trim()) ?? [];
            return (
              <li key={d.id}>
                <Link className="abrir" to={`/diario/${d.id}`}>
                  <strong>{maiuscula(porExtenso(d.data))}</strong>
                  {campo && <p>{nome === "Principais acontecimentos" ? "" : `${nome}: `}{d[campo]}</p>}
                  <small>{[CATEGORIAS[d.categoria], d.humor && `Humor: ${HUMORES[d.humor - 1].toLowerCase()}`].filter(Boolean).join(", ")}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      </Carregar>
    </>
  );
}

function Editor({ inicial, novo }: { inicial: Diario; novo: boolean }) {
  const qc = useQueryClient();
  const ir = useNavigate();
  const usuario_id = useUsuario().id;
  const { hoje } = useHoje();
  const [eraNovo] = useState(novo);
  const { valor: v, mudar, estado, enviar, descartar } = useAutosalvar(`diario:${inicial.id}`, inicial, "diario",
    (x) => (eraNovo && !x.humor && !x.energia && !x.concentracao && !CAMPOS.some(([c]) => x[c].trim()) ? null : { ...x, usuario_id }));
  return (
    <div className="editor-diario">
      <div className="lado-a-lado">
        <Linha rotulo="Data" type="date" max={hoje} value={v.data} onChange={(e) => e.target.value && mudar({ data: e.target.value })} />
        <label className="campo">Categoria
          <select value={v.categoria} onChange={(e) => mudar({ categoria: e.target.value })}>
            {Object.entries(CATEGORIAS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </label>
      </div>
      <Escolha compacta rotulo="Humor" opcoes={escala(HUMORES)} valor={v.humor} aoMudar={(humor) => mudar({ humor })} />
      <Escolha compacta rotulo="Nível de energia" opcoes={escala(NIVEIS)} valor={v.energia} aoMudar={(energia) => mudar({ energia })} />
      <Escolha compacta rotulo="Nível de concentração" opcoes={escala(NIVEIS)} valor={v.concentracao} aoMudar={(concentracao) => mudar({ concentracao })} />
      {CAMPOS.map(([c, nome]) => <Texto key={c} rotulo={nome} valor={v[c]} aoMudar={(t) => mudar({ [c]: t })} />)}
      <footer className="concluir">
        <Acao fazer={async () => { await enviar(); ir("/diario"); }}>Pronto</Acao>
        <EstadoSalvo estado={estado} />
        <Acao classe="texto fim" confirmar="Excluir este registro do diário? Não dá para desfazer." fazer={async () => {
          await descartar();
          await apagar(qc, "diario", { id: v.id });
          ir("/diario");
        }}><Trash2 size={16} aria-hidden /> Excluir</Acao>
      </footer>
    </div>
  );
}

export function DiarioEditar() {
  const id = useParams().id!;
  const { hoje } = useHoje();
  const diario = useTabela("diario");
  const [novoId] = useState(() => crypto.randomUUID());
  if (id === "novo") return <Navigate to={`/diario/${novoId}`} replace />;
  if (!/^[0-9a-f-]{36}$/.test(id)) return <Navigate to="/diario" replace />;
  const existente = diario.linhas.find((d) => d.id === id);
  return (
    <>
      <Link className="voltar" to="/diario"><ArrowLeft size={16} aria-hidden /> Diário</Link>
      <Cabecalho titulo={maiuscula(porExtenso(existente?.data ?? hoje))} />
      <Carregar de={[diario]}>
        <Editor key={id} novo={!existente} inicial={existente ?? {
          id, data: hoje, categoria: "geral", humor: null, energia: null, concentracao: null,
          acontecimentos: "", erros: "", aprendizados: "", positivas: "", proximos: "",
        }} />
      </Carregar>
    </>
  );
}
