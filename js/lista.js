// Página de lista: filtra e ordena os produtos. Os filtros ficam no
// endereço (ex: loja.html?cat=feminino&tipo=calcas) pra dar pra compartilhar.
import { iniciar, htmlCartao, esc, CATEGORIAS, TIPOS, COLECOES } from './loja.js';

const cat = await iniciar();
const url = new URL(location.href);
const estado = {
  cat: url.searchParams.get('cat') || '',
  tipo: url.searchParams.get('tipo') || '',
  tam: url.searchParams.get('tam') || '',
  preco: url.searchParams.get('preco') || '',
  q: url.searchParams.get('q') || '',
  col: url.searchParams.get('col') || '',
  marca: url.searchParams.get('marca') || '',
  basico: url.searchParams.get('basico') || '',
  ordem: url.searchParams.get('ordem') || 'relevancia',
};

const FAIXAS = { ate100: ['Até R$ 100', 0, 100], ate200: ['R$ 100 – 200', 100, 200], ate400: ['R$ 200 – 400', 200, 400], mais: ['Acima de R$ 400', 400, Infinity] };
const tamanhosExistentes = [...new Set(cat.flatMap((p) => p.tamanhos || []))].sort((a, b) => {
  const ordem = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG'];
  const ia = ordem.indexOf(a), ib = ordem.indexOf(b);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1; if (ib >= 0) return 1;
  return Number(a) - Number(b) || String(a).localeCompare(b);
});

const sem = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function chips(chave, opcoes) {
  document.querySelector(`[data-f="${chave}"]`).innerHTML = opcoes.map(([valor, rotulo]) =>
    `<button class="chip" data-chave="${chave}" data-valor="${esc(valor)}" aria-pressed="${estado[chave] === valor}">${esc(rotulo)}</button>`
  ).join('');
}
function desenharFiltros() {
  chips('col', Object.entries(COLECOES).map(([k, v]) => [k, v.nome]));
  chips('cat', Object.entries(CATEGORIAS).filter(([k]) => k !== 'unissex'));
  chips('marca', [...new Set(cat.filter((p) => p.marca).map((p) => p.marca))].sort().map((m) => [m, m]));
  chips('tipo', Object.entries(TIPOS));
  chips('tam', tamanhosExistentes.map((t) => [t, t]));
  chips('preco', Object.entries(FAIXAS).map(([k, v]) => [k, v[0]]));
}

function filtrar() {
  let r = cat.filter((p) =>
    (!estado.cat || p.categoria === estado.cat || p.categoria === 'unissex') &&
    (!estado.col || p.colecao === estado.col || (estado.col === 'marcas' && p.marca)) &&
    (!estado.marca || p.marca === estado.marca) &&
    (!estado.basico || !p.marca) &&
    (!estado.tipo || p.tipo === estado.tipo) &&
    (!estado.tam || (p.tamanhos || []).includes(estado.tam)) &&
    (!estado.preco || (p.preco >= FAIXAS[estado.preco][1] && p.preco < FAIXAS[estado.preco][2])) &&
    (!estado.q || sem(`${p.nome} ${TIPOS[p.tipo]} ${CATEGORIAS[p.categoria]} ${p.marca || ''} ${COLECOES[p.colecao]?.nome || ''} ${p.descricao || ''}`).includes(sem(estado.q)))
  );
  if (estado.ordem === 'menor') r.sort((a, b) => a.preco - b.preco);
  if (estado.ordem === 'maior') r.sort((a, b) => b.preco - a.preco);
  if (estado.ordem === 'novos') r.sort((a, b) => String(b.aprovadoEm).localeCompare(String(a.aprovadoEm)));
  if (estado.ordem === 'relevancia') r.sort((a, b) => (b.destaque === true) - (a.destaque === true));
  return r;
}

function desenhar() {
  const r = filtrar();
  const titulo = [estado.col && COLECOES[estado.col]?.nome, estado.marca, estado.cat && CATEGORIAS[estado.cat], estado.tipo && (estado.basico ? TIPOS[estado.tipo] + ' básicos' : TIPOS[estado.tipo])].filter(Boolean);
  const cab = document.querySelector('.lista__cabeca');
  if (estado.col) cab.dataset.col = estado.col; else delete cab.dataset.col;
  document.querySelector('[data-frase]').textContent = estado.col ? COLECOES[estado.col]?.frase || '' : '';
  document.querySelector('[data-titulo]').textContent = estado.q ? `“${estado.q}”` : (titulo.length ? titulo.join(' / ') : 'Tudo');
  document.querySelector('[data-trilha]').textContent = 'Loja' + (titulo.length ? ' / ' + titulo.join(' / ') : '');
  document.title = `${titulo.join(' ') || 'Loja'} — HYPEREX`;
  document.querySelector('[data-total]').textContent = `${r.length} ${r.length === 1 ? 'produto' : 'produtos'}`;
  document.querySelector('[data-grade]').innerHTML = r.map(htmlCartao).join('') ||
    '<div class="vazio"><div class="largo">Nada aqui.</div><p class="mono">Tente tirar algum filtro.</p></div>';
  desenharFiltros();
  // guarda os filtros no endereço sem recarregar a página
  const u = new URL(location.href);
  for (const [k, v] of Object.entries(estado)) { if (v && !(k === 'ordem' && v === 'relevancia')) u.searchParams.set(k, v); else u.searchParams.delete(k); }
  history.replaceState(null, '', u);
}

document.querySelector('[data-filtros]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-chave]');
  if (b) { const { chave, valor } = b.dataset; estado[chave] = estado[chave] === valor ? '' : valor; desenhar(); }
  if (e.target.closest('[data-limpar]')) { Object.assign(estado, { cat: '', tipo: '', tam: '', preco: '', q: '', col: '', marca: '', basico: '' }); document.querySelector('#busca').value = ''; desenhar(); }
});
const busca = document.querySelector('#busca');
busca.value = estado.q;
let espera;
busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { estado.q = busca.value.trim().slice(0, 60); desenhar(); }, 200); });
if (location.hash === '#busca') busca.focus();
const ordem = document.querySelector('[data-ordem]');
ordem.value = estado.ordem;
ordem.addEventListener('change', () => { estado.ordem = ordem.value; desenhar(); });
const btnF = document.querySelector('[data-abrir-filtros]');
btnF.addEventListener('click', () => {
  const aberto = document.querySelector('[data-filtros]').classList.toggle('aberto');
  btnF.setAttribute('aria-pressed', aberto); btnF.setAttribute('aria-expanded', aberto);
});

desenhar();
