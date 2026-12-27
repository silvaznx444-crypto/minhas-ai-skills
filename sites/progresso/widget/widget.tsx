import { AccessoryWidgetBackground, Button, HStack, Image, RoundedRectangle, Spacer, Text, VStack, Widget, ZStack, modifiers } from "scripting"
import { Cancelar, Comecar, Marcar, Responder, Salvar, Voltar } from "./app_intents"
import { type Andamento, PERGUNTAS, type Resumo, andamento, carregar, falhou, linhas } from "./nucleo"

const GRAFITE = "#20211F"
const PAPEL = "#F5F3ED"
const OLIVA = "#A9B299"
const SUAVE = "rgba(245,243,237,0.7)"
const APAGADO = "rgba(245,243,237,0.18)"

const cheio = { maxWidth: "infinity", maxHeight: "infinity" }
const dias = (n: number) => (n === 1 ? "dia seguido" : "dias seguidos")
const semMovimento = { buttonStyle: "plain" }

function Caixa({ cor, altura, raio = 10, children }: any) {
  return (
    <HStack spacing={6} modifiers={modifiers().frame({ maxWidth: "infinity", minHeight: altura, maxHeight: altura }).background(<RoundedRectangle cornerRadius={raio} fill={cor} />)}>
      {children}
    </HStack>
  )
}

function Numeros({ d }: { d: Resumo }) {
  const dow = new Date(`${d.hoje}T12:00:00Z`).getUTCDay()
  return (
    <VStack alignment="leading" spacing={8}>
      <HStack alignment="lastTextBaseline" spacing={5}>
        <Text font={34} fontWeight="semibold" fontDesign="rounded" foregroundStyle={PAPEL} contentTransition="numericText">{String(d.sequencia)}</Text>
        <Text font={13} foregroundStyle={SUAVE} lineLimit={1} minScaleFactor={0.8}>{dias(d.sequencia)}</Text>
      </HStack>
      <HStack spacing={4}>
        {d.semana.map((feito, i) =>
          !feito && i === dow
            ? <RoundedRectangle cornerRadius={2.5} stroke={{ shapeStyle: OLIVA, strokeStyle: { lineWidth: 1 } }} frame={{ width: 14, height: 7 }} />
            : <RoundedRectangle cornerRadius={2.5} fill={feito ? OLIVA : APAGADO} frame={{ width: 14, height: 7 }} />)}
      </HStack>
    </VStack>
  )
}

function Checkin({ d }: { d: Resumo }) {
  if (d.checkin) return (
    <Caixa cor={APAGADO} altura={36}>
      <Image systemName="checkmark" font={12} foregroundStyle={OLIVA} />
      <Text font={13} fontWeight="semibold" foregroundStyle={PAPEL} lineLimit={1}>Check-in feito</Text>
    </Caixa>
  )
  return (
    <Button intent={Comecar(undefined)} {...semMovimento}>
      <Caixa cor={PAPEL} altura={36}>
        <Text font={13} fontWeight="semibold" foregroundStyle={GRAFITE} lineLimit={1}>Fazer check-in</Text>
      </Caixa>
    </Button>
  )
}

function Habitos({ d, n, altura }: { d: Resumo; n: number; altura: number }) {
  const lista = linhas(d, n)
  const tela = lista.map((h) => h.id)
  if (!lista.length) return <Text font={13} foregroundStyle={SUAVE}>{d.habitos.length ? "Todos os hábitos de hoje estão marcados." : "Nenhum hábito ativo."}</Text>
  return (
    <VStack alignment="leading" spacing={0}>
      {lista.map((h) => (
        <Button intent={Marcar({ id: h.id, feito: !h.feito, tela })} {...semMovimento}>
          <HStack spacing={8} modifiers={modifiers().frame({ maxWidth: "infinity", minHeight: altura, maxHeight: altura, alignment: "leading" }).contentShape("rect")}>
            <Image systemName={h.feito ? "checkmark.circle.fill" : "circle"} font={18} foregroundStyle={OLIVA} />
            <Text font={13} foregroundStyle={h.feito ? SUAVE : PAPEL} lineLimit={2} multilineTextAlignment="leading" minScaleFactor={0.85}>{h.titulo}</Text>
          </HStack>
        </Button>
      ))}
    </VStack>
  )
}

