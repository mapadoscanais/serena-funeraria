import { h } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { PRICE_UNITS, CATALOG_KINDS } from '../shared/schema.js';

// One public price list, as the UK and US funeral homes publish: every item, its price and what it includes.
const ORDER = ['package', 'addon', 'plan', 'flowers', 'tribute', 'care', 'support', 'petpackage', 'petaddon', 'petplan'];
const LINKS = { package: '/funeral', addon: '/funeral', plan: '/planos', flowers: '/flores', petpackage: '/pet', petaddon: '/pet', petplan: '/pet', support: '/apoio' };

const price = (item) => {
  if (!item.priceCents) return 'Gratuito';
  return `${formatMoney(item.priceCents)}${item.unit === 'once' ? '' : ` ${PRICE_UNITS[item.unit]}`}`;
};

export function renderPrices({ site }) {
  const groups = ORDER.map((kind) => [kind, site.catalog.filter((i) => i.kind === kind)]).filter(([, items]) => items.length);
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Tabela de preços'),
        h('p', null, 'Todos os nossos preços, à vista de todos. O que está aqui é o que você paga.'))),
    groups.map(([kind, items]) => h('section', { class: 'container section section--rule' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h2', null, CATALOG_KINDS[kind]),
          LINKS[kind] ? h('a', { class: 'link-action', href: LINKS[kind] }, 'Montar e pedir') : null),
        h('ul', { class: 'ruled price-list' }, items.map((item) => h('li', null,
          h('div', { class: 'stack' },
            h('h3', null, item.name),
            item.summary ? h('p', { class: 'small' }, item.summary) : null,
            item.includes ? h('details', null, h('summary', { class: 'link-action' }, 'O que inclui'),
              h('ul', { class: 'small' }, item.includes.split('\n').filter(Boolean).map((line) => h('li', null, line)))) : null),
          h('span', { class: 'num' }, price(item)))))))),
    h('section', { class: 'container section section--rule' },
      h('p', { class: 'small' }, 'Planos: o valor é o ponto de partida para um titular sem dependentes; a mensalidade muda com a idade. Translado por km rodado. Taxas de cartório e do cemitério são pagas à parte, direto a eles.')));
}
