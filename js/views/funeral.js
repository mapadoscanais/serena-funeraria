import { h, input } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { buildQuote, isIncluded, MAX_TRANSFER_KM } from '../shared/pricing.js';
import { PRICE_UNITS } from '../shared/schema.js';
import { leadForm } from './lead-form.js';

export function renderFuneral({ site, query }) {
  const packages = site.catalog.filter((i) => i.kind === 'package');
  const addons = site.catalog.filter((i) => i.kind === 'addon');
  if (!packages.length) return h('section', { class: 'container section' }, h('h1', null, 'Orçamento em breve'));

  const state = { packageId: (packages.find((p) => p.id === query.get('pacote')) ?? packages.find((p) => p.featured) ?? packages[0]).id, addons: {}, distanceKm: 0 };
  const lines = h('ul', { class: 'ruled' });
  const total = h('strong', { 'aria-live': 'polite' });
  const error = h('p', { class: 'small', role: 'alert' });

  function refresh() {
    syncIncluded();
    try {
      const quote = buildQuote(site.catalog, state);
      lines.replaceChildren(...quote.lines.map((line) => h('li', null,
        h('span', null, line.unit === 'km' ? `${line.name}, ${line.qty} km` : line.name),
        h('span', { class: 'num' }, formatMoney(line.totalCents)))));
      total.textContent = formatMoney(quote.totalCents);
      error.textContent = '';
    } catch (err) {
      error.textContent = err.message;
    }
  }

  const packageChoices = h('div', { class: 'choices choices--3', role: 'radiogroup', 'aria-label': 'Funeral' }, packages.map((p) =>
    h('label', { class: 'choice' },
      h('input', { type: 'radio', name: 'package', value: p.id, checked: p.id === state.packageId, onchange: () => { state.packageId = p.id; refresh(); } }),
      h('span', { class: 'choice__box stack' },
        p.featured ? h('span', { class: 'tag' }, 'O mais escolhido') : null,
        h('h3', null, p.name),
        h('span', { class: 'package__price' }, formatMoney(p.priceCents)),
        h('ul', { class: 'small' }, (p.includes || '').split('\n').filter(Boolean).map((line) => h('li', null, line)))))));

  const addonRows = new Map();
  function syncIncluded() {
    const base = packages.find((p) => p.id === state.packageId);
    const includedGroups = new Map((base.includedAddonIds ?? []).map((id) => site.catalog.find((i) => i.id === id) ?? addons.find((a) => a.id === id)).filter((a) => a?.group).map((a) => [a.group, a.name]));
    for (const [id, row] of addonRows) {
      const included = isIncluded(base, id);
      const groupTaken = !included && includedGroups.get(row.group);
      row.checkbox.disabled = included || Boolean(groupTaken);
      row.note.textContent = included ? `Já incluso no ${base.name}` : groupTaken ? `O ${base.name} já inclui ${groupTaken}` : '';
      if ((included || groupTaken) && row.checkbox.checked) {
        row.checkbox.checked = false;
        delete state.addons[id];
      }
    }
  }

  const extras = h('ul', { class: 'option-list' }, addons.map((addon) => {
    const km = addon.unit === 'km'
      ? input({ type: 'number', inputmode: 'numeric', min: 1, max: MAX_TRANSFER_KM, placeholder: 'km', 'aria-label': 'Distância em km', disabled: true })
      : null;
    const checkbox = h('input', { type: 'checkbox', onchange: (e) => {
      if (e.target.checked && addon.group) {
        for (const [otherId, row] of addonRows) {
          if (otherId !== addon.id && row.group === addon.group && row.checkbox.checked) {
            row.checkbox.checked = false;
            delete state.addons[otherId];
          }
        }
      }
      if (e.target.checked) state.addons[addon.id] = 1;
      else delete state.addons[addon.id];
      if (km) {
        km.disabled = !e.target.checked;
        if (e.target.checked) km.focus();
      }
      refresh();
    } });
    km?.addEventListener('input', () => { state.distanceKm = Number(km.value); refresh(); });
    const note = h('span', { class: 'tag' });
    addonRows.set(addon.id, { checkbox, note, group: addon.group });
    return h('li', null, h('label', { class: 'check' },
      checkbox,
      h('span', null, h('strong', null, addon.name), h('br'), h('span', { class: 'small' }, addon.summary), h('br'), note, km ? h('span', { class: 'field' }, km) : null),
      h('span', { class: 'num' }, `${formatMoney(addon.priceCents)} ${addon.unit === 'once' ? '' : PRICE_UNITS[addon.unit]}`.trim())));
  }));

  refresh();

  return h('div', null,
    h('section', { class: 'container section stack-lg' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Monte o funeral e veja o preço'),
        h('p', null, 'O valor é fechado: nada é cobrado sem a sua aprovação.')),
      packageChoices),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'builder' },
        h('div', { class: 'stack-lg' }, h('h2', null, 'Acrescente o que a família quiser'), extras),
        h('aside', { class: 'well summary' },
          h('h3', null, 'Seu orçamento'),
          lines,
          h('div', { class: 'summary__total' }, h('span', null, 'Total'), total),
          error,
          h('div', { class: 'summary__form' }, leadForm(() => ({ type: 'quote', catalogVersion: site.catalogVersion, ...state }), 'Pedir este orçamento', { splittable: true }))))));
}
