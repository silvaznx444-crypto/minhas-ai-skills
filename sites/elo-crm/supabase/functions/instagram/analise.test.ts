// Testes da análise com dados de exemplo.  Rodar:  deno test supabase/functions/instagram/
// deno-lint-ignore-file no-explicit-any
import { analisar, faixaDe, gente } from './analise.ts';

const ok = (cond: unknown, msg: string) => { if (!cond) throw new Error(msg); };
const AGORA = Date.parse('2026-12-13T15:00:00Z');

// 14 posts em 8 semanas: Reels de quinta à noite vão melhor, fotos vão pior.
const posts: any[] = [];
for (let s = 0; s < 7; s++) {
  // quinta, 21h em São Paulo = sexta 00h UTC
  posts.push({ id: 'r' + s, media_type: 'VIDEO', media_product_type: 'REELS', timestamp: new Date(Date.parse('2026-12-11T00:00:00Z') - s * 7 * 864e5).toISOString(),
    caption: 'Hambúrguer novo no centro! #comida #ribeiraopreto', permalink: 'https://instagram.com/p/r' + s,
    insights: { reach: 5000 + s * 100, views: 9000, likes: 400, comments: 20, shares: 15, saved: 25, total_interactions: 460 } });
  // segunda, 10h em São Paulo = 13h UTC
  posts.push({ id: 'f' + s, media_type: s % 2 ? 'CAROUSEL_ALBUM' : 'IMAGE', media_product_type: 'FEED', timestamp: new Date(Date.parse('2026-12-07T13:00:00Z') - s * 7 * 864e5).toISOString(),
    caption: 'Café da manhã com as amigas ☕ #cafe', insights: { reach: 1500, likes: 150, comments: 8, shares: 2, saved: 5 } });
}
const base = {
  perfil: { username: 'ana.lima', name: 'Ana Lima', followers_count: 12000, follows_count: 600, media_count: 210, account_type: 'MEDIA_CREATOR' },
  posts,
  publico: {
    city: [{ dimension_values: ['Ribeirão Preto, São Paulo (state)'], value: 4200 }, { dimension_values: ['São Paulo, São Paulo (state)'], value: 1800 }, { dimension_values: ['Sertãozinho, São Paulo (state)'], value: 600 }],
    age: [{ dimension_values: ['25-34'], value: 5000 }, { dimension_values: ['18-24'], value: 3000 }, { dimension_values: ['65+'], value: 200 }],
    gender: [{ dimension_values: ['F'], value: 7000 }, { dimension_values: ['M'], value: 4500 }]
  }
};

Deno.test('perfil completo', () => {
  const r = analisar(base, AGORA);
  ok(r.faixa === '5 a 20 mil', 'faixa ' + r.faixa);
  ok(r.posts_analisados === 14 && r.com_alcance === 14, 'posts ' + r.posts_analisados);
  ok(r.melhor_formato === 'Reels', 'melhor formato ' + r.melhor_formato);
  ok(r.melhor_momento && r.melhor_momento.dia === 'quinta' && r.melhor_momento.parte === 'à noite', 'momento ' + JSON.stringify(r.melhor_momento));
  ok(r.publico.cidades && r.publico.cidades[0].nome === 'Ribeirão Preto' && r.publico.cidades[0].pct === 63.6, 'cidade ' + JSON.stringify(r.publico.cidades));
  ok(r.publico.generos && r.publico.generos[0].nome === 'Mulheres', 'genero');
  ok(r.temas.includes('Gastronomia'), 'temas ' + r.temas);
  ok(r.hashtags[0] === '#comida', 'hashtags ' + r.hashtags);
  ok(r.precos.join() === '90,270,410,220', 'precos ' + r.precos);
  ok(r.engajamento! > 2 && r.engajamento! < 3, 'engajamento ' + r.engajamento);
  ok(r.usa.includes('Reels') && r.usa.includes('Fotos'), 'usa');
  ok(r.vistos[0] === 'Seus Reels alcançam em média 5,3 mil pessoas, 3,5 vezes mais que suas fotos.', 'visto 1: ' + r.vistos[0]);
  ok(r.vistos[1] === '63,6% do seu público é de Ribeirão Preto, e a maior parte tem entre 25 e 34 anos.', 'visto 2: ' + r.vistos[1]);
  ok(r.vistos[2] === 'Posts de quinta à noite costumam alcançar mais gente.', 'visto 3: ' + r.vistos[2]);
  ok(r.por_semana! >= 1.8 && r.por_semana! <= 2.2, 'por semana ' + r.por_semana);
});

Deno.test('sem números de alcance (sem permissão de insights)', () => {
  const r = analisar({ perfil: base.perfil, posts: posts.map(p => ({ ...p, insights: undefined, like_count: 100, comments_count: 5 })) }, AGORA);
  ok(r.alcance_medio === null && r.com_alcance === 0, 'sem alcance');
  ok(r.interacoes_media === 105, 'interacoes ' + r.interacoes_media);
  ok(r.precos[1] >= 150 && r.precos[1] <= 450, 'preço dentro da faixa ' + r.precos);
  ok(!r.vistos.some((v: string) => /alcançam em média/.test(v)), 'não inventa alcance');
  ok(r.publico.cidades === null, 'sem público');
});

Deno.test('conta nova, sem posts e poucos seguidores', () => {
  const r = analisar({ perfil: { username: 'novo', followers_count: 40, media_count: 0 }, posts: [] }, AGORA);
  ok(r.posts_analisados === 0 && r.melhor_formato === null && r.engajamento === null, 'vazio');
  ok(r.vistos.some((v: string) => /100 seguidores/.test(v)) && r.vistos.some((v: string) => /Ainda não há posts/.test(v)), 'avisos ' + r.vistos);
  ok(r.precos.every((x: number) => x >= 10), 'precos minimos ' + r.precos);
});

Deno.test('público mais velho', () => {
  const r = analisar({ ...base, publico: { city: [{ dimension_values: ['Franca, São Paulo (state)'], value: 5 }], age: [{ dimension_values: ['65+'], value: 5 }] } }, AGORA);
  ok(r.vistos[1] === '100% do seu público é de Franca, e a maior parte tem 65 anos ou mais.', 'idade: ' + r.vistos[1]);
});

Deno.test('ajudantes', () => {
  ok(faixaDe(4999) === 0 && faixaDe(5000) === 1 && faixaDe(150000) === 4, 'faixas');
  ok(gente(950) === '950' && gente(5300) === '5,3 mil' && gente(18400) === '18 mil' && gente(1250000) === '1,3 mi', 'gente ' + [gente(950), gente(5300), gente(18400), gente(1250000)]);
});
