// =====================================================================
// HYPEREX — pagamento DENTRO do site (Mercado Pago Bricks)
// ---------------------------------------------------------------------
// 1. o servidor cria o pedido e diz o total (o navegador nunca decide o preço)
// 2. o formulário seguro do Mercado Pago (Brick) aparece aqui, com o nosso visual
//    — os números do cartão vão direto e criptografados pro Mercado Pago
// 3. o servidor cobra e devolve: aprovado / Pix (QR Code) / boleto / recusado
// =====================================================================
import { LOJA, real, esc, aviso, lembrarPedido } from './loja.js';

let brick = null;
let consulta = null;

// carrega o script oficial do Mercado Pago só quando precisa
function carregarSdk() {
  if (window.MercadoPago) return Promise.resolve();
  return new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'https://sdk.mercadopago.com/js/v2';
    s.onload = ok; s.onerror = () => erro(new Error('não carregou o Mercado Pago'));
    document.head.append(s);
  });
}

const MOTIVOS = {
  cc_rejected_insufficient_amount: 'Saldo ou limite insuficiente.',
  cc_rejected_bad_filled_security_code: 'Código de segurança (CVV) incorreto.',
  cc_rejected_bad_filled_date: 'Data de validade incorreta.',
  cc_rejected_bad_filled_card_number: 'Número do cartão incorreto.',
  cc_rejected_bad_filled_other: 'Algum dado do cartão está incorreto.',
  cc_rejected_call_for_authorize: 'O banco pediu autorização: ligue pro seu banco e tente de novo.',
  cc_rejected_card_disabled: 'Cartão bloqueado ou desativado.',
  cc_rejected_duplicated_payment: 'Você já fez um pagamento igual agora há pouco.',
  cc_rejected_high_risk: 'Pagamento recusado por segurança. Tente o Pix.',
  cc_rejected_max_attempts: 'Muitas tentativas. Use outro cartão ou o Pix.',
};

export function encerrar() {
  clearInterval(consulta); consulta = null;
  if (brick) { try { brick.unmount(); } catch {} brick = null; }
}

// Monta a etapa de pagamento dentro de `area`
// ícones simples, desenhados no estilo da loja
const ICONES = {
  pix: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m8.5 12 3.5-3.5 3.5 3.5-3.5 3.5z" fill="currentColor"/></svg>',
  cartao: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 9.5h19" stroke="currentColor" stroke-width="2.4"/><path d="M6 15h5" stroke="currentColor" stroke-width="1.6"/></svg>',
  boleto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v14M7 5v14M9.5 5v14M13 5v14M15 5v14M18 5v14M20 5v14" stroke="currentColor" stroke-width="1.4"/></svg>',
};
const VARS = {
  baseColor: '#0a0a0a', baseColorFirstVariant: '#333333', baseColorSecondVariant: '#555555',
  textPrimaryColor: '#0a0a0a', textSecondaryColor: '#7a7a7a', buttonTextColor: '#fafafa',
  formBackgroundColor: '#ffffff', inputBackgroundColor: '#ffffff',
  outlinePrimaryColor: '#0a0a0a', outlineSecondaryColor: '#d6d6d6',
  successColor: '#1d6b35', errorColor: '#b00020',
  borderRadiusSmall: '2px', borderRadiusMedium: '2px', borderRadiusLarge: '2px', borderRadiusFull: '999px',
  formPadding: '0px',
};

