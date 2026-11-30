// Página de volta do Mercado Pago: mostra se o pedido foi pago.
// O status vem do servidor de checkout (que confere direto no Mercado Pago),
// nunca só do endereço da página — assim ninguém "finge" um pagamento.
import { iniciar, LOJA, real, esc, carrinho, linkWhats } from './loja.js';

await iniciar();
const q = new URLSearchParams(location.search);
const id = q.get('external_reference') || sessionStorage.getItem('hx_ultimo_pedido') || '';
const $ = (s) => document.querySelector(s);
$('[data-whats]').href = linkWhats(id ? `Olá! Tenho uma dúvida sobre o meu pedido ${id}.` : undefined);

const TEXTOS = {
  pago: ['Pedido confirmado.', 'Pagamento aprovado! Você vai receber as atualizações da entrega no seu WhatsApp e e-mail.'],
  enviado: ['Pedido enviado.', 'Seu pedido já está a caminho.'],
  pendente: ['Quase lá.', 'Seu pagamento está sendo processado. Se escolheu Pix ou boleto, é só pagar — a confirmação chega sozinha.'],
  'aguardando pagamento': ['Quase lá.', 'Ainda não recebemos a confirmação do pagamento. Se você pagou agora, aguarde alguns segundos.'],
  recusado: ['Pagamento recusado.', 'O pagamento não foi aprovado. Sua sacola continua salva — tente outro cartão ou o Pix.'],
  cancelado: ['Pagamento cancelado.', 'Nada foi cobrado. Sua sacola continua salva.'],
};

function mostrar(p) {
  const [titulo, texto] = TEXTOS[p.status] || ['Status: ' + p.status, 'Qualquer dúvida, fale com a gente: ' + LOJA.email];
  $('[data-titulo]').textContent = titulo;
  $('[data-texto]').textContent = texto;
  const caixa = $('[data-caixa]');
  caixa.hidden = false;
  caixa.innerHTML = `<div><span>Pedido</span><b>${esc(p.id)}</b></div>
    ${p.itens.map((i) => `<div><span>${esc(i.qtd)}× ${esc(i.nome)}</span></div>`).join('')}
    <div><span>Total</span><b>${esc(real(p.total))}</b></div>`;
  $('[data-voltar]').hidden = !['recusado', 'cancelado'].includes(p.status);
  if (p.status === 'pago' || p.status === 'enviado') {
    // compra feita: esvazia a sacola e encerra a oferta da 1ª compra
    localStorage.setItem('hx_ja_comprou', '1');
    localStorage.removeItem('hx_perfume');
    carrinho.salvar([]);
  }
}

async function consultar(tentativa = 0) {
  if (!id || !LOJA.checkoutApi) {
    $('[data-titulo]').textContent = 'Nenhum pedido aqui.';
    $('[data-texto]').textContent = 'Se você acabou de pagar, confira seu e-mail do Mercado Pago.';
    return;
  }
  try {
    const r = await fetch(`${LOJA.checkoutApi}/pedido?id=${encodeURIComponent(id)}`);
    const p = await r.json();
    if (!r.ok) throw new Error(p.erro);
    mostrar(p);
    // Pix/cartão às vezes confirma alguns segundos depois: pergunta de novo
    if (['aguardando pagamento', 'pendente'].includes(p.status) && tentativa < 12) setTimeout(() => consultar(tentativa + 1), 5000);
  } catch {
    $('[data-titulo]').textContent = 'Não deu pra conferir agora.';
    $('[data-texto]').textContent = `Guarde o número do pedido: ${id}. Se o pagamento foi aprovado, ele já está garantido.`;
  }
}
consultar();
