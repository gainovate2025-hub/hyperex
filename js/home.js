// Página inicial: preenche contadores, fotos da capa e as vitrines
import { iniciar, htmlCartao, esc, foto, TEMA_NATAL } from './loja.js';

const cat = await iniciar();

// quantos produtos tem em cada categoria
document.querySelectorAll('[data-conta]').forEach((el) => {
  const n = cat.filter((p) => p.categoria === el.dataset.conta || p.categoria === 'unissex').length;
  el.textContent = String(n).padStart(2, '0');
});
document.querySelectorAll('[data-conta-tipo]').forEach((el) => {
  el.textContent = String(cat.filter((p) => p.tipo === el.dataset.contaTipo).length).padStart(2, '0');
});

document.querySelectorAll('[data-conta-col]').forEach((el) => {
  el.textContent = String(cat.filter((p) => p.colecao === el.dataset.contaCol).length).padStart(2, '0');
});

// Natal: 4 peças da coleção na faixa vermelha
const natal = cat.filter((p) => p.colecao === 'natal');
if (TEMA_NATAL && natal.length) {
  document.querySelector('[data-natal]').hidden = false;
  document.querySelector('[data-natal-fotos]').innerHTML = natal.slice(0, 4).map((p) =>
    `<a href="produto.html?id=${encodeURIComponent(p.id)}"><img src="${esc(foto(p))}" alt="${esc(p.nome)}"></a>`).join('');
}

// 4 fotos na capa: prioriza os marcados como destaque
const ordenados = [...cat].sort((a, b) => (b.destaque === true) - (a.destaque === true));
const capaFotos = document.querySelector('[data-capa-fotos]');
if (capaFotos) capaFotos.innerHTML = ordenados.slice(0, 4).map((p, i) =>
  `<a href="produto.html?id=${encodeURIComponent(p.id)}"><img src="${esc(foto(p))}" alt="${esc(p.nome)}"><span class="mono">${String(i + 1).padStart(2, '0')}</span></a>`
).join('') || '<div style="grid-column:1/-1;background:var(--papel);display:grid;place-items:center" class="mono">Em breve</div>';

const vazio = '<div class="vazio"><div class="largo">Em breve.</div><p class="mono">Os primeiros produtos estão sendo escolhidos.</p></div>';

// mistura: uma peça de cada coleção por vez (destaques primeiro)
const roupas = ordenados.filter((p) => p.tipo !== 'tenis' && p.tipo !== 'sapatos');
const grupos = {};
roupas.forEach((p) => (grupos[p.colecao || ''] ||= []).push(p));
const destaques = [];
while (destaques.length < 8 && Object.values(grupos).some((g) => g.length)) {
  for (const g of Object.values(grupos)) if (g.length && destaques.length < 8) destaques.push(g.shift());
}
document.querySelector('[data-destaques]').innerHTML = destaques.map(htmlCartao).join('') || vazio;

const tenis = [...cat.filter((p) => p.tipo === 'tenis' && p.marca), ...cat.filter((p) => p.tipo === 'tenis' && !p.marca), ...cat.filter((p) => p.tipo === 'sapatos')].slice(0, 8);
document.querySelector('[data-tenis]').innerHTML = tenis.map(htmlCartao).join('') || vazio;

// vídeo da capa: quem pediu "menos movimento" no celular/computador vê só a imagem parada
const video = document.querySelector('[data-video-capa]');
if (video && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { video.removeAttribute('autoplay'); video.pause(); }
