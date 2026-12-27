import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Acao, Cabecalho, Carregar, Escolha, EstadoSalvo, Texto } from "../componentes/Base.tsx";
import { useAutosalvar } from "../lib/autosalvar.ts";
import { PERGUNTAS, RESPOSTAS } from "../lib/conteudo.ts";
import { useHoje, useTabela, useUsuario } from "../lib/dados.ts";
import { diaValido, maiuscula, porExtenso, somar } from "../lib/datas.ts";
import type { Checkin } from "../lib/tipos.ts";

const vazio = (data: string): Checkin => ({
  data, pensei_antes: null, brincadeiras: null, obrigacoes: null, carinho: null, atencao: null, promessas: null, espiritual: null,
  percebi: "", fiz_bem: "", melhorar: "", concluido_em: null,
});

function Formulario({ inicial, ehHoje }: { inicial: Checkin; ehHoje: boolean }) {
  const { id } = useUsuario();
  const { valor, mudar, estado, enviar } = useAutosalvar(`checkin:${inicial.data}`, inicial, "checkins", (v) => ({ ...v, usuario_id: id }));
  const [aviso, setAviso] = useState("");
  const faltam = PERGUNTAS.filter((p) => !valor[p.id]);

  const concluir = async () => {
    if (faltam.length) {
      setAviso(faltam.length === 1 ? `Falta responder: ${faltam[0].texto}` : `Faltam ${faltam.length} respostas para concluir.`);
      return;
    }
    setAviso("");
    mudar({ concluido_em: new Date().toISOString() });
    await enviar();
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="checkin">
      {valor.concluido_em && (
        <div className="aviso" role="status">
          <p><strong>{ehHoje ? "Check-in de hoje registrado." : "Check-in registrado."}</strong> Você ainda pode editar; tudo é salvo sozinho.</p>
          <Link to="/">Voltar ao dashboard</Link>
        </div>
      )}
      <div className="perguntas">
        {PERGUNTAS.map((p) => (
          <Escolha key={p.id} rotulo={p.texto} opcoes={RESPOSTAS} valor={valor[p.id]} aoMudar={(r) => { setAviso(""); mudar({ [p.id]: r }); }} />
        ))}
      </div>
      <h2>Reflexão</h2>
      <p className="ajuda">Opcional. Uma frase já ajuda quando você reler.</p>
      <Texto rotulo="O que percebi sobre mim hoje?" valor={valor.percebi} aoMudar={(percebi) => mudar({ percebi })} />
      <Texto rotulo="O que fiz bem?" valor={valor.fiz_bem} aoMudar={(fiz_bem) => mudar({ fiz_bem })} />
      <Texto rotulo="O que preciso melhorar amanhã?" valor={valor.melhorar} aoMudar={(melhorar) => mudar({ melhorar })} />
      <footer className="concluir">
        {!valor.concluido_em && <Acao fazer={concluir}>Concluir check-in</Acao>}
        {!valor.concluido_em && !aviso && <span className="ajuda">{7 - faltam.length} de 7 respondidas</span>}
        {aviso && <span className="erro" role="alert">{aviso}</span>}
        <EstadoSalvo estado={estado} />
      </footer>
    </div>
  );
}

export function CheckinPagina() {
  const { hoje } = useHoje();
  const parametro = useParams().data;
  // Quem começa antes da meia-noite termina o mesmo dia.
  const [aberto] = useState(hoje);
  const checkins = useTabela("checkins");
  if (parametro && (!diaValido(parametro) || parametro > hoje)) return <Navigate to="/checkin" replace />;
  const data = parametro ?? aberto;
  const seguinte = somar(data, 1);
  return (
    <>
      <Cabecalho titulo="Check-in diário" acao={
        <nav className="dias" aria-label="Mudar o dia">
          <Link className="icone" aria-label="Dia anterior" to={`/checkin/${somar(data, -1)}`}><ChevronLeft size={18} aria-hidden /></Link>
          {data < hoje && <Link className="icone" aria-label="Próximo dia" to={seguinte === hoje ? "/checkin" : `/checkin/${seguinte}`}><ChevronRight size={18} aria-hidden /></Link>}
        </nav>
      }>
        {maiuscula(porExtenso(data))}
      </Cabecalho>
      <Carregar de={[checkins]}>
        <Formulario key={data} inicial={checkins.linhas.find((c) => c.data === data) ?? vazio(data)} ehHoje={data === hoje} />
      </Carregar>
    </>
  );
}
