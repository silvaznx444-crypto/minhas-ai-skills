// Datas do app são sempre o dia local da pessoa, no formato AAAA-MM-DD, sem hora nem fuso embutidos.
export const FUSO_PADRAO = "America/Sao_Paulo";

export function diaLocal(fuso: string, agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}
export function horaLocal(fuso: string, agora = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: fuso, hour: "2-digit", hourCycle: "h23" }).format(agora));
}
const utc = (dia: string) => new Date(`${dia}T12:00:00Z`);

export function somar(dia: string, n: number): string {
  const d = utc(dia);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const diferenca = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 86400000);
export const diaDaSemana = (dia: string) => utc(dia).getUTCDay();
export const inicioDaSemana = (dia: string) => somar(dia, -diaDaSemana(dia));
export const intervalo = (de: string, n: number) => Array.from({ length: n }, (_, i) => somar(de, i));
export const diaValido = (s: string | undefined): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime()) && somar(s, 0) === s;

const f = (o: Intl.DateTimeFormatOptions) => {
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...o });
  return (dia: string) => fmt.format(utc(dia));
};
export const porExtenso = f({ weekday: "long", day: "numeric", month: "long" });
export const curta = f({ day: "2-digit", month: "2-digit" });
export const media = f({ day: "numeric", month: "short", year: "numeric" });
export const mesAno = f({ month: "long", year: "numeric" });
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function saudacao(hora: number): string {
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}
