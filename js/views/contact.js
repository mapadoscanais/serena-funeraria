import { api, h, input, photo, telHref } from '../ui.js';
import { icon } from '../icons.js';
import { formatDate } from '../shared/format.js';
import { googleMapsUrl } from '../shared/geo.js';
import { CONTACT_SUBJECTS, CIVIL_STATUS, phoneE164 } from '../shared/labels.js';
import { whatsappUrl } from '../shared/tribute.js';
import { requestForm, select } from './request-form.js';

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export function renderContact({ site }) {
  const info = site.info;
  const cemetery = { lat: -22.7279421, lng: -47.6333593 };
  const channels = [
    info.phone ? h('a', { class: 'place-row', href: telHref(info.phone) }, icon('phone', { size: 18 }), h('span', null, h('strong', null, 'Telefone'), h('span', { class: 'small' }, info.phone)), icon('arrow', { size: 18 })) : null,
    info.whatsapp ? h('a', { class: 'place-row', href: whatsappUrl('Olá, vim pelo site.', phoneE164(info.whatsapp) ?? ''), target: '_blank', rel: 'noopener' }, icon('chat', { size: 18 }), h('span', null, h('strong', null, 'WhatsApp'), h('span', { class: 'small' }, info.whatsapp)), icon('arrow', { size: 18 })) : null,
    info.email ? h('a', { class: 'place-row', href: `mailto:${info.email}` }, icon('chat', { size: 18 }), h('span', null, h('strong', null, 'E-mail'), h('span', { class: 'small' }, info.email)), icon('arrow', { size: 18 })) : null,
    h('a', { class: 'place-row', href: googleMapsUrl(cemetery.lat, cemetery.lng, 'driving'), target: '_blank', rel: 'noopener' }, icon('pin', { size: 18 }), h('span', null, h('strong', null, 'Como chegar'), h('span', { class: 'small' }, info.address || 'Abrir no Google Maps')), icon('arrow', { size: 18 })),
    info.instagram ? h('a', { class: 'place-row', href: info.instagram, target: '_blank', rel: 'noopener' }, icon('heart', { size: 18 }), h('span', null, h('strong', null, 'Instagram')), icon('arrow', { size: 18 })) : null,
    info.facebook ? h('a', { class: 'place-row', href: info.facebook, target: '_blank', rel: 'noopener' }, icon('users', { size: 18 }), h('span', null, h('strong', null, 'Facebook')), icon('arrow', { size: 18 })) : null,
  ].filter(Boolean);

  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'section-head' },
        h('h1', null, 'Fale conosco'),
        h('p', null, 'Para uma morte que acabou de acontecer, ligue no atendimento 24 horas. Para o resto, escreva aqui.')),
      h('a', { class: 'btn', href: '/agora' }, icon('phone', { size: 18 }), 'Alguém faleceu agora')),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'split' },
        h('div', { class: 'stack-lg' },
          h('ul', { class: 'place-list' }, channels.map((c) => h('li', null, c))),
          h('dl', { class: 'facts' },
            info.officeHours ? [h('dt', null, 'Administração'), h('dd', null, info.officeHours)] : null,
            info.dutyHours ? [h('dt', null, 'Plantão'), h('dd', null, info.dutyHours)] : null,
            info.visitHours ? [h('dt', null, 'Visitas'), h('dd', null, info.visitHours)] : null)),
        h('div', { class: 'well stack' },
          h('h2', { class: 'h-sm' }, 'Mande uma mensagem'),
          requestForm('contact', [
            ['subject', 'Assunto', select(CONTACT_SUBJECTS, { value: 'general' })],
            ['email', 'Seu e-mail (opcional)', input({ type: 'email', maxlength: 120, autocomplete: 'email' })],
            ['funeralHome', 'Funerária (se for de uma)', input({ maxlength: 120 })],
            ['message', 'Mensagem', input({ rows: 5, maxlength: 1500 })],
          ], 'Enviar mensagem')))));
}

