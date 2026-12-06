import { api, h, input, field, notice, busy, IS_DEMO } from '../ui.js';
import { SCHEMAS, CATALOG_KINDS, PRICE_UNITS } from '../shared/schema.js';
import { CEREMONY_LABELS } from '../shared/tribute.js';
import { formatDate, formatDateTime, formatMoney } from '../shared/format.js';
import { REQUEST_TYPES, REQUEST_STATUS, MESSAGE_STATUS, URGENT_PLACES, phoneE164, formatPhone, stagesFor, TRACKED_TYPES, MASS_REASONS, CONTACT_SUBJECTS, CIVIL_STATUS } from '../shared/labels.js';
import { recordForm } from './form.js';

const SECTIONS = [
  ['requests', 'Atendimentos'],
  ['messages', 'Mensagens'],
  ['deceased', 'Falecidos'],
  ['ceremonies', 'Velório e sepultamento'],
  ['members', 'Associados'],
  ['rooms', 'Salas de velório'],
  ['masses', 'Missas'],
  ['articles', 'Artigos e notícias'],
  ['info', 'Dados da empresa'],
  ['catalog', 'Planos e produtos'],
  ['graves', 'Jazigos'],
  ['sections', 'Quadras'],
  ['cemeteries', 'Cemitérios'],
];

const POLL_MS = 30_000;

const main = document.getElementById('admin');
const nav = document.getElementById('admin-nav');
const state = { data: null, section: 'requests' };

const ctx = {
  get data() { return state.data; },
  find: (collection, id) => state.data[collection].find((r) => r.id === id),
  label,
  reload,
  showList: (collection) => show(collection),
};

reload().catch((err) => main.replaceChildren(h('p', { class: 'notice notice--error' }, err.message)));

// New urgent calls must surface without a manual refresh; only the inbox repaints so open forms are untouched.
setInterval(async () => {
  if (!state.data || document.hidden) return;
  try {
    state.data = await api('/api/admin/data');
  } catch (err) {
    // Session ended: stop polling and ask for the password again.
    if (err.status === 401) {
      state.data = null;
      renderLogin();
    }
    return;
  }
  renderNav();
  if (state.section === 'requests') main.replaceChildren(renderRequests());
}, POLL_MS);

async function reload() {
  try {
    state.data = await api('/api/admin/data');
  } catch (err) {
    if (err.status === 401) return renderLogin();
    throw err;
  }
  nav.hidden = false;
  show(state.section);
}

function show(section) {
  state.section = section;
  renderNav();
  const views = { requests: renderRequests, messages: renderMessages };
  main.replaceChildren((views[section] ?? renderRecords)(section));
  main.focus({ preventScroll: true });
}

function renderLogin() {
  nav.hidden = true;
  const password = input({ type: 'password', autocomplete: 'current-password', required: true });
  const status = notice();
  const submit = h('button', { class: 'btn', type: 'submit' }, 'Entrar');
  main.replaceChildren(h('form', { class: 'well stack admin-form', onsubmit: (event) => {
    event.preventDefault();
    busy(submit, async () => {
      try {
        await api('/api/session', { method: 'POST', body: { password: password.value } });
        await reload();
      } catch (err) {
        status.show(err.message, true);
      }
    });
  } },
  h('h1', null, 'Entrar no painel'),
  IS_DEMO ? h('p', { class: 'notice' }, 'Demonstração: a senha é demo.') : null,
  field('Senha', password), submit, status));
  password.focus();
}

function renderNav() {
  const counts = {
    requests: state.data.requests.filter((r) => r.status === 'new').length,
    messages: state.data.messages.filter((m) => m.status === 'pending').length,
  };
  const urgent = state.data.requests.filter((r) => r.type === 'urgent' && r.status === 'new').length;
  document.title = `${urgent ? `(${urgent}) ` : ''}Painel`;
  nav.replaceChildren(
    ...SECTIONS.map(([id, name]) => h('button', { type: 'button', 'aria-current': String(id === state.section), onclick: () => show(id) },
      h('span', null, name), counts[id] ? h('span', { class: 'count' }, counts[id]) : null)),
    h('button', { type: 'button', onclick: async () => { await api('/api/session', { method: 'DELETE' }); renderLogin(); } }, 'Sair'));
}

function label(collection, record) {
  if (!record) return 'Não encontrado';
  switch (collection) {
    case 'graves': {
      const section = ctx.find('sections', record.sectionId);
      return [section?.name ?? 'Sem quadra', record.street, `número ${record.number}`].filter(Boolean).join(', ');
    }
    case 'ceremonies':
      return `${CEREMONY_LABELS[record.kind]} de ${label('deceased', ctx.find('deceased', record.deceasedId))}`;
    case 'masses':
    case 'articles':
      return record.title;
    case 'info':
      return 'Dados da empresa';
    default:
      return record.name;
  }
}

