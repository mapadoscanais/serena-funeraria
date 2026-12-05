import { api, h } from '../ui.js';
import { icon } from '../icons.js';
import { bearing, distanceLabel, distanceMeters, googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { satelliteMap, drawSections, drawOverlay, drawOutline, drawPaths, drawPois, drawRoute, graveIcon, youIcon, cssColor, declutter, mapShell } from '../maps.js';
import { walkRoute } from '../shared/route.js';
import { whatsappUrl } from '../shared/tribute.js';

export async function renderGrave({ site, params: [id] }) {
  const { grave, cemetery, sections, deceased } = await api(`/api/graves/${id}`);
  const section = sections.find((s) => s.id === grave.sectionId);
  const gate = cemetery?.pois?.find((p) => p.kind === 'gate') ?? (cemetery ? { lat: cemetery.lat, lng: cemetery.lng, name: 'Entrada' } : null);
  const route = gate ? walkRoute(cemetery.paths, [gate.lat, gate.lng], [grave.lat, grave.lng]) : null;
  let fit = () => {};
  const frame = mapShell({ onRecenter: () => fit(), centerLabel: 'Ver o caminho inteiro' });
  const guide = h('p', { class: 'lead', 'aria-live': 'polite' }, 'Já dentro do cemitério, ligue o guia para ver onde você está.');
  const guideButton = h('button', { class: 'btn', type: 'button' }, icon('locate', { size: 18 }), 'Mostrar onde estou');

  const page = h('section', { class: 'container section--page stack-lg' },
    h('div', { class: 'page-head page-head--flush' },
      h('p', { class: 'eyebrow' }, cemetery?.name ?? 'Jazigo'),
      h('h1', null, deceased.map((p) => p.name).join(' e ') || 'Jazigo'),
      h('p', { class: 'place-badge' }, icon('pin', { size: 18 }), h('strong', null, [section?.name, grave.street, `número ${grave.number}`].filter(Boolean).join(', '))),
      h('div', { class: 'page-head__actions' },
        gate ? h('a', { class: 'btn', href: googleMapsUrl(gate.lat, gate.lng, 'driving'), target: '_blank', rel: 'noopener' }, icon('car', { size: 18 }), 'Ir até o portão') : null,
        gate ? h('a', { class: 'chip', href: wazeUrl(gate.lat, gate.lng), target: '_blank', rel: 'noopener' }, 'Waze') : null,
        h('a', { class: 'chip', href: googleMapsUrl(grave.lat, grave.lng), target: '_blank', rel: 'noopener' }, 'Túmulo no Google Maps'))),
    frame.shell,
    h('div', { class: 'split' },
      route ? h('div', { class: 'stack' },
        h('h2', null, 'Do portão até o túmulo'),
        h('p', { class: 'small' }, `${distanceLabel(route.meters)} a pé, cerca de ${Math.max(1, Math.round(route.meters / 70))} min. A linha pontilhada no mapa mostra o caminho.`),
        h('ol', { class: 'route-steps' }, route.steps.map((step) => h('li', null, h('span', null, step))))) : null,
      h('div', { class: 'stack' },
        h('h2', { class: 'h-sm' }, 'Guia dentro do cemitério'),
        guide,
        h('div', null, guideButton),
        h('p', { class: 'small' }, 'O GPS do carro leva até o portão. Dentro do cemitério, o ponto azul é você e o marcador é o túmulo.'),
        grave.accuracyM ? h('p', { class: 'small' }, `Túmulo marcado com precisão de cerca de ${grave.accuracyM} m.`) : null,
        cemetery ? h('p', null, h('a', { class: 'link-action', href: `/cemiterio/${cemetery.id}` }, 'Ver o mapa completo do cemitério')) : null,
        deceased.map((p) => h('p', null, h('a', { class: 'link-action', href: `/homenagem/${p.id}` }, `Homenagem a ${p.name}`))),
        h('p', null, h('a', { class: 'link-action', href: whatsappUrl(`O túmulo ${grave.number} (${[section?.name, grave.street].filter(Boolean).join(', ')}) está marcado no lugar errado no mapa.`, site.whatsapp), target: '_blank', rel: 'noopener' }, 'Avisar que o local está errado')))));

  requestAnimationFrame(() => {
    const map = satelliteMap(frame.el, [grave.lat, grave.lng], 19, { lockScroll: true });
    frame.attach(map);
    drawOverlay(map, cemetery?.overlay);
    drawOutline(map, cemetery?.outline);
    drawPaths(map, cemetery?.paths);
    const chips = drawSections(map, sections).map((d) => d.chip);
    const poiMarkers = drawPois(map, cemetery?.pois);
    if (route) drawRoute(map, route.line);
    fit = () => (route ? map.flyToBounds(L.latLngBounds(route.line), { padding: [40, 40], duration: 0.6 }) : map.flyTo([grave.lat, grave.lng], 19));
    if (route) map.fitBounds(L.latLngBounds(route.line), { padding: [40, 40] });
    const target = L.marker([grave.lat, grave.lng], { icon: graveIcon(`Nº ${grave.number}`), title: 'Túmulo', priority: 9, zIndexOffset: 1000 }).addTo(map);
    declutter(map, [target, ...poiMarkers, ...chips]);
    guideButton.addEventListener('click', () => startGuide(map, grave, guide, guideButton));
  });

  return page;
}

function startGuide(map, grave, guide, button) {
  if (!navigator.geolocation) {
    guide.textContent = 'Este aparelho não informa a localização.';
    return;
  }
  button.disabled = true;
  guide.textContent = 'Procurando sua posição…';
  let you;
  let circle;
  let framed = false;

  navigator.geolocation.watchPosition(({ coords }) => {
    const { latitude, longitude, accuracy } = coords;
    const here = [latitude, longitude];
    you ??= L.marker(here, { icon: youIcon(), title: 'Você' }).addTo(map);
    circle ??= L.circle(here, { radius: accuracy, color: cssColor('--color-you'), weight: 1, fillOpacity: 0.1 }).addTo(map);
    you.setLatLng(here);
    circle.setLatLng(here).setRadius(accuracy);

    const meters = distanceMeters(latitude, longitude, grave.lat, grave.lng);
    if (!framed && meters < 3000) {
      map.fitBounds(L.latLngBounds([here, [grave.lat, grave.lng]]).pad(0.3));
      framed = true;
    }
    guide.textContent = meters <= Math.max(5, accuracy)
      ? `Você está bem perto. Procure o número ${grave.number}.`
      : `${distanceLabel(meters)} para o ${bearing(latitude, longitude, grave.lat, grave.lng).direction}. Precisão do GPS: ${Math.round(accuracy)} m.`;
  }, (err) => {
    button.disabled = false;
    guide.textContent = err.code === err.PERMISSION_DENIED
      ? 'Permita o acesso à localização para usar o guia.'
      : 'Não foi possível achar sua posição. Tente num lugar aberto.';
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
}
