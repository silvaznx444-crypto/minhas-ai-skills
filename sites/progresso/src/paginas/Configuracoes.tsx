import { useQueryClient } from "@tanstack/react-query";
import { Download, LogOut, Share, SquarePlus } from "lucide-react";
import { useState } from "react";
import { Acao, Cabecalho, Carregar, EstadoSalvo, Linha, Marcar } from "../componentes/Base.tsx";
import { Widget } from "../componentes/Widget.tsx";
import { limparRascunhos, reenviarRascunhos, useAutosalvar } from "../lib/autosalvar.ts";
import { buscarTudo, type NomeTabela, useHoje, useTabela, useUsuario } from "../lib/dados.ts";
import { media } from "../lib/datas.ts";
import { desligarAparelho, ehIOS, enviarTeste, instalado, type SituacaoPush, useInstalar, usePush } from "../lib/push.ts";
import { supabase } from "../lib/supabase.ts";
import type { Configuracoes as Conf, Perfil } from "../lib/tipos.ts";

const FUSOS = [
  ["America/Sao_Paulo", "São Paulo, Brasília e Rio"], ["America/Bahia", "Salvador"], ["America/Fortaleza", "Fortaleza"], ["America/Recife", "Recife"],
  ["America/Belem", "Belém"], ["America/Cuiaba", "Cuiabá"], ["America/Campo_Grande", "Campo Grande"], ["America/Manaus", "Manaus"],
  ["America/Porto_Velho", "Porto Velho"], ["America/Rio_Branco", "Rio Branco"], ["America/Noronha", "Fernando de Noronha"],
  ["Europe/Lisbon", "Lisboa"], ["America/New_York", "Nova York"],
];

const SITUACAO: Record<SituacaoPush, string> = {
  verificando: "Verificando…",
  ligado: "Ligadas neste aparelho. Os lembretes chegam mesmo com o app fechado.",
  desligado: "Desligadas neste aparelho.",
  bloqueado: "Bloqueadas nas configurações do aparelho. Permita as notificações do PROGRESSO nos ajustes do sistema ou do navegador e volte aqui.",
  instalar: "No iPhone e no iPad, as notificações só funcionam depois de instalar o app na Tela de Início (iOS 16.4 ou mais recente). Veja abaixo como fazer.",
  "sem-suporte": "Este navegador não aceita notificações. Use o Chrome no Android ou instale o app na Tela de Início do iPhone.",
  "sem-chave": "O servidor ainda não foi configurado para enviar notificações. Veja o README do projeto.",
};

function Aparelho({ push }: { push: ReturnType<typeof usePush> }) {
  const [resultado, setResultado] = useState("");
  return (
    <div className="aparelho">
      <p role="status">{SITUACAO[push.situacao]}</p>
      <div className="em-linha">
        {push.situacao === "desligado" && <Acao fazer={push.ligar}>Ligar notificações</Acao>}
        {push.situacao === "ligado" && (
          <>
            <Acao classe="secundario" fazer={async () => {
              setResultado("");
              const n = await enviarTeste();
              setResultado(n ? "Teste enviado. Ele deve aparecer em alguns segundos." : "O serviço de notificações recusou o envio. Desligue e ligue de novo.");
            }}>Enviar teste</Acao>
            <Acao classe="texto" fazer={push.desligar}>Desligar neste aparelho</Acao>
          </>
        )}
      </div>
      {resultado && <p className="ajuda" role="status">{resultado}</p>}
    </div>
  );
}

function Lembretes({ inicial }: { inicial: Conf }) {
  const { valor: v, mudar, estado } = useAutosalvar("configuracoes", inicial, "configuracoes", (x) => x);
  const linhas = [
    ["manha", "Lembrete da manhã", "Bom dia! Reserve alguns minutos para cuidar da sua evolução."],
    ["noite", "Lembrete da noite", "Você já registrou como foi seu dia no PROGRESSO?"],
    ["reforco", "Lembrete adicional", "Só é enviado se o check-in do dia não tiver sido feito."],
  ] as const;
  return (
    <>
      <ul className="lembretes">
        {linhas.map(([k, nome, texto]) => (
          <li key={k}>
            <Marcar marcado={v[`${k}_ativo`]} aoMudar={(m) => mudar({ [`${k}_ativo`]: m })}>{nome}<small>{texto}</small></Marcar>
            <input type="time" aria-label={`Horário: ${nome}`} disabled={!v[`${k}_ativo`]} value={v[`${k}_hora`].slice(0, 5)} onChange={(e) => e.target.value && mudar({ [`${k}_hora`]: e.target.value })} />
          </li>
        ))}
      </ul>
      <Marcar marcado={v.noite_so_pendente} aoMudar={(m) => mudar({ noite_so_pendente: m })}>Não enviar o da noite quando o check-in já estiver feito</Marcar>
      <Marcar marcado={!v.push_ativo} aoMudar={(m) => mudar({ push_ativo: !m })}>Pausar todos os lembretes, em todos os aparelhos</Marcar>
      <EstadoSalvo estado={estado} />
    </>
  );
}

