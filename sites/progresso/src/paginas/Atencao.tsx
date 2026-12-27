import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Acao, Cabecalho, Carregar, EstadoSalvo, Linha, Texto } from "../componentes/Base.tsx";
import { Habitos, PerguntaDoDia } from "../componentes/PilarDiario.tsx";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { INSTRUCOES_TREINO } from "../lib/conteudo.ts";
import { apagar, gravar, useTabela, useUsuario } from "../lib/dados.ts";
import { media } from "../lib/datas.ts";
import type { Instrucao } from "../lib/tipos.ts";

const ETAPAS = ["Registrar", "Identificar", "Confirmar", "Executar", "Concluir"];

function Fluxo({ inicial }: { inicial: Instrucao }) {
  const qc = useQueryClient();
  const usuario_id = useUsuario().id;
  const { valor: v, mudar, estado, enviar, descartar } = useAutosalvar(`instrucao:${inicial.id}`, inicial, "instrucoes",
    (x) => (x.informacao.trim() ? { ...x, usuario_id } : null));
  const avancar = async (etapa: number) => {
    mudar({ etapa, concluido_em: etapa === 5 ? new Date().toISOString() : null });
    await enviar();
  };
  return (
    <li className="fluxo">
      <ol className="etapas" aria-label={`Etapa ${v.etapa} de 5: ${ETAPAS[v.etapa - 1]}`}>
        {ETAPAS.map((e, i) => <li key={e} className={i + 1 < v.etapa ? "passou" : i + 1 === v.etapa ? "atual" : ""}>{e}</li>)}
      </ol>
      <Texto rotulo="O que me disseram" valor={v.informacao} aoMudar={(informacao) => mudar({ informacao })} linhas={2} />
      <Texto rotulo="O que preciso fazer" valor={v.o_que_fazer} aoMudar={(o_que_fazer) => mudar({ o_que_fazer })} linhas={2} />
      {v.etapa >= 3 && (
        <Texto rotulo="Como confirmei que entendi" ajuda="Repita com suas palavras para quem pediu: “Então você precisa que eu…, certo?”"
          valor={v.confirmacao} aoMudar={(confirmacao) => mudar({ confirmacao })} linhas={2} />
      )}
      <Linha rotulo="Prazo (opcional)" type="date" value={v.prazo ?? ""} onChange={(e) => mudar({ prazo: e.target.value || null })} />
      <footer>
        {v.etapa === 2 && <Acao desativado={!v.o_que_fazer.trim()} fazer={() => avancar(3)}>Já sei o que fazer</Acao>}
        {v.etapa === 3 && <Acao fazer={() => avancar(4)}>Confirmei que entendi</Acao>}
        {v.etapa === 4 && <Acao fazer={() => avancar(5)}>Executei e concluí</Acao>}
        {v.etapa > 2 && <Acao classe="texto" fazer={() => avancar(v.etapa - 1)}>Voltar etapa</Acao>}
        <EstadoSalvo estado={estado} />
        <Acao classe="texto fim" confirmar="Excluir esta instrução? Não dá para desfazer." fazer={async () => {
          await descartar();
          await apagar(qc, "instrucoes", { id: v.id });
        }}><Trash2 size={16} aria-hidden /> Excluir</Acao>
      </footer>
    </li>
  );
}

function OuvirEntenderExecutar() {
  const qc = useQueryClient();
  const instrucoes = useTabela("instrucoes");
  const [informacao, setInformacao] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const abertas = instrucoes.linhas.filter((i) => !i.concluido_em).sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9") || b.criado_em.localeCompare(a.criado_em));
  const prontas = instrucoes.linhas.filter((i) => i.concluido_em).sort((a, b) => b.concluido_em!.localeCompare(a.concluido_em!));
  const item = (i: Instrucao) => aberta === i.id ? <Fluxo key={i.id} inicial={i} /> : (
    <li key={i.id} className={i.concluido_em ? "concluido" : ""}>
      <button type="button" className="abrir" onClick={() => setAberta(i.id)}>
        <strong>{i.o_que_fazer || i.informacao}</strong>
        <small>{i.concluido_em ? "Concluída" : `Próximo passo: ${ETAPAS[i.etapa - 1].toLowerCase()}`}{i.prazo && `, prazo ${media(i.prazo)}`}</small>
      </button>
    </li>
  );
  return (
    <section>
      <h2>OUVIR, ENTENDER E EXECUTAR</h2>
      <Texto rotulo="Que informação ou instrução você recebeu?" ajuda="Anote assim que ouvir, do jeito que foi dito." valor={informacao} aoMudar={setInformacao} linhas={2} />
      <Acao desativado={!informacao.trim()} fazer={async () => {
        const id = crypto.randomUUID();
        await gravar(qc, "instrucoes", { id, informacao: informacao.trim(), etapa: 2 });
        setInformacao("");
        setAberta(id);
      }}>Registrar</Acao>
      <Carregar de={[instrucoes]}>
        <ul className="itens">{abertas.map(item)}</ul>
        {prontas.length > 0 && <details><summary>Concluídas ({prontas.length})</summary><ul className="itens">{prontas.map(item)}</ul></details>}
      </Carregar>
    </section>
  );
}

