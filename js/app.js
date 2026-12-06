import { api, h, telHref, IS_DEMO, BASE, stripBase } from './ui.js';
import { renderHome } from './views/home.js';
import { renderUrgent } from './views/urgent.js';
import { renderPlans } from './views/plans.js';
import { renderFuneral } from './views/funeral.js';
import { renderFlowers } from './views/flowers.js';
import { renderObituaries } from './views/obituaries.js';
import { renderTribute } from './views/tribute.js';
import { renderGrave } from './views/grave.js';
import { renderSupport } from './views/support.js';
import { renderCemetery } from './views/cemetery.js';
import { renderStreaming } from './views/streaming.js';
import { renderMember } from './views/member.js';
import { renderPlanning } from './views/planning.js';
import { renderPet } from './views/pet.js';
import { renderCemeteries } from './views/cemeteries.js';
import { renderPrices } from './views/prices.js';
import { renderTrack } from './views/track.js';
import { renderWakes, renderRooms } from './views/wakes.js';
import { renderBuried, renderMasses, renderPlots, renderAbout } from './views/cemetery-pages.js';
import { renderContact, renderUpdate, renderArticles, renderArticle } from './views/contact.js';
import { icon } from './icons.js';
import { whatsappUrl } from './shared/tribute.js';
import { phoneE164 } from './shared/labels.js';

const ROUTES = [
  [/^\/$/, renderHome, null],
  [/^\/agora$/, renderUrgent, 'Alguém faleceu agora'],
  [/^\/planos$/, renderPlans, 'Planos funerários'],
  [/^\/funeral$/, renderFuneral, 'Orçamento de funeral'],
  [/^\/flores$/, renderFlowers, 'Coroas de flores'],
  [/^\/falecimentos$/, renderObituaries, 'Falecimentos'],
  [/^\/apoio$/, renderSupport, 'Depois da despedida'],
  [/^\/homenagem\/([a-z0-9]+)$/, renderTribute, null],
  [/^\/jazigo\/([a-z0-9]+)$/, renderGrave, null],
  [/^\/cemiterio\/([a-z0-9]+)$/, renderCemetery, null],
  [/^\/transmissao$/, renderStreaming, 'Transmissão ao vivo'],
  [/^\/associado$/, renderMember, 'Área do associado'],
  [/^\/planejar$/, renderPlanning, 'Planeje a sua despedida'],
  [/^\/pet$/, renderPet, 'Despedida de pets'],
  [/^\/cemiterios$/, renderCemeteries, 'Cemitérios do Brasil'],
  [/^\/precos$/, renderPrices, 'Tabela de preços'],
  [/^\/acompanhar$/, renderTrack, 'Acompanhe o atendimento'],
  [/^\/velorios$/, renderWakes, 'Velórios agendados'],
  [/^\/salas$/, renderRooms, 'Salas de velório'],
  [/^\/sepultados$/, renderBuried, 'Busca de sepultados'],
  [/^\/missas$/, renderMasses, 'Missas'],
  [/^\/jazigos$/, renderPlots, 'Compra de jazigos'],
  [/^\/o-cemiterio$/, renderAbout, 'O cemitério'],
  [/^\/contato$/, renderContact, 'Fale conosco'],
  [/^\/recadastramento$/, renderUpdate, 'Recadastramento'],
  [/^\/artigos$/, renderArticles, 'Artigos e notícias'],
  [/^\/artigos\/([a-z0-9]+)$/, renderArticle, null],
];

const main = document.getElementById('app');
const drawer = document.getElementById('drawer');
const menuButton = document.querySelector('[data-menu]');
const site = await api('/api/site');
document.body.append(h('a', {
  class: 'fab',
  href: site.info?.whatsapp && phoneE164(site.info.whatsapp) ? whatsappUrl('Olá, vim pelo site.', phoneE164(site.info.whatsapp)) : '/contato',
  ...(site.info?.whatsapp ? { target: '_blank', rel: 'noopener' } : {}),
}, icon('chat', { size: 20 }), h('span', null, 'Fale conosco')));

