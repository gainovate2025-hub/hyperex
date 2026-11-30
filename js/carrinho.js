// Página da sacola: itens, total, endereço de entrega e o botão que leva
// pro pagamento no Mercado Pago (via o servidor de checkout na Cloudflare).
import { iniciar, carrinho, real, htmlItem, htmlFrete, ligarItens, LOJA, aviso, htmlOfertaPerfume, oferta, PERFUME, esc } from './loja.js';
import { abrirPagamento, encerrar } from './pagamento.js';

await iniciar();
const itensEl = document.querySelector('[data-itens]');
const resumoEl = document.querySelector('[data-resumo]');
ligarItens(itensEl);

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

// A parte de cima do resumo (valores) se redesenha sempre; o formulário de
// entrega é montado UMA vez, pra não apagar o que a pessoa digitou.
function montarEsqueleto() {
  resumoEl.innerHTML = `
    <span class="mono">Resumo</span>
    <div data-valores style="display:grid;gap:12px"></div>
    <form class="entrega" data-entrega novalidate>
      <span class="mono">Entrega</span>
      <div class="campo"><label class="mono" for="f-nome">Nome completo</label><input id="f-nome" name="nome" required maxlength="80" autocomplete="name"></div>
      <div class="entrega__2">
        <div class="campo"><label class="mono" for="f-email">E-mail</label><input id="f-email" name="email" type="email" required maxlength="120" autocomplete="email"></div>
        <div class="campo"><label class="mono" for="f-tel">WhatsApp</label><input id="f-tel" name="telefone" type="tel" inputmode="tel" required maxlength="16" placeholder="(11) 90000-0000" autocomplete="tel-national"></div>
      </div>
      <div class="entrega__2">
        <div class="campo"><label class="mono" for="f-cep">CEP</label><input id="f-cep" name="cep" inputmode="numeric" required maxlength="9" placeholder="00000-000" autocomplete="postal-code"></div>
        <div class="campo"><label class="mono" for="f-numero">Número</label><input id="f-numero" name="numero" required maxlength="12" autocomplete="address-line2"></div>
      </div>
      <div class="campo"><label class="mono" for="f-rua">Rua</label><input id="f-rua" name="rua" required maxlength="120" autocomplete="address-line1"></div>
      <div class="campo"><label class="mono" for="f-comp">Complemento <small>(opcional)</small></label><input id="f-comp" name="complemento" maxlength="60"></div>
      <div class="entrega__3">
        <div class="campo"><label class="mono" for="f-bairro">Bairro</label><input id="f-bairro" name="bairro" required maxlength="60"></div>
        <div class="campo"><label class="mono" for="f-cidade">Cidade</label><input id="f-cidade" name="cidade" required maxlength="60" autocomplete="address-level2"></div>
        <div class="campo"><label class="mono" for="f-uf">UF</label><select id="f-uf" name="uf" required class="seletor" style="height:44px"><option value="">—</option>${UFS.map((u) => `<option>${u}</option>`).join('')}</select></div>
      </div>
      <p class="mono erro-form" data-erro role="alert"></p>
      <button class="btn btn--cheio" type="submit" data-finalizar>Ir para o pagamento <span class="seta">→</span></button>
    </form>
    <div data-pagamento hidden></div>
    <a class="btn btn--claro btn--cheio" href="loja.html" data-continuar>Continuar comprando</a>
    <p class="mono" style="color:var(--cinza);margin:0">Pagamento seguro aqui mesmo · Pix, cartão ou boleto · Frete zero</p>`;

  const f = resumoEl.querySelector('[data-entrega]');
  // máscaras simples
  f.cep.addEventListener('input', () => {
    const d = f.cep.value.replace(/\D/g, '').slice(0, 8);
    f.cep.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
    if (d.length === 8) buscarCep(d, f);
  });
  f.telefone.addEventListener('input', () => {
    const d = f.telefone.value.replace(/\D/g, '').slice(0, 11);
    f.telefone.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  });
  f.addEventListener('submit', (e) => { e.preventDefault(); finalizar(f); });
  f.querySelector('[data-finalizar]').firstChild.textContent = 'Continuar para o pagamento ';
}

// CEP → endereço (serviço público ViaCEP)
async function buscarCep(cep, f) {
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const d = await r.json();
    if (d.erro) return aviso('CEP não encontrado');
    if (d.logradouro) f.rua.value = d.logradouro;
    if (d.bairro) f.bairro.value = d.bairro;
    if (d.localidade) f.cidade.value = d.localidade;
    if (d.uf) f.uf.value = d.uf;
    f.numero.focus();
  } catch { /* sem internet: a pessoa digita */ }
}

