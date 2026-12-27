import { type FormEvent, useState } from "react";
import { Linha } from "../componentes/Base.tsx";
import { mensagemDeErro, supabase } from "../lib/supabase.ts";

type Modo = "entrar" | "criar" | "esqueci";
const TEXTOS: Record<Modo, { titulo: string; botao: string }> = {
  entrar: { titulo: "Entrar", botao: "Entrar" },
  criar: { titulo: "Criar conta", botao: "Criar conta" },
  esqueci: { titulo: "Recuperar senha", botao: "Enviar link" },
};

export function Entrar() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const trocar = (m: Modo) => {
    setModo(m);
    setErro("");
    setAviso("");
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      } else if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome: nome.trim() }, emailRedirectTo: location.origin } });
        if (error) throw error;
        if (!data.session) setAviso("Enviamos um link para o seu e-mail. Abra-o para confirmar a conta.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
        if (error) throw error;
        setAviso("Se houver uma conta com este e-mail, o link para criar uma nova senha chega em instantes.");
      }
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="entrada">
      <section className="entrada-texto">
        <p className="marca">PROGRESSO</p>
        <blockquote>Não preciso me tornar outra pessoa. Preciso aprender a conduzir melhor a pessoa que já sou.</blockquote>
        <p>Construa seu futuro sem abandonar a pessoa que você deseja ser.</p>
      </section>
      <form onSubmit={(e) => void enviar(e)}>
        <h1>{TEXTOS[modo].titulo}</h1>
        {modo === "criar" && <Linha rotulo="Como quer ser chamado(a)" autoComplete="given-name" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />}
        <Linha rotulo="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {modo !== "esqueci" && (
          <Linha rotulo={modo === "criar" ? "Senha (mínimo de 8 caracteres)" : "Senha"} type="password" required minLength={modo === "criar" ? 8 : undefined}
            autoComplete={modo === "criar" ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} />
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        {aviso && <p className="aviso" role="status">{aviso}</p>}
        <button className="primario" disabled={ocupado}>{TEXTOS[modo].botao}</button>
        <p className="trocas">
          {modo !== "entrar" && <button type="button" className="texto" onClick={() => trocar("entrar")}>Já tenho conta</button>}
          {modo !== "criar" && <button type="button" className="texto" onClick={() => trocar("criar")}>Criar conta</button>}
          {modo === "entrar" && <button type="button" className="texto" onClick={() => trocar("esqueci")}>Esqueci minha senha</button>}
        </p>
      </form>
    </main>
  );
}

export function NovaSenha({ aoTerminar }: { aoTerminar: () => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  async function enviar(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) setErro(mensagemDeErro(error));
    else aoTerminar();
  }
  return (
    <main className="aviso-cheio">
      <form onSubmit={(e) => void enviar(e)}>
        <h1>Criar nova senha</h1>
        <Linha rotulo="Nova senha (mínimo de 8 caracteres)" type="password" autoComplete="new-password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="primario">Salvar e continuar</button>
      </form>
    </main>
  );
}
