import { Cabecalho, Carregar } from "../componentes/Base.tsx";
import { Habitos, PerguntaDoDia } from "../componentes/PilarDiario.tsx";
import { Registros } from "../componentes/Registros.tsx";
import { useHoje, useTabela } from "../lib/dados.ts";
import { inicioDaSemana, intervalo, porExtenso, somar } from "../lib/datas.ts";
import { diasPorPilar } from "../lib/indicadores.ts";

export function Relacionamento() {
  return (
    <>
      <Cabecalho titulo="Meu relacionamento">Um espaço para cuidar da sua parte: presença, consideração e palavra cumprida.</Cabecalho>
      <Registros area="relacionamento" />
      <div className="duas">
        <Habitos pilar="relacionamento" />
        <PerguntaDoDia pilar="relacionamento" />
      </div>
    </>
  );
}

function DiasDedicados() {
  const { hoje } = useHoje();
  const habitos = useTabela("habitos");
  const hr = useTabela("habito_registros");
  const refl = useTabela("reflexoes");
  const regs = useTabela("registros");
  const dias = diasPorPilar(habitos.linhas, hr.linhas, refl.linhas, regs.linhas).espiritual;
  const inicio = somar(inicioDaSemana(hoje), -7 * 11);
  const janela = intervalo(inicio, 84);
  const total = janela.filter((d) => dias.has(d)).length;
  return (
    <section>
      <h2>Dias dedicados</h2>
      <Carregar de={[habitos, hr, refl, regs]}>
        <p className="ajuda">
          {total === 0 ? "Os dias em que você registrar algo aqui aparecem marcados." : `${total} ${total === 1 ? "dia" : "dias"} com registro nas últimas 12 semanas.`}
        </p>
        <div className="grade-dias" role="img" aria-label={`${total} dias com registro nas últimas 12 semanas`}>
          {janela.map((d) => (
            <i key={d} className={d > hoje ? "futuro" : dias.has(d) ? "feito" : ""} title={`${porExtenso(d)}${dias.has(d) ? ", com registro" : ""}`} />
          ))}
        </div>
      </Carregar>
    </section>
  );
}

export function Espiritual() {
  return (
    <>
      <Cabecalho titulo="Minha caminhada com Deus">No seu ritmo. Um dia sem registro é só um dia sem registro.</Cabecalho>
      <Registros area="espiritual" />
      <div className="duas">
        <Habitos pilar="espiritual" />
        <PerguntaDoDia pilar="espiritual" />
      </div>
      <DiasDedicados />
    </>
  );
}
