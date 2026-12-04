import { phoneE164 } from './shared/labels.js';

const root = document.documentElement;
// Set by the GitHub Pages build: the site lives under a sub-path and runs without a server.
export const BASE = root.dataset.base ?? '';
export const IS_DEMO = root.dataset.demo === '1';
export const withBase = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? BASE + value : value);
export const stripBase = (pathname) => (BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) || '/' : pathname);

// Builds DOM without innerHTML so text from visitors is always inserted as text.
export function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'href' || key === 'src') node.setAttribute(key, withBase(value));
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

export async function api(url, { method = 'GET', body } = {}) {
  if (IS_DEMO) {
    const { demoApi } = await import('./demo/api.js');
    return demoApi(url, { method, body });
  }
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.error || 'Não foi possível concluir. Tente de novo.');
    err.status = res.status;
    throw err;
  }
  return payload;
}

export function field(label, input) {
  return h('label', { class: 'field' }, h('span', { class: 'field__label' }, label), input);
}

export function input(attrs = {}) {
  return h(attrs.rows ? 'textarea' : 'input', { class: 'input', ...attrs });
}

export function notice() {
  const node = h('p', { class: 'notice', role: 'status', 'aria-live': 'polite' });
  node.show = (text, isError = false) => {
    node.textContent = text;
    node.classList.toggle('notice--error', isError);
  };
  node.clear = () => { node.textContent = ''; };
  return node;
}

export async function busy(button, task) {
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    return await task();
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

export function stepper({ value = 0, min = 0, max = 10, label, onChange }) {
  const output = h('output', { 'aria-live': 'polite' }, String(value));
  const minus = h('button', { type: 'button', 'aria-label': `Menos ${label}` }, '−');
  const plus = h('button', { type: 'button', 'aria-label': `Mais ${label}` }, '+');
  const set = (next) => {
    value = Math.min(max, Math.max(min, next));
    output.textContent = String(value);
    minus.disabled = value <= min;
    plus.disabled = value >= max;
    onChange?.(value);
  };
  minus.addEventListener('click', () => set(value - 1));
  plus.addEventListener('click', () => set(value + 1));
  const node = h('div', { class: 'stepper', role: 'group', 'aria-label': label }, minus, output, plus);
  node.setMax = (next) => { max = next; set(value); };
  set(value);
  return node;
}

export function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export function portrait(person, large = false) {
  const cls = `portrait${large ? ' portrait--lg' : ''}`;
  return person.photo
    ? h('img', { class: cls, src: person.photo, alt: `Foto de ${person.name}`, loading: 'lazy' })
    : h('div', { class: `${cls} initials`, 'aria-hidden': 'true' }, initials(person.name));
}

export function photo(src, alt, extraClass = '') {
  return h('figure', { class: `photo ${extraClass}`.trim(), 'data-slot': alt },
    h('img', { src, alt, loading: 'lazy', decoding: 'async' }));
}

export const telHref = (phone) => `tel:+${phoneE164(phone) ?? phone.replace(/\D/g, '')}`;
