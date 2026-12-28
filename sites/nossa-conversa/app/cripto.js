// A senha nunca sai do aparelho: dela nascem a chave que abre a conversa e o token que libera os favoritos.
const te = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

export async function derivar(senha, sal) {
  const s = senha.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const base = await crypto.subtle.importKey('raw', te.encode(s), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal), iterations: 600000 }, base, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits', 'deriveKey']);
  const info = i => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: te.encode(i) });
  return {
    chave: await crypto.subtle.deriveKey(info('conversa'), hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    token: hex(await crypto.subtle.deriveBits(info('favoritos'), hk, 256)),
  };
}

export async function cifrar(chave, dados) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, dados));
  const r = new Uint8Array(12 + c.length);
  r.set(iv); r.set(c, 12);
  return r;
}

export async function decifrar(chave, b) {
  b = new Uint8Array(b);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, chave, b.subarray(12)));
}
