import { ArrowRight, BellRing } from "lucide-react";
import { Link } from "react-router-dom";
import { Carregar } from "../componentes/Base.tsx";
import { Calendario } from "../componentes/Calendario.tsx";
import { DESAFIO, NOME_CURTO } from "../lib/conteudo.ts";
import { useHoje, useTabela } from "../lib/dados.ts";
import { diferenca, horaLocal, inicioDaSemana, intervalo, maiuscula, media, porExtenso, saudacao } from "../lib/datas.ts";
import { sequencia } from "../lib/indicadores.ts";
import { usePush } from "../lib/push.ts";

function ultimaReflexao(checkins: ReturnType<typeof useTabela<"checkins">>["linhas"], reflexoes: ReturnType<typeof useTabela<"reflexoes">>["linhas"]) {
  return [
    ...checkins.filter((c) => c.percebi.trim()).map((c) => ({ data: c.data, texto: c.percebi, origem: "O que percebi sobre mim", rota: `/checkin/${c.data}` })),
    ...reflexoes.filter((r) => r.texto.trim()).map((r) => ({ data: r.data, texto: r.texto, origem: NOME_CURTO[r.pilar], rota: `/desenvolvimento/${r.pilar}` })),
  ].sort((a, b) => b.data.localeCompare(a.data))[0];
}

export function Dashboard() {
  const { hoje, fuso } = useHoje();
  const checkins = useTabela("checkins");
  const reflexoes = useTabela("reflexoes");
  const desafios = useTabela("desafios");
  const { situacao } = usePush();

  const doDia = checkins.linhas.find((c) => c.data === hoje);
  const feitos = new Set(checkins.linhas.filter((c) => c.concluido_em).map((c) => c.data));
  const semana = intervalo(inicioDaSemana(hoje), 7);
  const naSemana = semana.filter((d) => feitos.has(d)).length;
  const seguidos = sequencia(checkins.linhas, hoje);
  const ciclo = desafios.linhas.find((d) => !d.encerrado_em);
  const diaCiclo = ciclo ? diferenca(ciclo.inicio, hoje) + 1 : 0;
  const ultima = ultimaReflexao(checkins.linhas, reflexoes.linhas);
  const semLembrete = situacao === "desligado" || situacao === "instalar" || situacao === "bloqueado";

  return (
    <div className="painel">
      <header className="saudacao">
        <p>{maiuscula(porExtenso(hoje))}</p>
        <h1>{saudacao(horaLocal(fuso))}. Vamos continuar evoluindo?</h1>
      </header>

      <Carregar de={[checkins, reflexoes, desafios]}>
        <div className="painel-corpo">
          <div>
            <section className="compromisso">
              <h2>SEU COMPROMISSO DE HOJE</h2>
              <p className="frase">Disciplina é continuar fazendo o que importa, mesmo quando a vontade não aparece.</p>
              {doDia?.concluido_em ? (
                <p className="feito-hoje">
                  Check-in registrado às {new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit" }).format(new Date(doDia.concluido_em))}.{" "}
                  <Link to="/checkin">Rever ou editar</Link>
                </p>
              ) : (
                <>
                  <Link className="botao-claro" to="/checkin">{doDia ? "CONTINUAR MEU CHECK-IN" : "INICIAR MEU CHECK-IN"} <ArrowRight size={18} aria-hidden /></Link>
                  <p className="pendente"><i className="ponto" /> Check-in de hoje pendente</p>
                </>
              )}
            </section>

            {semLembrete && (
              <Link className="chamada" to="/configuracoes">
                <BellRing size={20} strokeWidth={1.75} aria-hidden />
                <span><strong>Os lembretes ainda não chegam neste aparelho</strong>Ligue as notificações para ser avisado de manhã e à noite.</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            )}

            <dl className="numeros">
              <div>
                <dt>Dia do desafio</dt>
                <dd><Link to="/desafio">{!ciclo ? "Começar" : diaCiclo > 7 ? "Avaliar ciclo" : <>{diaCiclo}<small> de 7</small></>}</Link></dd>
                {ciclo && diaCiclo <= 7 && <dd className="nota">{DESAFIO[diaCiclo - 1].titulo}</dd>}
              </div>
              <div>
                <dt>Sequência de registros</dt>
                <dd>{seguidos}<small> {seguidos === 1 ? "dia" : "dias"}</small></dd>
              </div>
              <div>
                <dt>Progresso da semana</dt>
                <dd>{naSemana}<small> de 7</small></dd>
                <dd className="semana" aria-hidden>{semana.map((d) => <i key={d} className={feitos.has(d) ? "feito" : d === hoje ? "hoje" : ""} />)}</dd>
              </div>
            </dl>

            <section className="ultima">
              <h2>Última reflexão registrada</h2>
              {ultima ? (
                <Link to={ultima.rota}>
                  <p>{ultima.texto}</p>
                  <small>{ultima.origem}, {media(ultima.data)}</small>
                </Link>
              ) : <p className="ajuda">Quando você escrever uma reflexão no check-in ou nos pilares, a mais recente aparece aqui.</p>}
            </section>
          </div>
          <Calendario />
        </div>
      </Carregar>
    </div>
  );
}