decorateShell();
setupDrawer();
if (IS_DEMO) showDemoBar();
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || link.target) return;
  const url = new URL(link.href);
  const target = stripBase(url.pathname);
  if (url.origin !== location.origin || !ROUTES.some(([re]) => re.test(target))) return;
  // A jump to a section of the page already open is left to the browser.
  if (url.hash && url.pathname === location.pathname && url.search === location.search) return;
  event.preventDefault();
  closeDrawer();
  if (url.pathname !== location.pathname || url.search !== location.search) history.pushState(null, '', url.pathname + url.search);
  render();
});
window.addEventListener('popstate', render);

let firstRender = true;
render();

async function render() {
  const path = stripBase(location.pathname);
  const route = ROUTES.find(([re]) => re.test(path));
  const [re, view, title] = route ?? [];
  markCurrentLinks(path);
  closeDrawer();
  document.documentElement.classList.remove('is-locked');
  window.scrollTo(0, 0);
  if (!route) {
    show(notFound());
    return;
  }
  document.title = title ? `${title} | ${site.brand}` : site.brand;
  try {
    show(await view({ site, params: path.match(re).slice(1), query: new URLSearchParams(location.search) }));
  } catch (err) {
    show(err.status === 404 ? notFound() : failure(err));
  }
}

function show(content) {
  main.replaceChildren(content);
  // Screen readers and the Tab key start from the new page, not from the link left behind.
  if (!firstRender) main.focus({ preventScroll: true });
  firstRender = false;
}

function decorateShell() {
  for (const slot of document.querySelectorAll('[data-icon]')) slot.replaceWith(icon(slot.dataset.icon));
  const label = document.querySelector('[data-phone-label]');
  if (site.phone) {
    label.textContent = site.phone;
    label.closest('a').href = telHref(site.phone);
  }
}

function markCurrentLinks(path) {
  for (const link of document.querySelectorAll('.bar__links a, .tabbar a, .drawer__links a')) {
    const target = stripBase(new URL(link.href).pathname);
    const current = target === path
      || (target === '/falecimentos' && path.startsWith('/homenagem/'))
      || (target === '/velorios' && path === '/salas')
      || (target === '/o-cemiterio' && ['/jazigos', '/missas', '/sepultados', '/recadastramento', '/contato'].includes(path))
      || (target === '/cemiterios' && (path.startsWith('/cemiterio/') || path.startsWith('/jazigo/')));
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function setupDrawer() {
  menuButton.addEventListener('click', openDrawer);
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer || event.target.closest('[data-menu-close]')) closeDrawer();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeDrawer(); });
}

function openDrawer() {
  drawer.hidden = false;
  menuButton.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('is-locked');
  for (const node of document.body.children) if (node !== drawer) node.inert = true;
  requestAnimationFrame(() => drawer.classList.add('is-open'));
  drawer.querySelector('.drawer__urgent').focus();
}

function closeDrawer() {
  if (drawer.hidden) return;
  drawer.classList.remove('is-open');
  drawer.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('is-locked');
  for (const node of document.body.children) node.inert = false;
  menuButton.focus({ preventScroll: true });
}

function showDemoBar() {
  const bar = h('div', { class: 'demo-bar' },
    h('div', { class: 'container demo-bar__inner' },
      h('span', null, 'Demonstração: o que você fizer fica só neste aparelho.'),
      h('button', { class: 'link-action', type: 'button', onclick: async () => {
        const { resetDemo } = await import('./demo/api.js');
        resetDemo();
        location.href = `${BASE}/`;
      } }, 'Restaurar exemplo')));
  document.body.prepend(bar);
}

function notFound() {
  return h('section', { class: 'container section stack' },
    h('h1', null, 'Página não encontrada'),
    h('p', { class: 'lead' }, 'O endereço pode ter mudado. Procure pelo nome em falecimentos.'),
    h('a', { class: 'link-action', href: '/falecimentos' }, 'Procurar uma homenagem'));
}

function failure(err) {
  return h('section', { class: 'container section stack' },
    h('h2', null, 'Não carregou'),
    h('p', null, err.message),
    h('button', { class: 'link-action', type: 'button', onclick: () => location.reload() }, 'Tentar de novo'));
}
