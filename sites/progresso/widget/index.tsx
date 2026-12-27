// Abre pelo botão "Conectar" do PROGRESSO, que traz a chave da conta.
import { Script, Widget } from "scripting"
import { conectar, conexao, resumo } from "./nucleo"

async function iniciar() {
  const { url, api, chave, site } = Script.queryParameters as Record<string, string>
  const atual = conexao()
  if (chave && url && api && chave !== atual?.chave) {
    if (atual && !(await Dialog.confirm({ title: "PROGRESSO", message: `Conectar o widget à conta de ${site}? A conexão atual será trocada.`, cancelLabel: "Cancelar", confirmLabel: "Conectar" }))) return
    conectar({ url, api, chave, site })
  }
  let message = "Abra o PROGRESSO em Configurações, Widget no iPhone, e toque em Conectar."
  if (conexao()) {
    try {
      await resumo()
      message = "Widget conectado. Agora adicione o widget do Scripting na Tela de Início e escolha PROGRESSO."
    } catch (e) {
      message = (e as { cancelada?: boolean }).cancelada ? "Esta conexão foi cancelada. Conecte de novo pelo PROGRESSO." : "Sem conexão agora. Tente de novo em instantes."
    }
  }
  Widget.reloadAll()
  await Dialog.alert({ title: "PROGRESSO", message, buttonLabel: "OK" })
}

iniciar().finally(() => Script.exit())