function Icone({ intent, nome, rotulo }: any) {
  return (
    <Button intent={intent} accessibilityLabel={rotulo} {...semMovimento}>
      <Image systemName={nome} font={14} foregroundStyle={SUAVE} modifiers={modifiers().frame({ width: 32, height: 28 }).contentShape("rect")} />
    </Button>
  )
}

// No tamanho pequeno a pergunta inteira não cabe.
const CURTAS: Record<string, string> = { brincadeiras: "Controlei brincadeiras fora de hora?" }
const OPCOES = [["sim", "Sim"], ["parcial", "Parcialmente"], ["nao", "Não"]]

function Perguntas({ a, pequeno }: { a: Andamento; pequeno: boolean }) {
  const i = a.respostas.length
  if (i === PERGUNTAS.length) return (
    <VStack alignment="leading" spacing={10} frame={cheio}>
      <Text font={pequeno ? 14 : 16} fontWeight="semibold" foregroundStyle={PAPEL}>O check-in ainda não foi salvo</Text>
      <Text font={13} foregroundStyle={SUAVE} lineLimit={2}>Suas respostas estão guardadas aqui.</Text>
      <Button intent={Salvar(undefined)} {...semMovimento}>
        <Caixa cor={PAPEL} altura={36}><Text font={13} fontWeight="semibold" foregroundStyle={GRAFITE}>Tentar de novo</Text></Caixa>
      </Button>
    </VStack>
  )
  const botoes = OPCOES.map(([valor, nome]) => (
    <Button intent={Responder({ pergunta: i, valor })} {...semMovimento}>
      <Caixa cor={APAGADO} altura={pequeno ? 24 : 42} raio={pequeno ? 7 : 11}>
        <Text font={pequeno ? 12 : 14} fontWeight="semibold" foregroundStyle={PAPEL} lineLimit={1} minScaleFactor={0.8}>{nome}</Text>
      </Caixa>
    </Button>
  ))
  if (pequeno) return (
    <VStack alignment="leading" spacing={4} frame={cheio}>
      <Text font={13} fontWeight="semibold" foregroundStyle={PAPEL} lineLimit={3} minScaleFactor={0.8}>{CURTAS[PERGUNTAS[i][0]] ?? PERGUNTAS[i][1]}</Text>
      <Spacer minLength={0} />
      {botoes}
    </VStack>
  )
  return (
    <VStack alignment="leading" spacing={4} frame={cheio}>
      <HStack spacing={4}>
        <Text font={13} foregroundStyle={SUAVE}>{`${i + 1} de ${PERGUNTAS.length}`}</Text>
        <Spacer />
        {i > 0 ? <Icone intent={Voltar(undefined)} nome="chevron.left" rotulo="Pergunta anterior" /> : null}
        <Icone intent={Cancelar(undefined)} nome="xmark" rotulo="Cancelar check-in" />
      </HStack>
      <Text font={17} fontWeight="semibold" foregroundStyle={PAPEL} lineLimit={2} minScaleFactor={0.8} multilineTextAlignment="leading">{PERGUNTAS[i][1]}</Text>
      <Spacer minLength={0} />
      <HStack spacing={8}>{botoes}</HStack>
    </VStack>
  )
}

