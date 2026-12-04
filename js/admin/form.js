import { api, h, notice } from '../ui.js';
import { SCHEMAS } from '../shared/schema.js';
import { isoToBrasilia } from '../shared/format.js';
import { pointPicker, polygonDrawer, overlayEditor, uploadImage } from './map-fields.js';

export function recordForm(collection, record, ctx) {
  const schema = SCHEMAS[collection];
  const values = { ...(record ?? {}) };
  if (!record && 'cemeteryId' in schema.fields && ctx.data.cemeteries.length === 1) values.cemeteryId = ctx.data.cemeteries[0].id;

  const inputs = {};
  const rows = [];

  for (const [key, def] of Object.entries(schema.fields)) {
    const control = buildControl(key, def, values, ctx);
    inputs[key] = control;
    if (def.type === 'bool') {
      rows.push(h('label', { class: 'toggle' }, control, h('span', null, def.label)));
      continue;
    }
    rows.push(h('label', { class: 'field' }, h('span', { class: 'field__label' }, def.label + (def.required ? ' (obrigatório)' : '')), control));
    if (def.type === 'lng') rows.push(pointPicker(values, inputs, ctx));
  }

  const status = notice();
  const save = h('button', { class: 'btn', type: 'submit' }, 'Salvar');

  return h('form', { class: 'admin-form stack', novalidate: true, onsubmit: async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      const url = record ? `/api/admin/${collection}/${record.id}` : `/api/admin/${collection}`;
      await api(url, { method: record ? 'PUT' : 'POST', body: values });
      await ctx.reload();
    } catch (err) {
      status.show(err.message, true);
      status.scrollIntoView({ block: 'center' });
    } finally {
      save.disabled = false;
    }
  } },
  h('h1', null, `${record ? 'Editar' : 'Cadastrar'}: ${schema.title.toLowerCase()}`),
  ...rows,
  status,
  h('div', { class: 'actions' }, save, h('button', { class: 'link-action', type: 'button', onclick: () => ctx.showList(collection) }, 'Cancelar')));
}

function buildControl(key, def, values, ctx) {
  const current = values[key];
  const set = (value) => { values[key] = value; };
  const text = (attrs) => h('input', { class: 'input', value: current ?? '', oninput: (e) => set(e.target.value), ...attrs });

  switch (def.type) {
    case 'longText': {
      const area = h('textarea', { class: 'input', maxlength: def.max, oninput: (e) => set(e.target.value) });
      area.value = current ?? '';
      return area;
    }
    case 'bool':
      return h('input', { type: 'checkbox', checked: Boolean(current), onchange: (e) => set(e.target.checked) });
    case 'date':
      return text({ type: 'date' });
    case 'datetime':
      if (current) values[key] = isoToBrasilia(current);
      return h('input', { class: 'input', type: 'datetime-local', value: values[key] ?? '', onchange: (e) => set(e.target.value) });
    case 'number':
    case 'lat':
    case 'lng':
      return text({ type: 'number', step: 'any', inputmode: 'decimal' });
    case 'money': {
      const reais = current != null ? (current / 100).toFixed(2) : '';
      values[key] = reais || null;
      return h('input', { class: 'input', type: 'number', step: '0.01', min: 0, inputmode: 'decimal', value: reais, oninput: (e) => set(e.target.value) });
    }
    case 'choice':
      return h('select', { class: 'input', onchange: (e) => set(e.target.value) },
        h('option', { value: '' }, 'Escolha'),
        Object.entries(def.options).map(([value, text]) => h('option', { value, selected: value === current }, text)));
    case 'ref':
      return h('select', { class: 'input', onchange: (e) => set(e.target.value) },
        h('option', { value: '' }, def.required ? 'Escolha' : 'Nenhum'),
        ctx.data[def.collection].map((r) => h('option', { value: r.id, selected: r.id === current }, ctx.label(def.collection, r))));
    case 'image':
      return imageControl(current, set);
    case 'gallery':
      return galleryControl(values, key, def.max);
    case 'refList': {
      values[key] = [...(current ?? [])];
      const options = ctx.data[def.collection].filter((r) => !def.kind || r.kind === def.kind);
      return h('div', { class: 'stack' }, options.map((r) => h('label', { class: 'toggle' },
        h('input', { type: 'checkbox', checked: values[key].includes(r.id), onchange: (e) => {
          values[key] = e.target.checked ? [...values[key], r.id] : values[key].filter((id) => id !== r.id);
        } }),
        h('span', null, ctx.label(def.collection, r)))));
    }
    case 'polygon':
      return polygonDrawer(values, key, ctx);
    case 'overlay':
      return overlayEditor(values, key, ctx);
    case 'url':
      return text({ type: 'url', maxlength: 500, placeholder: 'https://' });
    default:
      return text({ type: 'text', maxlength: def.max });
  }
}

function galleryControl(values, key, max) {
  values[key] = [...(values[key] ?? [])];
  const list = h('div', { class: 'gallery' });
  const status = h('span', { class: 'small', 'aria-live': 'polite' });
  const render = () => list.replaceChildren(...values[key].map((src, i) => h('div', { class: 'stack' },
    h('img', { class: 'preview', src, alt: `Foto ${i + 1}` }),
    h('button', { class: 'link-action danger', type: 'button', onclick: () => { values[key].splice(i, 1); render(); } }, 'Tirar'))));
  render();
  return h('div', { class: 'stack' }, list,
    h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, onchange: async (e) => {
      const files = [...e.target.files].slice(0, max - values[key].length);
      for (const [i, file] of files.entries()) {
        status.textContent = `Enviando ${i + 1} de ${files.length}…`;
        try {
          values[key].push((await uploadImage(file, 1600)).url);
          render();
        } catch (err) {
          status.textContent = err.message;
          return;
        }
      }
      status.textContent = values[key].length >= max ? `Limite de ${max} fotos.` : '';
      e.target.value = '';
    } }),
    status);
}

function imageControl(current, set) {
  const preview = h('img', { class: 'preview', src: current ?? '', alt: '', hidden: !current });
  const status = h('span', { class: 'small', 'aria-live': 'polite' });
  return h('div', null, preview,
    h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      status.textContent = 'Enviando…';
      try {
        const { url } = await uploadImage(file, 1200);
        set(url);
        preview.src = url;
        preview.hidden = false;
        status.textContent = 'Foto pronta.';
      } catch (err) {
        status.textContent = err.message;
      }
    } }),
    status);
}