export async function abrirPagamento(area, { itens, perfume, cliente, aoVoltar }) {
  encerrar();
  area.innerHTML = `
    <div class="pag">
      <div class="pag__topo">
        <span class="mono">Pagamento</span>
        <button class="link-remover" type="button" data-editar>Editar entrega</button>
      </div>
      <div class="pag__entrega mono">${esc(cliente.nome)} · ${esc(cliente.rua)}, ${esc(cliente.numero)} — ${esc(cliente.cidade)}/${esc(cliente.uf)}</div>
      <div class="pag__status mono" data-pag-status>Preparando o pagamento seguro…</div>
      <div class="metodos" role="radiogroup" aria-label="Forma de pagamento" data-metodos hidden>
        <button type="button" role="radio" class="metodo" data-m="pix" aria-checked="true">${ICONES.pix}<b>Pix</b><small>Aprovação na hora</small></button>
        <button type="button" role="radio" class="metodo" data-m="cartao" aria-checked="false">${ICONES.cartao}<b>Cartão</b><small>Até ${LOJA.parcelasSemJuros}x</small></button>
        <button type="button" role="radio" class="metodo" data-m="boleto" aria-checked="false">${ICONES.boleto}<b>Boleto</b><small>Até 2 dias úteis</small></button>
      </div>
      <div class="metodo-area" data-metodo-area></div>
      <div data-pag-resultado></div>
      <p class="mono pag__selo">🔒 Pagamento processado pelo Mercado Pago. Seus dados de cartão não passam pela HYPEREX.</p>
    </div>`;
  area.querySelector('[data-editar]').onclick = () => { encerrar(); aoVoltar(); };
  const status = area.querySelector('[data-pag-status]');
  const resultado = area.querySelector('[data-pag-resultado]');
  const metodoArea = area.querySelector('[data-metodo-area]');

  // 1) cria o pedido no servidor
  let pedido;
  try {
    const r = await fetch(LOJA.checkoutApi + '/pedido-novo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itens, perfume, cliente }) });
    pedido = await r.json();
    if (!r.ok) throw new Error(pedido.erro || 'erro ao criar o pedido');
  } catch (e) {
    status.textContent = 'Ops: ' + e.message;
    return;
  }
  sessionStorage.setItem('hx_ultimo_pedido', pedido.pedido);
  lembrarPedido(pedido.pedido); // mesmo que feche a página antes de voltar do pagamento
  status.innerHTML = `Pedido <b>${esc(pedido.pedido)}</b> · Total <b>${esc(real(pedido.total))}</b>`;
  const nome = cliente.nome.split(' ');
  const pagador = { email: pedido.email, first_name: nome[0], last_name: nome.slice(1).join(' ') || nome[0] };

  // 2) escolha da forma de pagamento (desenhada pela loja)
  const metodos = area.querySelector('[data-metodos]');
  metodos.hidden = false;
  const mostrar = async (m) => {
    metodos.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === m));
    resultado.innerHTML = '';
    if (brick) { try { brick.unmount(); } catch {} brick = null; }

    if (m === 'pix') {
      metodoArea.innerHTML = `
        <div class="metodo-info">
          <p>O QR Code aparece na próxima tela. É só abrir o app do seu banco e pagar — a confirmação é na hora.</p>
          <button class="btn btn--cheio" type="button" data-gerar-pix>Gerar Pix · ${esc(real(pedido.total))} <span class="seta">→</span></button>
        </div>`;
      metodoArea.querySelector('[data-gerar-pix]').onclick = async (e) => {
        e.target.disabled = true; e.target.firstChild.textContent = 'Gerando o Pix… ';
        try { await pagar(pedido, { payment_method_id: 'pix', payer: pagador }, area, resultado); }
        catch { e.target.disabled = false; e.target.firstChild.textContent = `Gerar Pix · ${real(pedido.total)} `; }
      };
    }

    if (m === 'boleto') {
      metodoArea.innerHTML = `
        <form class="metodo-info" data-form-boleto novalidate>
          <p>O boleto vence em 3 dias. O pedido é confirmado quando ele compensar.</p>
          <div class="campo"><label class="mono" for="b-cpf">CPF do pagador</label><input id="b-cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required></div>
          <button class="btn btn--cheio" type="submit">Gerar boleto · ${esc(real(pedido.total))} <span class="seta">→</span></button>
        </form>`;
      const fb = metodoArea.querySelector('[data-form-boleto]');
      const cpf = fb.querySelector('#b-cpf');
      cpf.addEventListener('input', () => {
        const d = cpf.value.replace(/\D/g, '').slice(0, 11);
        cpf.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
      });
      fb.onsubmit = async (e) => {
        e.preventDefault();
        if (cpf.value.replace(/\D/g, '').length !== 11) { cpf.focus(); return aviso('Digite um CPF válido'); }
        const b = fb.querySelector('button'); b.disabled = true;
        try {
          await pagar(pedido, { payment_method_id: 'bolbradesco', payer: { ...pagador, identification: { type: 'CPF', number: cpf.value },
            address: { zip_code: cliente.cep, federal_unit: cliente.uf, city: cliente.cidade, neighborhood: cliente.bairro, street_name: cliente.rua, street_number: cliente.numero } } }, area, resultado);
        } catch { b.disabled = false; }
      };
    }

    if (m === 'cartao') {
      metodoArea.innerHTML = '<div id="hx-brick" class="pag__brick"><p class="mono pag__carregando">Abrindo o formulário seguro do cartão…</p></div>';
      try {
        await carregarSdk();
        const mp = new window.MercadoPago(LOJA.mpPublicKey, { locale: 'pt-BR' });
        brick = await mp.bricks().create('cardPayment', 'hx-brick', {
          initialization: { amount: pedido.total, payer: { email: pedido.email } },
          customization: {
            paymentMethods: { maxInstallments: LOJA.parcelasSemJuros, minInstallments: 1 },
            visual: { hideFormTitle: true, style: { theme: 'default', customVariables: VARS } },
          },
          callbacks: {
            onReady: () => metodoArea.querySelector('.pag__carregando')?.remove(),
            onError: (err) => { if (err && err.type === 'critical') mostrarReserva(resultado, itens, perfume, cliente); },
            onSubmit: (formData) => pagar(pedido, formData, area, resultado),
          },
        });
      } catch (e) {
        metodoArea.innerHTML = '<p class="mono pag__erro">Não deu pra abrir o cartão aqui. Use o Pix ou a opção abaixo.</p>';
        mostrarReserva(resultado, itens, perfume, cliente);
      }
    }
  };
  metodos.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) mostrar(b.dataset.m); });
  mostrar('pix');
}

