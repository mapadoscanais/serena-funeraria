import { api, busy, field, h, input, notice, stepper } from '../ui.js';
import { splitCents, MAX_SPLIT_PEOPLE } from '../shared/pricing.js';
import { formatMoney, formatDay } from '../shared/format.js';
import { PROPOSAL_VALID_DAYS } from '../shared/labels.js';
import { whatsappUrl } from '../shared/tribute.js';

export function leadForm(payload, label, { splittable = false } = {}) {
  const name = input({ name: 'name', autocomplete: 'name', maxlength: 80, required: true });
  const phone = input({ name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: 20, required: true });
  const status = notice();
  const submit = h('button', { class: 'btn btn--block', type: 'submit' }, label);

  const form = h('form', { class: 'stack', novalidate: true, onsubmit: (event) => {
    event.preventDefault();
    busy(submit, async () => {
      try {
        const result = await api('/api/requests', { method: 'POST', body: { ...payload(), name: name.value, phone: phone.value } });
        form.replaceWith(proposal(result, splittable));
      } catch (err) {
        status.show(err.message, true);
        if (err.status === 409) status.append(' ', h('button', { class: 'link-action', type: 'button', onclick: () => location.reload() }, 'Recarregar'));
      }
    });
  } }, field('Seu nome', name), field('Telefone com DDD', phone), submit, status);

  return form;
}

function lineLabel(line) {
  if (line.unit === 'km') return `${line.name} (${line.qty} km)`;
  return line.qty > 1 ? `${line.name} (${line.qty})` : line.name;
}

function proposalText({ id, details }, validUntil) {
  const lines = [`Protocolo ${id.toUpperCase()}`];
  if (details.lines) {
    for (const line of details.lines) lines.push(`${lineLabel(line)}: ${formatMoney(line.totalCents)}`);
    lines.push(`Total: ${formatMoney(details.totalCents)}`);
  } else if (details.planName) {
    lines.push(`Plano ${details.planName}: ${details.byPhone ? 'proposta por telefone' : `${formatMoney(details.monthlyCents)} por mês`}`);
  }
  lines.push(`Valor válido até ${validUntil}.`);
  return lines.join('\n');
}

function splitter(result) {
  const parts = h('ul', { class: 'ruled' });
  const render = (people) => {
    const shares = splitCents(result.details.totalCents, people);
    parts.replaceChildren(...shares.map((cents, i) => {
      const text = `Protocolo ${result.id.toUpperCase()}: sua parte no funeral é ${formatMoney(cents)} (${i + 1} de ${people}).`;
      return h('li', null,
        h('span', null, `Parte ${i + 1}: ${formatMoney(cents)}`),
        h('a', { class: 'link-action', href: whatsappUrl(text), target: '_blank', rel: 'noopener' }, 'Enviar'));
    }));
  };
  render(2);
  return h('details', null,
    h('summary', { class: 'link-action' }, 'Dividir entre parentes'),
    h('div', { class: 'stack' },
      h('div', { class: 'field' }, h('span', { class: 'field__label' }, 'Quantas pessoas vão dividir'),
        stepper({ value: 2, min: 2, max: MAX_SPLIT_PEOPLE, label: 'pessoas', onChange: render })),
      parts));
}

function proposal(result, splittable) {
  const validUntil = formatDay(new Date(Date.now() + PROPOSAL_VALID_DAYS * 86400e3).toISOString());
  const canSplit = splittable && result.details.totalCents >= 100 * MAX_SPLIT_PEOPLE;
  return h('div', { class: 'stack', role: 'status' },
    h('p', { class: 'notice' }, result.notice),
    h('p', { class: 'small' }, `Protocolo ${result.id.toUpperCase()}. Valor válido até ${validUntil}.`),
    ['quote', 'petquote'].includes(result.type) ? h('a', { class: 'link-action', href: `/acompanhar?protocolo=${result.id.toUpperCase()}` }, 'Acompanhar as etapas') : null,
    h('a', { class: 'link-action', href: whatsappUrl(proposalText(result, validUntil)), target: '_blank', rel: 'noopener' }, 'Enviar a proposta para a família'),
    canSplit ? splitter(result) : null,
    result.referralUrl ? referral(result) : null);
}

function referral(result) {
  const text = `Fiz um plano funerário e indico. Simule o seu por aqui: ${result.referralUrl}`;
  return h('div', { class: 'callout' },
    h('strong', null, 'Indique para alguém da família'),
    h('p', null, 'Cada plano fechado pela sua indicação vale um mês grátis na sua mensalidade.'),
    h('a', { class: 'link-action', href: whatsappUrl(text), target: '_blank', rel: 'noopener' }, 'Enviar indicação'));
}
