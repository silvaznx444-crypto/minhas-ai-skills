// Lê a exportação do WhatsApp e gera:
//   privado/conversa.html  arquivo único, abre direto no navegador (sem senha, favoritos só no aparelho)
//   privado/artefato.html só um trecho da conversa; a inteira a pessoa abre do próprio arquivo, dentro da página
//   privado/site/          site para publicar: conversa e foto criptografadas com a senha
// Uso: node gerar.mjs [--senha "frase longa"]   (sem --senha, usa ou cria privado/senha.txt)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { derivar, cifrar } from './app/cripto.js';
import { interpretar, marcar } from './app/ler.js';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const priv = aqui + 'privado/';

function senhaNova() {
  const c = 'bcdfgjlmnprstv', v = 'aeiou', um = s => s[randomInt(s.length)];
  return Array.from({ length: 4 }, () => um(c) + um(v) + um(c) + um(v) + um(c) + um(v)).join(' ');
}

const sha = (...p) => p.reduce((h, x) => h.update(x), createHash('sha256')).digest('hex');
const le = f => readFileSync(aqui + f);
const txt = f => le(f).toString();
const troca = (s, a, b) => { if (!s.includes(a)) throw new Error('Marcador sumiu: ' + a); return s.replace(a, () => b); };

const dados = interpretar(txt('privado/conversa.txt'));
const sementes = existsSync(priv + 'encontradas.json')
  ? JSON.parse(txt('privado/encontradas.json')).map(({ alvo, frase, duvida }) => [alvo, frase, duvida ? 1 : 0]) : [];
marcar(dados, sementes);
console.log(dados.s.length, 'favoritas achadas de', sementes.length);
const cont = {};
for (const k of dados.k) cont[k] = (cont[k] || 0) + 1;
console.log(dados.k.length, 'mensagens', cont);

const gz = gzipSync(JSON.stringify(dados), { level: 9 });
const foto = le('privado/foto.webp');
const modelo = txt('app/index.html'), css = txt('app/app.css');
const js = txt('app/cripto.js').replace(/^export /gm, '') + txt('app/ler.js').replace(/^export /gm, '') + txt('app/app.js').replace(/^import .*$/gm, '');

// Versões em arquivo único
function unico(miolo, extra = '') {
  const u = troca(modelo, '<link rel="stylesheet" href="app.css">', `<style>${css}</style>`)
    .replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '');
  return troca(u, '<script type="module" src="app.js"></script>',
    `<script type="text/plain" id="d-conversa">${miolo.toString('base64')}</script>
<script type="text/plain" id="d-foto">${foto.toString('base64')}</script>
${extra}<script type="module">${js}</script>`);
}
const uno = unico(gz);
writeFileSync(priv + 'conversa.html', uno);

if (existsSync(priv + 'trecho.json')) {
  // trecho.json: [[primeira, última], ...], posições a partir de 0
  const idx = JSON.parse(txt('privado/trecho.json')).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k));
  const novo = new Map(idx.map((v, k) => [v, k])), abs = [];
  dados.t.reduce((s, x, k) => (abs[k] = s + x), 0);
  const tr = { nomes: dados.nomes, t: idx.map((v, k) => abs[v] - (k ? abs[idx[k - 1]] : 0)), a: '', k: '', x: idx.map(v => dados.x[v]),
    e: dados.e.filter(v => novo.has(v)).map(v => novo.get(v)), s: dados.s.filter(s => novo.has(s[0]) && novo.has(s[2])).map(([a, q, f, d]) => [novo.get(a), q, novo.get(f), d]) };
  for (const v of idx) { tr.a += dados.a[v]; tr.k += dados.k[v]; }
  const meta = '<title>Nossa conversa</title>\n<meta name="claude:search" content="App particular para reler uma conversa de WhatsApp a dois, com aparência de iPhone: balões, papel de parede, pesquisa, calendário e mensagens favoritas com anotação do que cada pessoa sentiu. Abre em um trecho; a conversa inteira é lida do arquivo exportado e fica só no navegador.">';
  let art = troca(unico(gzipSync(JSON.stringify(tr), { level: 9 }), `<script type="application/json" id="d-sementes">${JSON.stringify(sementes)}</script>\n`), '<title>Nossa conversa</title>', meta);
  art = troca(art, '<html lang="pt-BR">', '<html lang="pt-BR" data-artefato>');
  writeFileSync(priv + 'artefato.html', art);
  console.log(`ok: privado/artefato.html (${(art.length / 1e3).toFixed(0)} kB, ${idx.length} mensagens, ${tr.s.length} favoritas)`);
}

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
