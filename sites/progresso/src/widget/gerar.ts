import modelo from "./progresso.scriptable.js?raw";

export function gerarScript(v: { url: string; chaveApi: string; chaveWidget: string; site: string }) {
  return modelo
    .replace("__URL__", v.url).replace("__CHAVE_API__", v.chaveApi)
    .replace("__CHAVE_WIDGET__", v.chaveWidget).replace("__SITE__", v.site);
}
