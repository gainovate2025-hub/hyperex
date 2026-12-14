// Página de volta do Mercado Pago: mostra se o pedido foi pago.
// O status vem do servidor de checkout (que confere direto no Mercado Pago),
// nunca só do endereço da página — assim ninguém "finge" um pagamento.
import { iniciar, LOJA, real, esc, carrinho, linkWhats } from './loja.js';

await iniciar();
const q = new URLSearchParams(location.search);
const acompanhar = q.has('acompanhar'); // veio pelo link "Acompanhar pedido" do rodapé
const id = (q.get('external_reference') || q.get('id') || (acompanhar ? '' : sessionStorage.getItem('hx_ultimo_pedido')) || '').trim().toUpperCase();
const $ = (s) => document.querySelector(s);
$('[data-whats]').href = linkWhats(id ? `Olá! Tenho uma dúvida sobre o meu pedido ${id}.` : undefined);

// os números dos pedidos feitos neste aparelho (só o número, nenhum dado pessoal)
const CHAVE_MEUS = 'hx_meus_pedidos';
const meusPedidos = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE_MEUS) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const lembrar = (n) => localStorage.setItem(CHAVE_MEUS, JSON.stringify([n, ...meusPedidos().filter((x) => x !== n)].slice(0, 10)));

// tela pra digitar o número do pedido
function mostrarBusca(titulo, texto) {
  $('[data-titulo]').textContent = titulo;
  $('[data-texto]').textContent = texto;
  const f = $('[data-busca]');
  f.hidden = false;
  const meus = meusPedidos();
  $('[data-meus]').innerHTML = meus.length ? '<span class="mono">Pedidos feitos neste aparelho</span>' + meus.map((n) => `<a class="mono" href="pedido.html?id=${encodeURIComponent(n)}">${esc(n)} →</a>`).join('') : '';
  f.onsubmit = (e) => { e.preventDefault(); location.href = 'pedido.html?id=' + encodeURIComponent(f.numero.value.trim().toUpperCase()); };
}

// linha da entrega: mostra só em que etapa o pedido está
const ETAPAS = [['preparando', 'Preparando'], ['caminho', 'A caminho do seu endereço'], ['chegando', 'Chegando'], ['entregue', 'Entregue']];
function mostrarEntrega(p) {
  const el = $('[data-entrega-etapas]');
  const n = ETAPAS.findIndex(([k]) => k === p.etapa);
  el.hidden = n < 0;
  el.innerHTML = ETAPAS.map(([, nome], i) => `<li class="${i < n || p.etapa === 'entregue' ? 'feita' : i === n ? 'atual' : ''}"${i === n ? ' aria-current="step"' : ''}>${nome}</li>`).join('');
}
const TITULO_ETAPA = {
  caminho: ['A caminho.', 'Seu pedido saiu e está indo pro seu endereço.'],
  chegando: ['Chegando.', 'Seu pedido está quase aí. Fique de olho!'],
  entregue: ['Entregue.', 'Seu pedido chegou. Qualquer problema, chama a gente no WhatsApp.'],
};

const TEXTOS = {
  pago: ['Pedido confirmado.', 'Pagamento aprovado! Já estamos preparando seu pedido. Acompanhe a entrega por esta página — ela se atualiza sozinha.'],
  enviado: ['Pedido enviado.', 'Seu pedido já está a caminho.'],
  pendente: ['Quase lá.', 'Seu pagamento está sendo processado. Se escolheu Pix ou boleto, é só pagar — a confirmação chega sozinha.'],
  'aguardando pagamento': ['Quase lá.', 'Ainda não recebemos a confirmação do pagamento. Se você pagou agora, aguarde alguns segundos.'],
  recusado: ['Pagamento recusado.', 'O pagamento não foi aprovado. Sua sacola continua salva — tente outro cartão ou o Pix.'],
  cancelado: ['Pagamento cancelado.', 'Nada foi cobrado. Sua sacola continua salva.'],
};

function mostrar(p) {
  const [titulo, texto] = TITULO_ETAPA[p.etapa] || TEXTOS[p.status] || ['Status: ' + p.status, 'Qualquer dúvida, fale com a gente: ' + LOJA.email];
  $('[data-titulo]').textContent = titulo;
  $('[data-texto]').textContent = texto;
  lembrar(p.id);
  mostrarEntrega(p);
  const caixa = $('[data-caixa]');
  caixa.hidden = false;
  caixa.innerHTML = `<div><span>Pedido</span><b>${esc(p.id)}</b></div>
    ${p.itens.map((i) => `<div><span>${esc(i.qtd)}× ${esc(i.nome)}</span></div>`).join('')}
    <div><span>Total</span><b>${esc(real(p.total))}</b></div>`;
  $('[data-voltar]').hidden = !['recusado', 'cancelado'].includes(p.status);
  // compra feita: esvazia a sacola e encerra a oferta da 1ª compra — só UMA vez por
  // pedido, senão acompanhar a entrega apagaria uma sacola nova
  const fechados = (localStorage.getItem('hx_fechados') || '').split(',');
  if (['pago', 'enviado'].includes(p.status) && !fechados.includes(p.id)) {
    localStorage.setItem('hx_fechados', [p.id, ...fechados].filter(Boolean).slice(0, 20).join(','));
    localStorage.setItem('hx_ja_comprou', '1');
    localStorage.removeItem('hx_perfume');
    carrinho.salvar([]);
  }
}

async function consultar(tentativa = 0) {
  if (!id || !LOJA.checkoutApi) {
    return mostrarBusca('Acompanhar pedido.', 'Digite o número do seu pedido pra ver em que etapa ele está.');
  }
  try {
    const r = await fetch(`${LOJA.checkoutApi}/pedido?id=${encodeURIComponent(id)}`);
    const p = await r.json();
    if (r.status === 404 || r.status === 400) return mostrarBusca('Pedido não encontrado.', `Não achamos o pedido ${id}. Confira o número e tente de novo.`);
    if (!r.ok) throw new Error(p.erro);
    mostrar(p);
    // Pix/cartão às vezes confirma alguns segundos depois: pergunta de novo
    if (['aguardando pagamento', 'pendente'].includes(p.status) && tentativa < 12) setTimeout(() => consultar(tentativa + 1), 5000);
    // pago: a página confere a etapa da entrega sozinha, de minuto em minuto
    else if (['pago', 'enviado'].includes(p.status) && p.etapa !== 'entregue') setTimeout(() => consultar(tentativa + 1), 60000);
  } catch {
    if (!$('[data-caixa]').hidden) return setTimeout(() => consultar(tentativa + 1), 60000); // caiu a internet: mantém a tela e tenta depois
    $('[data-titulo]').textContent = 'Não deu pra conferir agora.';
    $('[data-texto]').textContent = `Guarde o número do pedido: ${id}. Se o pagamento foi aprovado, ele já está garantido.`;
  }
}
consultar();
