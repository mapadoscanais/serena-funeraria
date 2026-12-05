import { api, h, input, photo } from '../ui.js';
import { icon } from '../icons.js';
import { formatDateTime, formatMoney } from '../shared/format.js';
import { MASS_REASONS } from '../shared/labels.js';
import { requestForm, select } from './request-form.js';
import { leadForm } from './lead-form.js';

const years = (p) => [p.birthDate?.slice(0, 4), p.deathDate?.slice(0, 4)].filter(Boolean).join(' – ');

export function renderBuried({ query }) {
  const results = h('ul', { class: 'place-list', 'aria-live': 'polite' });
  let timer;
  async function search(q) {
    if (q.trim().length < 2) {
      results.replaceChildren(h('li', { class: 'muted' }, 'Digite pelo menos duas letras do nome.'));
      return;
    }
    const people = await api(`/api/buried?q=${encodeURIComponent(q)}`);
    results.replaceChildren(...(people.length ? people.map((p) => h('li', { class: 'buried' },
      h('div', { class: 'stack' },
        h('h3', null, p.name),
        h('p', { class: 'small' }, [years(p), p.cemetery, p.place].filter(Boolean).join('. '))),
      h('div', { class: 'wake__actions' },
        h('a', { class: 'btn', href: `/jazigo/${p.graveId}` }, icon('walk', { size: 18 }), 'Ver o caminho'),
        h('a', { class: 'chip', href: `/homenagem/${p.id}` }, 'Homenagem'))))
      : [h('li', { class: 'muted' }, 'Ninguém encontrado com esse nome. Confira a grafia ou fale com a administração.')]));
  }
  const box = h('input', { class: 'input', type: 'search', placeholder: 'Nome de quem você procura', 'aria-label': 'Nome do sepultado', value: query.get('q') ?? '',
    oninput: () => { clearTimeout(timer); timer = setTimeout(() => search(box.value), 250); } });
  search(box.value);
  return h('section', { class: 'container section stack-lg' },
    h('div', { class: 'section-head' },
      h('h1', null, 'Busca de sepultados'),
      h('p', null, 'Digite o nome. Você vê a quadra, a rua e o caminho a pé do portão até o túmulo.')),
    box,
    results);
}

export function renderMasses({ site }) {
  const masses = site.masses;
  const date = select(Object.fromEntries(masses.map((m) => [m.id, `${m.title}, ${formatDateTime(m.startsAt)}`])), { placeholder: 'A próxima missa' });
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'Missas'),
          h('p', { class: 'lead muted' }, 'Celebrações na capela do cemitério. Envie o nome de quem você quer lembrar e ele é lido no começo da missa.')),
        photo('/img/capela.jpg', 'Capela com bancos de madeira e flores brancas'))),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Próximas missas'),
          masses.length
            ? h('ul', { class: 'ruled' }, masses.map((m) => h('li', null, h('div', { class: 'stack' },
              h('h3', null, formatDateTime(m.startsAt)),
              h('p', { class: 'small' }, [m.title, m.place, m.notes].filter(Boolean).join('. '))))))
            : h('p', { class: 'muted' }, 'Nenhuma missa marcada agora.')),
        h('div', { class: 'well stack', id: 'intencao' },
          h('h2', { class: 'h-sm' }, 'Intenção de missa'),
          requestForm('mass', [
            ['reason', 'Motivo', select(MASS_REASONS, { value: 'seventh' })],
            ['deceasedName', 'Nome de quem vai ser lembrado', input({ maxlength: 120 })],
            ['massId', 'Em qual missa', date],
            ['email', 'Seu e-mail (opcional)', input({ type: 'email', maxlength: 120, autocomplete: 'email' })],
            ['message', 'Mensagem (opcional)', input({ rows: 3, maxlength: 500 })],
          ], 'Enviar a intenção')))));
}