function summary(collection, r) {
  switch (collection) {
    case 'deceased':
      return [[formatDate(r.birthDate), formatDate(r.deathDate)].filter(Boolean).join(' a '), r.published ? null : 'fora do ar', r.graveId ? null : 'sem jazigo'].filter(Boolean).join('. ');
    case 'ceremonies':
      return `${formatDateTime(r.startsAt)}. ${r.place}`;
    case 'catalog':
      return `${CATALOG_KINDS[r.kind]}. ${formatMoney(r.priceCents)} ${PRICE_UNITS[r.unit]}${r.active ? '' : '. Fora de venda'}`;
    case 'graves':
      return `${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}${r.careUntil ? `. Manutenção até ${formatDate(r.careUntil)}` : ''}`;
    case 'sections':
      return r.polygon?.length ? `${r.polygon.length} pontos no mapa` : 'Sem desenho no mapa';
    case 'cemeteries':
      return r.address ?? '';
    case 'rooms':
      return `${r.tier === 'premium' ? 'Premium' : 'Standard'}${r.capacity ? `, até ${r.capacity} pessoas` : ''}`;
    case 'masses':
      return `${formatDateTime(r.startsAt)}. ${r.place}`;
    case 'articles':
      return `${r.kind === 'news' ? 'Notícia' : 'Artigo'}, ${formatDate(r.date)}${r.published ? '' : '. Não publicado'}`;
    case 'info':
      return [r.address, r.officeHours].filter(Boolean).join('. ');
    case 'members':
      return `Contrato ${r.number}. ${label('catalog', ctx.find('catalog', r.planId))}${r.paidUntil ? `. Pago até ${formatDate(r.paidUntil)}` : ''}`;
    default:
      return '';
  }
}

function renderRecords(collection) {
  const records = [...state.data[collection]].reverse();
  const publicLink = { deceased: (r) => `/homenagem/${r.id}`, graves: (r) => `/jazigo/${r.id}` }[collection];
  return h('section', null,
    h('div', { class: 'section-head' },
      h('h1', null, SCHEMAS[collection].title),
      h('button', { class: 'btn', type: 'button', onclick: () => main.replaceChildren(recordForm(collection, null, ctx)) }, 'Cadastrar')),
    records.length
      ? h('ul', { class: 'records' }, records.map((r) => h('li', null,
        h('div', null, h('h3', null, label(collection, r)), h('p', { class: 'small' }, summary(collection, r))),
        h('div', { class: 'record-actions' },
          h('button', { class: 'link-action', type: 'button', onclick: () => main.replaceChildren(recordForm(collection, r, ctx)) }, 'Editar'),
          publicLink ? h('a', { class: 'link-action', href: publicLink(r), target: '_blank' }, 'Ver página') : null,
          h('button', { class: 'link-action danger', type: 'button', onclick: () => remove(collection, r) }, 'Apagar')))))
      : h('p', { class: 'muted' }, 'Nada cadastrado ainda.'));
}

async function remove(collection, record) {
  if (!confirm(`Apagar "${label(collection, record)}"? Não dá para desfazer.`)) return;
  try {
    await api(`/api/admin/${collection}/${record.id}`, { method: 'DELETE' });
    await reload();
  } catch (err) {
    alert(err.message);
  }
}

function requestDetails(r) {
  const d = r.details ?? {};
  switch (r.type) {
    case 'urgent':
      return [
        `Local: ${URGENT_PLACES[d.place] ?? 'não informado'}`,
        ({ yes: 'Tem plano funerário', true: 'Tem plano funerário', no: 'Sem plano funerário' })[d.hasPlan] ?? 'Não sabe se tem plano',
        d.deceasedName ? `Falecido: ${d.deceasedName}` : null,
      ];
    case 'plan':
      return [
        `${d.planName}, titular com ${d.holderAge} anos, ${d.dependents} dependentes`,
        d.byPhone ? 'Proposta por telefone' : `${formatMoney(d.monthlyCents)} por mês`,
        d.referredBy ? `Indicado por ${d.referredBy.name} (protocolo ${d.referredBy.id.toUpperCase()})` : null,
      ];
    case 'quote':
    case 'petquote':
    case 'order':
      return [
        ...(d.lines ?? []).map((l) => `${l.name}${l.unit === 'km' ? `, ${l.qty} km` : l.qty > 1 ? ` (${l.qty})` : ''}: ${formatMoney(l.totalCents)}`),
        `Total: ${formatMoney(d.totalCents)}`,
        d.prepaid ? 'Quer deixar o funeral pago em vida (até 12 vezes)' : null,
        d.deceasedId ? `Para: ${label('deceased', ctx.find('deceased', d.deceasedId))}` : null,
        d.address ? `Entregar em: ${d.address}` : null,
        d.deliverBy ? `Até: ${formatDateTime(d.deliverBy)}` : null,
        d.cardText ? `Faixa: ${d.cardText}` : null,
      ];
    case 'mass':
      return [`${MASS_REASONS[d.reason] ?? ''}: ${d.deceasedName}`, ctx.find('masses', d.massId) ? `Missa de ${formatDateTime(ctx.find('masses', d.massId).startsAt)}` : 'Próxima missa', d.email ? `E-mail: ${d.email}` : null, d.message || null];
    case 'reserve':
      return [`${label('rooms', ctx.find('rooms', d.roomId))}, ${formatDateTime(d.startsAt)}`, `Falecido: ${d.deceasedName}`, `Funerária: ${d.funeralHome}`, d.notes || null];
    case 'contact':
      return [CONTACT_SUBJECTS[d.subject], d.funeralHome ? `Funerária: ${d.funeralHome}` : null, d.email ? `E-mail: ${d.email}` : null, d.message];
    case 'update':
      return [`CPF ${d.cpf}, RG ${d.rg || 'não informado'}, nascimento ${formatDate(d.birthDate)}`,
        [d.street, d.number, d.complement, d.district, d.city, d.uf, d.cep].filter(Boolean).join(', '),
        [CIVIL_STATUS[d.civilStatus], d.profession, d.nationality, d.birthplace].filter(Boolean).join(', ') || null,
        d.email ? `E-mail: ${d.email}` : null, d.landline ? `Fixo: ${d.landline}` : null, d.contract ? `Contrato: ${d.contract}` : null];
    default:
      return [];
  }
}

