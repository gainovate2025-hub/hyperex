// =====================================================================
// HYPEREX — código compartilhado por todas as páginas da loja
// ---------------------------------------------------------------------
// Aqui ficam: topo (menu), rodapé, carrinho, aviso de cookies e as
// funções que leem o catálogo de produtos (data/catalogo.json).
// =====================================================================

export const LOJA = {
  nome: 'HYPEREX',
  freteGratis: true, // frete grátis em TODA a loja, sem valor mínimo
  freteGratisAcima: 0,
  parcelasSemJuros: 6,
  whatsapp: '5511978751958', // WhatsApp da loja pra dúvidas (55 + DDD + número)
  whatsappTexto: '(11) 97875-1958',
  // endereço do servidor de checkout (Cloudflare). Vazio = pagamento desligado.
  checkoutApi: 'https://hyperex-checkout.hyperex.workers.dev',
  // chave PÚBLICA do Mercado Pago (pode ficar no site, não é segredo).
  // Chave PÚBLICA de PRODUÇÃO (conta do Brayan).
  mpPublicKey: 'APP_USR-a3938b61-823c-4c70-bef9-3efe8271f7f0',
  // "Entrar com Google": ID do cliente OAuth (público, pode ficar no site). Vazio = botão escondido.
  googleClientId: '989224911590-58lq20g92lidmq237eio0rj9cq460oan.apps.googleusercontent.com',
  email: 'brayandiasdeoliveira350@gmail.com',
};

export const CATEGORIAS = {
  feminino: 'Feminino',
  masculino: 'Masculino',
  unissex: 'Unissex',
};
export const TIPOS = {
  blusas: 'Blusas & Camisetas',
  camisas: 'Camisas & Polos',
  moletons: 'Moletons & Tricôs',
  calcas: 'Calças',
  alfaiataria: 'Alfaiataria',
  shorts: 'Shorts & Bermudas',
  vestidos: 'Vestidos & Saias',
  tenis: 'Tênis',
  sapatos: 'Sapatos & Sandálias',
};

// Coleções especiais: cada uma tem sua cor no topo da página
export const COLECOES = {
  natal: { nome: 'Natal & Réveillon', frase: 'Vermelho, verde e branco pra fechar o ano.' },
  'old-money': { nome: 'Old Money', frase: 'Alfaiataria, tricô e couro. Elegância que não grita.' },
  street: { nome: 'Streetwear', frase: 'Oversized, cargo e baggy. Feito pra rua.' },
  marcas: { nome: 'Marcas', frase: 'Nike, Adidas, Lacoste, Melissa e mais.' },
};

// ATUALIZAÇÃO DE NATAL: enquanto estiver "true", a loja ganha as cores
// de Natal (faixa vermelha, detalhes dourados, seção especial na capa).
// Depois do Réveillon é só trocar pra false.
export const TEMA_NATAL = new Date() < new Date('2027-01-07');

// ------------------------------------------------------------ segurança
// Toda palavra que vem do catálogo passa por aqui antes de ir pra tela.
// Isso impede que um texto "malicioso" vire código dentro da página.
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const real = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const numero = (i) => '№ ' + String(i + 1).padStart(3, '0');
const svgFotoVazia = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#f1f1ef"/><text x="200" y="255" text-anchor="middle" font-family="monospace" font-size="16" fill="#7a7a7a">SEM FOTO</text></svg>'
);
export const foto = (p) => (p && p.imagem ? p.imagem : svgFotoVazia);

// ------------------------------------------------------------ catálogo
let _todos = null;
// todos os produtos à venda (inclui os ocultos, como o produto teste)
export async function catalogoTodos() {
  if (_todos) return _todos;
  try {
    const r = await fetch('data/catalogo.json', { cache: 'no-cache' });
    const todos = r.ok ? await r.json() : [];
    _todos = todos.filter((p) => p.ativo !== false);
  } catch { _todos = []; }
  return _todos;
}
// o que aparece na vitrine (sem os ocultos)
export async function catalogo() {
  return (await catalogoTodos()).filter((p) => !p.oculto);
}

// ------------------------------------------------------------ carrinho
// O carrinho fica guardado no próprio navegador (localStorage).
// É um "cookie essencial": sem ele o carrinho esqueceria tudo.
const CHAVE_CARRINHO = 'hx_carrinho';