function Voce({ inicial }: { inicial: Perfil }) {
  const { valor: v, mudar, estado } = useAutosalvar("perfil", inicial, "perfis", (x) => x);
  const fusos = FUSOS.some(([f]) => f === v.fuso) ? FUSOS : [[v.fuso, v.fuso], ...FUSOS];
  return (
    <>
      <Linha rotulo="Nome" maxLength={80} value={v.nome} onChange={(e) => mudar({ nome: e.target.value })} />
      <label className="campo">Fuso horário
        <select value={v.fuso} onChange={(e) => mudar({ fuso: e.target.value })}>{fusos.map(([f, n]) => <option key={f} value={f}>{n}</option>)}</select>
      </label>
      <EstadoSalvo estado={estado} />
    </>
  );
}

const TIPO: Record<string, string> = { manha: "manhã", noite: "noite", reforco: "adicional" };
const EXPORTAR: NomeTabela[] = ["perfis", "configuracoes", "checkins", "habitos", "habito_registros", "reflexoes", "instrucoes", "registros", "desafios", "desafio_dias", "diario", "notificacoes"];

export function Configuracoes() {
  const qc = useQueryClient();
  const { id, email } = useUsuario();
  const { hoje } = useHoje();
  const conf = useTabela("configuracoes");
  const perfis = useTabela("perfis");
  const envios = useTabela("notificacoes");
  const push = usePush();
  const { podeInstalar, instalar } = useInstalar();
  const ultimo = envios.linhas.filter((n) => n.situacao === "enviada").sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em))[0];

  const exportar = async () => {
    const tabelas = await Promise.all(EXPORTAR.map(async (t) => [t, await buscarTudo(t)] as const));
    const url = URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(tabelas), null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `progresso-${hoje}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const sair = async () => {
    await reenviarRascunhos(qc, id);
    await desligarAparelho().catch(() => {});
    limparRascunhos();
    await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <div className="configuracoes">
      <Cabecalho titulo="Configurações" />
      <Carregar de={[conf, perfis]}>
        <section>
          <h2>Notificações</h2>
          <Aparelho push={push} />
          {conf.linhas[0] && <Lembretes inicial={conf.linhas[0]} />}
          {ultimo && <p className="ajuda">Último lembrete enviado: {TIPO[ultimo.tipo]}, em {media(ultimo.data)}.</p>}
        </section>

        <section>
          <h2>App na tela inicial</h2>
          {instalado() ? <p>O PROGRESSO já está instalado neste aparelho.</p> : podeInstalar ? (
            <>
              <p>Abra com um toque, em tela cheia, como qualquer outro app.</p>
              <Acao classe="secundario" fazer={instalar}><SquarePlus size={16} aria-hidden /> Adicionar à tela inicial</Acao>
            </>
          ) : ehIOS ? (
            <ol className="passos">
              <li>Abra este endereço no Safari.</li>
              <li>Toque em Compartilhar <Share size={16} aria-label="(quadrado com seta para cima)" />.</li>
              <li>Escolha “Adicionar à Tela de Início” e confirme.</li>
              <li>Abra o PROGRESSO pelo novo ícone, volte a esta tela e toque em “Ligar notificações”.</li>
            </ol>
          ) : <p>No menu do navegador, escolha “Instalar app” ou “Adicionar à tela inicial”.</p>}
        </section>

        <Widget />

        <section>
          <h2>Você</h2>
          {perfis.linhas[0] && <Voce inicial={perfis.linhas[0]} />}
        </section>

        <section>
          <h2>Conta e privacidade</h2>
          <p>Você entrou como {email}. Seus registros são visíveis só para esta conta.</p>
          <div className="em-linha">
            <Acao classe="secundario" fazer={exportar}><Download size={16} aria-hidden /> Baixar meus dados</Acao>
            <Acao classe="secundario" fazer={sair}><LogOut size={16} aria-hidden /> Sair</Acao>
          </div>
          <p>
            <Acao classe="texto" confirmar="Excluir sua conta e todos os seus registros para sempre? Não dá para desfazer." fazer={async () => {
              const { error } = await supabase.rpc("excluir_minha_conta");
              if (error) throw error;
              limparRascunhos();
              await supabase.auth.signOut({ scope: "local" });
            }}>Excluir minha conta e meus dados</Acao>
          </p>
        </section>
      </Carregar>
      <p className="assinatura">Construa seu futuro sem abandonar a pessoa que você deseja ser.</p>
    </div>
  );
}