export function renderUpdate() {
  const text = (attrs = {}) => input({ maxlength: 120, ...attrs });
  return h('div', null,
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack' },
          h('h1', null, 'Recadastramento'),
          h('p', { class: 'lead muted' }, 'Quem é titular de um jazigo precisa manter o endereço e o telefone em dia. É por eles que avisamos sobre a manutenção, as taxas e qualquer mudança no contrato.'),
          h('p', { class: 'small' }, 'Leva três minutos. Os dados vão direto para a administração e não aparecem no site.')),
        photo('/img/maos.jpg', 'Mãos segurando uma flor branca'))),
    h('section', { class: 'container section section--rule' },
      h('div', { class: 'well stack form-wide' },
        requestForm('update', [
          ['cpf', 'CPF', text({ inputmode: 'numeric', maxlength: 14, placeholder: '000.000.000-00' })],
          ['rg', 'RG', text({ maxlength: 20 })],
          ['birthDate', 'Data de nascimento', input({ type: 'date' })],
          ['civilStatus', 'Estado civil', select(CIVIL_STATUS, { placeholder: 'Escolha' })],
          ['profession', 'Profissão', text({ maxlength: 80 })],
          ['nationality', 'Nacionalidade', text({ maxlength: 60, value: 'Brasileira' })],
          ['birthplace', 'Naturalidade (cidade onde nasceu)', text({ maxlength: 80 })],
          ['contract', 'Número do contrato ou do jazigo (se souber)', text({ maxlength: 30 })],
          ['cep', 'CEP', text({ inputmode: 'numeric', maxlength: 9, autocomplete: 'postal-code' })],
          ['street', 'Rua', text({ autocomplete: 'address-line1' })],
          ['number', 'Número', text({ maxlength: 10 })],
          ['complement', 'Complemento', text({ maxlength: 60 })],
          ['district', 'Bairro', text({ maxlength: 80 })],
          ['cityName', 'Cidade', text({ maxlength: 80, autocomplete: 'address-level2' })],
          ['uf', 'Estado', select(Object.fromEntries(UFS.map((u) => [u, u])), { placeholder: 'UF', value: 'SP' })],
          ['email', 'E-mail', input({ type: 'email', maxlength: 120, autocomplete: 'email' })],
          ['landline', 'Telefone fixo (opcional)', text({ type: 'tel', maxlength: 20 })],
        ], 'Enviar o recadastramento', { nameLabel: 'Nome completo do titular' }))));
}

export async function renderArticles({ site, query }) {
  const kind = ['article', 'news'].includes(query.get('tipo')) ? query.get('tipo') : '';
  const list = site.articles.filter((a) => !kind || a.kind === kind);
  const tab = (value, label) => h('a', { class: 'chip', href: value ? `/artigos?tipo=${value}` : '/artigos', 'aria-pressed': String(kind === value) }, label);
  return h('section', { class: 'container section stack-lg' },
    h('div', { class: 'section-head' },
      h('h1', null, 'Artigos e notícias'),
      h('p', null, 'Textos sobre luto, fé e os cuidados práticos, e as novidades do cemitério.')),
    h('div', { class: 'period' }, tab('', 'Todos'), tab('article', 'Artigos'), tab('news', 'Notícias')),
    list.length
      ? h('ul', { class: 'articles' }, list.map((a) => h('li', null,
        h('a', { class: 'article-card', href: `/artigos/${a.id}` },
          a.photo ? photo(a.photo, '') : null,
          h('span', { class: 'small' }, `${a.kind === 'news' ? 'Notícia' : 'Artigo'}, ${formatDate(a.date)}`),
          h('h2', { class: 'h-sm' }, a.title),
          a.summary ? h('p', { class: 'small' }, a.summary) : null))))
      : h('p', { class: 'muted' }, 'Nada publicado ainda.'));
}

export async function renderArticle({ params: [id] }) {
  const a = await api(`/api/articles/${id}`);
  document.title = a.title;
  return h('article', { class: 'container section reading' },
    h('p', { class: 'small' }, [a.kind === 'news' ? 'Notícia' : 'Artigo', formatDate(a.date), a.author].filter(Boolean).join(', ')),
    h('h1', null, a.title),
    a.summary ? h('p', { class: 'lead muted' }, a.summary) : null,
    a.photo ? photo(a.photo, '') : null,
    a.body.split(/\n\s*\n/).map((p) => h('p', null, p)),
    h('p', null, h('a', { class: 'link-action', href: '/artigos' }, 'Ver todos os textos')));
}