// ------------------------------------------------------------ oferta de 1ª compra
// Na PRIMEIRA compra, a pessoa escolhe: com ou sem o perfume árabe Asad.
// Pra mudar o preço do perfume, é só trocar o "preco" aqui embaixo.
export const PERFUME = {
  id: 'perfume-asad',
  nome: 'Perfume Árabe Asad',
  categoria: 'unissex',
  tipo: 'perfume',
  preco: 68,
  imagem: 'img/perfume-asad.jpg',
  tamanhos: ['Único'],
};
const CHAVE_PERFUME = 'hx_perfume';      // 'com' ou 'sem'
const CHAVE_JA_COMPROU = 'hx_ja_comprou'; // marcar quando o 1º pedido for pago
export const oferta = {
  primeiraCompra: () => !localStorage.getItem(CHAVE_JA_COMPROU),
  escolha: () => localStorage.getItem(CHAVE_PERFUME) || '',
  escolher(valor) {
    localStorage.setItem(CHAVE_PERFUME, valor);
    const itens = carrinho.ler().filter((i) => i.id !== PERFUME.id);
    if (valor === 'com') itens.push({ id: PERFUME.id, tamanho: 'Único', qtd: 1 });
    carrinho.salvar(itens);
  },
};

export function htmlOfertaPerfume(temRoupa) {
  if (!oferta.primeiraCompra() || !temRoupa) return '';
  const e = oferta.escolha();
  return `<div class="oferta-perfume" data-oferta>
    <img src="${PERFUME.imagem}" alt="Perfume Árabe Asad, frasco preto e dourado" loading="lazy">
    <div class="oferta-perfume__texto">
      <span class="mono">Só na sua 1ª compra</span>
      <strong class="largo">Perfume Árabe Asad</strong>
      <small>Frasco preto e dourado. Amadeirado e especiado, com fundo de baunilha e âmbar.</small>
    </div>
    <div class="oferta-perfume__opcoes" role="radiogroup" aria-label="Perfume na primeira compra">
      <button role="radio" data-perfume="com" aria-checked="${e === 'com'}">Com perfume <b>+ ${real(PERFUME.preco)}</b></button>
      <button role="radio" data-perfume="sem" aria-checked="${e === 'sem'}">Sem perfume</button>
    </div>
  </div>`;
}

export const carrinho = {
  ler() {
    try { const c = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || '[]'); return Array.isArray(c) ? c : []; }
    catch { return []; }
  },
  salvar(itens) {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens));
    document.dispatchEvent(new CustomEvent('carrinho'));
  },
  adicionar(id, tamanho, qtd = 1) {
    const itens = this.ler();
    const achou = itens.find((i) => i.id === id && i.tamanho === tamanho);
    if (achou) achou.qtd = Math.min(10, achou.qtd + qtd);
    else itens.push({ id, tamanho, qtd });
    this.salvar(itens);
  },
  mudar(id, tamanho, qtd) {
    let itens = this.ler();
    if (id === PERFUME.id) { // perfume da oferta: no máximo 1, e "remover" = escolher sem
      if (qtd <= 0) return oferta.escolher('sem');
      qtd = 1;
    }
    if (qtd <= 0) itens = itens.filter((i) => !(i.id === id && i.tamanho === tamanho));
    else { const i = itens.find((i) => i.id === id && i.tamanho === tamanho); if (i) i.qtd = Math.min(10, qtd); }
    this.salvar(itens);
  },
  quantidade() { return this.ler().reduce((s, i) => s + i.qtd, 0); },
  // Junta o carrinho com os dados do catálogo (preço sempre vem do catálogo)
  async detalhado() {
    const cat = [...(await catalogoTodos()), PERFUME];
    const linhas = this.ler()
      .map((i) => ({ ...i, produto: cat.find((p) => p.id === i.id) }))
      .filter((i) => i.produto);
    const subtotal = linhas.reduce((s, i) => s + i.produto.preco * i.qtd, 0);
    return { linhas, subtotal };
  },
};

// ------------------------------------------------------------ ícones
const ICONE = {
  sacola: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
  fechar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m5 5 14 14M19 5 5 19"/></svg>',
};

