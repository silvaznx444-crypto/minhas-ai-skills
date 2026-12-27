import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useHoje } from "../lib/dados.ts";
import { chaveApi, supabase, urlApi } from "../lib/supabase.ts";
import { gerarScript } from "../widget/gerar.ts";
import { Acao } from "./Base.tsx";

export function Widget() {
  const qc = useQueryClient();
  const { fuso } = useHoje();
  const [script, setScript] = useState("");
  const [copiado, setCopiado] = useState<"" | "sim" | "falhou">("");
  const chave = useQuery({
    queryKey: ["widget_chaves"],
    queryFn: async () => {
      const { data, error } = await supabase.from("widget_chaves").select("criado_em,usado_em");
      if (error) throw error;
      return (data[0] as { criado_em: string; usado_em: string | null } | undefined) ?? null;
    },
  });
  const quando = (s: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, dateStyle: "short", timeStyle: "short" }).format(new Date(s));

  const gerar = async () => {
    const { data, error } = await supabase.rpc("criar_chave_widget");
    if (error) throw error;
    setCopiado("");
    setScript(gerarScript({ url: urlApi, chaveApi, chaveWidget: data as string, site: location.origin }));
    void qc.invalidateQueries({ queryKey: ["widget_chaves"] });
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopiado("sim");
    } catch {
      setCopiado("falhou");
    }
  };

  return (
    <section>
      <h2>Widget no iPhone</h2>
      <p>Sequência, semana, check-in e hábitos na Tela de Início. Tocar num hábito marca; tocar em “Fazer check-in” abre as sete perguntas.</p>
      <ol className="passos">
        <li>Instale o <a href="https://apps.apple.com/app/id1405459188" target="_blank" rel="noreferrer">Scriptable</a> (gratuito, na App Store).</li>
        <li>
          Gere o seu widget e copie o texto.
          <div className="em-linha">
            {!script && <Acao classe="secundario" confirmar={chave.data ? "Gerar outro desconecta o widget atual. Continuar?" : undefined} fazer={gerar}>{chave.data ? "Gerar outro widget" : "Gerar meu widget"}</Acao>}
            {script && <button type="button" className="primario" onClick={() => void copiar()}>{copiado === "sim" ? <><Check size={16} aria-hidden /> Copiado</> : <><Copy size={16} aria-hidden /> Copiar texto do widget</>}</button>}
          </div>
          {copiado === "falhou" && <textarea readOnly aria-label="Texto do widget" rows={4} className="codigo" value={script} onFocus={(e) => e.target.select()} />}
        </li>
        <li>No Scriptable, toque em <strong>+</strong>, cole o texto, dê o nome <strong>PROGRESSO</strong> e toque em ▶ para ver a prévia.</li>
        <li>Na Tela de Início, segure o dedo num espaço vazio, toque em Editar, Adicionar Widget, Scriptable, e escolha o tamanho médio ou grande.</li>
        <li>Segure o dedo no widget, toque em Editar Widget e, em <strong>Script</strong>, escolha PROGRESSO.</li>
      </ol>
      <p className="ajuda">O texto copiado tem uma chave sua: não compartilhe. Ela só vê números e hábitos, nunca suas reflexões ou o diário.</p>
      {chave.data && (
        <p className="ajuda">
          Widget conectado. {chave.data.usado_em ? `Último acesso: ${quando(chave.data.usado_em)}. ` : "Ainda não foi aberto. "}
          <Acao classe="texto" confirmar="Desconectar o widget? Ele para de mostrar seus dados." fazer={async () => {
            const { error } = await supabase.from("widget_chaves").delete().not("criado_em", "is", null);
            if (error) throw error;
            setScript("");
            await qc.invalidateQueries({ queryKey: ["widget_chaves"] });
          }}>Desconectar</Acao>
        </p>
      )}
    </section>
  );
}
