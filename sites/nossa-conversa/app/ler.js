// Entende a exportação de uma conversa do WhatsApp (iPhone, em português).
const LRM = '\u200e';

export function interpretar(bruto) {
  const cab = /^\u200e?\[(\d\d)\/(\d\d)\/(\d{4}), (\d\d):(\d\d):(\d\d)\] ([^:]+): ?(.*)$/;
  const msgs = [];
  for (const l of bruto.replace(/\r/g, '').replace(/\n+$/, '').split('\n')) {
    const m = cab.exec(l);
    if (m) msgs.push({ t: Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5], +m[6]) / 1000, quem: m[7], corpo: m[8] });
    else if (msgs.length) msgs.at(-1).corpo += '\n' + l;
    else throw new Error('A primeira linha não parece uma exportação do WhatsApp');
  }
  // O aviso inicial leva o nome do contato; a outra pessoa é quem exportou.
  const contato = msgs[0].quem;
  const nomes = [contato, ...new Set(msgs.map(m => m.quem).filter(q => q !== contato))];
  if (nomes.length !== 2) throw new Error('Esperava 2 pessoas, encontrei ' + nomes.length);

  // t: segundos desde a anterior; a: autor; k: tipo; x: texto; e: índices editados; s: favoritas achadas na conversa
  const d = { nomes, t: [], a: '', k: '', x: [], e: [], s: [] };
  let antes = 0;
  msgs.forEach((m, i) => {
    let [k, x, editada] = classificar(m.corpo);
    let autor = nomes.indexOf(m.quem);
    if (k === 'y') x = x.replace(contato + ' está na sua lista', '{outra} está na sua lista');
    if (k === 'p') { autor = x.startsWith('Você') ? 1 : 0; x = ''; }
    d.t.push(m.t - antes); antes = m.t;
    d.a += autor; d.k += k; d.x.push(x);
    if (editada) d.e.push(i);
  });
  return d;
}

const ANEXO = { STICKER: 's', AUDIO: 'a', PHOTO: 'f', VIDEO: 'v', GIF: 'g' };
const OMITIDO = {
  'vídeo omitido': 'v', 'imagem ocultada': 'o', 'áudio ocultado': 'O', 'recado de vídeo omitido': 'r',
  'figurinha omitida': 's', 'imagem omitida': 'f', 'áudio omitido': 'a', 'GIF omitido': 'g',
};

function classificar(c) {
  let editada = false, m;
  c = c.replace(/ ?\u200e<Mensagem editada>$/, () => { editada = true; return ''; });
  const p = c.lastIndexOf(LRM);
  if (p < 0) return ['t', c, editada];
  const fim = c.slice(p + 1), limpo = c.replaceAll(LRM, ''), legenda = c.slice(0, p).replaceAll(LRM, '').trim();
  if ((m = /^<anexado: \d+-(.*)>$/s.exec(fim))) {
    const tipo = ANEXO[/^([A-Z]+)-\d{4}-/.exec(m[1])?.[1]];
    if (tipo) return [tipo, legenda, editada];
    if (/\.vcf$/.test(m[1])) return ['c', m[1].replace(/\.vcf$/, '').trim(), editada];
    return ['q', m[1], editada];
  }
  if (OMITIDO[fim]) return [OMITIDO[fim], legenda, editada];
  if (/^Ligação de (voz|vídeo)|^A ligação falhou/.test(limpo)) return ['l', limpo, false];
  if (limpo === 'Mensagem apagada') return ['d', '', false];
  if (/fixou uma mensagem\.$/.test(limpo)) return ['p', limpo, false];
  if ((m = /^Localização: (\S+)$/.exec(limpo))) return ['m', m[1], false];
  if (/^As mensagens e ligações são protegidas|está na sua lista de contatos$/.test(limpo)) return ['y', limpo, false];
  return ['t', limpo, editada];
}

// Favoritas achadas na conversa: [posição da favoritada, posição da frase, dúvida]. Só vale se a frase estiver mesmo lá.
export function marcar(d, sementes) {
  d.s = sementes.filter(([alvo, frase]) => alvo < d.x.length && /favorit|vou salvar|print/i.test(d.x[frase] || ''))
    .map(([alvo, frase, duvida]) => [alvo, +d.a[frase], frase, duvida ? 1 : 0]);
  return d;
}

// Aceita o .txt ou o .zip que o WhatsApp gera; do .zip lê só o texto, sem carregar as mídias.
export async function textoDoArquivo(f) {
  if (!/\.zip$/i.test(f.name) && f.type !== 'application/zip') return f.text();
  const pega = async (a, b) => new DataView(await f.slice(a, b).arrayBuffer());
  const ini = Math.max(0, f.size - 65557), fim = await pega(ini, f.size);
  let p = fim.byteLength - 22;
  while (p >= 0 && fim.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw new Error('zip');
  const n = fim.getUint16(p + 10, true), tam = fim.getUint32(p + 12, true), ond = fim.getUint32(p + 16, true);
  const dir = await pega(ond, ond + tam);
  for (let q = 0, k = 0; k < n; k++) {
    const nome = dir.getUint16(q + 28, true), prox = q + 46 + nome + dir.getUint16(q + 30, true) + dir.getUint16(q + 32, true);
    if (/\.txt$/i.test(new TextDecoder().decode(new Uint8Array(dir.buffer, q + 46, nome)))) {
      const onde = dir.getUint32(q + 42, true), cab = await pega(onde, onde + 30);
      const de = onde + 30 + cab.getUint16(26, true) + cab.getUint16(28, true);
      const parte = f.slice(de, de + dir.getUint32(q + 20, true));
      return dir.getUint16(q + 10, true) ? new Response(parte.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : parte.text();
    }
    q = prox;
  }
  throw new Error('zip sem texto');
}
