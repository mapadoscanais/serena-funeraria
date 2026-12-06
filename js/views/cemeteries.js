import { h, withBase } from '../ui.js';
import { icon } from '../icons.js';
import { googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { satelliteMap, mapShell, cssColor } from '../maps.js';

const STATES = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo',
  GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba',
  PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
const IN_STATE = { AC: 'do', AL: 'de', AP: 'do', AM: 'do', BA: 'da', CE: 'do', DF: 'do', ES: 'do', GO: 'de', MA: 'do', MT: 'de', MS: 'de', MG: 'de', PA: 'do', PB: 'da', PR: 'do', PE: 'de', PI: 'do', RJ: 'do', RN: 'do', RS: 'do', RO: 'de', RR: 'de', SC: 'de', SP: 'de', SE: 'de', TO: 'do' };
const DEFAULT = { uf: 'SP', city: 'Piracicaba' };
// OpenStreetMap ids of cemeteries this site already maps grave by grave.
const FULL_MAPS = { w39653534: '/cemiterio/cem1' };
const cache = new Map();
const normalize = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
const label = (c) => c.name || 'Cemitério sem nome no mapa';

function loadState(uf) {
  if (!cache.has(uf)) {
    cache.set(uf, fetch(withBase(`/data/cemiterios/${uf}.json`)).then((r) => {
      if (!r.ok) throw new Error('Não deu para carregar este estado agora. Tente de novo.');
      return r.json();
    }).catch((err) => { cache.delete(uf); throw err; }));
  }
  return cache.get(uf);
}

const plural = (n, one, many) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;
function sizeLabel(m2) {
  if (m2 < 10000) return `${(Math.round(m2 / 100) * 100).toLocaleString('pt-BR')} m²`;
  const ha = Math.round(m2 / 1000) / 10;
  return `${ha.toLocaleString('pt-BR')} ${ha === 1 ? 'hectare' : 'hectares'}`;
}

export function renderCemeteries({ query }) {
  const state = { uf: STATES[query.get('uf')] ? query.get('uf') : DEFAULT.uf, city: query.get('cidade') ?? (query.get('uf') ? '' : DEFAULT.city), id: query.get('c') };
  let data = null;
  let map;
  let shapes = [];
  const frame = mapShell({ onRecenter: () => fitCity(), centerLabel: 'Ver a cidade inteira' });

  const ufSelect = h('select', { class: 'input', 'aria-label': 'Estado', onchange: () => { state.uf = ufSelect.value; state.city = ''; state.id = null; loadUf(); } },
    Object.entries(STATES).map(([uf, name]) => h('option', { value: uf, selected: uf === state.uf }, name)));
  const cityList = h('datalist', { id: 'cidades' });
  const cityInput = h('input', { class: 'input', list: 'cidades', placeholder: 'Digite a cidade', autocomplete: 'off', 'aria-label': 'Cidade', value: state.city,
    onchange: () => pickCity(cityInput.value), oninput: () => {
      const exact = data?.cities.find((c) => normalize(c.name) === normalize(cityInput.value));
      if (exact) pickCity(exact.name);
    } });
  const summary = h('p', { class: 'small', 'aria-live': 'polite' });
  const list = h('ul', { class: 'place-list cem-list' });

  function syncUrl() {
    const params = new URLSearchParams({ uf: state.uf, ...(state.city ? { cidade: state.city } : {}), ...(state.id ? { c: state.id } : {}) });
    history.replaceState(null, '', `${location.pathname}?${params}`);
  }

  let loading = 0;
  async function loadUf() {
    const ticket = ++loading;
    summary.textContent = 'Carregando os cemitérios do estado…';
    list.replaceChildren();
    let loaded;
    try {
      loaded = await loadState(state.uf);
    } catch (err) {
      if (ticket === loading) summary.textContent = err.message;
      return;
    }
    // A slower answer for a state the person already left, or a page they left, is dropped.
    if (ticket !== loading || !page.isConnected) return;
    data = loaded;
    cityList.replaceChildren(...data.cities.map((c) => h('option', { value: c.name })));
    const total = data.cities.reduce((s, c) => s + c.cemeteries.length, 0);
    summary.textContent = `${plural(total, 'cemitério', 'cemitérios')} em ${plural(data.cities.length, 'cidade', 'cidades')} ${IN_STATE[state.uf]} ${STATES[state.uf]}.`;
    const wanted = data.cities.find((c) => normalize(c.name) === normalize(state.city)) ?? data.cities.slice().sort((a, b) => b.cemeteries.length - a.cemeteries.length)[0];
    pickCity(wanted?.name ?? '', state.id);
  }

  function pickCity(name, id = null) {
    const city = data?.cities.find((c) => normalize(c.name) === normalize(name));
    if (!city) return;
    state.city = city.name;
    cityInput.value = city.name;
    list.replaceChildren(...city.cemeteries.map((c) => h('li', null,
      h('button', { type: 'button', class: 'place-row', 'data-id': c.id, onclick: () => select(c, true) },
        icon('map', { size: 18 }),
        h('span', null, h('strong', null, label(c)), h('span', { class: 'small' }, sizeLabel(c.areaM2))),
        icon('arrow', { size: 18 })))));
    drawCity(city);
    // Opening on a real outline sells the idea faster than a whole city seen from above.
    select(city.cemeteries.find((c) => c.id === id) ?? city.cemeteries[0], false, true);
  }

  function drawCity(city) {
    if (!map) return;
    shapes.forEach((s) => { s.layer.remove(); s.dot.remove(); });
    shapes = city.cemeteries.map((c) => ({
      c,
      layer: L.polygon(c.outline, { color: cssColor('--color-gold'), weight: 2, fillColor: cssColor('--color-gold'), fillOpacity: 0.12 })
        .bindTooltip(h('span', null, label(c)), { sticky: true })
        .on('click', () => select(c, false))
        .addTo(map),
      // A dot keeps small cemeteries visible when the whole city is on screen.
      dot: L.circleMarker([c.lat, c.lng], { radius: 6, color: cssColor('--color-paper'), weight: 2, fillColor: cssColor('--color-accent'), fillOpacity: 1 })
        .bindTooltip(h('span', null, label(c)))
        .on('click', () => select(c, false))
        .addTo(map),
    }));
  }

  function fitCity() {
    if (!map || !shapes.length) return;
    map.fitBounds(L.latLngBounds(shapes.flatMap((s) => s.c.outline)), { padding: [24, 24], maxZoom: 17 });
  }

  function select(c, scroll, quiet = false) {
    state.id = c.id;
    syncUrl();
    for (const s of shapes) s.layer.setStyle(s.c.id === c.id ? { color: cssColor('--color-accent'), weight: 3, fillOpacity: 0.22 } : { color: cssColor('--color-gold'), weight: 2, fillOpacity: 0.12 });
    list.querySelectorAll('.place-row').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === c.id)));
    map?.flyToBounds(L.latLngBounds(c.outline), { paddingBottomRight: [0, 200], padding: [24, 24], maxZoom: 19, duration: 0.7 });
    frame[quiet ? 'peek' : 'show'](
      h('p', { class: 'map-card__eyebrow' }, `Cemitério em ${state.city}`),
      h('h3', { class: 'map-card__title' }, label(c)),
      h('p', { class: 'small' }, [c.address, sizeLabel(c.areaM2), c.hours ? `Horário: ${c.hours}` : null].filter(Boolean).join('. ')),
      h('div', { class: 'map-card__actions' },
        h('a', { class: 'btn', href: googleMapsUrl(c.lat, c.lng, 'driving'), target: '_blank', rel: 'noopener' }, icon('car', { size: 18 }), 'Como chegar'),
        h('a', { class: 'chip', href: wazeUrl(c.lat, c.lng), target: '_blank', rel: 'noopener' }, 'Waze'),
        c.phone ? h('a', { class: 'chip', href: `tel:${c.phone.replace(/[^\d+]/g, '')}` }, 'Ligar') : null,
        FULL_MAPS[c.id] ? h('a', { class: 'chip', href: FULL_MAPS[c.id] }, 'Quadras e túmulos') : null));
    if (scroll) frame.shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const page = h('div', { class: 'cemetery' },
    h('section', { class: 'container page-head' },
      h('h1', null, 'Cemitérios do Brasil'),
      h('p', { class: 'muted' }, 'Escolha o estado e a cidade. O mapa mostra cada cemitério de verdade, com o caminho até o portão.')),
    h('section', { class: 'container' },
      h('div', { class: 'cem-pick' },
        h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Estado'), ufSelect),
        h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Cidade'), cityInput, cityList)),
      summary,
      h('div', { class: 'cem-explorer' },
        h('div', { class: 'cem-explorer__list' }, list),
        frame.shell)),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Do contorno ao túmulo'),
          h('p', null, 'Aqui você vê o contorno real de cada cemitério. Quando a administração entra no sistema, cadastra quadras, túmulos e serviços, e a família ganha a busca pelo nome e o caminho a pé até o túmulo.')),
        h('div', { class: 'actions' },
          h('a', { class: 'btn', href: '/cemiterio/cem1' }, 'Ver um cemitério completo')))),
    h('section', { class: 'container section--foot' },
      h('p', { class: 'small muted' }, 'Contornos do OpenStreetMap (© colaboradores do OpenStreetMap, licença ODbL) e divisas dos municípios do IBGE. Cemitérios ainda não desenhados no mapa aberto não aparecem.')));

  requestAnimationFrame(() => {
    map = satelliteMap(frame.el, [-15.8, -47.9], 5, { lockScroll: true });
    frame.attach(map);
    loadUf();
  });

  return page;
}