// 3) cobra no servidor e mostra o resultado
async function pagar(pedido, formData, area, resultado) {
  resultado.innerHTML = '';
  let d;
  try {
    const r = await fetch(LOJA.checkoutApi + '/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedido: pedido.pedido, formData }) });
    d = await r.json();
    if (!r.ok) throw new Error(d.erro || 'pagamento não aceito');
  } catch (e) {
    resultado.innerHTML = `<p class="pag__erro mono">${esc(e.message)}</p>`;
    throw e; // avisa o Brick que não deu certo (o botão volta a funcionar)
  }
  if (d.status === 'pago') { location.href = 'pedido.html?external_reference=' + encodeURIComponent(pedido.pedido); return; }
  if (d.pix) return telaPix(area, pedido, d.pix);
  if (d.boleto) return telaBoleto(area, pedido, d.boleto);
  if (d.status === 'pendente') { location.href = 'pedido.html?external_reference=' + encodeURIComponent(pedido.pedido); return; }
  resultado.innerHTML = `<p class="pag__erro mono">Pagamento recusado. ${esc(MOTIVOS[d.detalhe] || 'Tente outro cartão ou pague com Pix.')}</p>`;
  throw new Error('recusado');
}

function telaPix(area, pedido, pix) {
  if (brick) { try { brick.unmount(); } catch {} brick = null; }
  const fim = pix.expira ? new Date(pix.expira).getTime() : Date.now() + 30 * 60000;
  area.querySelector('.pag').innerHTML = `
    <div class="pix">
      <span class="mono pix__rotulo">Pague com Pix</span>
      <strong class="largo pix__valor">${esc(real(pedido.total))}</strong>
      ${pix.qrBase64 ? `<img class="pix__qr" alt="QR Code do Pix" src="data:image/png;base64,${esc(pix.qrBase64)}">` : ''}
      <ol class="pix__passos">
        <li>Abra o app do seu banco e escolha <b>Pix → Pagar com QR Code</b></li>
        <li>Ou copie o código abaixo e use <b>Pix Copia e Cola</b></li>
      </ol>
      <div class="pix__copia"><input readonly value="${esc(pix.copiaECola)}" aria-label="Código Pix copia e cola"><button type="button" data-copiar-pix>Copiar</button></div>
      <p class="mono pix__tempo" data-tempo></p>
      <p class="mono pix__espera"><span class="pix__ponto"></span> Esperando o pagamento — esta tela muda sozinha quando o Pix cair.</p>
      <p class="mono" style="color:#999;margin:0">Pedido ${esc(pedido.pedido)}</p>
    </div>`;
  area.querySelector('[data-copiar-pix]').onclick = async (e) => {
    await navigator.clipboard.writeText(pix.copiaECola).catch(() => area.querySelector('.pix__copia input').select());
    e.target.textContent = 'Copiado ✓'; aviso('Código Pix copiado');
  };
  const tempo = area.querySelector('[data-tempo]');
  const tique = () => {
    const s = Math.max(0, Math.round((fim - Date.now()) / 1000));
    tempo.textContent = s > 0 ? `Expira em ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : 'Código expirado — volte pra sacola e gere outro.';
  };
  tique();
  let n = 0;
  consulta = setInterval(async () => {
    tique();
    if (++n % 4) return; // pergunta ao servidor a cada ~4s
    try {
      const r = await fetch(`${LOJA.checkoutApi}/pedido?id=${encodeURIComponent(pedido.pedido)}`);
      const p = await r.json();
      if (p.status === 'pago') { clearInterval(consulta); location.href = 'pedido.html?external_reference=' + encodeURIComponent(pedido.pedido); }
    } catch {}
  }, 1000);
}

function telaBoleto(area, pedido, boleto) {
  if (brick) { try { brick.unmount(); } catch {} brick = null; }
  area.querySelector('.pag').innerHTML = `
    <div class="pix">
      <span class="mono pix__rotulo">Boleto gerado</span>
      <strong class="largo pix__valor">${esc(real(pedido.total))}</strong>
      <p>O pedido é confirmado quando o boleto compensar (até 2 dias úteis).</p>
      ${boleto.codigo ? `<div class="pix__copia"><input readonly value="${esc(boleto.codigo)}" aria-label="Código de barras"><button type="button" data-copiar-boleto>Copiar</button></div>` : ''}
      <a class="btn btn--cheio" href="${esc(boleto.url)}" target="_blank" rel="noopener noreferrer">Abrir o boleto <span class="seta">→</span></a>
      <p class="mono" style="color:#999;margin:0">Pedido ${esc(pedido.pedido)}</p>
    </div>`;
  area.querySelector('[data-copiar-boleto]')?.addEventListener('click', async (e) => {
    await navigator.clipboard.writeText(boleto.codigo).catch(() => {}); e.target.textContent = 'Copiado ✓';
  });
}

// Se o formulário dentro do site não abrir, oferece a página do Mercado Pago
function mostrarReserva(resultado, itens, perfume, cliente) {
  resultado.innerHTML = `<button class="btn btn--claro btn--cheio" type="button" data-reserva>Pagar na página do Mercado Pago <span class="seta">→</span></button>`;
  resultado.querySelector('[data-reserva]').onclick = async (e) => {
    e.target.disabled = true;
    const r = await fetch(LOJA.checkoutApi + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itens, perfume, cliente }) });
    const d = await r.json().catch(() => ({}));
    if (d.url) { sessionStorage.setItem('hx_ultimo_pedido', d.pedido); lembrarPedido(d.pedido); location.href = d.url; } else { e.target.disabled = false; aviso(d.erro || 'erro'); }
  };
}
