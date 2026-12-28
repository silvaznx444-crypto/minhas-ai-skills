// Guarda um documento criptografado por pessoa (0 e 1). O servidor nunca vê o conteúdo.
import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { TOKEN_SHA256 } from './segredo.mjs';

const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

export default async req => {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!timingSafeEqual(createHash('sha256').update(token).digest(), Buffer.from(TOKEN_SHA256, 'hex'))) return json({ erro: 'senha' }, 401);
  const loja = getStore({ name: 'favoritos', consistency: 'strong' });

  if (req.method === 'GET') {
    const docs = ['0', '1'].map(p => loja.get(p));
    return json(await Promise.all(docs));
  }
  if (req.method === 'PUT') {
    const p = new URL(req.url).searchParams.get('p');
    if (p !== '0' && p !== '1') return json({ erro: 'pessoa' }, 400);
    const { dados } = await req.json().catch(() => ({}));
    if (typeof dados !== 'string' || dados.length > 3e6) return json({ erro: 'dados' }, 400);
    // Se dois aparelhos da mesma pessoa gravarem juntos, quem perdeu reenvia o que faltar na próxima sincronização.
    await loja.set(p, dados);
    return json({ ok: true });
  }
  return json({ erro: 'metodo' }, 405);
};

export const config = { path: '/api/favoritos' };