const sortear = (n: number) => [...INSTRUCOES_TREINO].map((t) => [Math.random(), t] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);

function Memoria() {
  const [n, setN] = useState(4);
  const [ordem, setOrdem] = useState<string[]>([]);
  const [opcoes, setOpcoes] = useState<string[]>([]);
  const [resposta, setResposta] = useState<string[]>([]);
  const [resta, setResta] = useState(0);
  const memorizando = resta > 0;
  useEffect(() => {
    if (!memorizando) return;
    const t = setInterval(() => setResta((r) => r - 1), 1000);
    return () => clearInterval(t);
  }, [memorizando]);
  const comecar = () => {
    const s = sortear(n);
    setOrdem(s);
    setOpcoes([...s].sort((a, b) => a.localeCompare(b, "pt-BR")));
    setResposta([]);
    setResta(n * 4);
  };
  const terminou = ordem.length > 0 && resposta.length === ordem.length;
  return (
    <article className="exercicio">
      <h3>Sequência de instruções</h3>
      <p className="ajuda">Leia a lista, repita mentalmente e depois toque nos itens na mesma ordem.</p>
      {ordem.length > 0 && memorizando && (
        <>
          <ol>{ordem.map((o) => <li key={o}>{o}</li>)}</ol>
          <p className="ajuda">A lista some em {resta} s. <button type="button" className="texto" onClick={() => setResta(0)}>Já memorizei</button></p>
        </>
      )}
      {ordem.length > 0 && !memorizando && !terminou && (
        <div className="opcoes">
          {opcoes.map((o) => {
            const i = resposta.indexOf(o);
            return <button key={o} type="button" className="secundario" aria-pressed={i >= 0} onClick={() => setResposta(i >= 0 ? resposta.filter((x) => x !== o) : [...resposta, o])}>{i >= 0 ? `${i + 1}. ` : ""}{o}</button>;
          })}
        </div>
      )}
      {terminou && (
        <div role="status">
          <p>{ordem.filter((o, i) => resposta[i] === o).length} de {ordem.length} na posição certa. A ordem era:</p>
          <ol>{ordem.map((o, i) => <li key={o}>{o}{resposta[i] !== o && <small> (você marcou: {resposta[i]})</small>}</li>)}</ol>
        </div>
      )}
      {(!ordem.length || terminou) && (
        <>
          <Escolha4a6 valor={n} aoMudar={setN} />
          <button type="button" className="secundario" onClick={comecar}>{terminou ? "Fazer outra" : "Começar"}</button>
        </>
      )}
    </article>
  );
}
function Escolha4a6({ valor, aoMudar }: { valor: number; aoMudar: (n: number) => void }) {
  return (
    <div className="pilulas" role="group" aria-label="Quantidade de instruções">
      {[4, 5, 6].map((x) => <button key={x} type="button" aria-pressed={x === valor} onClick={() => aoMudar(x)}>{x} itens</button>)}
    </div>
  );
}

function UmaCoisaPorVez() {
  const [texto, setTexto] = useState("");
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const linhas = [...new Set(texto.split("\n").map((l) => l.trim()).filter(Boolean))];
  return (
    <article className="exercicio">
      <h3>Uma coisa por vez</h3>
      <p className="ajuda">Tire tudo da cabeça e escolha uma única tarefa para terminar antes de olhar as outras.</p>
      {escolhida ? (
        <>
          <p className="foco">{escolhida}</p>
          <div className="em-linha">
            <button type="button" className="secundario" onClick={() => { setTexto(linhas.filter((l) => l !== escolhida).join("\n")); setEscolhida(null); }}>Terminei esta</button>
            <button type="button" className="texto" onClick={() => setEscolhida(null)}>Ver a lista</button>
          </div>
        </>
      ) : (
        <>
          <Texto rotulo="Uma tarefa por linha" valor={texto} aoMudar={setTexto} linhas={4} />
          {linhas.length > 0 && <p className="ajuda">Qual vem primeiro?</p>}
          <div className="opcoes">{linhas.map((l) => <button key={l} type="button" className="secundario" onClick={() => setEscolhida(l)}>{l}</button>)}</div>
        </>
      )}
    </article>
  );
}

export function Atencao() {
  return (
    <>
      <Cabecalho titulo="Atenção e presença">Ouvir até o fim, confirmar o que entendeu e terminar o que começou.</Cabecalho>
      <OuvirEntenderExecutar />
      <div className="duas">
        <Habitos pilar="atencao" />
        <PerguntaDoDia pilar="atencao" />
      </div>
      <section>
        <h2>Exercícios de memória e organização</h2>
        <p className="ajuda">São práticas simples do dia a dia. Não são tratamento nem avaliação, e nada daqui é salvo.</p>
        <div className="duas"><Memoria /><UmaCoisaPorVez /></div>
      </section>
    </>
  );
}
