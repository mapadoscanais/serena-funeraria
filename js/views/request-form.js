import { api, busy, field, h, input, notice } from '../ui.js';

// One form for the non-priced requests (mass intention, room booking, contact, record update).
// `fields` is a list of [key, label, control]; name and phone are always asked, as the team calls back.
export function requestForm(type, fields, submitLabel, { nameLabel = 'Seu nome' } = {}) {
  const name = input({ autocomplete: 'name', maxlength: 80, required: true });
  const phone = input({ type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: 20, required: true });
  const status = notice();
  const submit = h('button', { class: 'btn', type: 'submit' }, submitLabel);
  const form = h('form', { class: 'stack', novalidate: true, onsubmit: (event) => {
    event.preventDefault();
    busy(submit, async () => {
      try {
        const extra = Object.fromEntries(fields.map(([key, , control]) => [key, control.value]));
        const result = await api('/api/requests', { method: 'POST', body: { type, name: name.value, phone: phone.value, ...extra } });
        form.replaceWith(h('div', { class: 'stack', role: 'status' },
          h('p', { class: 'notice' }, result.notice),
          h('p', { class: 'small' }, `Protocolo ${result.id.toUpperCase()}.`)));
      } catch (err) {
        status.show(err.message, true);
      }
    });
  } },
  field(nameLabel, name),
  field('Telefone com DDD', phone),
  fields.map(([, label, control]) => field(label, control)),
  h('div', null, submit),
  status);
  return form;
}

export function select(options, { placeholder, value } = {}) {
  return h('select', { class: 'input' },
    placeholder ? h('option', { value: '' }, placeholder) : null,
    Object.entries(options).map(([key, text]) => h('option', { value: key, selected: key === value }, text)));
}