export function renderPlots({ site }) {
  const plots = site.catalog.filter((i) => i.kind === 'plot');
  const info = site.info;
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'Compra de jazigos'),
          h('p', { class: 'lead muted' }, 'Escolha o tipo, veja no mapa os que estão livres e garanta o lugar da família com calma, antes de precisar.'),
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: '/cemiterio/cem1' }, 'Ver os livres no mapa'),
            h('a', { class: 'link-action', href: '#interesse' }, 'Falar com a administração'))),
        photo('/img/alameda.jpg', 'Alameda arborizada do cemitério'))),
    plots.length ? h('section', { class: 'container section section--rule' },
      h('div', { class: 'packages' }, plots.map((p) => h('article', { class: `package${p.featured ? ' package--featured' : ''}` },
        h('h3', null, p.name),
        h('p', { class: 'package__price' }, formatMoney(p.priceCents)),
        h('p', { class: 'small' }, `ou 12 vezes de ${formatMoney(Math.ceil(p.priceCents / 12))}. ${p.summary}`),
        h('ul', null, (p.includes || '').split('\n').filter(Boolean).map((line) => h('li', null, line))),
        h('details', null,
          h('summary', { class: 'link-action' }, 'Tenho interesse'),
          leadForm(() => ({ type: 'order', catalogVersion: site.catalogVersion, itemId: p.id, qty: 1 }), 'Pedir contato')))))) : null,
    h('section', { class: 'band section', id: 'interesse' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Como funciona a compra'),
          h('ol', { class: 'steps' },
            h('li', null, h('p', null, 'Escolha o tipo e o lugar. Pelo mapa, ou com a equipe na administração.')),
            h('li', null, h('p', null, 'Traga RG, CPF e um comprovante de endereço do titular, que será o cessionário.')),
            h('li', null, h('p', null, 'Pague no cartão de crédito, débito ou Pix. Boleto parcelado passa por análise de crédito.')),
            h('li', null, h('p', null, 'Assine o contrato de cessão de uso e receba o título do jazigo.')))),
        h('div', { class: 'stack' },
          h('h3', null, 'Atendimento'),
          h('p', null, info.officeHours ?? ''),
          info.dutyHours ? h('p', { class: 'small' }, `Plantão: ${info.dutyHours}.`) : null,
          h('a', { class: 'btn', href: '/contato' }, 'Fale conosco')))));
}

export function renderAbout({ site }) {
  const info = site.info;
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'O cemitério'),
          (info.about || '').split(/\n+/).filter(Boolean).map((p) => h('p', { class: 'lead muted' }, p)),
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: '/cemiterio/cem1' }, 'Ver o mapa'),
            h('a', { class: 'link-action', href: '/salas' }, 'Salas de velório'))),
        photo('/img/jardim.jpg', 'Alameda de ipês amarelos no cemitério', 'photo--tall'))),
    info.structure ? h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' }, h('h2', null, 'Estrutura'), h('p', null, 'Tudo num só lugar, para a família não precisar se deslocar.')),
        h('ul', { class: 'checks' }, info.structure.split('\n').filter(Boolean).map((s) => h('li', null, icon('check', { size: 18 }), h('span', null, s)))))) : null,
    h('section', { class: 'container section' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Horários'),
          h('dl', { class: 'facts' },
            info.visitHours ? [h('dt', null, 'Visitas'), h('dd', null, info.visitHours)] : null,
            info.officeHours ? [h('dt', null, 'Administração'), h('dd', null, info.officeHours)] : null,
            info.dutyHours ? [h('dt', null, 'Plantão'), h('dd', null, info.dutyHours)] : null)),
        h('div', { class: 'stack' },
          h('h2', null, 'Para a família'),
          h('ul', { class: 'place-list' }, [
            ['/velorios', 'Velórios agendados'], ['/sepultados', 'Busca de sepultados'], ['/missas', 'Missas e intenção de missa'],
            ['/jazigos', 'Compra de jazigos'], ['/recadastramento', 'Recadastramento do titular'], ['/artigos', 'Artigos e notícias'],
          ].map(([href, text]) => h('li', null, h('a', { class: 'place-row', href }, icon('arrow', { size: 18 }), h('span', null, text), h('span'))))))) ),
    info.gallery?.length ? h('section', { class: 'container section section--rule' },
      h('h2', null, 'Galeria'),
      h('div', { class: 'gallery' }, info.gallery.map((src, i) => photo(src, `Foto ${i + 1} do cemitério`)))) : null,
    info.legalName ? h('section', { class: 'container section--foot' }, h('p', { class: 'small muted' }, `${info.legalName}. Fotos ilustrativas.`)) : null);
}

