import { api, h, input, withBase } from '../ui.js';
import { googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { POI_KINDS } from '../shared/schema.js';
import { satelliteMap, drawSections, drawOverlay, drawOutline, drawPaths, drawPois, graveIcon } from '../maps.js';

const yearOf = (date) => (date ? date.slice(0, 4) : '');

export async function renderCemetery({ params: [id] }) {
  const { cemetery, sections, buried } = await api(`/api/cemeteries/${id}`);
  document.title = cemetery.name;
  const gates = (cemetery.pois ?? []).filter((p) => p.kind === 'gate');
  const services = (cemetery.pois ?? []).filter((p) => p.kind !== 'gate');
  const mapEl = h('div', { class: 'map map--tall' });
  let map;

  const results = h('ul', { class: 'ruled', 'aria-live': 'polite' });
  const showResults = (query) => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    const found = buried.filter((p) => !q || p.name.toLocaleLowerCase('pt-BR').includes(q)).slice(0, 20);
    results.replaceChildren(...(found.length
      ? found.map((p) => h('li', null,
        h('div', null, h('a', { href: `/jazigo/${p.graveId}` }, h('h3', null, p.name)), h('p', { class: 'small' }, p.place)),
        h('span', { class: 'small' }, [yearOf(p.birthDate), yearOf(p.deathDate)].filter(Boolean).join(' a '))))
      : [h('li', null, h('p', { class: 'muted' }, 'Ninguém com esse nome neste cemitério. Confira a grafia ou ligue para a administração.'))]));
  };
  showResults('');

  const focus = (p) => {
    map?.setView([p.lat, p.lng], 20);
    mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const page = h('div', null,
    h('section', { class: 'container section stack-lg' },
      h('div', { class: 'section-head' },
        h('div', { class: 'stack' },
          h('h1', null, cemetery.name),
          h('p', { class: 'lead muted' }, [cemetery.address, cemetery.hours].filter(Boolean).join('. '))),
        gates[0] ? h('div', { class: 'actions' },
          h('a', { class: 'btn', href: googleMapsUrl(gates[0].lat, gates[0].lng, 'driving'), target: '_blank', rel: 'noopener' }, 'Como chegar com Google Maps'),
          h('a', { class: 'link-action', href: wazeUrl(gates[0].lat, gates[0].lng), target: '_blank', rel: 'noopener' }, 'Ir com Waze')) : null),
      mapEl,
      h('ul', { class: 'legend small' },
        Object.entries(POI_KINDS).filter(([kind]) => cemetery.pois?.some((p) => p.kind === kind)).map(([kind, label]) => h('li', null,
          h('span', { class: `poi poi--${kind}`, 'aria-hidden': 'true' }), label)),
        h('li', null, 'Linhas claras: ruas internas. Áreas douradas: quadras.'))),
    h('section', { class: 'band section' },
      h('div', { class: 'container split' },
        h('div', { class: 'stack' },
          h('h2', null, 'Procurar um túmulo'),
          h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Nome da pessoa'),
            input({ type: 'search', placeholder: 'Ex.: Maria', oninput: (e) => showResults(e.target.value) })),
          results),
        h('div', { class: 'stack-lg' },
          gates.length ? h('div', { class: 'stack' },
            h('h2', null, gates.length > 1 ? 'Portões' : 'Portão'),
            h('ul', { class: 'ruled' }, gates.map((g) => h('li', null,
              h('span', null, g.name),
              h('div', { class: 'actions' },
                h('a', { class: 'link-action', href: googleMapsUrl(g.lat, g.lng, 'driving'), target: '_blank', rel: 'noopener' }, 'Rota de carro'),
                h('a', { class: 'link-action', href: googleMapsUrl(g.lat, g.lng, 'walking'), target: '_blank', rel: 'noopener' }, 'A pé')))))) : null,
          services.length ? h('div', { class: 'stack' },
            h('h2', null, 'Dentro do cemitério'),
            h('ul', { class: 'ruled' }, services.map((p) => h('li', null,
              h('span', null, p.name),
              h('button', { class: 'link-action', type: 'button', onclick: () => focus(p) }, 'Ver no mapa'))))) : null,
          cemetery.rules ? h('div', { class: 'stack' },
            h('h2', null, 'Antes de ir'),
            h('ul', { class: 'ruled' }, cemetery.rules.split('\n').filter(Boolean).map((r) => h('li', null, h('span', null, r))))) : null))),
    h('section', { class: 'container section' },
      h('p', { class: 'small muted' }, 'Contorno e ruas internas do OpenStreetMap (© colaboradores do OpenStreetMap). Neste exemplo, quadras, túmulos e pontos de serviço são ilustrativos.')));

  requestAnimationFrame(() => {
    map = satelliteMap(mapEl, [cemetery.lat, cemetery.lng], 18);
    drawOverlay(map, cemetery.overlay);
    drawOutline(map, cemetery.outline);
    drawPaths(map, cemetery.paths);
    drawSections(map, sections);
    drawPois(map, cemetery.pois);
    for (const p of buried) {
      L.marker([p.lat, p.lng], { icon: graveIcon(), title: p.name }).bindTooltip(p.name, { direction: 'top', className: 'section-label' })
        .on('click', () => { location.assign(withBase(`/jazigo/${p.graveId}`)); })
        .addTo(map);
    }
    if (cemetery.outline?.length) map.fitBounds(L.latLngBounds(cemetery.outline).pad(0.05));
  });

  return page;
}
