// Páginas legais: só monta topo/rodapé e liga o botão de cookies
import { iniciar, bannerCookies } from './loja.js';

await iniciar();
const aqui = location.pathname.split('/').pop();
document.querySelectorAll('.texto-legal nav a').forEach((a) => {
  if (a.getAttribute('href') === aqui) { a.setAttribute('aria-current', 'page'); a.style.textDecoration = 'underline'; }
});
document.querySelector('[data-reabrir-cookies-pagina]')?.addEventListener('click', () => bannerCookies(true));
