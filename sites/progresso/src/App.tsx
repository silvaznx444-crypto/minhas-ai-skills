import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { Casca } from "./componentes/Casca.tsx";
import { reenviarRascunhos } from "./lib/autosalvar.ts";
import { Usuario } from "./lib/dados.ts";
import { marcarIcone } from "./lib/push.ts";
import { configurado, supabase } from "./lib/supabase.ts";
import { Atencao } from "./paginas/Atencao.tsx";
import { CheckinPagina } from "./paginas/Checkin.tsx";
import { Configuracoes } from "./paginas/Configuracoes.tsx";
import { Dashboard } from "./paginas/Dashboard.tsx";
import { DesafioPagina } from "./paginas/Desafio.tsx";
import { Desenvolvimento } from "./paginas/Desenvolvimento.tsx";
import { DiarioEditar, DiarioLista } from "./paginas/Diario.tsx";
import { Entrar, NovaSenha } from "./paginas/Entrar.tsx";
import { Espiritual, Relacionamento } from "./paginas/Areas.tsx";
import { Historico } from "./paginas/Historico.tsx";

export function App() {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  const [recuperando, setRecuperando] = useState(false);
  const qc = useQueryClient();
  const ir = useNavigate();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === "PASSWORD_RECOVERY") setRecuperando(true);
      if (evento === "SIGNED_OUT") {
        qc.clear();
        marcarIcone(false);
      }
      setSessao(s);
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  // Toque na notificação com o app já aberto
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const abrir = (e: MessageEvent<{ abrir?: string }>) => e.data?.abrir && ir(e.data.abrir);
    navigator.serviceWorker.addEventListener("message", abrir);
    return () => navigator.serviceWorker.removeEventListener("message", abrir);
  }, [ir]);

  const id = sessao?.user.id;
  const email = sessao?.user.email ?? "";
  useEffect(() => {
    if (!id) return;
    const reenviar = () => void reenviarRascunhos(qc, id);
    reenviar();
    window.addEventListener("online", reenviar);
    return () => window.removeEventListener("online", reenviar);
  }, [id, qc]);
  const usuario = useMemo(() => ({ id: id ?? "", email }), [id, email]);

  if (!configurado) {
    return (
      <main className="aviso-cheio">
        <h1>Falta ligar o banco de dados</h1>
        <p>Preencha VITE_SUPABASE_URL e VITE_SUPABASE_CHAVE e publique de novo. O passo a passo está no README do projeto.</p>
      </main>
    );
  }
  if (sessao === undefined) return <main className="aviso-cheio" aria-busy="true" />;
  if (!sessao) return <Entrar />;
  if (recuperando) return <NovaSenha aoTerminar={() => setRecuperando(false)} />;

  return (
    <Usuario.Provider value={usuario}>
      <Routes>
        <Route element={<Casca />}>
          <Route index element={<Dashboard />} />
          <Route path="checkin/:data?" element={<CheckinPagina />} />
          <Route path="desenvolvimento/:pilar?" element={<Desenvolvimento />} />
          <Route path="atencao" element={<Atencao />} />
          <Route path="relacionamento" element={<Relacionamento />} />
          <Route path="espiritual" element={<Espiritual />} />
          <Route path="desafio" element={<DesafioPagina />} />
          <Route path="diario" element={<DiarioLista />} />
          <Route path="diario/:id" element={<DiarioEditar />} />
          <Route path="historico" element={<Historico />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Dashboard />} />
        </Route>
      </Routes>
    </Usuario.Provider>
  );
}
