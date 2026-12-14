/* VOX — endereço do banco (Supabase).
   A publishable key é pública por natureza: pode ficar no site. A secret key nunca entra aqui.
   Sem estes valores, ou quando o navegador não alcança o Supabase (como no link do Claude),
   o painel funciona em modo de exemplo, com os dados guardados só no navegador. */
window.VOX_CONFIG = {
  url: 'https://ebwumtxdftccvzmejlrf.supabase.co',
  key: 'sb_publishable_7HF8J_T-DN3sgblGUBjzkQ_cnr42ijr',
  // Public Key do Mercado Pago (Suas integrações > Credenciais). Também é pública por natureza.
  // O Access Token, que é secreto, fica só no Supabase (Edge Functions > Secrets), nunca aqui.
  mercadoPago: 'APP_USR-226cc21f-e681-4afc-992a-6d3909080314'
};
