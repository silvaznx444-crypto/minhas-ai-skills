// Lê a exportação do WhatsApp e gera:
//   privado/conversa.html  arquivo único, abre direto no navegador (sem senha, favoritos só no aparelho)
//   privado/site/          site para publicar: conversa e foto criptografadas com a senha
// Uso: node gerar.mjs [--senha "frase longa"]   (sem --senha, usa ou cria privado/senha.txt)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { derivar, cifrar } from './app/cripto.js';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const priv = aqui + 'privado/';
const LRM = '\u200e';

function interpretar(bruto) {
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

function senhaNova() {
  const c = 'bcdfgjlmnprstv', v = 'aeiou', um = s => s[randomInt(s.length)];
  return Array.from({ length: 4 }, () => um(c) + um(v) + um(c) + um(v) + um(c) + um(v)).join(' ');
}

const sha = (...p) => p.reduce((h, x) => h.update(x), createHash('sha256')).digest('hex');
const le = f => readFileSync(aqui + f);
const txt = f => le(f).toString();
const troca = (s, a, b) => { if (!s.includes(a)) throw new Error('Marcador sumiu: ' + a); return s.replace(a, () => b); };

const dados = interpretar(txt('privado/conversa.txt'));
if (existsSync(priv + 'encontradas.json')) {
  for (const { frase, alvo, duvida } of JSON.parse(txt('privado/encontradas.json'))) {
    dados.s.push([alvo, +dados.a[frase], frase, duvida ? 1 : 0]);
    console.log(`  "${dados.x[frase]}" -> [${dados.k[alvo]}] ${dados.x[alvo].slice(0, 60)}`);
  }
}
const cont = {};
for (const k of dados.k) cont[k] = (cont[k] || 0) + 1;
console.log(dados.k.length, 'mensagens', cont);

const gz = gzipSync(JSON.stringify(dados), { level: 9 });
const foto = le('privado/foto.webp');
const modelo = txt('app/index.html'), css = txt('app/app.css');
const js = txt('app/cripto.js').replace(/^export /gm, '') + txt('app/app.js').replace(/^import .*$/gm, '');

// Versão em arquivo único
let uno = troca(modelo, '<link rel="stylesheet" href="app.css">', `<style>${css}</style>`)
  .replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '');
uno = troca(uno, '<script type="module" src="app.js"></script>',
  `<script type="text/plain" id="d-conversa">${gz.toString('base64')}</script>
<script type="text/plain" id="d-foto">${foto.toString('base64')}</script>
<script type="module">${js}</script>`);
writeFileSync(priv + 'conversa.html', uno);

// Versão para publicar
const pos = process.argv.indexOf('--senha');
const senha = (pos > 0 ? process.argv[pos + 1] : existsSync(priv + 'senha.txt') ? txt('privado/senha.txt') : senhaNova() || '').trim();
if (senha.length < 16) throw new Error('Use uma senha com pelo menos 16 letras');
writeFileSync(priv + 'senha.txt', senha + '\n', { mode: 0o600 });
const sal = existsSync(priv + 'sal.txt') ? txt('privado/sal.txt') : randomBytes(16).toString('hex');
writeFileSync(priv + 'sal.txt', sal);
const { chave, token } = await derivar(senha, sal);

const site = priv + 'site/';
rmSync(site + 'publico', { recursive: true, force: true });
mkdirSync(site, { recursive: true });
cpSync(aqui + 'app', site + 'publico', { recursive: true });
cpSync(aqui + 'servidor', site, { recursive: true });
writeFileSync(site + 'publico/conversa.bin', await cifrar(chave, gz));
writeFileSync(site + 'publico/foto.bin', await cifrar(chave, foto));
const versao = sha(gz, foto, js, css, modelo, senha).slice(0, 12);
writeFileSync(site + 'publico/config.json', JSON.stringify({ sal, versao }));
writeFileSync(site + 'publico/sw.js', troca(txt('app/sw.js'), 'VERSAO', versao));
writeFileSync(site + 'netlify/functions/segredo.mjs', `export const TOKEN_SHA256 = '${sha(token)}';\n`);
console.log(`ok: privado/conversa.html (${(uno.length / 1e6).toFixed(1)} MB) e privado/site/`);
