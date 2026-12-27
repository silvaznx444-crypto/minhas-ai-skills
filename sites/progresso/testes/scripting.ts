// Imitação do app Scripting para os testes: cada entrada roda num contexto novo, como no iPhone, e só o Storage persiste.
import { readFileSync } from "node:fs";
import { transformWithOxc } from "vite";

export type No = { tipo: string; props: Record<string, any>; filhos: unknown[] };
type Botao = { rotulo: string; tocar: () => Promise<void> };
type Servidor = (f: string, corpo: Record<string, unknown>) => Promise<{ ok: boolean; d: unknown }>;
export type Aparelho = { disco: Map<string, unknown>; rede: boolean; avisos: string[]; rodar: (arq: string, g: object) => Promise<any>; conectar: (q: object, aceita: boolean) => Promise<void> };

const codigo = async (arq: string) => {
  const fonte = readFileSync(new URL(`../widget/${arq}`, import.meta.url), "utf8");
  const { code } = await transformWithOxc(fonte, arq, { jsx: { runtime: "classic", pragma: "criarNo" }, sourcemap: false } as never);
  return code
    .replace(/import\s*\{([^}]*)\}\s*from\s*"(?:\.\/)?([^"]+)";?/g, (_, n, m) => `const {${n.replace(/ as /g, ":")}} = await modulo("${m}");`)
    .replace(/export\s*\{([^}]*)\};?/g, "")
    .replace(/export (async function|function|const)/g, "$1");
};

export function criarAparelho(servidor: Servidor, conexao: object): Aparelho {
  const a: Aparelho = {
    disco: new Map<string, unknown>([["conexao", conexao]]), rede: true, avisos: [],
    async rodar(entrada, g) {
      const intents = new Map<string, (p: unknown) => Promise<void>>();
      const cache = new Map<string, Promise<any>>();
      const criarNo = (tipo: any, props: any, ...filhos: any[]): any => {
        const p = { ...props };
        const f = filhos.flat(9).filter((x) => x != null && x !== false);
        return typeof tipo === "function" ? tipo({ ...p, children: f }) : { tipo, props: p, filhos: f };
      };
      const cadeia = (): any => {
        const passos: [string, unknown][] = [];
        const c: any = new Proxy({}, { get: (_, k) => (k === "passos" ? passos : (v: unknown) => (passos.push([String(k), v]), c)) });
        return c;
      };
      const scripting: any = new Proxy({
        modifiers: cadeia, AppIntentProtocol: { AppIntent: 0 }, Widget: (g as any).Widget ?? { reloadAll() {} }, Script: (g as any).Script,
        AppIntentManager: { register: (o: any) => (intents.set(o.name, o.perform), (params: unknown) => ({ name: o.name, params: JSON.parse(JSON.stringify(params ?? null)) })) },
      }, { get: (t: any, k) => t[k] ?? (typeof k === "string" && /^[A-Z]/.test(k) ? k : undefined) });
      const globais: any = {
        criarNo, Storage: {
          get: (k: string) => a.disco.get(k) ?? null,
          set: (k: string, v: unknown) => (a.disco.set(k, JSON.parse(JSON.stringify(v))), true),
          remove: (k: string) => void a.disco.delete(k),
        },
        fetch: async (u: string, i: { body: string }) => {
          if (!a.rede) throw new TypeError("offline");
          const r = await servidor(u.split("/").pop()!, JSON.parse(i.body));
          return { ok: r.ok, json: async () => r.d };
        },
        Dialog: (g as any).Dialog,
      };
      const modulo = (m: string): Promise<any> => {
        if (m === "scripting") return Promise.resolve(scripting);
        if (!cache.has(m)) cache.set(m, (async () => {
          const arq = m === "nucleo" ? "nucleo.ts" : `${m}.tsx`;
          const fonte = readFileSync(new URL(`../widget/${arq}`, import.meta.url), "utf8");
          const nomes = [...fonte.matchAll(/export (?:async function|function|const) (\w+)/g)].map((x) => x[1]);
          const js = (await codigo(arq)).replace(/^iniciar\(\)/m, "return iniciar()");
          const F = (async () => {}).constructor as any;
          return new F(...Object.keys(globais), "modulo", `${js}\nreturn {${nomes}}`)(...Object.values(globais), modulo);
        })());
        return cache.get(m)!;
      };
      await modulo(entrada);
      return intents;
    },
    async conectar(q, aceita) {
      let saiu = false;
      await a.rodar("index", {
        Script: { queryParameters: q, exit: () => { saiu = true; } },
        Dialog: { confirm: async () => aceita, alert: async (o: { message: string }) => void a.avisos.push(o.message) },
      });
      if (!saiu) throw new Error("não encerrou");
    },
  };
  return a;
}

export async function abrirWidget(a: Aparelho, familia: string, tamanho = { width: 364, height: 170 }) {
  let arvore: No | undefined;
  await a.rodar("widget", { Widget: { family: familia, displaySize: tamanho, present: (n: No) => { arvore = n; }, reloadAll() {} } });
  const textos: string[] = [];
  const botoes: Botao[] = [];
  const andar = (n: unknown): string[] => {
    if (typeof n === "string") return [n];
    if (!n || typeof n !== "object") return [];
    const no = n as No;
    const t = no.filhos.flatMap(andar);
    if (no.tipo === "Text") textos.push(t.join(""));
    if (no.tipo === "Button") {
      const { name, params } = no.props.intent;
      botoes.push({ rotulo: no.props.accessibilityLabel ?? t.join(""), tocar: async () => (await a.rodar("app_intents", {})).get(name)(params ?? undefined) });
    }
    return t;
  };
  andar(arvore);
  return { arvore: arvore!, textos, botoes };
}

export async function tocar(a: Aparelho, familia: string, rotulo: string) {
  const b = (await abrirWidget(a, familia)).botoes.find((x) => x.rotulo === rotulo);
  if (!b) throw new Error(`sem botão "${rotulo}"`);
  await b.tocar();
}
