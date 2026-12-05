import { field, h, input } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { leadForm } from './lead-form.js';
import { whatsappUrl } from '../shared/tribute.js';

const STORAGE_KEY = 'serena-desejos';

// Titles only, as ideas: songs and readings families in Brazil often choose.
const IDEAS = [
  ['Músicas', ['Segura na mão de Deus', 'Tocando em frente (Almir Sater)', 'Como é grande o meu amor por você (Roberto Carlos)', 'O que é, o que é? (Gonzaguinha)', 'Ave Maria (Schubert)', 'Amigos para sempre']],
  ['Leituras', ['Salmo 23, "O Senhor é o meu pastor"', 'Eclesiastes 3, "Tudo tem o seu tempo"', '1 Coríntios 13, sobre o amor', 'Um poema ou carta escrita pela família']],
];

const CHOICES = [
  ['destino', 'Depois da despedida', ['Sepultamento', 'Cremação', 'A família decide']],
  ['velorio', 'Velório', ['Velório curto, só a família', 'Velório aberto aos amigos', 'Sem velório']],
  ['cerimonia', 'Cerimônia', ['Religiosa', 'Ecumênica, para todas as crenças', 'Sem cerimônia']],
  ['transmissao', 'Transmissão para quem está longe', ['Sim', 'Não']],
];

const TEXTS = [
  ['religiao', 'Religião ou quem conduz a cerimônia', 'Ex.: padre da paróquia do bairro'],
  ['local', 'Onde quero ficar', 'Ex.: no jazigo da família, no Cemitério da Saudade'],
  ['musica', 'Músicas', 'Ex.: Como é grande o meu amor por você'],
  ['flores', 'Flores', 'Ex.: girassóis, nada de coroa grande'],
  ['roupa', 'Roupa', 'Ex.: a camisa azul do casamento da minha filha'],
  ['avisar', 'Quem avisar primeiro', 'Nome e telefone'],
  ['recado', 'Um recado para a família', ''],
];

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function store(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  } catch {
    // Private window or blocked storage: the page still works, it just forgets.
  }
}

export function renderPlanning({ site }) {
  const values = load();
  const summary = h('ol', { class: 'wishes' });
  const doc = h('div', { class: 'well stack print-target' },
    h('h2', null, 'Meus desejos para a despedida'),
    summary,
    h('p', { class: 'small' }, 'Feito no site da funerária. Não é testamento: serve para a família saber o que eu queria.'));

  function refresh() {
    store(values);
    const rows = [...CHOICES, ...TEXTS].filter(([key]) => values[key]).map(([key, label]) => h('li', null, h('strong', null, label), h('span', null, values[key])));
    summary.replaceChildren(...(rows.length ? rows : [h('li', null, h('span', { class: 'muted' }, 'Preencha ao lado. O resumo aparece aqui.'))]));
  }

  const choiceFields = CHOICES.map(([key, label, options]) => h('fieldset', { class: 'stack' },
    h('legend', { class: 'field__label' }, label),
    h('div', { class: 'chips' }, options.map((option) => h('label', { class: 'chip-choice' },
      h('input', { type: 'radio', name: key, value: option, checked: values[key] === option, onchange: () => { values[key] = option; refresh(); } }),
      h('span', null, option))))));

  const textFields = TEXTS.map(([key, label, placeholder]) => {
    const box = input({ rows: key === 'recado' ? 4 : undefined, maxlength: key === 'recado' ? 600 : 160, placeholder, oninput: (e) => { values[key] = e.target.value.trim(); refresh(); } });
    box.value = values[key] ?? ''; // a textarea ignores the value attribute
    return field(label, box);
  });

  refresh();

  const shareText = () => ['Meus desejos para a despedida:', ...[...CHOICES, ...TEXTS].filter(([key]) => values[key]).map(([key, label]) => `${label}: ${values[key]}`)].join('\n');

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'stack' },
        h('h1', null, 'Planeje a sua despedida'),
        h('p', { class: 'lead muted' }, 'Deixe escrito o que você quer, para a família não ter que adivinhar num dia difícil. Leva cinco minutos.'))),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'builder' },
        h('div', { class: 'stack-lg' }, choiceFields, textFields,
          h('details', null,
            h('summary', { class: 'link-action' }, 'Ideias de músicas e leituras'),
            h('div', { class: 'split' }, IDEAS.map(([title, items]) => h('div', { class: 'stack' },
              h('h3', null, title), h('ul', { class: 'small' }, items.map((t) => h('li', null, t)))))))),
        h('aside', { class: 'stack' },
          doc,
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: '#', onclick: (e) => { e.currentTarget.href = whatsappUrl(shareText()); }, target: '_blank', rel: 'noopener' }, 'Mandar para alguém de confiança'),
            h('button', { class: 'link-action', type: 'button', onclick: () => printTarget(doc) }, 'Imprimir ou salvar em PDF')),
          h('p', { class: 'small' }, 'Fica guardado só neste aparelho. Nada vai para a funerária.'),
          h('div', { class: 'callout' },
            h('strong', null, 'Quer deixar também pago?'),
            h('p', null, 'Com um plano, a família não decide nada na pressa nem paga de uma vez.'),
            h('a', { class: 'link-action', href: '/planos' }, 'Simular um plano'))))),
    prepaid(site));
}

// Pay the whole funeral now, as UK and US funeral homes sell it: today's price kept, in instalments.
function prepaid(site) {
  const packages = site.catalog.filter((i) => i.kind === 'package');
  if (!packages.length) return null;
  return h('section', { class: 'band section' },
    h('div', { class: 'container stack-lg' },
      h('div', { class: 'section-head' },
        h('h2', null, 'Deixe o funeral pago em vida'),
        h('p', null, 'Escolha o funeral agora, pague em até 12 vezes e o preço de hoje fica garantido. A família não paga nada depois.')),
      h('div', { class: 'packages' }, packages.map((p) => h('article', { class: `package${p.featured ? ' package--featured' : ''}` },
        h('h3', null, p.name),
        h('p', { class: 'package__price' }, formatMoney(p.priceCents)),
        h('p', { class: 'small' }, `ou 12 vezes de ${formatMoney(Math.ceil(p.priceCents / 12))}`),
        h('p', { class: 'small' }, p.summary),
        h('details', null,
          h('summary', { class: 'link-action' }, 'Quero este'),
          leadForm(() => ({ type: 'quote', catalogVersion: site.catalogVersion, packageId: p.id, addons: {}, prepaid: true }), 'Pedir contato')))))));
}

export function printTarget(node) {
  document.querySelectorAll('.print-target').forEach((el) => el.classList.toggle('is-printing', el === node));
  document.documentElement.classList.add('printing');
  window.print();
  document.documentElement.classList.remove('printing');
}
