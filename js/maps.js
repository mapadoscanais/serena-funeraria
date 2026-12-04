// Esri World Imagery is free to use with attribution; check its terms before commercial launch.
const SATELLITE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

export function satelliteMap(container, center, zoom = 18) {
  const map = L.map(container, { maxZoom: 21 }).setView(center, zoom);
  L.tileLayer(SATELLITE_URL, { maxNativeZoom: 19, maxZoom: 21, attribution: 'Imagens © Esri, Maxar, Earthstar Geographics' }).addTo(map);
  return map;
}

export const cssColor = (token) => getComputedStyle(document.documentElement).getPropertyValue(token).trim();

export function drawSections(map, sections) {
  const color = cssColor('--color-gold-2');
  return sections
    .filter((s) => s.polygon?.length >= 3)
    .map((s) => L.polygon(s.polygon, { color, weight: 2, fillOpacity: 0.12 })
      .bindTooltip(s.name, { permanent: true, direction: 'center', className: 'section-label' })
      .addTo(map));
}

export function drawOverlay(map, overlay) {
  if (!overlay?.url) return null;
  return L.imageOverlay(overlay.url, [overlay.sw, overlay.ne], { opacity: overlay.opacity ?? 0.6 }).addTo(map);
}

const marker = (className) => L.divIcon({ className: '', html: `<span class="${className}"></span>`, iconSize: [0, 0] });

export const graveIcon = () => marker('pin');
export const youIcon = () => marker('you');
export const vertexIcon = () => marker('vertex');
export const handleIcon = () => marker('handle');
