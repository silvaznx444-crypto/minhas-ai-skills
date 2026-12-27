import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const chave = import.meta.env.VITE_SUPABASE_CHAVE as string | undefined;
export const VAPID_PUBLICA = (import.meta.env.VITE_VAPID_PUBLICA as string | undefined) ?? "";

export const urlApi = url ?? "";
export const chaveApi = chave ?? "";
export const configurado = Boolean(url && chave);
export const supabase = createClient(url || "http://localhost", chave || "x", { auth: { storageKey: "progresso-sessao" } });

const ERROS: Record<string, string> = {
  invalid_credentials: "E-mail ou senha não conferem.",
  user_already_exists: "Já existe uma conta com este e-mail. Entre com a sua senha.",
  email_exists: "Já existe uma conta com este e-mail. Entre com a sua senha.",
  weak_password: "Use uma senha com pelo menos 8 caracteres.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  signup_disabled: "O cadastro de novas contas está fechado.",
  same_password: "A senha nova precisa ser diferente da atual.",
  over_email_send_rate_limit: "Muitos e-mails em pouco tempo. Tente de novo em alguns minutos.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  sem_email_local: "No modo local não há envio de e-mail.",
};
export function mensagemDeErro(e: unknown): string {
  const codigo = (e as { code?: string })?.code ?? "";
  return ERROS[codigo] ?? (navigator.onLine ? "Algo não funcionou. Tente de novo." : "Você está sem conexão.");
}