let pagando = false;
function voltarParaEntrega() {
  pagando = false;
  const area = resumoEl.querySelector('[data-pagamento]');
  if (area) { area.hidden = true; area.innerHTML = ''; }
  const f = resumoEl.querySelector('[data-entrega]');
  if (f) f.hidden = false;
}

async function finalizar(f) {
  const erro = resumoEl.querySelector('[data-erro]');
  erro.textContent = '';
  // 1ª compra: precisa escolher com ou sem perfume
  if (oferta.primeiraCompra() && !oferta.escolha() && resumoEl.querySelector('[data-oferta]')) {
    const o = resumoEl.querySelector('[data-oferta]');
    o.classList.remove('oferta-perfume--alerta'); void o.offsetWidth; o.classList.add('oferta-perfume--alerta');
    o.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return aviso('Escolha: com ou sem perfume?');
  }
  // campos obrigatórios
  const vazio = [...f.querySelectorAll('[required]')].find((c) => !c.value.trim());
  if (vazio) { vazio.focus(); erro.textContent = 'Preencha: ' + vazio.closest('.campo').querySelector('label').firstChild.textContent.trim(); return; }
  if (!f.email.checkValidity()) { f.email.focus(); erro.textContent = 'E-mail inválido'; return; }
  if (f.cep.value.replace(/\D/g, '').length !== 8) { f.cep.focus(); erro.textContent = 'CEP inválido'; return; }
  if (f.telefone.value.replace(/\D/g, '').length < 10) { f.telefone.focus(); erro.textContent = 'WhatsApp com DDD, por favor'; return; }
  if (!LOJA.checkoutApi) { erro.textContent = 'O pagamento está sendo ativado. Volte em alguns minutos!'; return; }

  const itens = carrinho.ler().filter((i) => i.id !== PERFUME.id);
  const comPerfume = carrinho.ler().some((i) => i.id === PERFUME.id) && oferta.primeiraCompra();
  const cliente = Object.fromEntries(['nome', 'email', 'telefone', 'cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].map((k) => [k, f[k].value.trim()]));
  // troca o formulário de entrega pela etapa de pagamento
  const area = resumoEl.querySelector('[data-pagamento]');
  f.hidden = true; area.hidden = false;
  pagando = true;
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });
  abrirPagamento(area, { itens, perfume: comPerfume, cliente, aoVoltar: voltarParaEntrega });
}

let desenhado = false;
async function desenhar() {
  const { linhas, subtotal } = await carrinho.detalhado();
  const n = linhas.reduce((s, i) => s + i.qtd, 0);
  document.querySelector('[data-qtd-itens]').textContent = `${n} ${n === 1 ? 'item' : 'itens'}`;
  if (!linhas.length) {
    itensEl.innerHTML = '<div class="vazio"><div class="largo">Sacola vazia.</div><p class="mono">Bora encher?</p><a class="btn" href="loja.html">Ver produtos <span class="seta">→</span></a></div>';
    resumoEl.innerHTML = '';
    return;
  }
  itensEl.innerHTML = linhas.map(htmlItem).join('');
  if (!resumoEl.querySelector('[data-entrega]')) montarEsqueleto();
  // mudou a sacola durante o pagamento? o total mudou: volta pra entrega
  if (pagando && desenhado) { encerrar(); voltarParaEntrega(); aviso('Sacola alterada — confirme o pagamento de novo'); }
  resumoEl.querySelector('[data-valores]').innerHTML = `
    ${htmlOfertaPerfume(linhas.some((i) => i.produto.id !== PERFUME.id))}
    ${htmlFrete(subtotal)}
    <div class="linha-total"><span>Subtotal</span><span>${real(subtotal)}</span></div>
    <div class="linha-total"><span>Frete</span><span>R$ 0,00 — por nossa conta</span></div>
    <div class="linha-total linha-total--forte" style="border-top:var(--linha);padding-top:12px"><span>Total</span><span>${esc(real(subtotal))}</span></div>
    <div class="mono" style="color:var(--cinza)">Pix, cartão em até ${LOJA.parcelasSemJuros}x ou boleto</div>`;
  desenhado = true;
}
document.addEventListener('carrinho', desenhar);
desenhar();