function renderRequests() {
  const rank = (r) => (r.status === 'new' ? 0 : r.status === 'contacted' ? 1 : 2) * 2 + (r.type === 'urgent' ? 0 : 1);
  const requests = [...state.data.requests].sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt));
  const setStatus = async (r, status) => {
    await api(`/api/admin/requests/${r.id}`, { method: 'PATCH', body: { status } });
    await reload();
  };
  const setStage = async (r, stage) => {
    await api(`/api/admin/requests/${r.id}`, { method: 'PATCH', body: { stage: Number(stage) } });
    await reload();
  };
  return h('section', null,
    h('h1', null, 'Atendimentos'),
    requests.length
      ? h('ul', { class: 'records' }, requests.map((r) => h('li', null,
        h('div', null,
          h('p', { class: `status ${r.type === 'urgent' && r.status === 'new' ? 'status--urgent' : `status--${r.status}`}` }, `${REQUEST_TYPES[r.type]}. ${REQUEST_STATUS[r.status]}`),
          h('h3', null, r.name),
          h('p', null, h('a', { href: `https://wa.me/${phoneE164(r.phone) ?? r.phone}`, target: '_blank', rel: 'noopener' }, formatPhone(r.phone)), r.city ? `, ${r.city}` : ''),
          h('ul', { class: 'detail-lines small' }, requestDetails(r).filter(Boolean).map((line) => h('li', null, line))),
          h('p', { class: 'small' }, formatDateTime(r.createdAt))),
        h('div', { class: 'record-actions' },
          h('select', { class: 'input', 'aria-label': 'Situação', onchange: (e) => setStatus(r, e.target.value) },
            Object.entries(REQUEST_STATUS).map(([value, text]) => h('option', { value, selected: value === r.status }, text))),
          TRACKED_TYPES.includes(r.type) ? h('select', { class: 'input', 'aria-label': 'Etapa que a família vê', onchange: (e) => setStage(r, e.target.value) },
            stagesFor(r).map((text, i) => h('option', { value: i, selected: i === (r.stage ?? 0) }, `Etapa: ${text}`))) : null,
          h('p', { class: 'small' }, `Protocolo ${r.id.toUpperCase()}`)))))
      : h('p', { class: 'muted' }, 'Nenhum atendimento ainda. Chamados, orçamentos e pedidos aparecem aqui.'));
}

function renderMessages() {
  const order = { pending: 0, approved: 1, rejected: 2 };
  const messages = [...state.data.messages].sort((a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt));
  const setStatus = async (m, status) => {
    await api(`/api/admin/messages/${m.id}`, { method: 'PATCH', body: { status } });
    await reload();
  };
  return h('section', null,
    h('h1', null, 'Mensagens e velas'),
    h('p', { class: 'muted' }, 'Mensagens só aparecem na homenagem depois de aprovadas.'),
    messages.length
      ? h('ul', { class: 'records' }, messages.map((m) => h('li', null,
        h('div', null,
          h('p', { class: `status status--${m.status}` }, `${m.kind === 'candle' ? 'Vela' : 'Mensagem'}. ${MESSAGE_STATUS[m.status]}`),
          h('h3', null, m.author),
          m.text ? h('p', null, m.text) : null,
          h('p', { class: 'small' }, `Para ${label('deceased', ctx.find('deceased', m.deceasedId))}, ${formatDateTime(m.createdAt)}`)),
        h('div', { class: 'record-actions' },
          m.status !== 'approved' ? h('button', { class: 'btn', type: 'button', onclick: () => setStatus(m, 'approved') }, 'Aprovar') : null,
          m.status !== 'rejected' ? h('button', { class: 'link-action danger', type: 'button', onclick: () => setStatus(m, 'rejected') }, 'Recusar') : null))))
      : h('p', { class: 'muted' }, 'Nenhuma mensagem ainda.'));
}
