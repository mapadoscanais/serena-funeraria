import { api, busy, field, h, input, notice } from '../ui.js';
import { formatDateTime } from '../shared/format.js';

export function renderTrack({ query }) {
  const protocol = input({ autocomplete: 'off', maxlength: 12, value: query.get('protocolo') ?? '', required: true });
  const phoneEnd = input({ inputmode: 'numeric', autocomplete: 'off', maxlength: 4, placeholder: '0000', required: true });
  const status = notice();
  const submit = h('button', { class: 'btn btn--block', type: 'submit' }, 'Ver as etapas');
  const result = h('div', { 'aria-live': 'polite' });

  const form = h('form', { class: 'well stack', novalidate: true, onsubmit: (event) => {
    event.preventDefault();
    status.clear();
    busy(submit, async () => {
      try {
        result.replaceChildren(timeline(await api('/api/track', { method: 'POST', body: { protocol: protocol.value, phoneEnd: phoneEnd.value } })));
      } catch (err) {
        result.replaceChildren();
        status.show(err.message, true);
      }
    });
  } },
  field('Número do protocolo', protocol),
  field('Os 4 últimos números do telefone informado', phoneEnd),
  submit,
  status);

  return h('section', { class: 'container section' },
    h('div', { class: 'split split--wide' },
      h('div', { class: 'stack' },
        h('h1', null, 'Acompanhe o atendimento'),
        h('p', { class: 'lead muted' }, 'Veja em que etapa está o atendimento da sua família ou do seu pet, sem precisar ligar.'),
        h('p', { class: 'small' }, 'O protocolo aparece na tela e na mensagem que você recebe quando pede o atendimento.')),
      h('div', { class: 'stack-lg' }, form, result)));
}

function timeline(data) {
  return h('div', { class: 'stack' },
    h('h2', null, `Protocolo ${data.protocol}`),
    data.canceled ? h('p', { class: 'notice notice--error' }, 'Este atendimento foi cancelado. Fale com a equipe se precisar.') : null,
    h('ol', { class: 'timeline' }, data.stages.map((text, i) => h('li', {
      class: i < data.stage ? 'is-done' : i === data.stage ? 'is-current' : '',
      'aria-current': i === data.stage ? 'step' : null,
    }, h('span', null, text)))),
    h('p', { class: 'small' }, `Atualizado em ${formatDateTime(data.updatedAt)}.`));
}
