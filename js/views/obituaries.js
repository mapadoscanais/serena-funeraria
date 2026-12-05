import { api, h, portrait } from '../ui.js';
import { brasiliaDay, formatDate } from '../shared/format.js';
import { CEREMONY_LABELS } from '../shared/tribute.js';
import { ceremonyStatus } from './home.js';

export async function renderObituaries({ query }) {
  const list = h('div', { 'aria-live': 'polite' });
  let timer;
  let people = [];
  let days = 0;

  function show() {
    const since = days ? brasiliaDay(1 - days) : '';
    const shown = people.filter((p) => !since || (p.deathDate ?? '') >= since);
    list.replaceChildren(...(shown.length ? shown.map(card) : [h('p', { class: 'muted' }, days ? 'Ninguém nesse período.' : 'Ninguém encontrado com esse nome.')]));
  }

  let month = '';
  async function search(q = '') {
    people = await api(`/api/obituaries?q=${encodeURIComponent(q)}&mes=${month}`);
    show();
  }

  // Monthly archive, newest first, for the last three years.
  const now = brasiliaDay();
  const months = Array.from({ length: 36 }, (_, i) => {
    const d = new Date(Date.UTC(Number(now.slice(0, 4)), Number(now.slice(5, 7)) - 1 - i, 1));
    return [d.toISOString().slice(0, 7), d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })];
  });
  const archive = h('select', { class: 'input', 'aria-label': 'Mês do falecimento', onchange: () => {
    month = archive.value;
    days = 0;
    periods.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
    search(box.value);
  } }, h('option', { value: '' }, 'Todos os meses'), months.map(([value, label]) => h('option', { value }, label)));

  const periods = h('div', { class: 'period', role: 'group', 'aria-label': 'Período' }, [[0, 'Todos'], [1, 'Hoje'], [7, 'Últimos 7 dias'], [30, 'Últimos 30 dias']].map(([value, label]) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(value === days), onclick: (e) => {
      days = value;
      periods.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      show();
    } }, label)));

  const box = h('input', {
    class: 'input', type: 'search', placeholder: 'Nome de quem você procura', 'aria-label': 'Procurar pelo nome',
    value: query.get('q') ?? '',
    oninput: () => { clearTimeout(timer); timer = setTimeout(() => search(box.value), 250); },
  });

  await search(box.value);

  return h('section', { class: 'container section stack-lg' },
    h('div', { class: 'section-head' },
      h('h1', null, 'Falecimentos'),
      h('p', null, 'Horários de velório, homenagens e o caminho até o jazigo.')),
    h('div', { class: 'obit-filters' }, box, archive),
    periods,
    list);
}

function card(person) {
  const next = person.ceremonies.find((c) => !ceremonyStatus(c).past);
  const status = next ? ceremonyStatus(next) : null;
  return h('article', { class: 'obituary-card' },
    h('a', { class: 'obituary', href: `/homenagem/${person.id}` },
      portrait(person),
      h('div', null,
        status ? h('span', { class: `status status--paper${status.live ? ' status--live' : status.soon ? ' status--soon' : ''}` }, `${CEREMONY_LABELS[next.kind]}: ${status.label}`) : null,
        h('h3', null, person.name),
        h('p', { class: 'small' }, [formatDate(person.birthDate), formatDate(person.deathDate)].filter(Boolean).join(' a ')),
        next ? h('p', { class: 'small' }, next.place) : null)),
    h('div', { class: 'obituary-card__actions' },
      h('a', { class: 'chip', href: `/homenagem/${person.id}` }, 'Deixar uma mensagem'),
      next ? h('a', { class: 'chip', href: `/flores?para=${person.id}` }, 'Enviar flores') : null));
}
