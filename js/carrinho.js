// Página da sacola: lista os itens, calcula subtotal e frete.
// O pagamento ainda não está ligado — por enquanto o botão final avisa isso.
import { iniciar, carrinho, real, htmlItem, htmlFrete, ligarItens, LOJA, aviso, htmlOfertaPerfume, oferta, PERFUME } from './loja.js';

await iniciar();
const itensEl = document.querySelector('[data-itens]');
const resumoEl = document.querySelector('[data-resumo]');
ligarItens(itensEl);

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
  const frete = LOJA.freteGratis || subtotal >= LOJA.freteGratisAcima ? 0 : null;
  resumoEl.innerHTML = `
    <span class="mono">Resumo</span>
    ${htmlOfertaPerfume(linhas.some((i) => i.produto.id !== PERFUME.id))}
    ${htmlFrete(subtotal)}
    <div class="linha-total"><span>Subtotal</span><span>${real(subtotal)}</span></div>
    <div class="linha-total"><span>Frete</span><span>${frete === 0 ? 'R$ 0,00 — por nossa conta' : 'Calculado no CEP'}</span></div>
    <div class="campo"><label class="mono" for="cep">CEP</label><input id="cep" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="postal-code"></div>
    <div class="linha-total linha-total--forte" style="border-top:var(--linha);padding-top:12px"><span>Total</span><span>${real(subtotal)}</span></div>
    <div class="mono" style="color:var(--cinza)">ou ${LOJA.parcelasSemJuros}x de ${real(subtotal / LOJA.parcelasSemJuros)} sem juros</div>
    <button class="btn btn--cheio" data-finalizar>Finalizar compra <span class="seta">→</span></button>
    <a class="btn btn--claro btn--cheio" href="loja.html">Continuar comprando</a>
    <p class="mono" style="color:var(--cinza);margin:0">Compra protegida · Frete zero · Troca em 30 dias</p>`;
  resumoEl.querySelector('#cep').addEventListener('input', (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 8);
    e.target.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
  });
  resumoEl.querySelector('[data-finalizar]').onclick = () => {
    // 1ª compra: precisa escolher com ou sem perfume antes de seguir
    if (oferta.primeiraCompra() && !oferta.escolha()) {
      const o = resumoEl.querySelector('[data-oferta]');
      o.classList.remove('oferta-perfume--alerta'); void o.offsetWidth; o.classList.add('oferta-perfume--alerta');
      o.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return aviso('Escolha: com ou sem perfume?');
    }
    aviso('Pagamento chega na próxima etapa — sacola salva!');
  };
}
document.addEventListener('carrinho', desenhar);
desenhar();
