// Página de um produto: foto grande, tamanhos, quantidade e "adicionar à sacola"
import { linkWhats, catalogoTodos, iniciar, carrinho, aviso, esc, real, foto, numero, htmlCartao, CATEGORIAS, TIPOS, COLECOES, LOJA } from './loja.js';

// Tabelas de medidas (em centímetros) — mostradas conforme o tipo da peça
const T = (cab, linhas) => `<table class="medidas"><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
function guiaTamanhos(p) {
  if (p.tipo === 'tenis' || p.tipo === 'sapatos') {
    if ((p.tamanhos || []).some((t) => t.includes('/'))) return T(['Tamanho', 'Pé (cm)'], [['33/34', '21,5–22,2'], ['35/36', '22,9–23,6'], ['37/38', '24,3–25,0'], ['39/40', '25,7–26,4'], ['41/42', '27,1–27,8']]);
    return T(['Nº', 'Pé (cm)'], [['34', '22,2'], ['35', '22,9'], ['36', '23,6'], ['37', '24,3'], ['38', '25,0'], ['39', '25,7'], ['40', '26,4'], ['41', '27,1'], ['42', '27,8'], ['43', '28,5']]) +
      '<p>Meça o pé do calcanhar até a ponta do dedão, em pé, no fim do dia. Entre dois números, escolha o maior.</p>';
  }
  if (p.tipo === 'calcas' || p.tipo === 'shorts' || (p.tipo === 'alfaiataria' && /cal[cç]a/i.test(p.nome))) {
    return T(['Nº', 'Cintura', 'Quadril'], p.categoria === 'feminino'
      ? [['36', '66–70', '92–96'], ['38', '70–74', '96–100'], ['40', '74–78', '100–104'], ['42', '78–82', '104–108'], ['44', '82–86', '108–112']]
      : [['38', '76–80', '94–98'], ['40', '80–84', '98–102'], ['42', '84–88', '102–106'], ['44', '88–92', '106–110'], ['46', '92–96', '110–114']]);
  }
  return T(['Tam.', 'Busto/Tórax', 'Cintura', 'Comprimento'], p.categoria === 'feminino'
    ? [['P', '84–88', '66–70', '60'], ['M', '88–92', '70–74', '62'], ['G', '92–98', '74–80', '64'], ['GG', '98–104', '80–86', '66']]
    : [['P', '92–96', '78–82', '70'], ['M', '96–100', '82–86', '72'], ['G', '100–106', '86–92', '74'], ['GG', '106–112', '92–98', '76']]) +
    '<p>Medidas do corpo em centímetros. Peças oversized vestem mais largas de propósito.</p>';
}

const cat = await iniciar();
document.body.classList.add('pagina-produto');
const id = new URLSearchParams(location.search).get('id');
const todos = await catalogoTodos();
const indice = Math.max(0, cat.findIndex((p) => p.id === id));
const p = todos.find((x) => x.id === id);
const main = document.querySelector('[data-produto]');

if (!p) {
  main.innerHTML = '<div class="vazio" style="border-bottom:var(--linha)"><div class="largo">Produto não encontrado.</div><p class="mono">Ele pode ter esgotado.</p><a class="btn" href="loja.html">Voltar pra loja <span class="seta">→</span></a></div>';
} else {
  document.title = `${p.nome} — HYPEREX`;
  const tams = p.tamanhos && p.tamanhos.length ? p.tamanhos : ['Único'];
  let tamanho = tams.length === 1 ? tams[0] : '';
  let qtd = 1;
  const parcela = p.preco / LOJA.parcelasSemJuros;

  main.innerHTML = `
    <nav class="migalha mono" aria-label="Você está em">
      <a href="index.html">Início</a> / <a href="loja.html?cat=${esc(p.categoria)}">${esc(CATEGORIAS[p.categoria])}</a> /
      <a href="loja.html?cat=${esc(p.categoria)}&tipo=${esc(p.tipo)}">${esc(TIPOS[p.tipo])}</a>
    </nav>
    <div class="produto">
      <div class="produto__foto"><span class="mono">${numero(indice)}</span><img src="${esc(foto(p))}" alt="${esc(p.nome)}"></div>
      <div class="produto__info">
        <span class="mono">${p.marca ? esc(p.marca) + ' / ' : ''}${p.colecao && COLECOES[p.colecao] && p.colecao !== 'marcas' ? esc(COLECOES[p.colecao].nome) + ' / ' : ''}${esc(CATEGORIAS[p.categoria])} / ${esc(TIPOS[p.tipo])}</span>
        <h1 class="largo">${esc(p.nome)}</h1>
        <div class="produto__preco">${real(p.preco)} ${p.precoAntigo > p.preco ? `<s>${real(p.precoAntigo)}</s>` : ''}</div>
        <div class="produto__parcela mono">Pix, boleto ou até ${LOJA.parcelasSemJuros}x no cartão</div>
        <div class="selo-frete"><span class="mono">Frete R$ 0,00</span><span>Você paga a peça. A entrega é com a gente — pra qualquer CEP.</span></div>
        <div class="linha-tamanho"><span class="mono">Tamanho</span><button class="link-remover" data-abrir-guia>Guia de medidas</button></div>
        <div class="tamanhos" role="group" aria-label="Escolha o tamanho">
          ${tams.map((t) => `<button class="chip" data-tam="${esc(t)}" aria-pressed="${t === tamanho}">${esc(t)}</button>`).join('')}
        </div>
        <div class="aviso-tamanho mono" data-aviso></div>
        ${LOJA.whatsapp ? `<a class="link-whats mono" href="${esc(linkWhats('Olá! Qual tamanho você me indica para: ' + p.nome + '?'))}" target="_blank" rel="noopener noreferrer">Dúvida no tamanho? Chama no WhatsApp →</a>` : ''}
        <div class="comprar-linha">
          <div class="quantidade"><button data-menos aria-label="Diminuir">−</button><output data-qtd>1</output><button data-mais aria-label="Aumentar">+</button></div>
          <button class="btn" data-comprar>Adicionar à sacola <span class="seta">→</span></button>
        </div>
        <div class="sanfona">
          <details open><summary class="mono">Detalhes</summary><p>${esc(p.descricao || 'Peça selecionada pela curadoria HYPEREX. Modelagem confortável e acabamento caprichado.')}</p></details>
          <details data-guia><summary class="mono">Guia de medidas</summary>${guiaTamanhos(p)}</details>
          <details><summary class="mono">Entrega</summary><p>Do nosso estoque até a sua porta sem custo de envio. Vale pra qualquer CEP do Brasil e pra qualquer valor — uma camiseta ou dez. O prazo aparece ao fechar o pedido.</p></details>
          <details><summary class="mono">Trocas</summary><p>Você tem 30 dias pra trocar e 7 dias pra desistir da compra (direito de arrependimento). <a href="trocas.html" style="text-decoration:underline">Ver regras</a>.</p></details>
          <details><summary class="mono">Compra segura</summary><p>Conexão criptografada (HTTPS) e seus dados tratados conforme a LGPD. <a href="seguranca.html" style="text-decoration:underline">Saiba mais</a>.</p></details>
        </div>
      </div>
    </div>`;

  main.querySelector('.tamanhos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tam]'); if (!b) return;
    tamanho = b.dataset.tam;
    main.querySelectorAll('[data-tam]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    main.querySelector('[data-aviso]').textContent = '';
  });
  main.querySelector('[data-abrir-guia]').onclick = () => { const g = main.querySelector('[data-guia]'); g.open = true; g.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const out = main.querySelector('[data-qtd]');
  main.querySelector('[data-menos]').onclick = () => { qtd = Math.max(1, qtd - 1); out.textContent = qtd; };
  main.querySelector('[data-mais]').onclick = () => { qtd = Math.min(10, qtd + 1); out.textContent = qtd; };
  main.querySelector('[data-comprar]').onclick = () => {
    if (!tamanho) { main.querySelector('[data-aviso]').textContent = '← Escolha um tamanho primeiro'; return; }
    carrinho.adicionar(p.id, tamanho, qtd);
    aviso('Adicionado à sacola');
    document.dispatchEvent(new CustomEvent('abrir-carrinho'));
  };

  // "Combina com": mesma categoria, outro tipo
  const rel = cat.filter((x) => x.id !== p.id && (x.categoria === p.categoria || x.categoria === 'unissex') && x.tipo !== p.tipo).slice(0, 4);
  const extra = cat.filter((x) => x.id !== p.id && !rel.includes(x)).slice(0, 4 - rel.length);
  document.querySelector('[data-relacionados]').innerHTML = [...rel, ...extra].map(htmlCartao).join('');
}
