import { api, busy, field, h, input, notice, telHref } from '../ui.js';
import { whatsappUrl } from '../shared/tribute.js';

const CHECKLIST_KEY = 'urgent-checklist';

const DOCUMENTS = [
  'Documento com foto e CPF da pessoa que faleceu',
  'Certidão de nascimento ou de casamento dela',
  'Comprovante de endereço',
  'Documento com foto e CPF de quem vai fazer o registro',
  'Carteirinha do plano funerário, se tiver',
  'Nome dos pais, estado civil e se deixou filhos ou bens',
];

const PLACE_GUIDANCE = {
  hospital: 'A equipe do hospital emite a declaração de óbito. Peça a via da família e avise que a funerária vai buscar.',
  home: 'Chame o médico que acompanhava a pessoa. Se não houver, o SAMU orienta sobre o serviço de verificação de óbito da cidade.',
  other: 'Em acidente, violência ou causa desconhecida, ligue 190 e não mexa no corpo. A liberação passa pelo IML.',
};

const PLAN_GUIDANCE = {
  yes: 'Ligue para a central do plano antes de contratar qualquer outro serviço. Eles confirmam o que está coberto.',
  no: 'Sem problema. Montamos o orçamento com você e o preço fica fechado antes de começarmos.',
  unknown: 'Procure uma carteirinha ou boleto nos papéis da pessoa. Se não achar, nossa equipe ajuda a verificar.',
};