function Conteudo({ d, familia }: { d: Resumo | { aviso: string }; familia: string }) {
  if ("aviso" in d) return (
    <VStack alignment="leading" spacing={8} frame={{ ...cheio, alignment: "topLeading" }}>
      <Text font={12} fontWeight="semibold" foregroundStyle={SUAVE}>PROGRESSO</Text>
      <Text font={14} foregroundStyle={PAPEL}>{d.aviso}</Text>
    </VStack>
  )
  const a = andamento()
  if (a) return <Perguntas a={a} pequeno={familia === "systemSmall"} />

  const feitos = d.habitos.filter((h) => h.feito).length
  const erro = falhou() ? "Sem conexão, tente de novo" : null
  if (familia === "systemSmall") return (
    <VStack alignment="leading" spacing={0} frame={{ ...cheio, alignment: "leading" }}>
      <Numeros d={d} />
      <Spacer minLength={0} />
      {erro ? <Text font={11} foregroundStyle={SUAVE} lineLimit={1} minScaleFactor={0.8}>{erro}</Text> : null}
      <Checkin d={d} />
    </VStack>
  )
  if (familia === "systemMedium") return (
    <HStack alignment="top" spacing={16} frame={cheio}>
      <VStack alignment="leading" spacing={0} frame={{ width: 124 }}>
        <Numeros d={d} />
        <Spacer minLength={0} />
        {erro ? <Text font={11} foregroundStyle={SUAVE} lineLimit={2}>{erro}</Text> : null}
        <Checkin d={d} />
      </VStack>
      <VStack alignment="leading" frame={{ ...cheio, alignment: "leading" }}><Habitos d={d} n={3} altura={40} /></VStack>
    </HStack>
  )
  const rodape = erro ?? (d.desafio ? (d.desafio > 7 ? "Avaliar os 7 dias" : `Desafio: dia ${d.desafio} de 7`) : null)
  return (
    <VStack alignment="leading" spacing={0} frame={{ ...cheio, alignment: "topLeading" }}>
      <HStack alignment="center" spacing={16}><Numeros d={d} /><Checkin d={d} /></HStack>
      <Spacer minLength={12} />
      <HStack>
        <Text font={14} fontWeight="semibold" foregroundStyle={PAPEL}>Hábitos de hoje</Text>
        <Spacer />
        <Text font={13} foregroundStyle={SUAVE}>{`${feitos} de ${d.habitos.length}`}</Text>
      </HStack>
      <Habitos d={d} n={5} altura={38} />
      <Spacer minLength={0} />
      {rodape ? <Text font={12} foregroundStyle={SUAVE}>{rodape}</Text> : null}
    </VStack>
  )
}

function Bloqueada({ d, familia }: { d: Resumo | { aviso: string }; familia: string }) {
  if ("aviso" in d) return <Text font={12}>{familia === "accessoryCircular" ? "–" : d.aviso}</Text>
  if (familia === "accessoryCircular") return (
    <ZStack>
      <AccessoryWidgetBackground />
      <VStack spacing={0}>
        <Text font={22} fontWeight="semibold" fontDesign="rounded">{String(d.sequencia)}</Text>
        <Text font={10}>{d.checkin ? "feito" : "dias"}</Text>
      </VStack>
    </ZStack>
  )
  const estado = d.checkin ? "Check-in feito" : "Check-in pendente"
  if (familia === "accessoryInline") return <Text>{estado}</Text>
  return (
    <VStack alignment="leading">
      <Text font={14} fontWeight="semibold">{estado}</Text>
      <Text font={13}>{`${d.sequencia} ${dias(d.sequencia)}`}</Text>
    </VStack>
  )
}

async function iniciar() {
  const d = await carregar()
  const familia = String(Widget.family)
  const { width, height } = Widget.displaySize
  Widget.present(
    familia.startsWith("accessory")
      ? <Bloqueada d={d} familia={familia} />
      : <VStack modifiers={modifiers().padding(16).frame({ width, height }).widgetBackground(GRAFITE)}><Conteudo d={d} familia={familia} /></VStack>,
    { reloadPolicy: { policy: "after", date: new Date(Date.now() + 15 * 60 * 1000) } },
  )
}

iniciar()