// ------------------------------------------------------------ pedidos feitos neste aparelho
// guarda só o número do pedido, nenhum dado pessoal
const CHAVE_MEUS = 'hx_meus_pedidos';
export const meusPedidos = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE_MEUS) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
export const lembrarPedido = (n) => localStorage.setItem(CHAVE_MEUS, JSON.stringify([n, ...meusPedidos().filter((x) => x !== n)].slice(0, 10)));

// conta do cliente (entrou com o Google). No aparelho fica só um passe, sem senha nem e-mail
const CHAVE_CONTA = 'hx_conta';
async function pedirConta(caminho, corpo = {}) {
  const passe = localStorage.getItem(CHAVE_CONTA);
  const r = await fetch(LOJA.checkoutApi + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(passe ? { Authorization: 'Bearer ' + passe } : {}) }, body: JSON.stringify(corpo) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && caminho !== '/conta/entrar') localStorage.removeItem(CHAVE_CONTA); // passe vencido
  if (!r.ok) throw new Error(d.erro || 'erro');
  return d;
}
export const conta = {
  ligada: () => !!(LOJA.googleClientId && LOJA.checkoutApi),
  dentro: () => !!localStorage.getItem(CHAVE_CONTA),
  async entrar(credencial) { localStorage.setItem(CHAVE_CONTA, (await pedirConta('/conta/entrar', { credencial })).token); },
  async sair() { // limpa tudo deste aparelho (os pedidos continuam salvos na conta)
    await pedirConta('/conta/sair').catch(() => {});
    [CHAVE_CONTA, CHAVE_MEUS].forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem('hx_ultimo_pedido');
  },
};

