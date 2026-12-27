export type Pilar = "autocontrole" | "atencao" | "relacionamento" | "espiritual";
export type Resposta = "sim" | "parcial" | "nao";
export type Pergunta = "pensei_antes" | "brincadeiras" | "obrigacoes" | "carinho" | "atencao" | "promessas" | "espiritual";

export type Perfil = { id: string; nome: string; fuso: string; criado_em: string };
export type Configuracoes = {
  usuario_id: string; push_ativo: boolean;
  manha_ativo: boolean; manha_hora: string;
  noite_ativo: boolean; noite_hora: string;
  reforco_ativo: boolean; reforco_hora: string;
  noite_so_pendente: boolean;
};
export type Checkin = Record<Pergunta, Resposta | null> & {
  data: string; percebi: string; fiz_bem: string; melhorar: string; concluido_em: string | null;
};
export type Habito = { id: string; pilar: Pilar; titulo: string; ordem: number; ativo: boolean };
export type HabitoRegistro = { habito_id: string; data: string };
export type Reflexao = { pilar: Pilar; data: string; texto: string };
export type Instrucao = {
  id: string; informacao: string; o_que_fazer: string; confirmacao: string;
  prazo: string | null; etapa: number; concluido_em: string | null; criado_em: string;
};
export type Area = "relacionamento" | "espiritual";
export type Registro = {
  id: string; area: Area; tipo: string; titulo: string; texto: string;
  data: string; prazo: string | null; concluido_em: string | null;
};
export type Desafio = { id: string; inicio: string; encerrado_em: string | null };
export type DesafioDia = { desafio_id: string; dia: number; atividades: number[]; reflexao: string; concluido_em: string | null };
export type Diario = {
  id: string; data: string; categoria: string;
  humor: number | null; energia: number | null; concentracao: number | null;
  acontecimentos: string; erros: string; aprendizados: string; positivas: string; proximos: string;
};
export type Notificacao = { tipo: string; data: string; situacao: string; atualizado_em: string };
export type InscricaoPush = { id: string; endpoint: string; aparelho: string };
