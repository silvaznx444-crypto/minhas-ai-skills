import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Acao, Cabecalho, Carregar, EstadoSalvo, Marcar, Texto } from "../componentes/Base.tsx";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { DESAFIO, PERGUNTAS, RESPOSTAS } from "../lib/conteudo.ts";
import { gravar, useHoje, useTabela, useUsuario } from "../lib/dados.ts";
import { curta, diferenca, media, somar } from "../lib/datas.ts";
import { diasDoCiclo } from "../lib/indicadores.ts";
import type { Desafio, DesafioDia } from "../lib/tipos.ts";

function Dia({ ciclo, dia, inicial }: { ciclo: Desafio; dia: number; inicial?: DesafioDia }) {
  const usuario_id = useUsuario().id;
  const c = DESAFIO[dia - 1];
  const { valor: v, mudar, estado, enviar } = useAutosalvar<DesafioDia, "desafio_dias">(`desafio:${ciclo.id}:${dia}`,
    inicial ?? { desafio_id: ciclo.id, dia, atividades: [], reflexao: "", concluido_em: null }, "desafio_dias", (x) => ({ ...x, usuario_id }));
  return (
    <article className="dia-desafio">
      <p className="ajuda">Dia {dia}, {curta(somar(ciclo.inicio, dia - 1))}{v.concluido_em ? ", concluído" : ""}</p>
      <h2>{c.titulo}</h2>
      <p>{c.objetivo}</p>
      <h3>Atividades</h3>
      <ul className="habitos">
        {c.atividades.map((a, i) => (
          <li key={a}><Marcar marcado={v.atividades.includes(i)} aoMudar={(m) => mudar({ atividades: m ? [...v.atividades, i].sort() : v.atividades.filter((x) => x !== i) })}>{a}</Marcar></li>
        ))}
      </ul>
      <Texto grande rotulo={c.reflexao} valor={v.reflexao} aoMudar={(reflexao) => mudar({ reflexao })} linhas={4} />
      <footer>
        {v.concluido_em
          ? <Acao classe="texto" fazer={() => { mudar({ concluido_em: null }); return enviar(); }}>Reabrir este dia</Acao>
          : <Acao fazer={() => { mudar({ concluido_em: new Date().toISOString() }); return enviar(); }}>Concluir dia {dia}</Acao>}
        <EstadoSalvo estado={estado} />
      </footer>
    </article>
  );
}

