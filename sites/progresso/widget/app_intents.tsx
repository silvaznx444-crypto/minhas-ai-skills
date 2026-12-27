// O que cada botão faz. Roda em segundo plano, sem abrir nenhum app.
import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { cancelar, comecar, marcar, responder, salvar, voltar } from "./nucleo"

function registrar<T>(name: string, fazer: (p: T) => unknown) {
  return AppIntentManager.register<T>({
    name,
    protocol: AppIntentProtocol.AppIntent,
    perform: async (p: T) => {
      try {
        await fazer(p)
      } catch (e) {
        console.log(String(e))
      }
      Widget.reloadAll()
    },
  })
}

export const Comecar = registrar<undefined>("Comecar", comecar)
export const Responder = registrar<{ pergunta: number; valor: string }>("Responder", responder)
export const Salvar = registrar<undefined>("Salvar", salvar)
export const Voltar = registrar<undefined>("Voltar", voltar)
export const Cancelar = registrar<undefined>("Cancelar", cancelar)
export const Marcar = registrar<{ id: string; feito: boolean; tela: string[] }>("Marcar", marcar)
