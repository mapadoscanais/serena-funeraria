import { field, h, input } from '../ui.js';
import { whatsappUrl } from '../shared/tribute.js';

const STORAGE_KEY = 'serena-desejos';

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

export function renderPlanning() {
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
        h('div', { class: 'stack-lg' }, choiceFields, textFields),
        h('aside', { class: 'stack' },
          doc,
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: '#', onclick: (e) => { e.currentTarget.href = whatsappUrl(shareText()); }, target: '_blank', rel: 'noopener' }, 'Mandar para alguém de confiança'),
            h('button', { class: 'link-action', type: 'button', onclick: () => printTarget(doc) }, 'Imprimir ou salvar em PDF')),
          h('p', { class: 'small' }, 'Fica guardado só neste aparelho. Nada vai para a funerária.'),
          h('div', { class: 'callout' },
            h('strong', null, 'Quer deixar também pago?'),
            h('p', null, 'Com um plano, a família não decide nada na pressa nem paga de uma vez.'),
            h('a', { class: 'link-action', href: '/planos' }, 'Simular um plano'))))));
}

export function printTarget(node) {
  document.querySelectorAll('.print-target').forEach((el) => el.classList.toggle('is-printing', el === node));
  document.documentElement.classList.add('printing');
  window.print();
  document.documentElement.classList.remove('printing');
}
