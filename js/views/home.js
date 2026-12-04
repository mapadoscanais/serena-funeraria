import { h, photo } from '../ui.js';
import { formatMoney, formatDateTime } from '../shared/format.js';
import { CEREMONY_LABELS } from '../shared/tribute.js';

export function renderHome({ site }) {
  const plans = site.catalog.filter((i) => i.kind === 'plan');
  const packages = site.catalog.filter((i) => i.kind === 'package');

  return h('div', null,
    hero(),
    urgentBand(),
    plansSection(plans),
    packagesSection(packages),
    farewellSection(),
    site.upcoming.length ? upcomingSection(site.upcoming) : null,
    tributeSection(),
  );
}

function hero() {
  return h('section', { class: 'hero' },
    h('figure', { class: 'hero__photo' },
      h('img', { src: '/img/hero.jpg', alt: 'Lírios brancos num vaso sobre um aparador, iluminados pela luz do fim da tarde', fetchpriority: 'high' })),
    h('div', { class: 'container hero__content' },
      h('div', { class: 'hero__text' },
        h('h1', null, 'Cuidamos de tudo', h('br'), 'para a despedida'),
        h('p', { class: 'lead' }, 'Atendimento a qualquer hora e preço fechado antes de qualquer serviço.'),
        h('div', { class: 'actions' },
          h('a', { class: 'btn', href: '/agora' }, 'Alguém faleceu agora'),
          h('a', { class: 'link-action', href: '/planos' }, 'Conhecer os planos')))));
}

function urgentBand() {
  return h('section', { class: 'band section' },
    h('div', { class: 'container split' },
      h('div', { class: 'stack' },
        h('h2', null, 'Se aconteceu agora, comece por aqui'),
        h('p', { class: 'muted' }, 'Um passo de cada vez. Nossa equipe assume o resto.'),
        h('div', { class: 'actions' }, h('a', { class: 'link-action', href: '/agora' }, 'Abrir o passo a passo'))),
      h('ol', { class: 'steps' },
        h('li', null, 'Confirme o falecimento com um médico ou com o SAMU, pelo 192.'),
        h('li', null, 'Separe os documentos da pessoa e de quem vai cuidar do registro.'),
        h('li', null, 'Chame a funerária. Buscamos, preparamos e cuidamos do cartório.'))));
}

function plansSection(plans) {
  if (!plans.length) return null;
  return h('section', { class: 'container section' },
    h('div', { class: 'split split--wide' },
      h('div', { class: 'stack' },
        h('h2', null, 'Um plano para a família não ter que decidir na pressa'),
        h('p', { class: 'lead muted' }, 'Mensalidade fixa, sem surpresa. Quando precisar, é só ligar.'),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '/planos' }, 'Simular a mensalidade'))),
      h('div', { class: 'well' },
        h('ul', { class: 'ruled' }, plans.map((p) => h('li', null,
          h('div', null, h('h3', null, p.name), h('p', { class: 'small' }, p.summary)),
          h('span', { class: 'price' }, formatMoney(p.priceCents), h('span', { class: 'small' }, ' por mês'))))))));
}

function packagesSection(packages) {
  if (!packages.length) return null;
  return h('section', { class: 'container section section--rule' },
    h('div', { class: 'section-head' },
      h('h2', null, 'Funeral com preço fechado'),
      h('p', null, 'Você vê cada item e o total antes de aprovar. Nada é cobrado por fora.')),
    h('div', { class: 'packages' }, packages.map((p) => h('article', { class: `package${p.featured ? ' package--featured' : ''}` },
      p.featured ? h('span', { class: 'tag' }, 'O mais escolhido') : null,
      h('h3', null, p.name),
      h('p', { class: 'package__price' }, formatMoney(p.priceCents)),
      h('ul', null, (p.includes || '').split('\n').filter(Boolean).slice(0, 4).map((line) => h('li', null, line)))))),
    h('div', { class: 'actions' }, h('a', { class: 'link-action', href: '/funeral' }, 'Montar o orçamento completo')));
}

function farewellSection() {
  return h('section', { class: 'container section' },
    h('div', { class: 'split' },
      photo('/img/capela.jpg', 'Capela de despedida com bancos de madeira e flores brancas na luz da tarde'),
      h('div', { class: 'stack-lg' },
        h('h2', null, 'A despedida do jeito da família'),
        h('ul', { class: 'ruled' },
          h('li', null, h('span', null, 'Velório e sepultamento'), h('a', { class: 'link-action', href: '/cemiterio/cem1' }, 'Mapa do cemitério')),
          h('li', null, h('span', null, 'Cremação')),
          h('li', null, h('span', null, 'Translado para outra cidade')),
          h('li', null, h('span', null, 'Transmissão ao vivo para quem está longe'), h('a', { class: 'link-action', href: '/transmissao' }, 'Ver as opções')),
          h('li', null, h('span', null, 'Cartório e documentos com a nossa equipe'))),
        h('a', { class: 'link-action', href: '/flores' }, 'Enviar uma coroa de flores'))));
}

function upcomingSection(upcoming) {
  return h('section', { class: 'band section' },
    h('div', { class: 'container' },
      h('div', { class: 'section-head' },
        h('h2', null, 'Velórios e cerimônias'),
        h('a', { class: 'link-action', href: '/falecimentos' }, 'Ver todos os falecimentos')),
      h('ul', { class: 'ruled' }, upcoming.slice(0, 5).map((c) => h('li', null,
        h('a', { href: `/homenagem/${c.deceased.id}` }, h('h3', null, c.deceased.name)),
        h('span', { class: 'small' }, `${CEREMONY_LABELS[c.kind]}, ${formatDateTime(c.startsAt)}`))))));
}

function tributeSection() {
  return h('section', { class: 'container section' },
    h('div', { class: 'split split--wide' },
      h('div', { class: 'stack' },
        h('h2', null, 'Uma página para lembrar sempre'),
        h('p', { class: 'lead muted' }, 'História, fotos, mensagens dos amigos e o caminho até o jazigo. Com um QR para a lápide.'),
        h('div', { class: 'actions' }, h('a', { class: 'link-action', href: '/homenagem/mariaap' }, 'Ver uma homenagem de exemplo'))),
      photo('/img/maos.jpg', 'Duas mãos de idades diferentes, uma apoiada na outra', 'photo--tall')));
}
