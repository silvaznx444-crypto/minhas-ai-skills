/* =========================================================
   Ministério de Intercessão · pedidos de oração
   ---------------------------------------------------------
   O pedido vai direto para o WhatsApp da Ariadna e só ela recebe: nada fica
   guardado no site nem em banco de dados. O número é o data-whatsapp da
   seção #pedido-de-oracao (dá para trocar pelo painel, em Contatos).
   ========================================================= */
(function () {
  'use strict';
  var bloco = document.getElementById('pedido-de-oracao');
  var form = bloco && bloco.querySelector('[data-ore-form]');
  if (!form) return;
  var msg = form.querySelector('[data-ore-msg]');
  var txt = form.elements.pedido;
  var count = form.querySelector('[data-ore-count]');
  var MAX = 1500;

  function conta() { count.textContent = txt.value.length + ' / ' + MAX; }
  txt.addEventListener('input', conta);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = form.elements.nome.value.trim().slice(0, 80);
    var pedido = txt.value.trim().slice(0, MAX);
    msg.classList.toggle('is-error', pedido.length < 3);
    if (pedido.length < 3) { msg.textContent = 'Escreva o seu pedido de oração.'; txt.focus(); return; }
    var num = (bloco.getAttribute('data-whatsapp') || '').replace(/\D/g, '');
    var ola = (/^Olá, [^!]{2,40}!/.exec(bloco.getAttribute('data-wa-msg') || '') || ['Olá!'])[0]; // "Olá, Ariadna!"
    var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(ola + ' Tenho um pedido de oração' + (nome ? ' (' + nome + ')' : '') + ':\n\n' + pedido);
    window.open(url, '_blank', 'noopener');
    msg.textContent = 'Abrimos o WhatsApp com o seu pedido. É só tocar em enviar. Se não abriu, toque aqui:';
    // se o navegador não abriu sozinho (ou a pessoa fechou), o botão abre de novo
    var a = document.createElement('a');
    a.className = 'pill pill--red'; a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Abrir o WhatsApp';
    msg.appendChild(document.createElement('br')); msg.appendChild(a);
  });
})();
