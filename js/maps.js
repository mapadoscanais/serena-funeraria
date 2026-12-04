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

export function drawOutline(map, outline) {
  if (!outline?.length) return null;
  return L.polygon(outline, { color: cssColor('--color-paper'), weight: 2, dashArray: '6 6', fill: false, interactive: false }).addTo(map);
}

// Named paths get a hover label; unnamed ones are drawn only so the route has context.
export function drawPaths(map, paths) {
  const color = cssColor('--color-paper');
  for (const { name, line } of paths ?? []) {
    const layer = L.polyline(line, { color, weight: 3, opacity: 0.55 }).addTo(map);
    if (name) layer.bindTooltip(name, { sticky: true, className: 'section-label' });
  }
}

const POI_GLYPH = { gate: 'P', office: 'A', chapel: 'C', restroom: 'B', water: 'T', parking: 'E', flowers: 'F', landmark: '•' };

export function drawPois(map, pois) {
  return (pois ?? []).map((p) => L.marker([p.lat, p.lng], {
    title: p.name,
    icon: L.divIcon({ className: '', html: `<span class="poi poi--${p.kind}">${POI_GLYPH[p.kind] ?? '•'}</span>`, iconSize: [0, 0] }),
  }).bindTooltip(p.name, { direction: 'top', className: 'section-label' }).addTo(map));
}

export function drawRoute(map, line) {
  const color = cssColor('--color-accent');
  L.polyline(line, { color: cssColor('--color-mocha-deep'), weight: 8, opacity: 0.5 }).addTo(map);
  return L.polyline(line, { color, weight: 5, dashArray: '1 9', lineCap: 'round' }).addTo(map);
}
