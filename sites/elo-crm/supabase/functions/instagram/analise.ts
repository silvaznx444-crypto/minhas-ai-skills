// VOX — análise do perfil do Instagram.
// Recebe o que a API do Instagram devolve (perfil, posts com números, público) e calcula o resumo
// que o painel mostra: alcance, engajamento, melhor formato e horário, público, temas e preços de partida.
// Não fala com a internet: dá para testar com dados de exemplo.

// deno-lint-ignore-file no-explicit-any
type Num = number | null;

const DAY = 864e5;
export const FAIXAS = ['Até 5 mil', '5 a 20 mil', '20 a 50 mil', '50 a 100 mil', 'Mais de 100 mil'];
// Tabela de partida por faixa (mesma do passo a passo): stories (3 telas), reels, combo, tiktok.
const PRECO_FAIXA = [[40, 120, 180, 100], [80, 250, 380, 200], [150, 500, 750, 400], [300, 900, 1400, 700], [500, 1600, 2400, 1200]];
const CPM_REELS = 50;   // R$ por mil pessoas alcançadas: ponto de partida, o criador ajusta
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// Palavras inteiras, com acento (o \b do JavaScript não entende "café").
const palavras = (lista: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${lista})(?![\\p{L}\\p{N}])`, 'giu');
const TEMAS: Record<string, RegExp> = {
  'Gastronomia': palavras('comida|caf[eé]|cafeteria|restaurante|receitas?|hamb[uú]rguer|burger|pizza|doces?|bolos?|food|foodie|gastronomia|almo[cç]o|jantar|lanches?|sorvete|drinks?|cerveja|padaria|brunch|chef|delivery'),
  'Moda': palavras('look|lookdodia|outfit|moda|roupas?|estilo|fashion|vestido|t[eê]nis|brech[oó]|ootd'),
  'Beleza': palavras('make|maquiagem|skincare|cabelos?|unhas?|beleza|beauty|batom|perfumes?|cosm[eé]ticos?|est[eé]tica'),
  'Fitness': palavras('treino|treinos|academia|fitness|corrida|crossfit|muscula[cç][aã]o|pilates|gym|dieta'),
  'Lifestyle': palavras('rotina|vlog|dia a dia|lifestyle|minha vida|organiza[cç][aã]o|autocuidado'),
  'Viagem': palavras('viagem|viajar|trip|travel|praia|hotel|pousada|turismo|passeio|roteiro'),
  'Humor': palavras('humor|com[eé]dia|memes?|piada|engra[cç]ad[oa]|kkk+'),
  'Maternidade': palavras('maternidade|beb[eê]s?|gravidez|gestante|maternar|m[aã]e de primeira viagem'),
  'Pets': palavras('pets?|cachorros?|cachorrinh[oa]|gat[oa]s?|gatinh[oa]s?|dog|petshop'),
  'Casa e decoração': palavras('decora[cç][aã]o|decor|apartamento|reforma|m[oó]veis|casa nova|ap[eê]'),
  'Tecnologia': palavras('tech|tecnologia|celular|iphone|android|gadgets?|computador|notebook|games?|gamer'),
  'Música': palavras('m[uú]sica|cover|banda|cantor[a]?|cantando|viol[aã]o|playlist|ao vivo')
};

export const formatoDe = (p: any): string =>
  p.media_product_type === 'REELS' ? 'Reels' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carrossel' : p.media_type === 'VIDEO' ? 'Vídeo' : 'Foto';
export const faixaDe = (seg: number): number => seg < 5000 ? 0 : seg < 20000 ? 1 : seg < 50000 ? 2 : seg < 100000 ? 3 : 4;
const media = (a: number[]): Num => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const r10 = (n: number): number => Math.max(10, Math.round(n / 10) * 10);
export const gente = (n: number): string => {
  if (n >= 1e6) return (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
  if (n >= 1e4) return Math.round(n / 1e3).toLocaleString('pt-BR') + ' mil';
  if (n >= 1e3) return (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
  return Math.round(n).toLocaleString('pt-BR');
};
const pct = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';

// Dia da semana e parte do dia no fuso do criador.
const quando = (iso: string, fuso: string) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: fuso, weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
  const parts = Object.fromEntries(f.formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const h = +parts.hour;
  const parte = h < 5 ? 'de madrugada' : h < 12 ? 'de manhã' : h < 18 ? 'à tarde' : 'à noite';
  return { dia, parte };
};

// Cada post vira: formato, data, alcance (se houver) e interações.
export const normalizar = (p: any) => {
  const i = p.insights || {};
  const soma = ['likes', 'comments', 'shares', 'saved'].reduce((s, k) => s + (typeof i[k] === 'number' ? i[k] : 0), 0);
  const inter = typeof i.total_interactions === 'number' ? i.total_interactions
    : soma || (p.like_count || 0) + (p.comments_count || 0);
  return {
    id: String(p.id), formato: formatoDe(p), data: p.timestamp, link: p.permalink || null,
    alcance: typeof i.reach === 'number' ? i.reach : null,
    views: typeof i.views === 'number' ? i.views : null,
    inter, legenda: String(p.caption || '')
  };
};

const agrupar = (posts: any[], chave: (p: any) => string, valor: (p: any) => Num) => {
  const g: Record<string, number[]> = {};
  posts.forEach(p => { const v = valor(p); if (v == null) return; (g[chave(p)] = g[chave(p)] || []).push(v); });
  return Object.entries(g).map(([k, v]) => ({ k, n: v.length, m: media(v) as number })).sort((a, b) => b.m - a.m);
};

const publicoDe = (lista: any[] | null | undefined, limpar: (s: string) => string) => {
  if (!lista || !lista.length) return null;
  const tot = lista.reduce((s, x) => s + (x.value || 0), 0);
  if (!tot) return null;
  return lista.map(x => ({ nome: limpar(String((x.dimension_values || [])[0] || '')), pct: Math.round(x.value / tot * 1000) / 10 }))
    .filter(x => x.nome).sort((a, b) => b.pct - a.pct).slice(0, 5);
};
const GENERO: Record<string, string> = { F: 'Mulheres', M: 'Homens', U: 'Não informado' };

export function analisar(entrada: any, agora = Date.now(), fuso = 'America/Sao_Paulo') {
  const perfil = entrada.perfil || {};
  const seg = Number(perfil.followers_count) || 0;
  const todos = (entrada.posts || []).map(normalizar).filter((p: any) => p.data).sort((a: any, b: any) => Date.parse(b.data) - Date.parse(a.data));
  const recentes = todos.filter((p: any) => Date.parse(p.data) > agora - 90 * DAY);
  const posts = recentes.length >= 6 ? recentes : todos.slice(0, 12);
  const comAlcance = posts.filter((p: any) => p.alcance != null);
  const alcanceMedio = media(comAlcance.map((p: any) => p.alcance));
  const interMedia = media(posts.map((p: any) => p.inter));
  const engajamento = seg && interMedia != null ? Math.min(100, Math.round(interMedia / seg * 10000) / 100) : null;

  // Formato: compara pelo alcance; sem alcance, pelas interações.
  const porAlcance = comAlcance.length >= Math.min(4, posts.length);
  const val = (p: any) => porAlcance ? p.alcance : p.inter;
  const formatos = agrupar(posts, p => p.formato, val).map(x => ({ formato: x.k, posts: x.n, media: Math.round(x.m) }));
  const fortes = formatos.filter(f => f.posts >= 2);
  const melhorFormato = fortes[0] || formatos[0] || null;

  const tempos = posts.map((p: any) => Object.assign({}, p, quando(p.data, fuso)));
  const porDiaParte = agrupar(tempos, p => p.dia + '|' + p.parte, val).filter(x => x.n >= 2);
  const porDia = agrupar(tempos, p => String(p.dia), val).filter(x => x.n >= 2);
  const melhorMomento = porDiaParte[0] ? { dia: DIAS[+porDiaParte[0].k.split('|')[0]], parte: porDiaParte[0].k.split('|')[1] }
    : porDia[0] ? { dia: DIAS[+porDia[0].k], parte: null } : null;

  const span = posts.length > 1 ? (Date.parse(posts[0].data) - Date.parse(posts[posts.length - 1].data)) / DAY : 0;
  const porSemana = posts.length > 1 && span > 0 ? Math.round(posts.length / Math.max(1, span / 7) * 10) / 10 : null;

  const pub = entrada.publico || {};
  const publico = {
    cidades: publicoDe(pub.city, s => s.split(',')[0].trim()),
    idades: publicoDe(pub.age, s => s),
    generos: publicoDe(pub.gender, s => GENERO[s] || s)
  };

  // Temas: palavras das legendas e hashtags.
  const texto = todos.slice(0, 40).map((p: any) => p.legenda.replace(/#/g, ' ')).join('\n');
  const temas = Object.entries(TEMAS).map(([t, re]) => ({ t, n: (texto.match(re) || []).length }))
    .filter(x => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3).map(x => x.t);
  const tags: string[] = todos.slice(0, 40).map((p: any) => p.legenda).join(' ').toLowerCase().match(/#[\p{L}\p{N}_]+/gu) || [];
  const conta: Record<string, number> = {};
  tags.forEach(h => { conta[h] = (conta[h] || 0) + 1; });
  const hashtags = Object.entries(conta).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([h]) => h);

  // Preços de partida: alcance médio dos Reels (ou geral) a R$ 50 por mil pessoas, dentro de uma faixa sensata.
  const faixa = faixaDe(seg), tab = PRECO_FAIXA[faixa];
  const reels = comAlcance.filter((p: any) => p.formato === 'Reels');
  const base = (reels.length >= 2 ? media(reels.map((p: any) => p.alcance)) : alcanceMedio) ?? seg * 0.25;
  const reelsPreco = r10(Math.min(tab[1] * 1.8, Math.max(tab[1] * 0.6, base / 1000 * CPM_REELS)));
  const precos = [r10(reelsPreco * 0.33), reelsPreco, r10(reelsPreco * 1.5), r10(reelsPreco * 0.8)];

  const top = [...(porAlcance ? comAlcance : posts)].sort((a: any, b: any) => val(b) - val(a)).slice(0, 3)
    .map((p: any) => ({ formato: p.formato, data: p.data, link: p.link, alcance: p.alcance, inter: p.inter, legenda: p.legenda.slice(0, 90) }));

  // O que o assistente viu, em frases curtas.
  const vistos: string[] = [];
  const seus: Record<string, string> = { Reels: 'seus Reels', Carrossel: 'seus carrosséis', Foto: 'suas fotos', Vídeo: 'seus vídeos' };
  const Seus = (f: string) => seus[f][0].toUpperCase() + seus[f].slice(1);
  if (melhorFormato && porAlcance) {
    const outro = fortes.find(f => f.formato !== melhorFormato.formato);
    const vezes = outro && outro.media ? melhorFormato.media / outro.media : 0;
    vistos.push(vezes >= 1.3
      ? `${Seus(melhorFormato.formato)} alcançam em média ${gente(melhorFormato.media)} pessoas, ${vezes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} vezes mais que ${seus[outro!.formato]}.`
      : `Seus posts alcançam em média ${gente(alcanceMedio || 0)} pessoas.`);
  } else if (melhorFormato) {
    vistos.push(`${Seus(melhorFormato.formato)} são o que mais gera curtidas e comentários.`);
  }
  if (publico.cidades) {
    const c = publico.cidades[0], idade = publico.idades && publico.idades[0];
    const faixaIdade = idade ? (/\+$/.test(idade.nome) ? `${idade.nome.slice(0, -1)} anos ou mais` : `entre ${idade.nome.replace('-', ' e ')} anos`) : '';
    vistos.push(`${pct(c.pct)} do seu público é de ${c.nome}${idade ? `, e a maior parte tem ${faixaIdade}` : ''}.`);
  } else if (seg < 100) {
    vistos.push('O Instagram só mostra de onde é o seu público a partir de 100 seguidores.');
  }
  if (melhorMomento) vistos.push(`Posts de ${melhorMomento.dia}${melhorMomento.parte ? ' ' + melhorMomento.parte : ''} costumam alcançar mais gente.`);
  if (engajamento != null) vistos.push(`Sua taxa de engajamento é de ${pct(engajamento)}: curtidas, comentários, salvamentos e compartilhamentos por seguidor, em média por post.`);
  if (!posts.length) vistos.push('Ainda não há posts para analisar. Depois das primeiras publicações, atualize a análise no painel.');

  return {
    versao: 1,
    username: perfil.username || null,
    nome: perfil.name || null,
    bio: perfil.biography || null,
    tipo_conta: perfil.account_type || null,
    seguidores: seg,
    seguindo: Number(perfil.follows_count) || 0,
    posts_total: Number(perfil.media_count) || 0,
    posts_analisados: posts.length,
    com_alcance: comAlcance.length,
    faixa: FAIXAS[faixa],
    alcance_medio: alcanceMedio != null ? Math.round(alcanceMedio) : null,
    interacoes_media: interMedia != null ? Math.round(interMedia) : null,
    engajamento,
    por_semana: porSemana,
    formatos,
    melhor_formato: melhorFormato && melhorFormato.formato,
    melhor_momento: melhorMomento,
    publico,
    temas,
    hashtags,
    usa: [...new Set(posts.map((p: any) => p.formato === 'Reels' || p.formato === 'Vídeo' ? 'Reels' : 'Fotos'))],
    precos,
    top,
    vistos: vistos.slice(0, 4)
  };
}
