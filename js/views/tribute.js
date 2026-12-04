import { api, busy, field, h, input, notice, photo, portrait, IS_DEMO } from '../ui.js';
import { ageAt, formatDate, formatDateTime, formatMoney } from '../shared/format.js';
import { googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { CEREMONY_LABELS, familyNotice, whatsappUrl } from '../shared/tribute.js';
import { PRICE_UNITS } from '../shared/schema.js';
import { leadForm } from './lead-form.js';

export async function renderTribute({ site, params: [id] }) {
  const data = await api(`/api/tributes/${id}`);
  const person = data.deceased;
  document.title = `${person.name} | Homenagem`;

  return h('div', null,
    h('section', { class: 'container' }, header(person)),
    h('section', { class: 'container section' },
      h('div', { class: 'split split--wide' },
        h('div', { class: 'stack-lg' },
          data.ceremonies.length ? ceremonies(data) : null,
          person.bio ? h('div', { class: 'stack' }, h('h2', null, 'História'), person.bio.split(/\n+/).map((p) => h('p', null, p))) : null,
          person.premium && person.gallery?.length ? gallery(person) : null,
          messages(data)),
        h('div', { class: 'stack-lg' },
          data.grave ? restingPlace(data) : null,
          candles(data),
          share(data)))),
    data.offers.length ? offers(data, site.catalogVersion) : null);
}

function header(person) {
  const age = ageAt(person.birthDate, person.deathDate);
  const dates = [formatDate(person.birthDate), formatDate(person.deathDate)].filter(Boolean).join(' a ');
  return h('div', { class: 'tribute-head' },
    portrait(person, true),
    h('div', null,
      h('h1', null, person.name),
      h('p', { class: 'small' }, age == null ? dates : `${dates}, ${age} anos`),
      person.epitaph ? h('p', { class: 'epitaph' }, person.epitaph) : null));
}

function ceremonies(data) {
  const shareText = familyNotice(data.deceased, data.ceremonies, data.url);
  return h('div', { class: 'stack' },
    h('h2', null, 'Despedida'),
    h('ul', { class: 'ruled' }, data.ceremonies.map((c) => h('li', null,
      h('div', { class: 'stack' },
        h('h3', null, CEREMONY_LABELS[c.kind]),
        h('p', null, formatDateTime(c.startsAt)),
        h('p', { class: 'small' }, c.place),
        h('div', { class: 'actions' },
          c.lat != null ? h('a', { class: 'link-action', href: googleMapsUrl(c.lat, c.lng, 'driving'), target: '_blank', rel: 'noopener' }, 'Como chegar') : null,
          h('a', { class: 'link-action', href: `/api/ceremonies/${c.id}.ics`, onclick: IS_DEMO ? (e) => saveIcs(e, c.id) : null }, 'Salvar na agenda')),
        c.streamUrl ? stream(c.streamUrl) : null)))),
    h('a', { class: 'btn', href: whatsappUrl(shareText), target: '_blank', rel: 'noopener' }, 'Avisar a família pelo WhatsApp'));
}

async function saveIcs(event, ceremonyId) {
  event.preventDefault();
  const { demoIcs } = await import('../demo/api.js');
  const url = URL.createObjectURL(new Blob([demoIcs(ceremonyId)], { type: 'text/calendar' }));
  h('a', { href: url, download: 'cerimonia.ics' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function stream(url) {
  const youtube = /(?:youtube\.com\/(?:watch\?v=|live\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return youtube
    ? h('iframe', { class: 'stream', src: `https://www.youtube-nocookie.com/embed/${youtube[1]}`, title: 'Transmissão ao vivo', allow: 'encrypted-media', allowfullscreen: true })
    : h('a', { class: 'link-action', href: url, target: '_blank', rel: 'noopener' }, 'Assistir à transmissão');
}

function restingPlace({ grave, section, cemetery }) {
  return h('div', { class: 'well stack' },
    h('h2', null, 'Onde descansa'),
    h('p', { class: 'address' },
      cemetery?.name,
      h('strong', null, [section?.name, grave.street, `número ${grave.number}`].filter(Boolean).join(', '))),
    h('div', { class: 'actions' },
      h('a', { class: 'btn', href: googleMapsUrl(grave.lat, grave.lng), target: '_blank', rel: 'noopener' }, 'Ir com Google Maps'),
      h('a', { class: 'link-action', href: wazeUrl(grave.lat, grave.lng), target: '_blank', rel: 'noopener' }, 'Ir com Waze')),
    h('a', { class: 'link-action', href: `/jazigo/${grave.id}` }, 'Ver no mapa do cemitério'));
}

function candles(data) {
  const count = h('strong', null, String(data.candles));
  const name = input({ maxlength: 60, autocomplete: 'name' });
  const status = notice();
  const button = h('button', { class: 'link-action', type: 'submit' }, 'Acender uma vela');
  return h('form', { class: 'stack', onsubmit: (event) => {
    event.preventDefault();
    busy(button, async () => {
      try {
        const result = await api('/api/messages', { method: 'POST', body: { deceasedId: data.deceased.id, kind: 'candle', author: name.value } });
        count.textContent = String(Number(count.textContent) + 1);
        status.show(result.notice);
      } catch (err) {
        status.show(err.message, true);
      }
    });
  } },
  h('div', { class: 'candles' }, count, h('span', null, Number(data.candles) === 1 ? 'vela acesa' : 'velas acesas')),
  field('Seu nome', name),
  button,
  status);
}

function messages(data) {
  const author = input({ maxlength: 60, autocomplete: 'name' });
  const text = input({ rows: 4, maxlength: 1000 });
  const status = notice();
  const button = h('button', { class: 'btn', type: 'submit' }, 'Enviar mensagem');
  return h('div', { class: 'stack' },
    h('h2', null, 'Mensagens'),
    data.messages.length
      ? h('ul', { class: 'message-list' }, data.messages.map((m) => h('li', null, h('p', null, m.text), h('p', { class: 'small' }, m.author))))
      : h('p', { class: 'muted' }, 'Ainda não há mensagens. Deixe a primeira.'),
    h('form', { class: 'stack', onsubmit: (event) => {
      event.preventDefault();
      busy(button, async () => {
        try {
          const result = await api('/api/messages', { method: 'POST', body: { deceasedId: data.deceased.id, kind: 'message', author: author.value, text: text.value } });
          text.value = '';
          status.show(result.notice);
        } catch (err) {
          status.show(err.message, true);
        }
      });
    } }, field('Seu nome', author), field('Sua mensagem', text), h('div', null, button), status));
}

function share(data) {
  const qr = h('div', { class: 'qr', role: 'img', 'aria-label': 'QR code da homenagem' });
  if (window.qrcode) {
    const code = window.qrcode(0, 'M');
    code.addData(data.url);
    code.make();
    qr.innerHTML = code.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }
  const status = notice();
  return h('div', { class: 'stack' },
    h('h2', null, 'Compartilhar'),
    qr,
    h('p', { class: 'small' }, 'O mesmo QR pode ser gravado numa placa na lápide.'),
    h('div', { class: 'actions' },
      h('button', { class: 'link-action', type: 'button', onclick: async () => {
        if (navigator.share) return navigator.share({ title: data.deceased.name, url: data.url }).catch(() => {});
        await navigator.clipboard.writeText(data.url);
        status.show('Link copiado.');
      } }, 'Compartilhar o link'),
      h('button', { class: 'link-action', type: 'button', onclick: () => downloadSvg(qr, `homenagem-${data.deceased.id}.svg`) }, 'Baixar o QR')),
    status);
}

function downloadSvg(container, filename) {
  const svg = container.querySelector('svg');
  if (!svg) return;
  const url = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' }));
  h('a', { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function gallery(person) {
  return h('div', { class: 'stack' },
    h('h2', null, 'Fotos'),
    h('div', { class: 'gallery' }, person.gallery.map((src, i) => photo(src, `Foto ${i + 1} de ${person.name}`))));
}

function offerPrice(offer) {
  const unit = offer.unit === 'once' ? '' : ` ${PRICE_UNITS[offer.unit]}`;
  return `${formatMoney(offer.priceCents)}${unit}`;
}

function offerAction(offer, deceasedId, catalogVersion) {
  return h('details', null,
    h('summary', { class: 'link-action' }, 'Tenho interesse'),
    leadForm(() => ({ type: 'order', catalogVersion, itemId: offer.id, qty: 1, deceasedId }), 'Enviar'));
}

function offerRow(offer, deceasedId, catalogVersion) {
  return h('li', null, h('div', { class: 'stack' },
    h('h3', null, offer.name),
    h('p', { class: 'small' }, `${offer.summary} ${offerPrice(offer)}`),
    offerAction(offer, deceasedId, catalogVersion)));
}

function offers(data, catalogVersion) {
  return h('section', { class: 'band section' },
    h('div', { class: 'container stack' },
      h('h2', null, 'Homenagear e cuidar'),
      h('ul', { class: 'ruled' },
        flowersRow(data.offers.filter((o) => o.kind === 'flowers'), data.deceased.id),
        data.offers.filter((o) => o.kind !== 'flowers').map((offer) => offerRow(offer, data.deceased.id, catalogVersion)))));
}

function flowersRow(flowers, deceasedId) {
  if (!flowers.length) return null;
  const cheapest = Math.min(...flowers.map((f) => f.priceCents));
  return h('li', null, h('div', { class: 'stack' },
    h('h3', null, 'Coroas e flores'),
    h('p', { class: 'small' }, `Entregues no velório, com faixa. A partir de ${formatMoney(cheapest)}`),
    h('a', { class: 'link-action', href: `/flores?para=${deceasedId}` }, 'Escolher a coroa')));
}
