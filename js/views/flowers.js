import { field, h, input, photo, stepper } from '../ui.js';
import { formatMoney, formatDateTime } from '../shared/format.js';
import { CEREMONY_LABELS } from '../shared/tribute.js';
import { leadForm } from './lead-form.js';

export function renderFlowers({ site, query }) {
  const products = site.catalog.filter((i) => i.kind === 'flowers');
  const forDeceased = query.get('para');
  const ceremonies = site.upcoming.filter((c) => c.kind !== 'mass');
  const preselected = ceremonies.find((c) => c.deceased.id === forDeceased);
  const state = { itemId: products[0]?.id, qty: 1, ceremonyId: preselected?.id ?? null, address: '', deliverBy: '', cardText: '' };

  const total = h('p', { class: 'big-figure', 'aria-live': 'polite' });
  const refresh = () => {
    const item = products.find((p) => p.id === state.itemId);
    total.textContent = item ? formatMoney(item.priceCents * state.qty) : '—';
  };

  const address = input({ maxlength: 200, autocomplete: 'street-address', oninput: (e) => { state.address = e.target.value; } });
  const deliverBy = input({ type: 'datetime-local', onchange: (e) => { state.deliverBy = e.target.value; } });
  const addressFields = h('div', { class: 'stack', hidden: Boolean(state.ceremonyId) },
    field('Endereço de entrega', address),
    field('Entregar até', deliverBy));

  const destination = h('select', { class: 'input', onchange: (e) => {
    state.ceremonyId = e.target.value || null;
    addressFields.hidden = Boolean(state.ceremonyId);
  } },
  ceremonies.map((c) => h('option', { value: c.id, selected: c.id === state.ceremonyId },
    `${CEREMONY_LABELS[c.kind]} de ${c.deceased.name}, ${formatDateTime(c.startsAt)}`)),
  h('option', { value: '', selected: !state.ceremonyId }, 'Outro endereço'));

  const card = input({ maxlength: 120, placeholder: 'Ex.: Com carinho, família Souza', oninput: (e) => { state.cardText = e.target.value; } });

  const grid = h('div', { class: 'products', role: 'radiogroup', 'aria-label': 'Coroas e arranjos' }, products.map((p) =>
    h('label', { class: 'choice product' },
      h('input', { type: 'radio', name: 'flower', value: p.id, checked: p.id === state.itemId, onchange: () => { state.itemId = p.id; refresh(); } }),
      h('span', { class: 'choice__box' },
        p.photo ? photo(p.photo, p.name) : null,
        h('h3', null, p.name),
        h('span', { class: 'small' }, p.summary),
        h('span', { class: 'package__price' }, formatMoney(p.priceCents))))));

  refresh();

  if (!products.length) {
    return h('section', { class: 'container section' }, h('h1', null, 'Coroas e flores'), h('p', null, 'Nenhum arranjo disponível agora.'));
  }

  return h('div', null,
    h('section', { class: 'container section stack-lg' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Coroas e flores'),
        h('p', null, 'Entregamos no velório com a faixa escrita do seu jeito. A floricultura confirma o horário por telefone.')),
      grid),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'builder' },
        h('div', { class: 'stack' },
          field('Entregar em', destination),
          addressFields,
          field('Texto da faixa', card),
          h('div', { class: 'field' }, h('span', { class: 'field__label' }, 'Quantidade'),
            stepper({ value: 1, min: 1, max: 5, label: 'coroas', onChange: (v) => { state.qty = v; refresh(); } }))),
        h('aside', { class: 'well summary stack' },
          h('p', { class: 'small' }, 'Total'),
          total,
          leadForm(() => ({ type: 'order', catalogVersion: site.catalogVersion, ...state }), 'Encomendar')))));
}
