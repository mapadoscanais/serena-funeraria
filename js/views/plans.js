import { field, h, input, stepper } from '../ui.js';
import { leadForm } from './lead-form.js';
import { formatMoney } from '../shared/format.js';
import { simulatePlan } from '../shared/pricing.js';

export function renderPlans({ site, query }) {
  const referralCode = /^[a-z0-9]{8}$/i.test(query.get('indicacao') ?? '') ? query.get('indicacao') : null;
  const plans = site.catalog.filter((i) => i.kind === 'plan');
  if (!plans.length) {
    return h('section', { class: 'container section' }, h('h1', null, 'Planos em breve'));
  }

  const wanted = plans.find((p) => p.id === query.get('plano'));
  const plan = wanted ?? plans.find((p) => p.featured) ?? plans[0];
  const holderAge = Math.min(110, Math.max(18, Number.parseInt(query.get('idade'), 10) || 45));
  const dependents = Math.min(plan.maxDependents ?? 0, Math.max(0, Number.parseInt(query.get('dependentes'), 10) || 0));
  const state = { plan, holderAge, dependents };

  const priceFigure = h('p', { class: 'big-figure', 'aria-live': 'polite' });
  const priceNote = h('p', { class: 'small' });
  const ageInput = input({ type: 'number', inputmode: 'numeric', min: 18, max: 110, value: state.holderAge });
  const deps = stepper({ value: state.dependents, min: 0, max: state.plan.maxDependents ?? 0, label: 'dependentes', onChange: (v) => { state.dependents = v; refresh(); } });

  function refresh() {
    try {
      const result = simulatePlan(state.plan, state);
      priceFigure.textContent = result.byPhone ? 'Sob consulta' : formatMoney(result.monthlyCents);
      const base = result.byPhone ? 0 : result.monthlyCents - state.dependents * (state.plan.dependentCents ?? 0);
      const breakdown = state.dependents && state.plan.dependentCents
        ? ` Titular ${formatMoney(base)} + ${state.dependents} × ${formatMoney(state.plan.dependentCents)} por dependente.`
        : '';
      priceNote.textContent = result.byPhone
        ? 'Para titulares acima de 80 anos, a proposta é feita por telefone.'
        : `por mês.${breakdown} Cada pessoa passa a ter cobertura ${result.waitingDays} dias depois da entrada dela no plano.`;
      ageInput.removeAttribute('aria-invalid');
    } catch (err) {
      priceFigure.textContent = '—';
      priceNote.textContent = err.message;
      ageInput.setAttribute('aria-invalid', 'true');
    }
  }

  ageInput.addEventListener('input', () => { state.holderAge = Number(ageInput.value); refresh(); });

  const planChoices = h('div', { class: 'choices choices--3', role: 'radiogroup', 'aria-label': 'Plano' }, plans.map((p) =>
    h('label', { class: 'choice' },
      h('input', { type: 'radio', name: 'plan', value: p.id, checked: p.id === state.plan.id, onchange: () => {
        state.plan = p;
        deps.setMax(p.maxDependents ?? 0);
        refresh();
        renderIncludes();
      } }),
      h('span', { class: 'choice__box stack' },
        h('h3', null, p.name),
        h('span', { class: 'small' }, `A partir de ${formatMoney(p.priceCents)} por mês`),
        h('span', null, p.summary)))));

  const includes = h('ul', { class: 'ruled' });
  function renderIncludes() {
    includes.replaceChildren(...(state.plan.includes || '').split('\n').filter(Boolean).map((line) => h('li', null, h('span', null, line))));
  }

  renderIncludes();
  refresh();

  return h('div', null,
    h('section', { class: 'container section stack-lg' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Planos funerários'),
        h('p', null, 'Escolha o plano, informe a idade do titular e veja a mensalidade na hora.')),
      planChoices),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'builder' },
        h('div', { class: 'stack-lg' },
          h('h2', null, 'O que o plano cobre'),
          includes,
          h('div', { class: 'split' },
            field('Idade do titular', ageInput),
            h('div', { class: 'field' }, h('span', { class: 'field__label' }, 'Dependentes'), deps))),
        h('aside', { class: 'well summary stack' },
          h('p', { class: 'small' }, 'Mensalidade'),
          priceFigure,
          priceNote,
          leadForm(() => ({ type: 'plan', catalogVersion: site.catalogVersion, referralCode, planId: state.plan.id, holderAge: state.holderAge, dependents: state.dependents }), 'Quero este plano')))));
}
