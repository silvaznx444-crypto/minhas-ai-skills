import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useHoje } from "../lib/dados.ts";
import { chaveApi, supabase, urlApi } from "../lib/supabase.ts";
import { Acao } from "./Base.tsx";

export function Widget() {
  const qc = useQueryClient();
  const { fuso } = useHoje();
  const [conectar, setConectar] = useState("");
  const [copiado, setCopiado] = useState(false);
  const chave = useQuery({
    queryKey: ["widget_chaves"],
    queryFn: async () => {
      const { data, error } = await supabase.from("widget_chaves").select("criado_em,usado_em");
      if (error) throw error;
      return (data[0] as { criado_em: string; usado_em: string | null } | undefined) ?? null;
    },
  });
  const quando = (s: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, dateStyle: "short", timeStyle: "short" }).format(new Date(s));
  const arquivo = `${location.origin}/widget/PROGRESSO.zip`;

  const gerar = async () => {
    const { data, error } = await supabase.rpc("criar_chave_widget");
    if (error) throw error;
    const q = { url: urlApi, api: chaveApi, chave: data as string, site: location.origin };
    setConectar(`scripting://run/PROGRESSO?${Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`);
    void qc.invalidateQueries({ queryKey: ["widget_chaves"] });
  };

  return (
    <section>
      <h2>Widget no iPhone</h2>
      <p>Faça o check-in e marque hábitos direto na Tela de Início, sem abrir nenhum app.</p>
      <ol className="passos">
        <li>Instale o <a href="https://apps.apple.com/app/id6479691128" target="_blank" rel="noreferrer">Scripting</a> na App Store e abra uma vez.</li>
        <li>
          Coloque o widget no Scripting e confirme a importação.
          <div className="em-linha">
            <a className="secundario" href={`scripting://import_scripts?urls=${encodeURIComponent(JSON.stringify([arquivo]))}`}>Importar widget</a>
          </div>
          <span className="ajuda">
            Não abriu?{" "}
            <button type="button" className="texto" onClick={() => void navigator.clipboard.writeText(arquivo).then(() => setCopiado(true), () => window.prompt("Copie o endereço", arquivo))}>
              {copiado ? "Endereço copiado" : "Copie o endereço"}
            </button>{" "}
            e use a opção de importar por URL dentro do Scripting.
          </span>
        </li>
        <li>
          Ligue o widget à sua conta.
          <div className="em-linha">
            {conectar
              ? <a className="primario" href={conectar}>Conectar no Scripting</a>
              : <Acao classe="secundario" confirmar={chave.data ? "Uma nova conexão desliga o widget atual. Continuar?" : undefined} fazer={gerar}>{chave.data ? "Criar nova conexão" : "Criar conexão"}</Acao>}
          </div>
        </li>
        <li>Na Tela de Início, segure o dedo num espaço vazio, toque em Editar, Adicionar Widget, Scripting, e escolha o tamanho médio.</li>
        <li>Segure o dedo no widget, toque em Editar Widget e escolha o script <strong>PROGRESSO</strong>.</li>
      </ol>
      <p className="ajuda">A conexão só vê números e hábitos, nunca suas reflexões ou o diário.</p>
      {chave.data && (
        <p className="ajuda">
          Conexão criada. {chave.data.usado_em ? `Último acesso do widget: ${quando(chave.data.usado_em)}. ` : "O widget ainda não acessou. "}
          <Acao classe="texto" confirmar="Desconectar o widget? Ele para de mostrar seus dados." fazer={async () => {
            const { error } = await supabase.from("widget_chaves").delete().not("criado_em", "is", null);
            if (error) throw error;
            setConectar("");
            await qc.invalidateQueries({ queryKey: ["widget_chaves"] });
          }}>Desconectar</Acao>
        </p>
      )}
    </section>
  );
}
