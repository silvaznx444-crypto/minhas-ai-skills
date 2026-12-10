/* =========================================================
   MPV Business · Mural de anúncios dos membros
   ---------------------------------------------------------
   Como funciona:
   - Cada anúncio fica MPV_ANUNCIOS_DIAS dias no mural (30) e sai sozinho depois disso.
   - Para renovar por mais 30 dias, preencha "renovado" com a data do dia (uma vez).
   - Para tirar antes (o membro tocou em "Já vendi"), apague o bloco do anúncio.

   Para colocar um anúncio aprovado, copie um bloco e preencha:
   - codigo:     um código único, ex.: "A-001", "A-002"...
   - tipo:       Vendo, Doo, Troco, Alugo ou Procuro
   - titulo:     nome curto do item
   - preco:      ex.: "R$ 650" (deixe "" para doação ou a combinar)
   - descricao:  detalhes do item
   - anunciante: nome do membro
   - whatsapp:   55 + DDD + número, só dígitos (ex.: "5564999999999")
   - foto:       ex.: "img/anuncios/A-001.jpg" (salve a foto nessa pasta) ou "" sem foto
   - publicado:  data em que entrou no mural, no formato "AAAA-MM-DD"
   - renovado:   "" ou a data da renovação, "AAAA-MM-DD"

   Os blocos com "exemplo: true" mostram como o mural fica. Apague todos quando os
   anúncios reais começarem a entrar. (Nos exemplos, "diasAtras" simula a data.)
   ========================================================= */
window.MPV_ANUNCIOS_DIAS = 30;

window.MPV_ANUNCIOS = [
  {
    codigo: 'A-001', tipo: 'Vendo', titulo: 'Bicicleta aro 29', preco: 'R$ 650',
    descricao: 'Pouco usada, revisada, com 21 marchas. Retirar no centro.',
    anunciante: 'Nome do membro', whatsapp: '', foto: '', diasAtras: 3, exemplo: true
  },
  {
    codigo: 'A-002', tipo: 'Doo', titulo: 'Roupas de bebê', preco: '',
    descricao: 'Lote de roupas de 0 a 6 meses, em bom estado. Para quem estiver precisando.',
    anunciante: 'Nome do membro', whatsapp: '', foto: '', diasAtras: 12, exemplo: true
  },
  {
    codigo: 'A-003', tipo: 'Alugo', titulo: 'Mesas e cadeiras para festa', preco: 'R$ 15 / jogo',
    descricao: 'Jogos de mesa com 4 cadeiras. Entrego em Santa Helena de Goiás.',
    anunciante: 'Nome do membro', whatsapp: '', foto: '', diasAtras: 20, exemplo: true
  },
  {
    codigo: 'A-004', tipo: 'Procuro', titulo: 'Teclado musical usado', preco: '',
    descricao: 'Procuro teclado de 61 teclas para estudar. Pode precisar de reparo.',
    anunciante: 'Nome do membro', whatsapp: '', foto: '', diasAtras: 27, exemplo: true
  },
  {
    codigo: 'A-005', tipo: 'Troco', titulo: 'Berço de madeira', preco: '',
    descricao: 'Troco berço de madeira com colchão por carrinho de bebê.',
    anunciante: 'Nome do membro', whatsapp: '', foto: '', diasAtras: 8, exemplo: true
  }
];