// todos os pedidos da pessoa: da conta Google, ou só os deste aparelho se não entrou
export async function lerPedidos() {
  if (conta.ligada() && conta.dentro()) {
    try { return await pedirConta('/conta/pedidos', { pedidos: meusPedidos() }); } catch { /* sem conta: segue com o aparelho */ }
  }
  const lidos = await Promise.all(meusPedidos().map((n) => fetch(`${LOJA.checkoutApi}/pedido?id=${encodeURIComponent(n)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  return { email: '', pedidos: lidos.filter(Boolean) };
}

// quem já comprou vê, ao entrar na loja, em que etapa o pedido está (some depois de entregue)
const FRASE_ETAPA = { preparando: 'Preparando', caminho: 'A caminho do seu endereço', chegando: 'Chegando' };
async function mostrarMeuPedido() {
  if (!LOJA.checkoutApi || (!meusPedidos().length && !conta.dentro()) || /pedido\.html|carrinho\.html/.test(location.pathname)) return;
  const { pedidos: lidos } = await lerPedidos();
  const andando = lidos.filter((p) => FRASE_ETAPA[p.etapa]);
  if (!andando.length) return;
  const p = andando[0];
  const a = document.createElement('a');
  a.className = 'meu-pedido';
  a.href = andando.length > 1 ? 'pedido.html?acompanhar' : 'pedido.html?id=' + encodeURIComponent(p.id);
  a.innerHTML = `<span>${andando.length > 1 ? `Seus ${andando.length} pedidos` : 'Seu pedido'}: <b>${andando.length > 1 ? 'em andamento' : FRASE_ETAPA[p.etapa]}</b></span><span class="meu-pedido__ver">Ver onde está →</span>`;
  document.querySelector('.topo').after(a);
}

// ------------------------------------------------------------ topo e rodapé
function linkCat(cat, tipo, col, marca) {
  const q = new URLSearchParams();
  if (cat) q.set('cat', cat);
  if (tipo) q.set('tipo', tipo);
  if (col) q.set('col', col);
  if (marca) q.set('marca', marca);
  return 'loja.html' + (q.toString() ? '?' + q : '');
}
export { linkCat };

function montarTopo(cat) {
  const conta = (f) => cat.filter(f).length;
  const daCat = (c) => (p) => !c || p.categoria === c || p.categoria === 'unissex';
  const coluna = (titulo, c, tipos) => `
    <div class="mega__col">
      <h4 class="mono">${titulo}</h4>
      ${tipos.map((t) => `<a href="${linkCat(c, t)}">${TIPOS[t]}<small>${conta((p) => daCat(c)(p) && p.tipo === t)}</small></a>`).join('')}
      <a href="${linkCat(c)}">Ver tudo<small>${conta(daCat(c))}</small></a>
    </div>`;
  const colecoes = (c) => `<div class="mega__col"><h4 class="mono">Coleções</h4>
      ${Object.entries(COLECOES).map(([k, v]) => `<a href="${linkCat(c, '', k)}"${k === 'natal' && TEMA_NATAL ? ' class="mega__natal"' : ''}>${v.nome}<small>${conta((p) => daCat(c)(p) && p.colecao === k)}</small></a>`).join('')}</div>`;
  const marcas = [...new Set(cat.filter((p) => p.marca).map((p) => p.marca))].sort();
  const megaF = coluna('Roupas', 'feminino', ['blusas', 'moletons', 'calcas', 'alfaiataria', 'vestidos']) +
    coluna('Calçados', 'feminino', ['tenis', 'sapatos']) + colecoes('feminino');
  const megaM = coluna('Roupas', 'masculino', ['blusas', 'camisas', 'moletons', 'calcas', 'alfaiataria', 'shorts']) +
    coluna('Calçados', 'masculino', ['tenis', 'sapatos']) + colecoes('masculino');
  const megaT = `<div class="mega__col"><h4 class="mono">Para</h4>
      <a href="${linkCat('feminino', 'tenis')}">Feminino<small>${conta((p) => daCat('feminino')(p) && p.tipo === 'tenis')}</small></a>
      <a href="${linkCat('masculino', 'tenis')}">Masculino<small>${conta((p) => daCat('masculino')(p) && p.tipo === 'tenis')}</small></a>
      <a href="${linkCat('', 'tenis')}">Todos os tênis<small>${conta((p) => p.tipo === 'tenis')}</small></a></div>
    <div class="mega__col mega__col--2"><h4 class="mono">Por marca</h4>
      ${marcas.map((m) => `<a href="${linkCat('', '', '', m)}">${esc(m)}<small>${conta((p) => p.marca === m)}</small></a>`).join('') || '<span class="mono">Em breve</span>'}</div>
    <div class="mega__col"><h4 class="mono">Básicos</h4><a href="loja.html?tipo=tenis&amp;basico=1">Tênis básicos</a><a href="${linkCat('feminino', 'sapatos')}">Sapatos femininos</a></div>`;
  const q = new URLSearchParams(location.search);
  const atual = (cond) => (cond ? 'aria-current="page"' : '');

  const frasesFaixa = TEMA_NATAL
    ? `<span>🎄 Coleção de Natal & Réveillon no ar</span><span>Frete zero. Qualquer CEP. Qualquer valor.</span><span>Presente? Troca garantida até janeiro</span><span>Pix, boleto ou até ${LOJA.parcelasSemJuros}x no cartão</span><span>Compra 100% segura</span>`
    : `<span>Frete zero. Qualquer CEP. Qualquer valor.</span><span>Pix, boleto ou até ${LOJA.parcelasSemJuros}x no cartão</span><span>Troca grátis em 30 dias</span><span>Compra 100% segura</span><span>Coleção 01 — disponível agora</span>`;

  const topo = document.createElement('header');
  topo.className = 'topo';
  topo.innerHTML = `
    <div class="faixa" aria-hidden="true"><div class="faixa__trilho">${Array(2).fill(frasesFaixa).join('')}</div></div>
    <div class="topo__barra">
      <button class="icone-btn btn-menu" aria-label="Abrir menu" aria-expanded="false">${ICONE.menu}</button>
      <ul class="topo__nav">
        <li class="so-menu"><a class="topo__link" href="pedido.html?acompanhar">Meus pedidos</a></li>
        <li><a class="topo__link" href="${linkCat('feminino')}" ${atual(q.get('cat') === 'feminino' && !q.get('col'))}>Feminino</a><div class="mega">${megaF}</div></li>
        <li><a class="topo__link" href="${linkCat('masculino')}" ${atual(q.get('cat') === 'masculino' && !q.get('col'))}>Masculino</a><div class="mega">${megaM}</div></li>
        <li><a class="topo__link" href="${linkCat('', 'tenis')}" ${atual(q.get('tipo') === 'tenis' && !q.get('cat'))}>Tênis</a><div class="mega">${megaT}</div></li>
        <li><a class="topo__link" href="${linkCat('', '', 'old-money')}" ${atual(q.get('col') === 'old-money')}>Old Money</a></li>
        <li><a class="topo__link" href="${linkCat('', '', 'street')}" ${atual(q.get('col') === 'street')}>Street</a></li>
        ${TEMA_NATAL ? `<li><a class="topo__link topo__link--natal" href="${linkCat('', '', 'natal')}" ${atual(q.get('col') === 'natal')}>Natal</a></li>` : ''}
      </ul>
      <a class="topo__marca" href="index.html" aria-label="${LOJA.nome} — início">${LOJA.nome}<sup>®</sup></a>
      <div class="topo__acoes">
        <a class="icone-btn fora-menu" href="pedido.html?acompanhar">Meus pedidos</a>
        <a class="icone-btn" href="loja.html#busca" aria-label="Buscar">${ICONE.busca}</a>
        <button class="icone-btn" data-abrir-carrinho aria-label="Abrir sacola">
          ${ICONE.sacola}<span class="contador" data-contador>0</span>
        </button>
      </div>
    </div>`;
  document.body.prepend(topo);

  const btnMenu = topo.querySelector('.btn-menu');
  btnMenu.addEventListener('click', () => {
    const aberto = topo.classList.toggle('menu-aberto');
    btnMenu.setAttribute('aria-expanded', aberto);
    btnMenu.innerHTML = aberto ? ICONE.fechar : ICONE.menu;
    document.body.style.overflow = aberto ? 'hidden' : '';
  });
}

function montarRodape() {
  const r = document.createElement('footer');
  r.className = 'rodape';
  r.innerHTML = `
    <div class="rodape__grade">
      <div>
        <h4 class="mono">Lista ${LOJA.nome}</h4>
        <p class="largo" style="font-size:28px;margin:0">Chegou drop novo?<br>Você sabe primeiro.</p>
        <form class="rodape__news" data-news>
          <label class="so-leitor" for="news-email">Seu e-mail</label>
          <input id="news-email" type="email" required placeholder="seu@email.com" autocomplete="email">
          <button type="submit">Entrar →</button>
        </form>
      </div>
      <div><h4 class="mono">Comprar</h4>
        <a href="${linkCat('feminino')}">Feminino</a><a href="${linkCat('masculino')}">Masculino</a>
        <a href="${linkCat('', 'tenis')}">Tênis</a><a href="${linkCat('', '', 'old-money')}">Old Money</a><a href="${linkCat('', '', 'street')}">Streetwear</a><a href="${linkCat('', '', 'natal')}">Natal & Réveillon</a>
      </div>
      <div><h4 class="mono">Ajuda</h4>
        <a href="pedido.html?acompanhar">Meus pedidos</a><a href="trocas.html">Trocas e devoluções</a><a href="carrinho.html">Minha sacola</a>
        ${LOJA.whatsapp ? `<a href="${linkWhats()}" target="_blank" rel="noopener noreferrer">WhatsApp ${LOJA.whatsappTexto}</a>` : ''}
        <a href="mailto:${LOJA.email}">${LOJA.email}</a>
      </div>
      <div><h4 class="mono">Legal</h4>
        <a href="privacidade.html">Política de privacidade</a><a href="cookies.html">Política de cookies</a>
        <a href="seguranca.html">Segurança</a><a href="#" data-reabrir-cookies>Preferências de cookies</a>
      </div>
    </div>
    <div class="rodape__gigante" aria-hidden="true">${LOJA.nome}</div>
    <div class="rodape__base mono">
      <span>© ${new Date().getFullYear()} ${LOJA.nome}. Todos os direitos reservados.</span>
      <span>Site protegido · HTTPS · LGPD</span>
    </div>`;
  document.body.append(r);
  r.querySelector('[data-news]').addEventListener('submit', (e) => {
    e.preventDefault();
    e.target.reset();
    aviso('Pronto! Você está na lista.');
  });
  r.querySelector('[data-reabrir-cookies]').addEventListener('click', (e) => { e.preventDefault(); bannerCookies(true); });
}

// ------------------------------------------------------------ gaveta do carrinho
function montarGaveta() {
  const veu = document.createElement('div');
  veu.className = 'veu';
  const g = document.createElement('aside');
  g.className = 'gaveta';
  g.setAttribute('aria-label', 'Sacola');
  g.setAttribute('aria-hidden', 'true');
  g.innerHTML = `
    <div class="gaveta__topo"><span class="largo">Sacola</span><button class="icone-btn" data-fechar aria-label="Fechar">${ICONE.fechar}</button></div>
    <div class="gaveta__itens" data-itens></div>
    <div class="gaveta__pe" data-pe></div>`;
  document.body.append(veu, g);
  const abrir = () => { veu.classList.add('aberto'); g.classList.add('aberto'); g.setAttribute('aria-hidden', 'false'); g.querySelector('[data-fechar]').focus(); };
  const fechar = () => { veu.classList.remove('aberto'); g.classList.remove('aberto'); g.setAttribute('aria-hidden', 'true'); };
  veu.addEventListener('click', fechar);
  g.querySelector('[data-fechar]').addEventListener('click', fechar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-abrir-carrinho]')) abrir(); });
  document.addEventListener('abrir-carrinho', abrir);
  ligarItens(g);
  const desenhar = async () => {
    const { linhas, subtotal } = await carrinho.detalhado();
    g.querySelector('[data-itens]').innerHTML = linhas.length
      ? linhas.map(htmlItem).join('')
      : `<div class="vazio"><div class="largo">Vazia.</div><p class="mono">Sua sacola está esperando.</p><a class="btn" href="loja.html">Ver produtos <span class="seta">→</span></a></div>`;
    const temRoupa = linhas.some((i) => i.produto.id !== PERFUME.id);
    g.querySelector('[data-pe]').innerHTML = linhas.length ? `${htmlOfertaPerfume(temRoupa)}${htmlFrete(subtotal)}
      <div class="linha-total linha-total--forte"><span>Subtotal</span><span>${real(subtotal)}</span></div>
      <a class="btn btn--cheio" href="carrinho.html">Ver sacola e finalizar <span class="seta">→</span></a>` : '';
  };
  document.addEventListener('carrinho', desenhar);
  window.addEventListener('storage', (e) => { if (e.key === CHAVE_CARRINHO) document.dispatchEvent(new CustomEvent('carrinho')); });
  desenhar();
}

export function htmlFrete(subtotal) {
  if (LOJA.freteGratis) return `<div class="aviso-frete"><span class="mono">Frete</span><b class="largo">R$ 0,00</b><small>Por nossa conta, até a sua porta.</small></div>`;
  const falta = LOJA.freteGratisAcima - subtotal;
  const pct = Math.min(100, (subtotal / LOJA.freteGratisAcima) * 100);
  return `<div class="mono">${falta > 0 ? `Faltam <b>${real(falta)}</b> pro frete grátis` : 'Você ganhou frete grátis ✓'}</div>
    <div class="barra-frete"><span style="width:${pct}%"></span></div>`;
}

export function htmlItem(i) {
  const p = i.produto;
  const ehPerfume = p.id === PERFUME.id;
  const fotoHtml = `<img src="${esc(foto(p))}" alt="${esc(p.nome)}" loading="lazy">`;
  return `<div class="item-carrinho${ehPerfume ? ' item-carrinho--perfume' : ''}" data-id="${esc(p.id)}" data-tam="${esc(i.tamanho)}">
    ${ehPerfume ? `<span class="item-carrinho__foto">${fotoHtml}</span>` : `<a class="item-carrinho__foto" href="produto.html?id=${encodeURIComponent(p.id)}">${fotoHtml}</a>`}
    <div>
      <div class="item-carrinho__nome">${esc(p.nome)}</div>
      <div class="mono" style="color:var(--cinza);margin-top:4px">${ehPerfume ? 'Oferta da 1ª compra' : 'Tam: ' + esc(i.tamanho || 'Único')}</div>
      ${ehPerfume ? '' : `<div class="quantidade"><button data-menos aria-label="Diminuir">−</button><output>${i.qtd}</output><button data-mais aria-label="Aumentar">+</button></div>`}
    </div>
    <div class="item-carrinho__lado"><span>${real(p.preco * i.qtd)}</span><button class="link-remover" data-remover>Remover</button></div>
  </div>`;
}

// Liga os botões +, − e remover de uma lista de itens do carrinho
export function ligarItens(raiz) {
  raiz.addEventListener('click', (e) => {
    const item = e.target.closest('.item-carrinho');
    if (!item) return;
    const { id, tam } = item.dataset;
    const atual = carrinho.ler().find((i) => i.id === id && i.tamanho === tam);
    if (!atual) return;
    if (e.target.closest('[data-mais]')) carrinho.mudar(id, tam, atual.qtd + 1);
    else if (e.target.closest('[data-menos]')) carrinho.mudar(id, tam, atual.qtd - 1);
    else if (e.target.closest('[data-remover]')) carrinho.mudar(id, tam, 0);
  });
}

function atualizarContador() {
  const n = carrinho.quantidade();
  document.querySelectorAll('[data-contador]').forEach((el) => { el.textContent = n; el.dataset.zero = n === 0; });
}

// ------------------------------------------------------------ aviso rápido
let _toast;
export function aviso(texto) {
  if (!_toast) { _toast = document.createElement('div'); _toast.className = 'toast'; _toast.setAttribute('role', 'status'); document.body.append(_toast); }
  _toast.textContent = texto;
  _toast.classList.add('visivel');
  clearTimeout(_toast._t);
  _toast._t = setTimeout(() => _toast.classList.remove('visivel'), 2600);
}

// ------------------------------------------------------------ cookies (LGPD)
// Por padrão NADA além do essencial é ligado. O visitante escolhe.
const CHAVE_COOKIES = 'hx_cookies';
export function consentimento() {
  try { return JSON.parse(localStorage.getItem(CHAVE_COOKIES)); } catch { return null; }
}
function bannerCookies(forcar = false) {
  if (!forcar && consentimento()) return;
  document.querySelector('.cookies')?.remove();
  const atual = consentimento() || { analise: false, marketing: false };
  const b = document.createElement('div');
  b.className = 'cookies';
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-label', 'Aviso de cookies');
  b.innerHTML = `
    <div class="cookies__corpo">
      <span class="mono">Cookies</span>
      <p>Usamos cookies essenciais pra sacola e o site funcionarem. Os outros só com a sua permissão. <a href="cookies.html">Saiba mais</a>.</p>
    </div>
    <div class="cookies__opcoes">
      <label><span><b>Essenciais</b><br><small>Sacola, segurança e suas escolhas. Sempre ligados.</small></span><input type="checkbox" checked disabled></label>
      <label><span><b>Análise</b><br><small>Contar visitas de forma anônima pra melhorar a loja.</small></span><input type="checkbox" data-c="analise" ${atual.analise ? 'checked' : ''}></label>
      <label><span><b>Marketing</b><br><small>Mostrar ofertas da ${LOJA.nome} em outros sites.</small></span><input type="checkbox" data-c="marketing" ${atual.marketing ? 'checked' : ''}></label>
    </div>
    <div class="cookies__botoes">
      <button data-recusar>Só essenciais</button>
      <button class="principal" data-aceitar>Aceitar todos</button>
      <button class="cookies__config" data-config>Configurar</button>
    </div>`;
  document.body.append(b);
  const salvar = (escolha) => {
    localStorage.setItem(CHAVE_COOKIES, JSON.stringify({ ...escolha, data: new Date().toISOString(), versao: 1 }));
    b.remove();
    aviso('Preferências salvas');
  };
  b.querySelector('[data-recusar]').onclick = () => salvar({ analise: false, marketing: false });
  b.querySelector('[data-aceitar]').onclick = () => salvar({ analise: true, marketing: true });
  b.querySelector('[data-config]').onclick = (e) => {
    const op = b.querySelector('.cookies__opcoes');
    if (op.classList.contains('aberto')) {
      salvar({ analise: b.querySelector('[data-c=analise]').checked, marketing: b.querySelector('[data-c=marketing]').checked });
    } else { op.classList.add('aberto'); e.target.textContent = 'Salvar minhas escolhas'; }
  };
}
export { bannerCookies };

// ------------------------------------------------------------ cartão de produto
export function htmlCartao(p, i) {
  const tamanhoPadrao = (p.tamanhos && p.tamanhos[0]) || 'Único';
  const produtoSo = p.tipo === 'tenis' || p.tipo === 'sapatos';
  return `<article class="cartao${produtoSo ? ' cartao--produto' : ''}">
    <a class="cartao__foto" href="produto.html?id=${encodeURIComponent(p.id)}">
      <img src="${esc(foto(p))}" alt="${esc(p.nome)}" loading="lazy">
      <span class="cartao__num mono">${numero(i)}</span>
      ${p.precoAntigo > p.preco ? `<span class="cartao__selo mono">−${Math.round((1 - p.preco / p.precoAntigo) * 100)}%</span>` : p.colecao === 'natal' && TEMA_NATAL ? '<span class="cartao__selo cartao__selo--natal mono">Natal</span>' : p.marca ? `<span class="cartao__selo mono">${esc(p.marca)}</span>` : p.destaque ? '<span class="cartao__selo mono">Destaque</span>' : ''}
    </a>
    <div class="cartao__rapido">
      <button data-rapido="${esc(p.id)}" data-tam="${esc(tamanhoPadrao)}">+ Sacola (${esc(tamanhoPadrao)})</button>
      <a class="mono" style="flex:1;display:grid;place-items:center;height:40px;background:var(--preto);color:var(--branco)" href="produto.html?id=${encodeURIComponent(p.id)}">Ver tamanhos</a>
    </div>
    <a class="cartao__info" href="produto.html?id=${encodeURIComponent(p.id)}">
      <div><div class="cartao__nome">${esc(p.nome)}</div><div class="cartao__cat mono">${p.colecao && COLECOES[p.colecao] && p.colecao !== 'marcas' ? esc(COLECOES[p.colecao].nome) : esc(CATEGORIAS[p.categoria] || '')} / ${esc(TIPOS[p.tipo] || '')}</div></div>
      <div class="cartao__preco">${p.precoAntigo > p.preco ? `<s>${real(p.precoAntigo)}</s>` : ''}${real(p.preco)}${LOJA.freteGratis ? '<span class="cartao__frete">Frete R$ 0</span>' : ''}</div>
    </a>
  </article>`;
}

// ------------------------------------------------------------ inicia tudo
// Rastreio: aceita um link (https://...) ou um código dos Correios (AA123456789BR).
// Outros códigos aparecem na tela pra copiar, só que sem botão.
export function linkRastreio(codigo) {
  const c = String(codigo || '').trim();
  if (/^https:\/\/\S+$/i.test(c)) { try { return new URL(c).href; } catch { return ''; } }
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/i.test(c)) return 'https://rastreamento.correios.com.br/app/index.php?objetos=' + c.toUpperCase();
  return '';
}
// link do WhatsApp com uma mensagem pronta
export function linkWhats(msg = 'Olá! Vim pelo site da HYPEREX e tenho uma dúvida.') {
  return `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(msg)}`;
}
const ICONE_WHATS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>';
function botaoWhats() {
  if (!LOJA.whatsapp || document.querySelector('.whats')) return;
  const nome = document.querySelector('.produto__info h1')?.textContent;
  const a = document.createElement('a');
  a.className = 'whats';
  a.href = linkWhats(nome ? `Olá! Tenho uma dúvida sobre: ${nome}` : undefined);
  a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.setAttribute('aria-label', 'Tirar dúvida no WhatsApp');
  a.innerHTML = ICONE_WHATS + '<span class="mono">Dúvidas?</span>';
  document.body.append(a);
}
export { ICONE_WHATS };

export async function iniciar() {
  if (TEMA_NATAL) document.body.classList.add('tema-natal');
  const cat = await catalogo();
  montarTopo(cat);
  montarRodape();
  montarGaveta();
  mostrarMeuPedido();
  atualizarContador();
  document.addEventListener('carrinho', atualizarContador);
  // botão "+ Sacola" rápido nos cartões
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rapido]');
    if (!b) return;
    carrinho.adicionar(b.dataset.rapido, b.dataset.tam, 1);
    aviso('Adicionado à sacola');
    document.dispatchEvent(new CustomEvent('abrir-carrinho'));
  });
  // botões "Com perfume" / "Sem perfume" (gaveta e página da sacola)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-perfume]');
    if (!b) return;
    oferta.escolher(b.dataset.perfume);
    aviso(b.dataset.perfume === 'com' ? 'Perfume Asad adicionado' : 'Ok, sem perfume');
  });
  // se a sacola ficar só com o perfume, ele sai também
  document.addEventListener('carrinho', () => {
    const itens = carrinho.ler();
    if (itens.length && itens.every((i) => i.id === PERFUME.id)) carrinho.salvar([]);
  });
  bannerCookies();
  setTimeout(botaoWhats, 400); // depois que a página do produto montar o nome
  return cat;
}
