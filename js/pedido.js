// Página de volta do Mercado Pago: mostra se o pedido foi pago.
// O status vem do servidor de checkout (que confere direto no Mercado Pago),
// nunca só do endereço da página — assim ninguém "finge" um pagamento.
import { iniciar, LOJA, real, esc, carrinho, linkWhats, lembrarPedido, conta, lerPedidos, catalogoTodos, foto, PERFUME } from './loja.js';

await iniciar();
const q = new URLSearchParams(location.search);
const acompanhar = q.has('acompanhar'); // veio pelo link "Meus pedidos"
const id = (q.get('external_reference') || q.get('id') || (acompanhar ? '' : sessionStorage.getItem('hx_ultimo_pedido')) || '').trim().toUpperCase();
const $ = (s) => document.querySelector(s);
$('[data-whats]').href = linkWhats(id ? `Olá! Tenho uma dúvida sobre o meu pedido ${id}.` : undefined);

// tela "Meus pedidos": conta Google + histórico de compras + busca pelo número
function mostrarBusca(titulo, texto) {
  $('[data-titulo]').textContent = titulo;
  $('[data-texto]').textContent = texto;
  const f = $('[data-busca]');
  f.hidden = false;
  f.onsubmit = (e) => { e.preventDefault(); location.href = 'pedido.html?id=' + encodeURIComponent(f.numero.value.trim().toUpperCase()); };
  return mostrarHistorico();
}

const NOME_ETAPA = { preparando: 'Preparando', caminho: 'A caminho do seu endereço', chegando: 'Chegando', entregue: 'Entregue' };
const NOME_STATUS = { pendente: 'Aguardando o pagamento', devolvido: 'Dinheiro devolvido', estornado: 'Estornado', 'em disputa': 'Em análise' };
async function mostrarHistorico() {
  const { email, pedidos } = await lerPedidos();
  mostrarConta(email);
  const compras = pedidos.filter((p) => NOME_ETAPA[p.etapa] || NOME_STATUS[p.status]); // tentativas sem pagamento ficam de fora
  const el = $('[data-historico]');
  el.hidden = !compras.length && !email;
  const fotos = new Map((await catalogoTodos().catch(() => [])).map((p) => [p.id, foto(p)]));
  fotos.set(PERFUME.id, PERFUME.imagem);
  el.innerHTML = '<h2 class="largo">Histórico de compras</h2>' + (compras.map((p) => `
    <a class="compra" href="pedido.html?id=${encodeURIComponent(p.id)}">
      <img src="${esc(fotos.get(p.itens[0]?.id) || foto())}" alt="" loading="lazy">
      <span class="compra__info"><b>${esc(NOME_ETAPA[p.etapa] || NOME_STATUS[p.status])}</b>
        <span>${p.itens.map((i) => `${esc(i.qtd)}× ${esc(i.nome)}${i.tamanho && i.tamanho !== 'Único' ? ' · tam. ' + esc(i.tamanho) : ''}`).join('<br>')}</span>
        <span class="mono">${new Date(p.criadoEm).toLocaleDateString('pt-BR')} · ${esc(p.id)}</span></span>
      <b class="mono">${esc(real(p.total))}</b>
    </a>`).join('') || '<p>Nenhuma compra nesta conta ainda.</p>');
}

// "Entrar com Google": a senha é digitada só no Google, a loja nunca vê
function mostrarConta(email) {
  const el = $('[data-conta]');
  el.hidden = !conta.ligada();
  if (el.hidden) return;
  if (email) {
    el.innerHTML = `<span>Você entrou como <b>${esc(email)}</b></span><button type="button" class="link-remover">Sair</button>`;
    el.querySelector('button').onclick = async () => { await conta.sair(); location.href = 'pedido.html?acompanhar'; };
    return;
  }
  el.innerHTML = '<p><b>Salve seus pedidos na sua conta Google.</b> Aí você vê suas compras em qualquer aparelho.</p><div data-google></div><p class="conta__aviso" role="status"></p>';
  const avisar = (t) => { el.querySelector('.conta__aviso').textContent = t; };
  // o Google não deixa entrar por dentro do Instagram/Facebook
  if (/Instagram|FBAN|FBAV/i.test(navigator.userAgent)) return avisar('Você está dentro do Instagram. Toque nos três pontinhos (⋯) e em "Abrir no navegador" pra entrar com o Google.');
  const sc = document.createElement('script');
  sc.src = 'https://accounts.google.com/gsi/client';
  sc.onerror = () => avisar('O botão do Google não abriu. Você ainda pode ver seu pedido pelo número.');
  sc.onload = () => {
    google.accounts.id.initialize({
      client_id: LOJA.googleClientId,
      callback: async ({ credential }) => {
        avisar('Entrando…');
        try { await conta.entrar(credential); location.href = 'pedido.html?acompanhar'; } catch (e) { avisar('Ops: ' + e.message); }
      },
    });
    google.accounts.id.renderButton(el.querySelector('[data-google]'), { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'signin_with', locale: 'pt-BR', width: Math.min(320, el.clientWidth) });
  };
  document.head.append(sc);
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
  lembrarPedido(p.id);
  mostrarEntrega(p);
  if (p.etapa && !conta.dentro() && $('[data-conta]').hidden) mostrarConta(''); // convida a salvar na conta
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
    return mostrarBusca('Meus pedidos.', 'Veja suas compras e em que etapa cada uma está. Se comprou em outro aparelho, digite o número do pedido.');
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
