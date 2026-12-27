import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useHoje, useTabela } from "../lib/dados.ts";
import { diaDaSemana, diaLocal, intervalo, maiuscula, mesAno, porExtenso, somar } from "../lib/datas.ts";

/** Mês com dias registrados, dias sem registro e compromissos com prazo. */
export function Calendario() {
  const { hoje, fuso } = useHoje();
  const checkins = useTabela("checkins").linhas;
  const registros = useTabela("registros").linhas;
  const instrucoes = useTabela("instrucoes").linhas;
  const perfil = useTabela("perfis").linhas[0];
  const [primeiro, setPrimeiro] = useState(`${hoje.slice(0, 7)}-01`);
  const [aberto, setAberto] = useState<string | null>(null);

  const feitos = new Set(checkins.filter((c) => c.concluido_em).map((c) => c.data));
  const desde = [perfil ? diaLocal(fuso, new Date(perfil.criado_em)) : hoje, ...feitos].sort()[0];
  const prazos = [
    ...registros.filter((r) => r.prazo && !r.concluido_em).map((r) => ({ dia: r.prazo!, texto: r.titulo || "Compromisso", rota: "/relacionamento" })),
    ...instrucoes.filter((i) => i.prazo && !i.concluido_em).map((i) => ({ dia: i.prazo!, texto: i.o_que_fazer || i.informacao, rota: "/atencao" })),
  ];
  const seguinte = `${somar(primeiro, 32).slice(0, 7)}-01`;
  const total = Number(somar(seguinte, -1).slice(8));
  const doDia = prazos.filter((p) => p.dia === aberto);

  return (
    <section className="calendario" aria-label="Calendário">
      <header>
        <h2>{maiuscula(mesAno(primeiro))}</h2>
        <button type="button" className="icone" aria-label="Mês anterior" onClick={() => setPrimeiro(`${somar(primeiro, -1).slice(0, 7)}-01`)}><ChevronLeft size={18} aria-hidden /></button>
        <button type="button" className="icone" aria-label="Próximo mês" onClick={() => setPrimeiro(seguinte)}><ChevronRight size={18} aria-hidden /></button>
      </header>
      <div className="mes">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i} className="sem" aria-hidden>{d}</span>)}
        {intervalo(primeiro, total).map((dia, i) => {
          const passado = dia <= hoje;
          const feito = feitos.has(dia);
          const temPrazo = prazos.some((p) => p.dia === dia);
          const situacao = feito ? "registrado" : dia === hoje ? "check-in pendente" : passado && dia >= desde ? "sem registro" : "";
          const classe = [feito ? "feito" : situacao === "sem registro" ? "sem-registro" : "", dia === hoje ? "hoje" : "", dia === aberto ? "aberto" : ""].join(" ");
          return (
            <button
              key={dia} type="button" className={classe} style={i ? undefined : { gridColumnStart: diaDaSemana(dia) + 1 }}
              aria-pressed={dia === aberto}
              aria-label={[porExtenso(dia), situacao, temPrazo ? "tem compromisso" : ""].filter(Boolean).join(", ")}
              onClick={() => setAberto(dia === aberto ? null : dia)}
            >
              {i + 1}
              {temPrazo && <i />}
            </button>
          );
        })}
      </div>
      {aberto ? (
        <div className="dia-aberto">
          <p><strong>{maiuscula(porExtenso(aberto))}</strong></p>
          {aberto <= hoje && <Link to={`/checkin/${aberto}`}>{feitos.has(aberto) ? "Ver ou editar check-in" : "Registrar check-in deste dia"}</Link>}
          {doDia.map((p, i) => <Link key={i} to={p.rota}>{p.texto}</Link>)}
          {aberto > hoje && !doDia.length && <p className="ajuda">Nenhum compromisso com prazo neste dia.</p>}
        </div>
      ) : (
        <p className="legenda">
          <span><i className="feito" />Registrado</span>
          <span><i className="sem-registro" />Sem registro</span>
          <span><i className="prazo" />Compromisso</span>
        </p>
      )}
    </section>
  );
}
