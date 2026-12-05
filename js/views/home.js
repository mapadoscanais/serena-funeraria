import { h, stepper, telHref } from '../ui.js';
import { icon } from '../icons.js';
import { formatMoney, formatTime } from '../shared/format.js';
import { simulatePlan } from '../shared/pricing.js';
import { googleMapsUrl } from '../shared/geo.js';
import { CEREMONY_LABELS, whatsappUrl } from '../shared/tribute.js';

const SHORTCUTS = [
  { href: '/agora', icon: 'phone', title: 'Alguém faleceu agora', text: 'O que fazer, passo a passo', urgent: true },
  { href: '/planos', icon: 'shield', title: 'Fazer um plano', text: 'Mensalidade na hora' },
  { href: '/funeral', icon: 'receipt', title: 'Orçamento de funeral', text: 'Preço fechado, item a item' },
  { href: '/flores', icon: 'flower', title: 'Enviar coroa de flores', text: 'Entregamos no velório' },
  { href: '/falecimentos', icon: 'candle', title: 'Velórios e homenagens', text: 'Horários e mensagens' },
  { href: '/cemiterio/cem1', icon: 'map', title: 'Encontrar um túmulo', text: 'Mapa e caminho a pé' },
];

const SERVICES = [
  { img: '/img/sala-velorio.jpg', title: 'Velório', text: 'Salas reservadas, café e acolhimento para a família.', href: '/funeral' },
  { img: '/img/alameda.jpg', title: 'Sepultamento', text: 'Mapa do cemitério com o caminho até o túmulo.', href: '/cemiterio/cem1' },
  { img: '/img/vela.jpg', title: 'Cremação', text: 'Cerimônia de despedida e entrega das cinzas.', href: '/funeral' },
  { img: '/img/capela.jpg', title: 'Transmissão ao vivo', text: 'Para quem está longe acompanhar a cerimônia.', href: '/transmissao' },
  { img: '/img/coroa.jpg', title: 'Coroas de flores', text: 'Com a faixa escrita e entrega na sala certa.', href: '/flores' },
  { img: '/img/pet.jpg', title: 'Despedida de pets', text: 'Cremação individual, com as cinzas de volta para você.', href: '/pet' },
  { img: '/img/maos.jpg', title: 'Planejar em vida', text: 'Seus desejos por escrito e o funeral já pago.', href: '/planejar' },
  { img: '/img/jardim.jpg', title: 'Apoio no luto', text: 'Conversa com psicólogo e ajuda com a papelada.', href: '/apoio' },
];

const PROMISES = [
  ['clock', 'Atendimento 24 horas', 'Todos os dias, inclusive feriados.'],
  ['receipt', 'Preço fechado', 'Você aprova o total antes de qualquer serviço.'],
  ['shield', 'Cartório com a gente', 'Cuidamos da certidão e dos documentos.'],
  ['car', 'Vamos até vocês', 'Buscamos em casa, no hospital ou em outra cidade.'],
];

const base = () => document.documentElement.dataset.base ?? '';

export function renderHome({ site }) {
  const plans = site.catalog.filter((i) => i.kind === 'plan');
  const packages = site.catalog.filter((i) => i.kind === 'package');

  return h('div', { class: 'home' },
    hero(site),
    shortcuts(),
    ceremonies(site.upcoming),
    plans.length ? planSimulator(plans) : null,
    packages.length ? packageCards(packages) : null,
    services(),
    promises(),
    tribute(),
    faq(plans, packages));
}

function hero(site) {
  return h('section', { class: 'hero' },
    h('figure', { class: 'hero__photo' },
      h('img', { src: '/img/hero.jpg', alt: '', fetchpriority: 'high' })),
    h('div', { class: 'container hero__content' },
      h('div', { class: 'hero__text' },
        h('p', { class: 'eyebrow eyebrow--light' }, site.city ? `Funerária em ${site.city}` : 'Funerária e planos'),
        h('h1', null, 'Cuidamos de tudo para a despedida'),
        h('p', { class: 'lead hero__lead' }, 'Atendimento a qualquer hora e preço fechado antes de qualquer serviço.'),
        site.phone || site.whatsapp ? h('div', { class: 'hero__actions' },
          site.phone ? h('a', { class: 'btn', href: telHref(site.phone) }, icon('phone', { size: 18 }), 'Ligar agora, 24 horas') : null,
          site.whatsapp ? h('a', { class: 'chip chip--light', href: whatsappUrl('Olá, preciso de ajuda com um falecimento.', site.whatsapp), target: '_blank', rel: 'noopener' }, icon('chat', { size: 16 }), 'WhatsApp') : null) : null)));
}

