import { type ReactNode, useState } from "react";
import { Cabecalho, Carregar } from "../componentes/Base.tsx";
import { Calendario } from "../componentes/Calendario.tsx";
import { NOME_CURTO, ORDEM_PILARES, PERGUNTAS, RESPOSTAS } from "../lib/conteudo.ts";
import { useHoje, useTabela } from "../lib/dados.ts";
import { curta, diferenca, intervalo, porExtenso, somar } from "../lib/datas.ts";
import { concluidos, contarRespostas, diasPorPilar, habitosPraticados, porSemana, semanas } from "../lib/indicadores.ts";
import type { Pergunta } from "../lib/tipos.ts";

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

function Grafico({ titulo, nota, vazio, cabecalho, linhas, children }: {
  titulo: string; nota: string; vazio: boolean; cabecalho: string[]; linhas: (string | number)[][]; children: ReactNode;
}) {
  return (
    <section className="grafico">
      <h2>{titulo}</h2>
      <p className="ajuda">{nota}</p>
      {vazio ? <p className="vazio">Ainda não há registros neste período.</p> : (
        <>
          {children}
          <details>
            <summary>Ver em tabela</summary>
            <div className="rolavel" tabIndex={0} role="group" aria-label={titulo}>
              <table>
                <thead><tr>{cabecalho.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>{linhas.map((l, i) => <tr key={i}>{l.map((c, j) => j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>)}</tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

/** Colunas por semana. `partes` empilha de baixo para cima. */
function Colunas({ semanas: ss, partes, maximo, dica }: {
  semanas: string[]; partes: { classe: string; valores: number[] }[]; maximo: number; dica: (i: number) => string;
}) {
  const topo = Math.max(1, maximo);
  return (
    <div className="colunas">
      <span className="topo" aria-hidden>{topo}</span>
      {ss.map((s, i) => (
        <div key={s} className="coluna" tabIndex={0} role="img" aria-label={dica(i)} data-dica={dica(i)}>
          <div className="pilha">
            {partes.map((p) => p.valores[i] > 0 && <i key={p.classe} className={p.classe} style={{ height: `${(p.valores[i] / topo) * 100}%` }} />)}
          </div>
          <small aria-hidden>{curta(s)}</small>
        </div>
      ))}
    </div>
  );
}

export function Historico() {
  const { hoje } = useHoje();
  const [n, setN] = useState(8);
  const [pergunta, setPergunta] = useState<Pergunta | "">("");
  const checkins = useTabela("checkins");
  const habitos = useTabela("habitos");
  const hr = useTabela("habito_registros");
  const refl = useTabela("reflexoes");
  const regs = useTabela("registros");
  const diario = useTabela("diario");

  const ss = semanas(hoje, n);
  const desde = ss[0];
  const rotulos = ss.map((s) => `${curta(s)} a ${curta(somar(s, 6))}`);
  const feitos = porSemana(concluidos(checkins.linhas), ss);
  const respostas = feitos.map((cs) => contarRespostas(cs, pergunta ? [pergunta] : PERGUNTAS.map((p) => p.id)));
  const praticados = habitosPraticados(habitos.linhas, hr.linhas, desde);
  const textos = [
    ...checkins.linhas.filter((c) => (c.percebi + c.fiz_bem + c.melhorar).trim()),
    ...refl.linhas.filter((r) => r.texto.trim()),
    ...regs.linhas.filter((r) => r.texto.trim()),
    ...diario.linhas,
  ];
  const escritos = porSemana(textos, ss).map((x) => x.length);
  const pilares = diasPorPilar(habitos.linhas, hr.linhas, refl.linhas, regs.linhas);
  const janela = intervalo(desde, diferenca(desde, hoje) + 1);
  const doPilar = ORDEM_PILARES.map((p) => ({ p, dias: janela.filter((d) => pilares[p].has(d)).length }));
  const maxHabito = Math.max(1, ...praticados.map((h) => h.dias));

  return (
    <>
      <Cabecalho titulo="Histórico">O que você registrou ao longo do tempo. Os gráficos mostram frequência e tendência, não um julgamento sobre você.</Cabecalho>
      <div className="pilulas" role="group" aria-label="Período">
        {[4, 8, 12].map((x) => <button key={x} type="button" aria-pressed={x === n} onClick={() => setN(x)}>{x} semanas</button>)}
      </div>
      <Carregar de={[checkins, habitos, hr, refl, regs, diario]}>
        <div className="graficos">
          <Grafico titulo="Frequência dos check-ins" nota="Dias com check-in em cada semana. Registrar ajuda a perceber; não é o mesmo que mudar."
            vazio={feitos.every((x) => !x.length)} cabecalho={["Semana", "Dias com check-in"]} linhas={feitos.map((x, i) => [rotulos[i], x.length])}>
            <Colunas semanas={ss} maximo={7} partes={[{ classe: "unica", valores: feitos.map((x) => x.length) }]} dica={(i) => `${rotulos[i]}: ${dias(feitos[i].length)}`} />
          </Grafico>

          <Grafico titulo="Evolução semanal" nota="Como você respondeu às perguntas do check-in em cada semana."
            vazio={feitos.every((x) => !x.length)} cabecalho={["Semana", ...RESPOSTAS.map((r) => r.texto)]} linhas={respostas.map((r, i) => [rotulos[i], r.sim, r.parcial, r.nao])}>
            <select aria-label="Pergunta" value={pergunta} onChange={(e) => setPergunta(e.target.value as Pergunta | "")}>
              <option value="">Todas as perguntas</option>
              {PERGUNTAS.map((p) => <option key={p.id} value={p.id}>{p.curto}</option>)}
            </select>
            <p className="legenda">{RESPOSTAS.map((r) => <span key={r.id}><i className={r.id} />{r.texto}</span>)}</p>
            <Colunas semanas={ss} maximo={Math.max(...respostas.map((r) => r.sim + r.parcial + r.nao))}
              partes={RESPOSTAS.map((r) => ({ classe: r.id, valores: respostas.map((x) => x[r.id]) }))}
              dica={(i) => `${rotulos[i]}: ${respostas[i].sim} sim, ${respostas[i].parcial} parcialmente, ${respostas[i].nao} não`} />
          </Grafico>

          <Grafico titulo="Hábitos praticados" nota="Em quantos dias você marcou cada hábito no período."
            vazio={!praticados.length} cabecalho={["Hábito", "Dias"]} linhas={praticados.map((h) => [h.habito.titulo, h.dias])}>
            <ul className="barras">
              {praticados.slice(0, 8).map((h) => (
                <li key={h.habito.id}><span>{h.habito.titulo}</span><b>{h.dias}</b><i style={{ width: `${(h.dias / maxHabito) * 100}%` }} /></li>
              ))}
            </ul>
            {praticados.length > 8 && <p className="ajuda">Mostrando os 8 mais marcados. A tabela traz todos.</p>}
          </Grafico>

          <Grafico titulo="Reflexões registradas" nota="Textos escritos por semana: check-ins, pilares, áreas e diário."
            vazio={escritos.every((x) => !x)} cabecalho={["Semana", "Textos"]} linhas={escritos.map((x, i) => [rotulos[i], x])}>
            <Colunas semanas={ss} maximo={Math.max(...escritos)} partes={[{ classe: "unica", valores: escritos }]} dica={(i) => `${rotulos[i]}: ${escritos[i]} ${escritos[i] === 1 ? "texto" : "textos"}`} />
          </Grafico>

          <Grafico titulo="Consistência por pilar" nota="Cada marca é um dia com hábito, reflexão ou anotação ligada ao pilar."
            vazio={doPilar.every((x) => !x.dias)} cabecalho={["Pilar", `Dias com registro, de ${janela.length}`]} linhas={doPilar.map((x) => [NOME_CURTO[x.p], x.dias])}>
            <ul className="faixas">
              {doPilar.map(({ p, dias: d }) => (
                <li key={p}>
                  <span>{NOME_CURTO[p]}</span><b>{dias(d)}</b>
                  <div role="img" aria-label={`${NOME_CURTO[p]}: ${dias(d)} de ${janela.length}`}>
                    {janela.map((x) => <i key={x} className={pilares[p].has(x) ? "feito" : ""} title={`${porExtenso(x)}: ${pilares[p].has(x) ? "com registro" : "sem registro"}`} />)}
                  </div>
                </li>
              ))}
            </ul>
          </Grafico>
          <Calendario />
        </div>
      </Carregar>
    </>
  );
}
