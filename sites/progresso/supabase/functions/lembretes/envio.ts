// Regras do envio, sem nada específico do Deno: a função publicada, o servidor local e os testes usam este arquivo.

export type Tipo = "manha" | "noite" | "reforco";
export type Inscricao = { id: string; endpoint: string; p256dh: string; auth: string };
export type Reserva = { usuario_id: string; tipo: Tipo; data: string };
export type Mensagem = { titulo: string; corpo: string; url: string; tag: string };

export const MENSAGENS: Record<Tipo, Mensagem> = {
  manha: {
    titulo: "PROGRESSO",
    corpo: "Bom dia! Reserve alguns minutos para cuidar da sua evolução.",
    url: "/",
    tag: "manha",
  },
  noite: {
    titulo: "PROGRESSO",
    corpo: "Você já registrou como foi seu dia no PROGRESSO?",
    url: "/checkin",
    tag: "noite",
  },
  reforco: {
    titulo: "Seu check-in de hoje está pendente",
    corpo: "Leva poucos minutos. Registre antes de encerrar o dia.",
    url: "/checkin",
    tag: "noite",
  },
};

export const TESTE: Mensagem = {
  titulo: "PROGRESSO",
  corpo: "As notificações estão funcionando neste aparelho.",
  url: "/configuracoes",
  tag: "teste",
};

export interface Dependencias {
  reservar(): Promise<Reserva[]>;
  inscricoes(usuarioId: string): Promise<Inscricao[]>;
  removerInscricao(id: string): Promise<void>;
  marcar(r: Reserva, situacao: "enviada" | "falhou"): Promise<void>;
  /** Deve lançar um erro com statusCode quando o serviço de push recusar. */
  push(i: Inscricao, corpo: string): Promise<void>;
}

/** Envia para todos os aparelhos da pessoa. Devolve quantos receberam. */
export async function enviarPara(d: Dependencias, usuarioId: string, m: Mensagem): Promise<number> {
  const aparelhos = await d.inscricoes(usuarioId);
  const corpo = JSON.stringify(m);
  const ok = await Promise.all(aparelhos.map(async (i) => {
    try {
      await d.push(i, corpo);
      return true;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      // 404 e 410: o aparelho desinstalou ou bloqueou; não adianta tentar de novo.
      if (status === 404 || status === 410) await d.removerInscricao(i.id);
      else console.error("push recusado", status ?? (e as Error).message);
      return false;
    }
  }));
  return ok.filter(Boolean).length;
}

export async function enviarLembretes(d: Dependencias): Promise<{ enviados: number; falhas: number }> {
  const reservas = await d.reservar();
  const r = await Promise.all(reservas.map(async (reserva) => {
    let n = 0;
    try {
      n = await enviarPara(d, reserva.usuario_id, MENSAGENS[reserva.tipo]);
    } catch (e) {
      console.error("falha no envio", (e as Error).message);
    }
    await d.marcar(reserva, n > 0 ? "enviada" : "falhou");
    return n > 0;
  }));
  const enviados = r.filter(Boolean).length;
  return { enviados, falhas: r.length - enviados };
}