function shortcuts() {
  return h('section', { class: 'container shortcuts', 'aria-label': 'Como podemos ajudar' },
    h('ul', { class: 'shortcuts__grid' }, SHORTCUTS.map((s) => h('li', null,
      h('a', { class: `shortcut${s.urgent ? ' shortcut--urgent' : ''}`, href: s.href },
        h('span', { class: 'shortcut__icon' }, icon(s.icon)),
        h('span', { class: 'shortcut__text' }, h('strong', null, s.title), h('span', null, s.text)),
        icon('arrow', { size: 18 }))))),
    searchBox());
}

function searchBox() {
  const field = h('input', { class: 'search__input', type: 'search', name: 'q', placeholder: 'Procurar velório pelo nome', 'aria-label': 'Procurar um velório pelo nome', enterkeyhint: 'search' });
  return h('form', { class: 'search', role: 'search', onsubmit: (event) => {
    event.preventDefault();
    const q = field.value.trim();
    history.pushState(null, '', `${base()}/falecimentos${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    dispatchEvent(new PopStateEvent('popstate'));
  } }, icon('search', { size: 20 }), field, h('button', { class: 'search__go', type: 'submit' }, 'Procurar'));
}

const dayKey = (ms) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(ms);

export function ceremonyStatus(c, now = Date.now()) {
  const start = Date.parse(c.startsAt);
  const end = start + (c.durationMin || 120) * 60000;
  if (now >= start && now < end) return { label: 'Acontecendo agora', live: true };
  if (now >= end) return { label: 'Encerrado', past: true };
  const hours = (start - now) / 3600e3;
  if (hours < 1) return { label: 'Começa em instantes', soon: true };
  if (dayKey(start) === dayKey(now)) return { label: `Hoje, ${formatTime(c.startsAt)}`, soon: hours <= 3 };
  if (dayKey(start) === dayKey(now + 86400e3)) return { label: `Amanhã, ${formatTime(c.startsAt)}` };
  return { label: new Intl.DateTimeFormat('pt-BR', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(start) };
}

function ceremonies(upcoming) {
  const list = upcoming.filter((c) => !ceremonyStatus(c).past).slice(0, 6);
  if (!list.length) return null;
  const badges = [];
  const paint = () => {
    for (const [c, badge] of badges) {
      const status = ceremonyStatus(c);
      badge.textContent = status.label;
      badge.className = `status${status.live ? ' status--live' : status.soon ? ' status--soon' : ''}`;
      badge.closest('.ceremony').hidden = Boolean(status.past);
    }
  };
  // The page can stay open for hours; "Acontecendo agora" must not outlive the ceremony.
  const timer = setInterval(() => {
    if (!badges[0]?.[1].isConnected) clearInterval(timer);
    else paint();
  }, 60000);
  return h('section', { class: 'section section--tight band' },
    h('div', { class: 'container' },
      h('div', { class: 'section-head' },
        h('div', { class: 'stack' }, h('p', { class: 'eyebrow eyebrow--light' }, 'Hoje e nos próximos dias'), h('h2', null, 'Velórios e cerimônias')),
        h('a', { class: 'link-action', href: '/falecimentos' }, 'Ver todos')),
      h('ul', { class: 'ceremonies', role: 'list' }, list.map((c) => {
        const status = ceremonyStatus(c);
        const badge = h('span', { class: `status${status.live ? ' status--live' : status.soon ? ' status--soon' : ''}` }, status.label);
        badges.push([c, badge]);
        return h('li', { class: 'ceremony' },
          badge,
          h('p', { class: 'ceremony__kind' }, CEREMONY_LABELS[c.kind] ?? 'Cerimônia'),
          h('h3', { class: 'ceremony__name' }, h('a', { href: `/homenagem/${c.deceased.id}` }, c.deceased.name)),
          h('p', { class: 'ceremony__place' }, icon('pin', { size: 16 }), h('span', null, c.place)),
          h('div', { class: 'ceremony__actions' },
            h('a', { class: 'chip', href: `/flores?para=${c.deceased.id}` }, icon('flower', { size: 16 }), 'Enviar flores'),
            c.lat != null ? h('a', { class: 'chip', href: googleMapsUrl(c.lat, c.lng, 'driving'), target: '_blank', rel: 'noopener' }, icon('route', { size: 16 }), 'Como chegar') : null,
            c.stream ? h('a', { class: 'chip', href: `/homenagem/${c.deceased.id}` }, icon('video', { size: 16 }), 'Assistir') : null));
      }))));
}

function planSimulator(plans) {
  const state = { plan: plans.find((p) => p.featured) ?? plans[0], holderAge: 45, dependents: 0 };
  const price = h('p', { class: 'sim__price', 'aria-live': 'polite' });
  const note = h('p', { class: 'small' });
  const ageOut = h('output', { class: 'sim__age' });
  const cta = h('a', { class: 'btn btn--block', href: '/planos' }, 'Quero este plano');
  const includes = h('ul', { class: 'checks' });

  const age = h('input', { class: 'range', type: 'range', min: 18, max: 85, value: state.holderAge, 'aria-label': 'Idade do titular', oninput: (e) => { state.holderAge = Number(e.target.value); refresh(); } });
  const deps = stepper({ value: 0, min: 0, max: state.plan.maxDependents ?? 0, label: 'dependentes', onChange: (v) => { state.dependents = v; refresh(); } });

  const tabs = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Plano' }, plans.map((p) => h('label', { class: 'segmented__item' },
    h('input', { type: 'radio', name: 'home-plan', checked: p.id === state.plan.id, onchange: () => {
      state.plan = p;
      deps.setMax(p.maxDependents ?? 0);
      refresh();
    } }),
    h('span', null, p.name))));

  function refresh() {
    ageOut.textContent = state.holderAge >= 85 ? '85 anos ou mais' : `${state.holderAge} anos`;
    age.style.setProperty('--fill', `${((state.holderAge - 18) / (85 - 18)) * 100}%`);
    const result = simulatePlan(state.plan, state);
    price.replaceChildren(result.byPhone ? 'Sob consulta' : formatMoney(result.monthlyCents), result.byPhone ? '' : h('span', null, ' por mês'));
    note.textContent = result.byPhone
      ? 'Acima de 80 anos, a proposta é feita por telefone.'
      : `Cobertura começa ${result.waitingDays} dias depois da entrada de cada pessoa.`;
    cta.setAttribute('href', `${base()}/planos?plano=${state.plan.id}&idade=${state.holderAge}&dependentes=${state.dependents}`);
    includes.replaceChildren(...(state.plan.includes || '').split('\n').filter(Boolean).slice(0, 5).map((line) => h('li', null, icon('check', { size: 18 }), h('span', null, line))));
  }
  refresh();

  return h('section', { class: 'container section' },
    h('div', { class: 'sim' },
      h('div', { class: 'sim__intro stack' },
        h('p', { class: 'eyebrow' }, 'Simule agora'),
        h('h2', null, 'Um plano para a família não decidir na pressa'),
        h('p', { class: 'lead muted' }, 'Escolha o plano, mova a idade e veja a mensalidade mudar na hora.'),
        includes),
      h('div', { class: 'sim__panel' },
        tabs,
        h('div', { class: 'sim__row' }, h('span', { class: 'field__label' }, 'Idade do titular'), ageOut),
        age,
        h('div', { class: 'sim__row' }, h('span', { class: 'field__label' }, 'Dependentes'), deps),
        h('div', { class: 'sim__result' }, price, note),
        cta)));
}

function packageCards(packages) {
  return h('section', { class: 'section section--soft' },
    h('div', { class: 'container' },
      h('div', { class: 'section-head' },
        h('div', { class: 'stack' }, h('p', { class: 'eyebrow' }, 'Preço fechado'), h('h2', null, 'Funerais com tudo à vista')),
        h('p', null, 'Você vê cada item e o total antes de aprovar. Nada é cobrado por fora.')),
      h('ul', { class: 'packages', role: 'list' }, packages.map((p) => h('li', { class: `package${p.featured ? ' package--featured' : ''}` },
        p.featured ? h('span', { class: 'package__tag' }, 'O mais escolhido') : null,
        h('h3', null, p.name),
        h('p', { class: 'package__price' }, formatMoney(p.priceCents)),
        h('ul', { class: 'checks' }, (p.includes || '').split('\n').filter(Boolean).slice(0, 5).map((line) => h('li', null, icon('check', { size: 18 }), h('span', null, line)))),
        h('a', { class: p.featured ? 'btn btn--block' : 'btn btn--ghost btn--block', href: `/funeral?pacote=${p.id}` }, 'Montar o orçamento'))))));
}

function services() {
  return h('section', { class: 'container section' },
    h('div', { class: 'section-head' },
      h('div', { class: 'stack' }, h('p', { class: 'eyebrow' }, 'A despedida do jeito da família'), h('h2', null, 'Tudo num lugar só'))),
    h('ul', { class: 'services', role: 'list' }, SERVICES.map((s) => h('li', null,
      h('a', { class: 'service', href: s.href },
        h('figure', { class: 'service__photo', 'data-slot': s.title }, h('img', { src: s.img, alt: '', loading: 'lazy', decoding: 'async' })),
        h('span', { class: 'service__body' }, h('strong', null, s.title), h('span', null, s.text)))))));
}

function promises() {
  return h('section', { class: 'band section section--tight' },
    h('ul', { class: 'container promises', role: 'list' }, PROMISES.map(([name, title, text]) => h('li', null,
      h('span', { class: 'promise__icon' }, icon(name)),
      h('strong', null, title),
      h('span', null, text)))));
}

function tribute() {
  return h('section', { class: 'container section' },
    h('div', { class: 'split split--wide split--center' },
      h('div', { class: 'stack' },
        h('p', { class: 'eyebrow' }, 'Homenagem'),
        h('h2', null, 'Uma página para lembrar sempre'),
        h('p', { class: 'lead muted' }, 'História, fotos, velas e mensagens dos amigos, com o caminho até o túmulo e um QR para a lápide.'),
        h('div', { class: 'actions' },
          h('a', { class: 'btn', href: '/homenagem/mariaap' }, 'Ver uma homenagem'),
          h('a', { class: 'link-action', href: '/falecimentos' }, 'Procurar pelo nome'))),
      h('figure', { class: 'photo photo--tall', 'data-slot': 'Mãos' }, h('img', { src: '/img/maos.jpg', alt: 'Duas mãos de idades diferentes, uma apoiada na outra', loading: 'lazy' }))));
}

function faq(plans, packages) {
  const cheapest = packages.length ? Math.min(...packages.map((p) => p.priceCents)) : null;
  const waiting = plans.map((p) => p.waitingDays).filter((d) => d != null);
  const items = [
    ['Alguém faleceu em casa. O que eu faço primeiro?', 'Ligue para o SAMU (192) ou para o médico da família para confirmar o falecimento. Depois chame a funerária: buscamos, preparamos e cuidamos do cartório.', '/agora', 'Ver o passo a passo'],
    cheapest != null ? ['Quanto custa um funeral?', `Os funerais começam em ${formatMoney(cheapest)}. No orçamento você escolhe cada item e vê o total na hora, antes de aprovar.`, '/funeral', 'Montar o orçamento'] : null,
    waiting.length ? ['O plano tem carência?', `Sim. A cobertura de cada pessoa começa ${Math.min(...waiting)} dias depois da entrada dela no plano.`, '/planos', 'Simular a mensalidade'] : null,
    ['A família pode dividir o valor?', 'Pode. No pedido do orçamento dá para dividir o total entre os parentes, cada um com a sua parte.', '/funeral', 'Ver o orçamento'],
    ['Quem mora longe consegue acompanhar?', 'Sim. A cerimônia pode ser transmitida ao vivo, com link aberto ou só para a família.', '/transmissao', 'Ver as opções'],
  ].filter(Boolean);
  return h('section', { class: 'container section section--rule' },
    h('div', { class: 'split' },
      h('div', { class: 'stack' }, h('p', { class: 'eyebrow' }, 'Dúvidas comuns'), h('h2', null, 'Perguntas que as famílias fazem')),
      h('div', { class: 'faq-list' }, items.map(([q, a, href, label]) => h('details', { class: 'faq__item' },
        h('summary', null, q),
        h('div', { class: 'faq__answer' }, h('p', null, a), h('a', { class: 'link-action', href }, label)))))));
}
