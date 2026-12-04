import { api, h } from '../ui.js';
import { bearing, distanceLabel, distanceMeters, googleMapsUrl, wazeUrl } from '../shared/geo.js';
import { satelliteMap, drawSections, drawOverlay, graveIcon, youIcon, cssColor } from '../maps.js';

export async function renderGrave({ params: [id] }) {
  const { grave, cemetery, sections, deceased } = await api(`/api/graves/${id}`);
  const section = sections.find((s) => s.id === grave.sectionId);
  const mapEl = h('div', { class: 'map map--tall' });
  const guide = h('p', { class: 'lead', 'aria-live': 'polite' }, 'Já no cemitério, use o guia a pé para chegar até o túmulo.');
  const guideButton = h('button', { class: 'btn', type: 'button' }, 'Me guiar a pé');

  const page = h('section', { class: 'container section stack-lg' },
    h('div', { class: 'section-head' },
      h('div', { class: 'stack' },
        h('h1', null, deceased.map((p) => p.name).join(' e ') || 'Jazigo'),
        h('p', { class: 'address' }, cemetery?.name, h('strong', null, [section?.name, grave.street, `número ${grave.number}`].filter(Boolean).join(', ')))),
      h('div', { class: 'actions' },
        h('a', { class: 'btn', href: googleMapsUrl(grave.lat, grave.lng), target: '_blank', rel: 'noopener' }, 'Ir com Google Maps'),
        h('a', { class: 'link-action', href: wazeUrl(grave.lat, grave.lng), target: '_blank', rel: 'noopener' }, 'Ir com Waze'))),
    mapEl,
    h('div', { class: 'split' },
      h('div', { class: 'stack' }, guide, h('div', null, guideButton)),
      h('div', { class: 'stack' },
        h('p', { class: 'small' }, 'O GPS do carro leva até a rua mais próxima. Dentro do cemitério, o ponto azul é você e o marcador é o túmulo.'),
        grave.accuracyM ? h('p', { class: 'small' }, `Ponto marcado com precisão de cerca de ${grave.accuracyM} m.`) : null,
        deceased.map((p) => h('a', { class: 'link-action', href: `/homenagem/${p.id}` }, `Homenagem a ${p.name}`)))));

  requestAnimationFrame(() => {
    const map = satelliteMap(mapEl, [grave.lat, grave.lng], 19);
    drawOverlay(map, cemetery?.overlay);
    drawSections(map, sections);
    L.marker([grave.lat, grave.lng], { icon: graveIcon(), title: 'Túmulo' }).addTo(map);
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
