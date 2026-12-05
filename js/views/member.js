import { api, busy, field, h, input, notice, IS_DEMO } from '../ui.js';
import { brasiliaDay, formatDate } from '../shared/format.js';
import { whatsappUrl } from '../shared/tribute.js';
import { printTarget } from './planning.js';

// Kinds of partner, not partner names: each funeral home fills in its own.
const BENEFITS = [
  ['Farmácias', 'Desconto em medicamentos de uso contínuo.'],
  ['Consultas e exames', 'Preço reduzido em clínicas e laboratórios da cidade.'],
  ['Dentista', 'Avaliação gratuita e tabela própria para associados.'],
  ['Óticas', 'Desconto em óculos e lentes para toda a família.'],
];

export function renderMember({ site }) {
  const cpf = input({ inputmode: 'numeric', autocomplete: 'off', maxlength: 14, placeholder: '000.000.000-00', required: true });
  const birth = input({ type: 'date', required: true });
  const status = notice();
  const submit = h('button', { class: 'btn btn--block', type: 'submit' }, 'Entrar');
  const result = h('div', { 'aria-live': 'polite' });

  const form = h('form', { class: 'well stack', novalidate: true, onsubmit: (event) => {
    event.preventDefault();
    status.clear();
    busy(submit, async () => {
      try {
        const member = await api('/api/members', { method: 'POST', body: { cpf: cpf.value, birthDate: birth.value } });
        result.replaceChildren(memberArea(member, site));
        form.hidden = true;
        result.querySelector('h2')?.focus();
      } catch (err) {
        status.show(err.message, true);
      }
    });
  } },
  h('h2', null, 'Entrar com os dados do titular'),
  field('CPF do titular', cpf),
  field('Data de nascimento do titular', birth),
  submit,
  status,
  IS_DEMO ? h('p', { class: 'small' }, 'Na demonstração, use o CPF 529.982.247-25 e o nascimento 17/04/1958.') : null);

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'Área do associado'),
          h('p', { class: 'lead muted' }, 'Carteirinha, dependentes, mensalidades e a segunda via, sem precisar ligar.')),
        h('div', { class: 'stack' }, form, result))),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Clube de vantagens'),
          h('p', { class: 'muted' }, 'Quem tem plano mostra a carteirinha e paga menos na cidade. A lista de parceiros e os descontos são combinados pela funerária.')),
        h('ul', { class: 'ruled' }, BENEFITS.map(([title, text]) => h('li', null, h('div', null, h('h3', null, title), h('p', { class: 'small' }, text))))))),
    h('section', { class: 'container section' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Ainda não tem plano?'),
          h('p', { class: 'muted' }, 'Simule a mensalidade pela idade e pelo número de dependentes.')),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '/planos' }, 'Simular um plano')))));
}

function memberArea(member, site) {
  const card = h('div', { class: 'member-card print-target' },
    h('p', { class: 'member-card__brand' }, site.brand),
    h('p', { class: 'member-card__name' }, member.name),
    h('dl', { class: 'member-card__data' },
      h('dt', null, 'Plano'), h('dd', null, member.plan?.name ?? 'Plano'),
      h('dt', null, 'Contrato'), h('dd', null, member.number),
      h('dt', null, 'CPF'), h('dd', null, member.cpf),
      h('dt', null, 'Cobertura'), h('dd', null, coverage(member.coveredFrom))),
    h('p', { class: 'member-card__phone' }, site.phone ? `Atendimento 24 horas: ${site.phone}` : 'Atendimento 24 horas'));

  const askCopy = `Olá, sou ${member.name}, contrato ${member.number}. Preciso da segunda via da mensalidade.`;

  return h('div', { class: 'stack-lg' },
    h('h2', { tabindex: '-1' }, `Olá, ${member.name.split(' ')[0]}`),
    card,
    h('div', { class: 'actions' },
      h('button', { class: 'link-action', type: 'button', onclick: () => printTarget(card) }, 'Imprimir ou salvar a carteirinha')),
    h('div', { class: 'stack' },
      h('h3', null, 'Mensalidades'),
      member.upToDate
        ? h('p', null, `Tudo em dia. Pago até ${formatDate(member.paidUntil)}.`)
        : h('p', null, member.paidUntil ? `Há mensalidade em aberto desde ${formatDate(member.paidUntil)}.` : 'Ainda não há pagamento registrado.'),
      h('a', { class: 'btn', href: whatsappUrl(askCopy, site.whatsapp), target: '_blank', rel: 'noopener' }, 'Pedir a segunda via pelo WhatsApp'),
      h('p', { class: 'small' }, 'O boleto ou o Pix chega no seu WhatsApp. Pague só códigos que vierem do número da funerária.')),
    h('div', { class: 'stack' },
      h('h3', null, 'Quem o plano cobre'),
      h('ul', { class: 'ruled' },
        h('li', null, h('span', null, `${member.name}, titular`), h('span', { class: 'small' }, coverage(member.coveredFrom))),
        member.dependents.map((d) => h('li', null, h('span', null, d.name), h('span', { class: 'small' }, coverage(d.coveredFrom)))))),
    member.plan?.includes ? h('details', null,
      h('summary', { class: 'link-action' }, 'O que o plano inclui'),
      h('ul', { class: 'small' }, member.plan.includes.split('\n').filter(Boolean).map((line) => h('li', null, line)))) : null,
    h('p', { class: 'small' }, 'Para incluir ou tirar um dependente, fale com a funerária pelo WhatsApp.'));
}

function coverage(date) {
  if (!date) return 'Data de entrada a confirmar';
  return date <= brasiliaDay() ? `Coberto desde ${formatDate(date)}` : `Coberto a partir de ${formatDate(date)}`;
}