/** Coloca lado a lado o que a pessoa escreveu. Não interpreta nem conclui nada por ela. */
function Analise({ ciclo }: { ciclo: Desafio }) {
  const dias = useTabela("desafio_dias");
  const checkins = useTabela("checkins");
  const doCiclo = new Map(dias.linhas.filter((d) => d.desafio_id === ciclo.id).map((d) => [d.dia, d]));
  const datas = diasDoCiclo(ciclo.inicio);
  const porData = new Map(checkins.linhas.filter((c) => c.concluido_em).map((c) => [c.data, c]));
  const comReflexao = [1, 2, 3, 4, 5, 6, 7].filter((d) => doCiclo.get(d)?.reflexao.trim());
  const primeira = comReflexao[0];
  const ultima = comReflexao.at(-1);
  const sigla = { sim: "S", parcial: "P", nao: "N" };
  return (
    <Carregar de={[dias, checkins]}>
      <article className="analise">
        <h2>Ciclo de {media(ciclo.inicio)} a {media(datas[6])}</h2>
        <p className="ajuda">Só o que você registrou, lado a lado. A leitura do que mudou é sua.</p>
        <p>
          {comReflexao.length} de 7 reflexões escritas, {[...doCiclo.values()].reduce((n, d) => n + d.atividades.length, 0)} de {DESAFIO.reduce((n, d) => n + d.atividades.length, 0)} atividades
          marcadas e {datas.filter((d) => porData.has(d)).length} de 7 check-ins no período.
        </p>
        {primeira !== undefined && ultima !== undefined && primeira !== ultima ? (
          <div className="comparar">
            {[primeira, ultima].map((d, i) => (
              <div key={d}>
                <h3>{i ? "Última" : "Primeira"} reflexão, dia {d}</h3>
                <p className="ajuda">{DESAFIO[d - 1].reflexao}</p>
                <blockquote>{doCiclo.get(d)!.reflexao}</blockquote>
              </div>
            ))}
          </div>
        ) : <p className="vazio">Para comparar, é preciso ter reflexões escritas em pelo menos dois dias.</p>}
        {comReflexao.length > 2 && (
          <details>
            <summary>Todas as reflexões do ciclo</summary>
            <ol className="linha-do-tempo">
              {comReflexao.map((d) => <li key={d}><time>Dia {d}</time><p className="ajuda">{DESAFIO[d - 1].reflexao}</p><p>{doCiclo.get(d)!.reflexao}</p></li>)}
            </ol>
          </details>
        )}
        <h3>Respostas dos check-ins</h3>
        <div className="rolavel" tabIndex={0} role="group" aria-label="Respostas dos check-ins por dia">
          <table className="matriz">
            <thead><tr><th scope="col">Pergunta</th>{datas.map((d) => <th key={d} scope="col">{curta(d)}</th>)}</tr></thead>
            <tbody>
              {PERGUNTAS.map((p) => (
                <tr key={p.id}>
                  <th scope="row">{p.curto}</th>
                  {datas.map((d) => {
                    const r = porData.get(d)?.[p.id];
                    const nome = r ? RESPOSTAS.find((x) => x.id === r)!.texto : "Sem check-in";
                    return <td key={d}><abbr className={r ?? "nada"} title={nome}>{r ? sigla[r] : "–"}</abbr></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ajuda">S: sim. P: parcialmente. N: não. Traço: sem check-in no dia.</p>
      </article>
    </Carregar>
  );
}

export function DesafioPagina() {
  const qc = useQueryClient();
  const { hoje } = useHoje();
  const desafios = useTabela("desafios");
  const dias = useTabela("desafio_dias");
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const [vendo, setVendo] = useState<string | null>(null);
  const aberto = desafios.linhas.find((d) => !d.encerrado_em);
  const encerrados = desafios.linhas.filter((d) => d.encerrado_em).sort((a, b) => b.encerrado_em!.localeCompare(a.encerrado_em!));
  const calendario = aberto ? Math.max(1, diferenca(aberto.inicio, hoje) + 1) : 0;
  const atual = Math.min(7, calendario);
  const dia = escolhido ?? atual;
  const doCiclo = dias.linhas.filter((d) => d.desafio_id === aberto?.id);
  const feito = (n: number) => doCiclo.some((d) => d.dia === n && d.concluido_em);
  const podeEncerrar = calendario > 7 || feito(7);
  const visto = encerrados.find((d) => d.id === vendo) ?? encerrados[0];
  const iniciar = async () => {
    await gravar(qc, "desafios", { id: crypto.randomUUID(), inicio: hoje });
    setEscolhido(null);
  };

  return (
    <>
      <Cabecalho titulo="PRIMEIROS 7 DIAS">Um tema por dia, para começar sem tentar mudar tudo ao mesmo tempo.</Cabecalho>
      <Carregar de={[desafios, dias]}>
        {aberto ? (
          <>
            <ol className="trilha">
              {DESAFIO.map((d, i) => {
                const n = i + 1;
                return (
                  <li key={n}>
                    <button type="button" disabled={n > atual} className={feito(n) ? "feito" : ""} aria-pressed={n === dia}
                      aria-label={`Dia ${n}, ${d.titulo}${feito(n) ? ", concluído" : n > atual ? ", ainda não liberado" : ""}`} onClick={() => setEscolhido(n)}>{n}</button>
                  </li>
                );
              })}
            </ol>
            <Dia key={`${aberto.id}${dia}`} ciclo={aberto} dia={dia} inicial={doCiclo.find((d) => d.dia === dia)} />
            {podeEncerrar && (
              <section className="aviso">
                <p><strong>Este ciclo já pode ser encerrado.</strong> Depois disso, você vê suas reflexões lado a lado e pode começar outro.</p>
                <Acao classe="secundario" fazer={async () => {
                  await gravar(qc, "desafios", { ...aberto, encerrado_em: new Date().toISOString() });
                  setVendo(aberto.id);
                }}>Encerrar e ver análise</Acao>
              </section>
            )}
          </>
        ) : (
          <section className="aviso">
            <p>{encerrados.length ? "Quando quiser, comece um novo ciclo. Os anteriores continuam guardados." : "O primeiro dia é só de observação. Cada dia abre na sua data, e você pode voltar aos anteriores."}</p>
            <Acao fazer={iniciar}>{encerrados.length ? "Iniciar novo ciclo" : "Iniciar os 7 dias"}</Acao>
          </section>
        )}
        {!aberto && !encerrados.length && (
          <ol className="linha-do-tempo">
            {DESAFIO.map((d, i) => <li key={d.titulo}><time>Dia {i + 1}</time><p><strong>{d.titulo}</strong></p><p>{d.objetivo}</p></li>)}
          </ol>
        )}
        {encerrados.length > 0 && (
          <section>
            {encerrados.length > 1 && (
              <div className="pilulas" role="group" aria-label="Ciclos encerrados">
                {encerrados.map((d) => <button key={d.id} type="button" aria-pressed={d.id === visto.id} onClick={() => setVendo(d.id)}>{media(d.inicio)}</button>)}
              </div>
            )}
            <Analise ciclo={visto} />
            <p className="ajuda">Para ver períodos maiores, abra o <Link to="/historico">histórico</Link>.</p>
          </section>
        )}
      </Carregar>
    </>
  );
}
