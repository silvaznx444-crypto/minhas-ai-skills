import { ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Cabecalho } from "../componentes/Base.tsx";
import { Habitos, PerguntaDoDia } from "../componentes/PilarDiario.tsx";
import { NOME_CURTO, ORDEM_PILARES, PILARES } from "../lib/conteudo.ts";
import type { Pilar } from "../lib/tipos.ts";

export function Desenvolvimento() {
  const p = useParams().pilar as Pilar | undefined;
  const pilar: Pilar = p && Object.hasOwn(PILARES, p) ? p : "autocontrole";
  const d = PILARES[pilar];
  return (
    <>
      <Cabecalho titulo="Meu desenvolvimento">Quatro pilares, praticados em pequenas atitudes do dia.</Cabecalho>
      <nav className="pilulas" aria-label="Pilares">
        {ORDEM_PILARES.map((x) => (
          <Link key={x} to={`/desenvolvimento/${x}`} aria-current={x === pilar ? "page" : undefined}>{NOME_CURTO[x]}</Link>
        ))}
      </nav>
      <div className="objetivo">
        <h2>{d.nome}</h2>
        <p>{d.objetivo}</p>
        {d.rota && <Link className="seta" to={d.rota}>{d.area} <ArrowRight size={16} aria-hidden /></Link>}
      </div>
      <div className="duas" key={pilar}>
        <Habitos pilar={pilar} />
        <PerguntaDoDia pilar={pilar} />
      </div>
    </>
  );
}
