import { h, photo } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { PRICE_UNITS } from '../shared/schema.js';
import { leadForm } from './lead-form.js';

// General guidance reviewed on 2026-12-03 (Lei 8.213 art. 74, CPC art. 611, CNJ Res. 35 art. 12-A). Revisit when the law changes.
const STEPS = [
  {
    title: 'Certidão de óbito',
    text: 'Sai no cartório com a declaração de óbito do médico. A primeira via é gratuita. Peça mais de uma: bancos e INSS costumam reter cópias.',
  },
  {
    title: 'Pensão por morte no INSS',
    text: 'Quem dependia da pessoa pede pelo Meu INSS ou pelo 135. Pedindo em até 90 dias (180 dias para filhos menores de 16 anos), o pagamento conta desde a data do falecimento. Depois disso ainda dá para pedir, mas conta a partir do pedido.',
  },
  {
    title: 'Seguros e previdência privada',
    text: 'Procure apólices de seguro de vida, do cartão de crédito e do consignado. Muitas famílias nem sabem que têm direito.',
  },
  {
    title: 'Bancos, contas e assinaturas',
    text: 'Avise os bancos com a certidão. Cancele planos de celular, streaming e cartões para não gerar dívida.',
  },
  {
    title: 'Inventário',
    text: 'Se havia bens, o inventário deve ser aberto em até dois meses depois do falecimento. Com acordo entre os herdeiros, muitas vezes pode ser feito em cartório, com advogado, mesmo quando há menores de idade.',
  },
];

export function renderSupport({ site }) {
  const services = site.catalog.filter((i) => i.kind === 'support');

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack-lg' },
          h('div', { class: 'stack' },
            h('h1', null, 'Depois da despedida'),
            h('p', { class: 'lead muted' }, 'O que a família precisa resolver nas semanas seguintes, na ordem.')),
          h('ol', { class: 'steps' }, STEPS.map((step) => h('li', null,
            h('div', { class: 'stack' }, h('h3', null, step.title), h('p', null, step.text)))))),
        photo('/img/jardim.jpg', 'Alameda de ipês amarelos num cemitério-jardim ao pôr do sol', 'photo--tall'))),
    services.length ? h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Prefere que a gente cuide disso?'),
          h('p', { class: 'muted' }, 'Nossa equipe separa os documentos e acompanha os pedidos com a família. E, se o luto pesar, indicamos quem ajude.')),
        h('div', { class: 'stack-lg' }, services.map((service) => h('div', { class: 'stack' },
          h('h3', null, service.name),
          h('p', { class: 'muted' }, `${service.summary} ${service.priceCents ? `${formatMoney(service.priceCents)}${service.unit === 'once' ? '' : ` ${PRICE_UNITS[service.unit]}`}` : 'Gratuito.'}`),
          service.includes ? h('ul', { class: 'small' }, service.includes.split('\n').filter(Boolean).map((line) => h('li', null, line))) : null,
          h('details', null,
            h('summary', { class: 'link-action' }, service.priceCents ? 'Quero ajuda' : 'Quero participar'),
            leadForm(() => ({ type: 'order', catalogVersion: site.catalogVersion, itemId: service.id, qty: 1 }), service.priceCents ? 'Pedir contato' : 'Guardar meu lugar'))))))) : null);
}
