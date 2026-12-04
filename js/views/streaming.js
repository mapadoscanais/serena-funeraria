import { h, photo } from '../ui.js';
import { formatMoney } from '../shared/format.js';
import { STREAM_ACCESS, REPLAY_DAYS } from '../shared/stream.js';

const MOMENTS = [
  ['Antes', [
    'A família recebe o link pronto para mandar no WhatsApp, junto com o aviso do velório.',
    'Na página aparece a contagem até o início e o botão para salvar na agenda.',
    'Abrimos o vídeo 15 minutos antes para quem quiser testar o celular ou a TV.',
  ]],
  ['Durante', [
    'O vídeo abre direto na página da homenagem, sem baixar aplicativo e sem cadastro.',
    'Quem assiste pode deixar uma mensagem; a família lê no mural antes de ela aparecer.',
    'Na transmissão profissional, o operador pausa a câmera nos momentos que a família pedir.',
  ]],
  ['Depois', [
    'A gravação fica na mesma página pelo prazo escolhido e depois sai do ar sozinha.',
    'Dá para pedir o vídeo editado, com link para baixar e cópia num pendrive.',
    'A família pode tirar a gravação do ar antes do prazo com uma mensagem para a equipe.',
  ]],
];

const QUESTIONS = [
  ['Precisa baixar algum aplicativo?', 'Não. Funciona no navegador do celular, do computador e da TV com internet.'],
  ['E se a internet do velório cair?', 'A transmissão profissional usa um chip 4G de reserva. Na opção pelo celular, a equipe usa a rede do local e avisa se cair.'],
  ['Desconhecidos podem assistir?', 'Só se a família escolher a opção aberta. Com senha, quem não tem a senha não vê o vídeo, nem o link.'],
  ['Dá para transmitir também o sepultamento ou a missa?', 'Sim. Cada cerimônia tem a própria transmissão, com o mesmo link da homenagem.'],
  ['A família vê quem assistiu?', 'A família recebe as mensagens deixadas na página. Por respeito à privacidade, não mostramos uma lista de quem assistiu.'],
];

export function renderStreaming({ site }) {
  const options = site.catalog.filter((i) => i.group === 'stream' || i.id === 'ad8');

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'Transmissão ao vivo do velório'),
          h('p', { class: 'lead muted' }, 'Para quem mora longe, está doente ou não conseguiu chegar a tempo. Com link privado ou senha, e a gravação guardada pelo tempo que a família quiser.'),
          h('div', { class: 'actions' },
            h('a', { class: 'btn', href: '/funeral' }, 'Incluir no orçamento'),
            h('a', { class: 'link-action', href: '/homenagem/mariaap' }, 'Ver uma gravação de exemplo'))),
        photo('/img/capela.jpg', 'Capela de despedida com bancos de madeira e flores brancas'))),
    options.length ? h('section', { class: 'container section section--rule' },
      h('div', { class: 'section-head' }, h('h2', null, 'Escolha a transmissão'), h('p', null, 'Preço fechado, cobrado junto com o funeral. O funeral Superior já inclui a profissional.')),
      h('div', { class: 'packages' }, options.map((o) => h('article', { class: `package${o.featured ? ' package--featured' : ''}` },
        o.featured ? h('span', { class: 'tag' }, 'A mais pedida') : null,
        h('h3', null, o.name),
        h('p', { class: 'package__price' }, formatMoney(o.priceCents)),
        h('p', { class: 'small' }, o.summary),
        h('ul', null, (o.includes || '').split('\n').filter(Boolean).map((line) => h('li', null, line))))))) : null,
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Quem pode assistir'),
          h('p', { class: 'muted' }, 'A família escolhe e pode mudar até o começo da cerimônia.')),
        h('ul', { class: 'ruled' }, Object.entries(STREAM_ACCESS).map(([key, label]) => h('li', null,
          h('div', null, h('h3', null, label), h('p', { class: 'small' }, ACCESS_DETAIL[key]))))))),
    h('section', { class: 'container section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Antes, durante e depois')),
      h('div', { class: 'packages' }, MOMENTS.map(([title, items]) => h('article', { class: 'package' },
        h('h3', null, title),
        h('ul', null, items.map((text) => h('li', null, text))))))),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Por quanto tempo a gravação fica'),
          h('ul', { class: 'ruled' }, Object.values(REPLAY_DAYS).map((label) => h('li', null, h('span', null, label))))),
        h('div', { class: 'stack' },
          h('h2', null, 'Perguntas comuns'),
          h('dl', { class: 'faq' }, QUESTIONS.flatMap(([q, a]) => [h('dt', null, q), h('dd', null, a)]))))),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Veja como fica'),
          h('p', { class: 'muted' }, 'Duas homenagens de exemplo: uma com a gravação no ar e outra com transmissão marcada e senha.')),
        h('div', { class: 'actions' },
          h('a', { class: 'btn', href: '/homenagem/mariaap' }, 'Gravação de exemplo'),
          h('a', { class: 'link-action', href: '/homenagem/josecar' }, 'Transmissão marcada, com senha')))));
}

const ACCESS_DETAIL = {
  public: 'Qualquer pessoa assiste, e o velório aparece como ao vivo na página inicial da funerária.',
  link: 'Não aparece em listas. Assiste quem recebeu o link da homenagem pela família.',
  password: 'Mesmo com o link, o vídeo só abre com a senha. A senha nunca aparece na página.',
};