export function renderUrgent({ site }) {
  const state = { step: 0, place: null, hasPlan: null };
  const root = h('section', { class: 'container wizard' });

  const steps = [confirmStep, placeStep, planStep, documentsStep, callStep];

  function go(index) {
    state.step = index;
    root.replaceChildren(nav(), steps[index]());
    root.querySelector('h1')?.focus();
  }

  function nav() {
    return h('div', { class: 'wizard__nav' },
      state.step > 0
        ? h('button', { class: 'link-action', type: 'button', onclick: () => go(state.step - 1) }, 'Voltar')
        : h('span', { class: 'small' }, 'Estamos com você'),
      h('span', { class: 'small' }, `Passo ${state.step + 1} de ${steps.length}`),
      state.step < steps.length - 1
        ? h('button', { class: 'link-action', type: 'button', onclick: () => go(steps.length - 1) }, 'Falar com uma pessoa')
        : null);
  }

  function heading(text) {
    return h('h1', { tabindex: '-1' }, text);
  }

  function options(name, choices, selected, onPick) {
    return h('div', { class: 'choices', role: 'radiogroup' }, Object.entries(choices).map(([value, label]) =>
      h('label', { class: 'choice' },
        h('input', { type: 'radio', name, value, checked: selected === value, onchange: () => onPick(value) }),
        h('span', { class: 'choice__box' }, label))));
  }

  function confirmStep() {
    const help = h('div');
    return h('div', { class: 'stack-lg' },
      heading('Um médico já confirmou o falecimento?'),
      options('confirmed', { yes: 'Sim, já foi confirmado', no: 'Ainda não' }, null, (value) => {
        if (value === 'yes') return go(1);
        help.replaceChildren(h('div', { class: 'callout' },
          h('strong', null, 'Ligue 192 agora'),
          h('p', null, 'O SAMU confirma e orienta. Em acidente ou violência, ligue também 190 e não mexa no corpo.'),
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: 'tel:192' }, 'Ligar para o 192'),
            h('button', { class: 'link-action', type: 'button', onclick: () => go(1) }, 'Já foi confirmado, continuar'))));
      }),
      help);
  }

  function placeStep() {
    const help = h('div');
    const show = (value) => help.replaceChildren(h('div', { class: 'callout' }, h('p', null, PLACE_GUIDANCE[value]),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => go(2) }, 'Continuar'))));
    if (state.place) show(state.place);
    return h('div', { class: 'stack-lg' },
      heading('Onde aconteceu?'),
      options('place', { hospital: 'No hospital', home: 'Em casa', other: 'Em outro lugar' }, state.place, (value) => {
        state.place = value;
        show(value);
      }),
      help);
  }

  function planStep() {
    const help = h('div');
    const show = (value) => help.replaceChildren(h('div', { class: 'callout' }, h('p', null, PLAN_GUIDANCE[value]),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => go(3) }, 'Continuar'))));
    if (state.hasPlan) show(state.hasPlan);
    return h('div', { class: 'stack-lg' },
      heading('A pessoa tinha plano funerário?'),
      options('plan', { yes: 'Sim', no: 'Não', unknown: 'Não sei' }, state.hasPlan, (value) => {
        state.hasPlan = value;
        show(value);
      }),
      help);
  }

  function documentsStep() {
    const saved = readChecklist();
    return h('div', { class: 'stack-lg' },
      heading('Separe estes documentos'),
      h('p', { class: 'lead muted' }, 'Não precisa ter tudo agora. A declaração de óbito vem do médico; com ela, o cartório emite a certidão sem custo.'),
      h('ul', { class: 'option-list' }, DOCUMENTS.map((doc, i) => h('li', null,
        h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: saved.includes(i), onchange: (e) => saveChecklist(i, e.target.checked) }),
          h('span', null, doc))))),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => go(4) }, 'Chamar a equipe')));
  }

  function callStep() {
    const name = input({ name: 'name', autocomplete: 'name', required: true, maxlength: 80 });
    const phone = input({ name: 'phone', type: 'tel', autocomplete: 'tel', inputmode: 'tel', required: true, maxlength: 20 });
    const city = input({ name: 'city', autocomplete: 'address-level2', maxlength: 80 });
    const deceasedName = input({ name: 'deceasedName', maxlength: 120 });
    const status = notice();
    const submit = h('button', { class: 'btn btn--block', type: 'submit' }, 'Pedir que a equipe me ligue');

    const form = h('form', { class: 'well stack', novalidate: true, onsubmit: (event) => {
      event.preventDefault();
      busy(submit, async () => {
        try {
          const result = await api('/api/requests', {
            method: 'POST',
            body: {
              type: 'urgent', name: name.value, phone: phone.value, city: city.value, deceasedName: deceasedName.value,
              place: state.place, hasPlan: state.hasPlan,
            },
          });
          form.replaceChildren(
            h('h2', null, 'Chamado recebido'),
            h('p', { class: 'lead' }, result.notice),
            h('p', null, `Protocolo ${result.id.toUpperCase()}.`),
            h('a', { class: 'link-action', href: `/acompanhar?protocolo=${result.id.toUpperCase()}` }, 'Acompanhar as etapas'),
            h('a', { class: 'link-action', href: '/apoio' }, 'O que resolver nas próximas semanas'));
        } catch (err) {
          status.show(err.message, true);
        }
      });
    } },
    field('Seu nome', name),
    field('Telefone com DDD', phone),
    field('Cidade', city),
    field('Nome de quem faleceu (opcional)', deceasedName),
    submit,
    status);

    return h('div', { class: 'stack-lg' },
      heading('Nossa equipe cuida do resto'),
      site.phone
        ? h('div', { class: 'actions' },
          h('a', { class: 'btn', href: telHref(site.phone) }, `Ligar agora: ${site.phone}`),
          site.whatsapp ? h('a', { class: 'link-action', href: whatsappUrl('Preciso de atendimento da funerária.', site.whatsapp) }, 'Chamar no WhatsApp') : null)
        : null,
      form);
  }

  go(0);
  return root;
}

function readChecklist() {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveChecklist(index, checked) {
  const items = new Set(readChecklist());
  if (checked) items.add(index);
  else items.delete(index);
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify([...items]));
  } catch {
    // Private mode: the checklist simply isn't remembered.
  }
}
