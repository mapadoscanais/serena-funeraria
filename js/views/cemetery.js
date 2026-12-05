import { api, h } from '../ui.js';
import { icon } from '../icons.js';
import { googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { formatMoney } from '../shared/format.js';
import { whatsappUrl } from '../shared/tribute.js';
import { POI_KINDS } from '../shared/schema.js';
import { satelliteMap, drawSections, drawOverlay, drawOutline, drawPaths, drawPois, graveIcon, declutter, mapShell, POI_GLYPH } from '../maps.js';

const yearOf = (date) => (date ? date.slice(0, 4) : '');
const years = (p) => [yearOf(p.birthDate), yearOf(p.deathDate)].filter(Boolean).join(' – ');
const normalize = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');

export async function renderCemetery({ site, params: [id] }) {
  const { cemetery, sections, buried, forSale = [] } = await api(`/api/cemeteries/${id}`);
  document.title = cemetery.name;
  const pois = cemetery.pois ?? [];
  const gates = pois.filter((p) => p.kind === 'gate');
  const layers = { sections: [], pois: [], graves: [], sale: [] };
  let map;
  let fitAll = () => {};
  const frame = mapShell({ onRecenter: () => { frame.hide(); fitAll(); } });

  const graveCard = (p) => frame.show(
    h('p', { class: 'map-card__eyebrow' }, 'Túmulo'),
    h('h3', { class: 'map-card__title' }, p.name),
    h('p', { class: 'small' }, [years(p), p.place].filter(Boolean).join(' · ')),
    h('div', { class: 'map-card__actions' },
      h('a', { class: 'btn', href: `/jazigo/${p.graveId}` }, icon('walk', { size: 18 }), 'Ver o caminho'),
      h('a', { class: 'chip', href: `/homenagem/${p.id}` }, 'Homenagem')));

  const saleCard = (g) => frame.show(
    h('p', { class: 'map-card__eyebrow' }, 'Jazigo à venda'),
    h('h3', { class: 'map-card__title' }, formatMoney(g.priceCents)),
    h('p', { class: 'small' }, `${g.place}. Jazigo livre, com escritura em nome da família.`),
    h('div', { class: 'map-card__actions' },
      h('a', { class: 'btn', href: whatsappUrl(`Olá, tenho interesse no jazigo à venda: ${cemetery.name}, ${g.place}.`, site.whatsapp), target: '_blank', rel: 'noopener' }, 'Tenho interesse')));

  const poiCard = (p) => frame.show(
    h('p', { class: 'map-card__eyebrow' }, POI_KINDS[p.kind] ?? 'Local'),
    h('h3', { class: 'map-card__title' }, p.name),
    h('div', { class: 'map-card__actions' },
      h('a', { class: 'btn', href: googleMapsUrl(p.lat, p.lng, p.kind === 'gate' || p.kind === 'parking' ? 'driving' : 'walking'), target: '_blank', rel: 'noopener' }, icon('route', { size: 18 }), 'Abrir no Google Maps')));

  const sectionCard = (s) => {
    const here = buried.filter((p) => p.place.startsWith(`${s.name},`) || p.place === s.name);
    frame.show(
      h('p', { class: 'map-card__eyebrow' }, 'Quadra'),
      h('h3', { class: 'map-card__title' }, s.name),
      here.length
        ? h('ul', { class: 'map-card__list' }, here.slice(0, 6).map((p) => h('li', null,
          h('button', { type: 'button', class: 'map-card__row', onclick: () => focusGrave(p) }, h('strong', null, p.name), h('span', { class: 'small' }, p.place.replace(`${s.name}, `, ''))))))
        : h('p', { class: 'small' }, 'Nenhuma homenagem publicada nesta quadra.'));
  };

  // Keeps the point above the info card that opens at the bottom of the map.
  const flyAbove = (p, zoom) => map?.flyToBounds(L.latLng(p.lat, p.lng).toBounds(zoom >= 20 ? 30 : 80), { paddingBottomRight: [0, 220], maxZoom: zoom, duration: 0.8 });

  function focusGrave(p) {
    flyAbove(p, 20);
    graveCard(p);
    frame.shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function focusPoi(p) {
    flyAbove(p, 19);
    poiCard(p);
    frame.shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const results = h('ul', { class: 'finder__results', 'aria-live': 'polite' });
  const search = h('input', { class: 'search__input', type: 'search', placeholder: 'Nome de quem você procura', 'aria-label': 'Procurar um túmulo pelo nome', enterkeyhint: 'search', autocomplete: 'off' });
  const showResults = () => {
    const q = normalize(search.value.trim());
    const found = q ? buried.filter((p) => normalize(p.name).includes(q)).slice(0, 8) : [];
    results.hidden = !q;
    results.replaceChildren(...(found.length
      ? found.map((p) => h('li', null, h('button', { type: 'button', class: 'finder__row', onclick: () => { search.value = p.name; focusGrave(p); results.hidden = true; } },
        h('span', { class: 'finder__pin' }, icon('pin', { size: 18 })),
        h('span', null, h('strong', null, p.name), h('span', { class: 'small' }, [years(p), p.place].filter(Boolean).join(' · '))))))
      : [h('li', { class: 'finder__empty' }, 'Ninguém com esse nome aqui. Confira a grafia ou ligue para a administração.')]));
  };
  search.addEventListener('input', showResults);
  results.hidden = true;

  const toggle = (label, key) => h('button', { class: 'chip', type: 'button', 'aria-pressed': 'true', onclick: (event) => {
    const on = event.currentTarget.getAttribute('aria-pressed') !== 'true';
    event.currentTarget.setAttribute('aria-pressed', String(on));
    for (const layer of layers[key]) on ? layer.addTo(map) : layer.remove();
    declutterRun?.();
  } }, label);
  let declutterRun;

  const page = h('div', { class: 'cemetery' },
    h('section', { class: 'container page-head' },
      h('p', { class: 'eyebrow' }, 'Mapa do cemitério'),
      h('h1', null, cemetery.name),
      h('p', { class: 'muted' }, [cemetery.address, cemetery.hours].filter(Boolean).join(' · ')),
      gates[0] ? h('div', { class: 'page-head__actions' },
        h('a', { class: 'btn', href: googleMapsUrl(gates[0].lat, gates[0].lng, 'driving'), target: '_blank', rel: 'noopener' }, icon('car', { size: 18 }), 'Como chegar'),
        h('a', { class: 'chip', href: wazeUrl(gates[0].lat, gates[0].lng), target: '_blank', rel: 'noopener' }, 'Abrir no Waze')) : null),
    h('section', { class: 'container' },
      h('div', { class: 'finder' },
        h('label', { class: 'search finder__box' }, icon('search', { size: 20 }), search),
        results),
      frame.shell,
      h('div', { class: 'map-legend' },
        h('div', { class: 'map-legend__group', role: 'group', 'aria-label': 'Mostrar no mapa' },
          toggle('Quadras', 'sections'), toggle('Serviços', 'pois'), toggle('Túmulos', 'graves'), forSale.length ? toggle('À venda', 'sale') : null),
        h('ul', { class: 'map-legend__keys' },
          h('li', null, h('span', { class: 'map-chip map-chip--static' }, '1'), 'Número da quadra'),
          h('li', null, h('span', { class: 'pin pin--static' }), 'Túmulo'),
          forSale.length ? h('li', null, h('span', { class: 'pin pin--sale pin--static' }), 'Jazigo à venda') : null,
          Object.entries(POI_KINDS).filter(([kind]) => pois.some((p) => p.kind === kind)).map(([kind, label]) => h('li', null,
            h('span', { class: `poi poi--${kind} poi--static` }, POI_GLYPH[kind]), label))))),
    h('section', { class: 'section' },
      h('div', { class: 'container cemetery__info' },
        pois.length ? h('div', { class: 'stack' },
          h('h2', { class: 'h-sm' }, 'Dentro do cemitério'),
          h('ul', { class: 'place-list' }, pois.map((p) => h('li', null,
            h('button', { type: 'button', class: 'place-row', onclick: () => focusPoi(p) },
              h('span', { class: `poi poi--${p.kind} poi--static` }, POI_GLYPH[p.kind] ?? '•'),
              h('span', null, p.name),
              icon('arrow', { size: 18 })))))) : null,
        cemetery.rules ? h('div', { class: 'stack' },
          h('h2', { class: 'h-sm' }, 'Antes de ir'),
          h('ul', { class: 'checks' }, cemetery.rules.split('\n').filter(Boolean).map((r) => h('li', null, icon('check', { size: 18 }), h('span', null, r))))) : null)),
    h('section', { class: 'container section--foot' },
      h('p', { class: 'small muted' }, 'Contorno e ruas internas do OpenStreetMap (© colaboradores do OpenStreetMap). Neste exemplo, quadras, túmulos e pontos de serviço são ilustrativos.')));

  requestAnimationFrame(() => {
    map = satelliteMap(frame.el, [cemetery.lat, cemetery.lng], 18, { lockScroll: true });
    frame.attach(map);
    drawOverlay(map, cemetery.overlay);
    drawOutline(map, cemetery.outline);
    drawPaths(map, cemetery.paths);
    const drawn = drawSections(map, sections, { onSelect: sectionCard });
    layers.sections = drawn.flatMap((d) => [d.polygon, d.chip]);
    layers.pois = drawPois(map, pois, { onSelect: poiCard });
    layers.graves = buried.map((p) => L.marker([p.lat, p.lng], { icon: graveIcon(), title: p.name, priority: 5 }).on('click', () => graveCard(p)).addTo(map));
    layers.sale = forSale.map((g) => L.marker([g.lat, g.lng], { icon: graveIcon('', 'sale'), title: `Jazigo à venda, ${formatMoney(g.priceCents)}`, priority: 4 }).on('click', () => saleCard(g)).addTo(map));
    declutterRun = declutter(map, [...drawn.map((d) => d.chip), ...layers.pois, ...layers.graves, ...layers.sale]);
    const points = cemetery.outline?.length ? cemetery.outline
      : [...sections.flatMap((s) => s.polygon ?? []), ...pois.map((p) => [p.lat, p.lng]), ...buried.map((p) => [p.lat, p.lng])];
    fitAll = () => { if (points.length) map.flyToBounds(L.latLngBounds(points), { padding: [24, 24], duration: 0.6, maxZoom: 19 }); };
    if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [8, 8], maxZoom: 19 });
  });

  return page;
}
