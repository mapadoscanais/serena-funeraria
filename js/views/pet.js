import { h, photo } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { whatsappUrl } from '../shared/tribute.js';
import { quoteBuilder } from './funeral.js';
import { leadForm } from './lead-form.js';

const AT_HOME = [
  'Respire. Não precisa resolver nada nos próximos minutos.',
  'Deite o pet de lado, sobre uma toalha ou manta, num lugar fresco da casa.',
  'Se puder, feche os olhinhos e ajeite as patas junto ao corpo.',
  'Chame a gente a qualquer hora. Buscamos em casa ou na clínica.',
];

const TRACKING = [
  ['Busca', 'A plaqueta de metal com um número só dele vai junto desde a casa ou a clínica.'],
  ['Cremação', 'Na individual, ele fica sozinho no forno. A plaqueta entra e sai com as cinzas.'],
  ['Cinzas prontas', 'Você recebe uma foto da urna com a plaqueta e o certificado.'],
  ['Entrega', 'Retire na funerária ou receba em casa.'],
];

const QUESTIONS = [
  ['Qual a diferença entre individual e coletiva?', 'Na individual, o pet é cremado sozinho e as cinzas voltam para você. Na coletiva, ele é cremado junto com outros animais e as cinzas não voltam.'],
  ['Como sei que as cinzas são mesmo dele?', 'A plaqueta numerada acompanha o pet do começo ao fim, você recebe foto de cada etapa e pode acompanhar a cremação, presencialmente ou por vídeo.'],
  ['A clínica pode chamar vocês?', 'Pode. Buscamos na clínica e a família escolhe tudo depois, com calma, pelo telefone ou aqui.'],
  ['E animais grandes, como cavalos?', 'Atendemos sob consulta. Fale com a equipe pelo WhatsApp.'],
];

export function renderPet({ site, query }) {
  const builder = quoteBuilder(site, query.get('opcao'), { pet: true });
  const plan = site.catalog.find((i) => i.kind === 'petplan');
  const call = whatsappUrl('Olá, meu pet faleceu e preciso de ajuda.', site.whatsapp);

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'A despedida do seu pet'),
          h('p', { class: 'lead muted' }, 'Busca em casa ou na clínica, cremação individual com as cinzas de volta e lembranças para guardar.'),
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: call, target: '_blank', rel: 'noopener' }, 'Meu pet faleceu agora'),
            h('a', { class: 'link-action', href: '#orcamento' }, 'Ver os preços'))),
        photo('/img/pet.jpg', 'Coleira de couro e pequena urna de madeira sobre uma manta, perto da janela'))),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Se ele faleceu em casa'),
          h('p', { class: 'muted' }, 'Atendemos 24 horas, inclusive à noite e nos feriados.')),
        h('ol', { class: 'steps' }, AT_HOME.map((text) => h('li', null, h('p', null, text)))))),
    builder ? h('section', { class: 'container section stack-lg', id: 'orcamento' },
      h('div', { class: 'section-head' },
        h('h2', null, 'Escolha a cremação e veja o preço'),
        h('p', null, 'O preço depende do peso. Valor fechado, aprovado por você antes.')),
      builder.choices) : null,
    builder ? h('section', { class: 'container section section--rule' }, builder.builder) : null,
    h('section', { class: 'band section' },
      h('div', { class: 'container stack-lg' },
        h('div', { class: 'section-head' }, h('h2', null, 'Você acompanha cada etapa')),
        h('ol', { class: 'steps steps--row' }, TRACKING.map(([title, text]) => h('li', null,
          h('div', { class: 'stack' }, h('h3', null, title), h('p', null, text))))),
        h('a', { class: 'chip', href: '/acompanhar' }, 'Acompanhar pelo protocolo'))),
    plan ? h('section', { class: 'container section' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, plan.name),
          h('p', { class: 'big-figure' }, formatMoney(plan.priceCents)),
          h('p', { class: 'small' }, `por mês. ${plan.summary}`),
          h('ul', { class: 'ruled' }, plan.includes.split('\n').filter(Boolean).map((line) => h('li', null, h('span', null, line))))),
        h('div', { class: 'well stack' },
          h('h3', null, 'Quero o Plano Pet'),
          leadForm(() => ({ type: 'order', catalogVersion: site.catalogVersion, itemId: plan.id, qty: 1 }), 'Pedir contato')))) : null,
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Perguntas comuns'),
          h('dl', { class: 'faq' }, QUESTIONS.flatMap(([q, a]) => [h('dt', null, q), h('dd', null, a)]))),
        h('div', { class: 'stack' },
          h('h2', null, 'O luto por um pet é luto'),
          h('p', { class: 'muted' }, 'Quem perde um companheiro de anos sente falta de verdade. O grupo de apoio ao luto da funerária também acolhe tutores.'),
          h('a', { class: 'link-action', href: '/apoio' }, 'Conhecer o grupo de apoio')))));
}
