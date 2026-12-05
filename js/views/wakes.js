import { h, input, photo } from '../ui.js';
import { formatDay, formatTime } from '../shared/format.js';
import { CEREMONY_LABELS } from '../shared/tribute.js';
import { requestForm, select } from './request-form.js';

const dayKey = (iso) => new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString().slice(0, 10);

function dayLabel(key) {
  const today = dayKey(new Date().toISOString());
  const tomorrow = dayKey(new Date(Date.now() + 86400e3).toISOString());
  if (key === today) return 'Hoje';
  if (key === tomorrow) return 'Amanhã';
  return formatDay(`${key}T15:00:00Z`);
}

// Velórios agendados: today and the next days, with the room and the burial that follows.
export function renderWakes({ site }) {
  const rooms = new Map(site.rooms.map((r) => [r.id, r]));
  const wakes = site.upcoming.filter((c) => c.kind === 'wake');
  const burialOf = (c) => site.upcoming.find((o) => o.kind === 'burial' && o.deceased.id === c.deceased.id && o.startsAt > c.startsAt);
  const byDay = new Map();
  for (const c of wakes) {
    const key = dayKey(c.startsAt);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(c);
  }

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Velórios agendados'),
        h('p', null, 'Sala, horário e sepultamento de cada despedida. A lista se atualiza sozinha quando a equipe agenda um velório.'))),
    h('section', { class: 'container section section--rule' },
      byDay.size
        ? [...byDay].map(([key, list]) => h('div', { class: 'stack wake-day' },
          h('h2', { class: 'h-sm' }, dayLabel(key)),
          h('ul', { class: 'wake-list' }, list.map((c) => {
            const room = rooms.get(c.roomId);
            const burial = burialOf(c);
            return h('li', { class: 'wake' },
              h('p', { class: 'wake__time' }, formatTime(c.startsAt)),
              h('div', { class: 'stack' },
                h('h3', null, h('a', { href: `/homenagem/${c.deceased.id}` }, c.deceased.name)),
                h('p', { class: 'small' }, `${CEREMONY_LABELS[c.kind]}: ${room ? room.name : c.place}`),
                burial ? h('p', { class: 'small' }, `Sepultamento: ${dayLabel(dayKey(burial.startsAt)).toLowerCase()}, às ${formatTime(burial.startsAt)}. ${burial.place}`) : null),
              h('div', { class: 'wake__actions' },
                c.stream ? h('a', { class: 'chip', href: `/homenagem/${c.deceased.id}` }, 'Assistir ao vivo') : null,
                h('a', { class: 'chip', href: `/flores?para=${c.deceased.id}` }, 'Enviar flores')));
          }))))
        : h('p', { class: 'muted' }, 'Nenhum velório agendado para os próximos dias.')),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Procurando alguém?'),
          h('p', null, 'Os avisos de falecimento ficam guardados por mês, e a busca de sepultados mostra onde cada pessoa descansa.')),
        h('div', { class: 'actions' },
          h('a', { class: 'btn', href: '/falecimentos' }, 'Avisos de falecimento'),
          h('a', { class: 'link-action', href: '/sepultados' }, 'Busca de sepultados')))));
}

export function renderRooms({ site }) {
  const rooms = site.rooms;
  const roomSelect = select(Object.fromEntries(rooms.map((r) => [r.id, r.name])), { placeholder: 'Escolha a sala' });
  const when = input({ type: 'datetime-local' });
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Salas de velório'),
        h('p', null, 'Todas com ar-condicionado, café e espaço reservado para a família.'))),
    h('section', { class: 'container section section--rule' },
      h('ul', { class: 'rooms' }, rooms.map((r) => h('li', { class: 'room', id: r.id },
        r.photo ? photo(r.photo, `Foto da ${r.name}`) : null,
        h('div', { class: 'stack room__body' },
          r.tier === 'premium' ? h('span', { class: 'tag' }, 'Premium') : null,
          h('h2', { class: 'h-sm' }, r.name),
          h('p', { class: 'small' }, [r.summary, r.capacity ? `Até ${r.capacity} pessoas sentadas.` : null].filter(Boolean).join(' ')),
          h('ul', { class: 'checks small' }, (r.features || '').split('\n').filter(Boolean).map((f) => h('li', null, f)))))))),
    h('section', { class: 'band section', id: 'reserva' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Reserva de sala'),
          h('p', null, 'Para funerárias e famílias. A administração confere a agenda e confirma pelo telefone.')),
        h('div', { class: 'well stack' },
          requestForm('reserve', [
            ['roomId', 'Sala', roomSelect],
            ['startsAt', 'Início do velório', when],
            ['deceasedName', 'Nome de quem faleceu', input({ maxlength: 120 })],
            ['funeralHome', 'Funerária responsável', input({ maxlength: 120 })],
            ['notes', 'Observações', input({ rows: 3, maxlength: 500 })],
          ], 'Pedir a reserva')))));
}
