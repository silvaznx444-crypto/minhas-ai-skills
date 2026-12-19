/* VOX — ligação com o banco (Supabase).
   O painel.js usa para cadastro, login e perfil; o app.js, para as telas.
   Sem config, dentro de outra página (link do Claude) ou com ?demo, VOXDB.online fica false
   e o painel segue no modo de exemplo. */
{
  const CFG = window.VOX_CONFIG || {};
  const DAY = 864e5;
  const DB = window.VOXDB = { online: false };
  let sb = null, me = null, lastPrecos = '';

  // Links dos e-mails (confirmar conta, criar senha nova) voltam com o resultado no endereço.
  const back = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1));
  DB.landing = back.get('error_description') || back.get('error') ? 'erro' : back.get('access_token') ? (back.get('type') || 'signup') : '';
  DB.landingError = back.get('error_code') === 'otp_expired'
    ? 'Esse link expirou. Entre com seu e-mail e senha, ou peça um link novo.'
    : 'Não deu para abrir esse link. Entre com seu e-mail e senha.';

  // Dentro de outra página (como o link do Claude, que bloqueia conexões externas) ou com ?demo
  // no endereço, fica no modo de exemplo. No site de verdade, fala sempre com o banco: se a internet
  // cair, cada ação mostra o erro em vez de fingir que salvou.
  const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  DB.ready = (async () => {
    if (!CFG.url || !CFG.key || !window.supabase || framed || /[?&]demo\b/.test(location.search)) return false;
    try {
      sb = window.supabase.createClient(CFG.url, CFG.key, {
        auth: { storageKey: 'vox-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      await sb.auth.getSession();   // espera ler o link do e-mail, se houver
    } catch (e) { /* sessão ilegível: segue sem ela */ }
    if (DB.landing && /access_token|error/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    DB.online = !!sb;
    return DB.online;
  })();

  /* ---------- mensagens de erro em português ---------- */
  const CODES = {
    user_already_exists: 'Já existe uma conta com esse e-mail. Entre com sua senha.',
    email_exists: 'Já existe uma conta com esse e-mail. Entre com sua senha.',
    invalid_credentials: 'E-mail ou senha incorretos.',
    email_not_confirmed: 'Confirme seu e-mail antes de entrar: o link está na sua caixa de entrada.',
    weak_password: 'Escolha uma senha mais forte, com pelo menos 8 caracteres.',
    over_email_send_rate_limit: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
    over_request_rate_limit: 'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
    email_address_invalid: 'Esse e-mail não foi aceito. Confira se está certo.',
    signup_disabled: 'Os cadastros estão fechados no momento.',
    email_address_not_authorized: 'Não deu para mandar o e-mail para esse endereço agora. Tente de novo mais tarde.',
    same_password: 'A senha nova precisa ser diferente da anterior.'
  };
  const TEXT = [
    [/already registered|already exists/i, CODES.user_already_exists],
    [/invalid login credentials/i, CODES.invalid_credentials],
    [/email not confirmed/i, CODES.email_not_confirmed],
    [/password/i, CODES.weak_password],
    [/rate limit|security purposes|too many/i, CODES.over_request_rate_limit],
    [/bucket not found|banner_url/i, 'As fotos do perfil ainda não foram ligadas no servidor. Tente de novo mais tarde.'],
    [/payload too large|maximum allowed size|exceeded the maximum|file size/i, 'Essa imagem é grande demais. Escolha outra.'],
    [/mime type|invalid_mime/i, 'Use uma imagem JPG, PNG ou WebP.'],
    [/failed to fetch|networkerror|load failed|network/i, 'Sem conexão com o servidor. Confira sua internet e tente de novo.'],
    [/jwt|not authenticated|refresh token/i, 'Sua sessão terminou. Entre de novo.']
  ];
  DB.human = err => {
    if (!err) return 'Algo deu errado. Tente de novo.';
    console.warn('[VOX]', err.code || '', err.message || err);   // detalhe para quem for investigar
    if (err.code === 'P0001' && err.message) return err.message;   // regras do banco já vêm em português
    if (CODES[err.code]) return CODES[err.code];
    const m = err.message || String(err), hit = TEXT.find(([re]) => re.test(m));
    return hit ? hit[1] : 'Não deu para salvar agora. Tente de novo em instantes.';
  };
  const must = ({ data, error }) => { if (error) throw error; return data; };
  const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const ms = s => s ? new Date(s).getTime() : undefined;
  const dms = d => d ? new Date(d + 'T12:00:00').getTime() : undefined;

  /* ---------- conta ---------- */
  DB.user = async () => { const { data } = await sb.auth.getSession(); return data && data.session ? data.session.user : null; };
  DB.signUp = async ({ nome, email, senha, plano }) => {
    const { data, error } = await sb.auth.signUp({
      email, password: senha,
      options: { data: { nome, plano }, emailRedirectTo: location.origin + location.pathname }
    });
    if (error) throw error;
    // com a confirmação de e-mail ligada, um e-mail já cadastrado volta sem identidades
    if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) {
      const e = new Error('User already registered'); e.code = 'user_already_exists'; throw e;
    }
    return { session: data.session, needsConfirm: !data.session };
  };
  DB.signIn = async (email, senha) => must(await sb.auth.signInWithPassword({ email, password: senha }));
  DB.esqueci = async email => must(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
  DB.novaSenha = async senha => must(await sb.auth.updateUser({ password: senha }));
  DB.slug = () => (me && me.criador && me.criador.kit_slug) || '';
  DB.signOut = async () => { me = null; lastPrecos = ''; try { await sb.auth.signOut(); } catch (e) { /* já saiu */ } };
  DB.excluirConta = async () => {
    // quem tem assinatura mensal: cancela no Asaas antes de apagar (se falhar, o servidor cancela ao receber o próximo aviso)
    if (me && me.conta && me.conta.assinatura_mensal) { try { await DB.pagamento({ acao: 'cancelar' }); } catch (e) { /* segue */ } }
    // a foto e a capa saem junto (se falhar, os arquivos ficam órfãos, sem nome ligado a eles)
    try { const u = await DB.user(); if (u) await sb.storage.from('perfis').remove(IMG.map(t => `${u.id}/${t}.jpg`)); } catch (e) { /* segue */ }
    must(await sb.rpc('excluir_minha_conta'));
    await DB.signOut();
  };

  DB.perfil = async () => {
    const [c, k] = await Promise.all([
      sb.from('minha_conta').select('*').limit(1).maybeSingle(),
      sb.from('criadores').select('*').order('criado_em').limit(1).maybeSingle()
    ]);
    me = { conta: must(c), criador: must(k) };
    return me;
  };
  const criadorId = async () => { if (!me || !me.criador) await DB.perfil(); return me.criador.id; };

  const slugOf = h => {
    let s = String(h || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').replace(/^[^a-z0-9]+/, '').slice(0, 36);
    if (s.length < 3) s = (s || 'criador') + '-vox';
    return s;
  };
  // Grava o que o passo a passo respondeu: perfil, mídia kit e tabela de preços.
  DB.salvarPerfil = async (S, x) => {
    const id = await criadorId();
    const respostas = Object.assign({}, S); delete respostas.senha; delete respostas.foto; delete respostas.capa;   // foto e capa têm coluna própria
    const row = {
      nome: (S.nome || '').trim().slice(0, 120) || me.criador.nome,
      instagram: (S.ig || '').replace(/^@/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30) || null,
      cidade: (S.cidade || '').trim() || null,
      alcance: S.alcance || null,
      nichos: S.nichos || [], tons: S.tons || [], formatos: S.formatos || [],
      recebe: ['dinheiro', 'permuta', 'ambos'].includes(S.recebe) ? S.recebe : null,
      respostas,
      whatsapp: (S.wpp || '').replace(/\D/g, '') || null,
      lembretes_whatsapp: !!S.wppDone
    };
    if (x.bio !== undefined) row.bio = (x.bio || '').slice(0, 300) || null;
    if (x.posicionamento !== undefined) row.posicionamento = x.posicionamento || null;
    // O link do mídia kit nasce quando as sugestões são aceitas e depois não muda sozinho.
    let slug = me.criador.kit_slug || (x.pronto ? slugOf(x.handle) : null);
    for (let i = 0; i < 6; i++) {
      const { data, error } = await sb.from('criadores').update(slug ? Object.assign({}, row, { kit_slug: slug }) : row).eq('id', id).select().single();
      if (!error) { me.criador = data; break; }
      if (error.code === '23505' && /kit_slug/.test(`${error.message} ${error.details}`)) { slug = slugOf(x.handle).slice(0, 33) + '-' + (10 + Math.floor(Math.random() * 89)); continue; }
      throw error;
    }
    const sig = JSON.stringify(x.precos || null);
    if (x.precos && sig !== lastPrecos) {
      must(await sb.from('precos').delete().eq('criador_id', id));
      must(await sb.from('precos').insert(x.precos.map((p, i) => ({ criador_id: id, item: p.item, valor_centavos: Math.round((p.valor || 0) * 100), ordem: i }))));
      lastPrecos = sig;
    }
    return me.criador;
  };
  DB.criador = async patch => { const id = await criadorId(); me.criador = must(await sb.from('criadores').update(patch).eq('id', id).select().single()); };

  /* ---------- foto e capa do perfil ---------- */
  // Ficam no Storage, na pasta da própria pessoa (perfis/<id>/foto.jpg e capa.jpg); o endereço vai para o perfil.
  const IMG = ['foto', 'capa'];
  const COL = { foto: 'foto_url', capa: 'banner_url' };
  DB.enviarImagem = async (tipo, blob) => {
    const u = await DB.user();
    if (!u) throw new Error('not authenticated');
    const path = `${u.id}/${tipo}.jpg`, pasta = sb.storage.from('perfis');
    must(await pasta.upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' }));
    const url = pasta.getPublicUrl(path).data.publicUrl + '?v=' + Date.now();   // ?v= faz o navegador buscar a imagem nova
    await DB.criador({ [COL[tipo]]: url });
    return url;
  };
  DB.removerImagem = async tipo => {
    await DB.criador({ [COL[tipo]]: null });
    try { const u = await DB.user(); if (u) await sb.storage.from('perfis').remove([`${u.id}/${tipo}.jpg`]); } catch (e) { /* o perfil já não mostra */ }
  };

  /* ---------- telas ---------- */
  const TIPO = { reels: 'Reels', stories: 'Stories', post: 'Post', carrossel: 'Carrossel', tiktok: 'TikTok', video: 'Vídeo', gravacao: 'Gravação', reuniao: 'Reunião', outro: 'Entrega' };
  const tipoDe = txt => {
    const t = String(txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split('+')[0];
    return /reel/.test(t) ? 'reels' : /stor/.test(t) ? 'stories' : /tiktok/.test(t) ? 'tiktok' : /carross/.test(t) ? 'carrossel'
      : /video|youtube/.test(t) ? 'video' : /foto|feed|post/.test(t) ? 'post' : 'outro';
  };
  const av = id => [...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % 4;

  // Lê tudo o que as telas usam e devolve no mesmo formato dos dados de exemplo.
  DB.carregar = async () => {
    const since = new Date(Date.now() - 45 * DAY).toISOString();
    const [pb, ag, pd, vs, cr, ct, mm, pp] = await Promise.all([
      sb.from('publis').select('id,titulo,etapa,etapa_desde,valor_centavos,permuta,prazo,criado_em,marca:marcas(id,nome,contato_nome,contato_whatsapp),cobrancas(id,situacao,vencimento,pago_em)').order('criado_em'),
      sb.from('agenda').select('id,publi_id,tipo,titulo,quando,feito_em').gte('quando', since).order('quando'),
      sb.from('pedidos').select('id,marca,contato_nome,contato_whatsapp,contato_email,mensagem,orcamento_centavos,lido_em,criado_em').order('criado_em', { ascending: false }).limit(30),
      sb.from('kit_visitas').select('dia,visitas').gte('dia', iso(Date.now() - 6 * DAY)),
      sb.from('criadores').select('*').order('criado_em').limit(1).maybeSingle(),
      sb.from('minha_conta').select('*').limit(1).maybeSingle(),
      // a assinatura mensal mais recente diz se a mensal é paga no Pix ou no cartão
      sb.from('pagamentos').select('metodo').eq('tipo', 'assinatura').eq('situacao', 'authorized').order('criado_em', { ascending: false }).limit(1).maybeSingle(),
      // mensal no Pix que ainda espera o primeiro Pix (o plano só vale depois de pago)
      sb.from('pagamentos').select('plano').eq('tipo', 'assinatura').eq('metodo', 'pix').eq('situacao', 'pending').order('criado_em', { ascending: false }).limit(1).maybeSingle()
    ]);
    const publis = must(pb).map(r => {
      const cs = r.cobrancas || [], open = cs.find(c => c.situacao === 'aberta');
      const paid = cs.filter(c => c.situacao === 'paga').sort((a, b) => ms(b.pago_em) - ms(a.pago_em))[0];
      return {
        id: r.id, marca: r.marca ? r.marca.nome : '—', contato: (r.marca && r.marca.contato_nome) || '',
        entregas: r.titulo || 'A definir', valor: r.valor_centavos / 100, etapa: r.etapa, permuta: r.permuta,
        desde: ms(r.etapa_desde), vence: dms((open || paid || {}).vencimento || r.prazo),
        pagoEm: paid ? ms(paid.pago_em) : undefined, av: av(r.id)
      };
    });
    const agenda = must(ag).map(a => ({ id: a.id, publi: a.publi_id, tipo: !a.publi_id && a.titulo ? a.titulo : (TIPO[a.tipo] || 'Entrega'), quando: ms(a.quando), feito: !!a.feito_em }));
    const pedidos = must(pd);
    me = { conta: must(ct), criador: must(cr) };
    if (me.conta) {
      const a = mm && !mm.error ? mm.data : null, p = pp && !pp.error ? pp.data : null;
      me.conta.metodo_mensal = me.conta.assinatura_mensal && a ? a.metodo : null;
      me.conta.pix_pendente = !me.conta.assinatura_mensal && p ? p.plano : null;
    }
    return {
      v: 1, remote: true, at: Date.now(), base: [0, 0, 0, 0, 0, 0], publis, agenda, pedidos,
      visitas: must(vs).reduce((s, v) => s + v.visitas, 0), lidas: !pedidos.some(p => !p.lido_em),
      kitPrecos: me.criador ? me.criador.kit_mostra_precos : true, conta: me.conta, criador: me.criador
    };
  };

  DB.novaPubli = async ({ marca, entregas, valor, etapa, permuta, data }) => {
    const cid = await criadorId();
    let m = must(await sb.from('marcas').select('id').eq('criador_id', cid).ilike('nome', marca.replace(/[%_\\]/g, '\\$&')).limit(1).maybeSingle());
    if (!m) m = must(await sb.from('marcas').insert({ criador_id: cid, nome: marca }).select('id').single());
    const prazo = data || (etapa === 'fechado' ? iso(Date.now() + 10 * DAY) : null);
    const p = must(await sb.from('publis').insert({
      criador_id: cid, marca_id: m.id, titulo: entregas || null, etapa, permuta: !!permuta,
      valor_centavos: Math.round((valor || 0) * 100), prazo
    }).select('id').single());
    if (data) {
      const tipo = tipoDe(entregas);
      must(await sb.from('agenda').insert({ criador_id: cid, publi_id: p.id, tipo, titulo: tipo === 'outro' ? (entregas || 'Entrega') : null, quando: new Date(data + 'T18:00:00').toISOString() }));
    }
    return p.id;
  };
  DB.mover = async (id, etapa, semPrazo) => {
    const patch = { etapa };
    if (etapa === 'fechado' && semPrazo) patch.prazo = iso(Date.now() + 10 * DAY);
    must(await sb.from('publis').update(patch).eq('id', id));
    if (etapa === 'entregue') {
      must(await sb.from('cobrancas').update({ vencimento: iso(Date.now() + 5 * DAY) })
        .eq('publi_id', id).eq('situacao', 'aberta').or(`vencimento.is.null,vencimento.lt.${iso(Date.now())}`));
    }
  };
  DB.receber = async id => must(await sb.from('publis').update({ etapa: 'pago' }).eq('id', id));
  DB.feito = async (id, on) => must(await sb.from('agenda').update({ feito_em: on ? new Date().toISOString() : null }).eq('id', id));
  /* ---------- plano e pagamento (Edge Function "pagamento") ---------- */
  DB.pagamento = async corpo => {
    const { data, error } = await sb.functions.invoke('pagamento', { body: corpo });
    if (!error) return data;
    let d = null, status = 0;
    try { status = error.context && error.context.status; d = error.context && await error.context.json(); } catch (e) { /* sem corpo */ }
    // quando o Asaas recusa, o motivo dele vai junto, entre parênteses, para dar para saber o que houve
    const ex = d && d.asaas && (d.asaas.detalhe || d.asaas.codigo) ? ` (Asaas: ${String(d.asaas.detalhe || d.asaas.codigo).slice(0, 160)})` : '';
    const e = new Error(d && d.mensagem ? d.mensagem + ex : status === 404 ? 'O pagamento ainda não foi configurado. Tente mais tarde.' : error.message);
    e.code = d && d.mensagem || status === 404 ? 'P0001' : /Fetch|Relay/.test(error.name || '') ? 'rede' : '';
    if (e.code === 'rede') e.message = 'Failed to fetch';
    e.erro = d && d.erro;
    throw e;
  };
  DB.pagamentos = async () => must(await sb.from('pagamentos')
    .select('tipo,plano,periodo,metodo,valor_centavos,situacao,cartao_final,criado_em')
    .order('criado_em', { ascending: false }).limit(12));
  DB.lerPedidos = async () => must(await sb.from('pedidos').update({ lido_em: new Date().toISOString() }).is('lido_em', null));
}
