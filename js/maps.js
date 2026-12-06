import { h } from './ui.js';
import { icon } from './icons.js';

// Esri World Imagery is free to use with attribution; check its terms before commercial launch.
const SATELLITE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const coarsePointer = () => matchMedia('(pointer: coarse)').matches;

export function satelliteMap(container, center, zoom = 18, { lockScroll = false } = {}) {
  // On phones an inline map would swallow the page scroll; one finger scrolls the page, the full-screen view pans.
  const touchLocked = lockScroll && coarsePointer();
  const map = L.map(container, { maxZoom: 21, zoomSnap: 0.25, zoomControl: false, dragging: !touchLocked, tap: false }).setView(center, zoom);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
  L.tileLayer(SATELLITE_URL, { maxNativeZoom: 18, maxZoom: 21, attribution: 'Imagens © Esri, Maxar, Earthstar Geographics' }).addTo(map);
  map.touchLocked = touchLocked;
  return map;
}

export const cssColor = (token) => getComputedStyle(document.documentElement).getPropertyValue(token).trim();

const divIcon = (html, size = [0, 0]) => L.divIcon({ className: '', html, iconSize: size });
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const sectionShortName = (name) => (/(\d+[a-z]?|\b[a-z])$/i.exec(name.trim())?.[1] ?? name.trim().slice(0, 3)).toUpperCase();

export function drawSections(map, sections, { onSelect } = {}) {
  const color = cssColor('--color-gold-2');
  return sections
    .filter((s) => s.polygon?.length >= 3)
    .map((s) => {
      const polygon = L.polygon(s.polygon, { color, weight: 1.5, fillOpacity: 0.14 }).addTo(map);
      const chip = L.marker(L.latLngBounds(s.polygon).getCenter(), {
        icon: divIcon(`<span class="map-chip" title="${escapeHtml(s.name)}">${escapeHtml(sectionShortName(s.name))}</span>`),
        keyboard: false,
        interactive: Boolean(onSelect),
        priority: 1,
      }).addTo(map);
      const select = () => onSelect?.(s, polygon);
      polygon.on('click', select);
      chip.on('click', select);
      return { section: s, polygon, chip };
    });
}

export function drawOverlay(map, overlay) {
  if (!overlay?.url) return null;
  return L.imageOverlay(overlay.url, [overlay.sw, overlay.ne], { opacity: overlay.opacity ?? 0.6 }).addTo(map);
}

export const graveIcon = (label, variant = '') => divIcon(`<span class="pin${variant ? ` pin--${variant}` : ''}"></span>${label ? `<span class="pin__label">${escapeHtml(label)}</span>` : ''}`);
export const youIcon = () => divIcon('<span class="you"></span>');
export const vertexIcon = () => divIcon('<span class="vertex"></span>');
export const handleIcon = () => divIcon('<span class="handle"></span>');

export function drawOutline(map, outline) {
  if (!outline?.length) return null;
  return L.polygon(outline, { color: cssColor('--color-paper'), weight: 2, dashArray: '6 6', fill: false, interactive: false }).addTo(map);
}

// Named paths get a hover label; unnamed ones are drawn only so the route has context.
export function drawPaths(map, paths) {
  const color = cssColor('--color-paper');
  for (const { name, line } of paths ?? []) {
    const layer = L.polyline(line, { color, weight: 3, opacity: 0.55 }).addTo(map);
    // Leaflet treats a string as HTML, so the name goes in as a text node.
    if (name) layer.bindTooltip(h('span', null, name), { sticky: true, className: 'section-label' });
  }
}

export const POI_GLYPH = { gate: 'P', office: 'A', chapel: 'C', restroom: 'B', water: 'T', parking: 'E', flowers: 'F', landmark: '•' };
const POI_PRIORITY = { gate: 4, office: 3, chapel: 3 };

export function drawPois(map, pois, { onSelect } = {}) {
  return (pois ?? []).map((p) => L.marker([p.lat, p.lng], {
    title: p.name,
    priority: POI_PRIORITY[p.kind] ?? 2,
    icon: divIcon(`<span class="poi poi--${p.kind}">${POI_GLYPH[p.kind] ?? '•'}</span>`),
  }).on('click', () => onSelect?.(p)).addTo(map));
}

export function drawRoute(map, line) {
  const color = cssColor('--color-accent');
  L.polyline(line, { color: cssColor('--color-mocha-deep'), weight: 8, opacity: 0.5, interactive: false }).addTo(map);
  return L.polyline(line, { color, weight: 5, dashArray: '1 9', lineCap: 'round', interactive: false }).addTo(map);
}

// Hides markers that would cover a more important one, so labels never pile up at low zoom.
export function declutter(map, markers, gap = 3) {
  const run = () => {
    const placed = [];
    const ordered = markers.filter((m) => map.hasLayer(m)).sort((a, b) => (b.options.priority ?? 0) - (a.options.priority ?? 0));
    for (const marker of ordered) {
      const root = marker.getElement();
      if (!root?.firstElementChild) continue;
      root.classList.remove('is-hidden');
      const rects = [...root.children].map((c) => c.getBoundingClientRect());
      const box = {
        l: Math.min(...rects.map((r) => r.left)) - gap, t: Math.min(...rects.map((r) => r.top)) - gap,
        r: Math.max(...rects.map((r) => r.right)) + gap, b: Math.max(...rects.map((r) => r.bottom)) + gap,
      };
      const hit = placed.some((p) => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t);
      root.classList.toggle('is-hidden', hit);
      if (hit) root.setAttribute('tabindex', '-1');
      else if (marker.options.keyboard !== false) root.setAttribute('tabindex', '0');
      root.setAttribute('aria-hidden', String(hit));
      if (!hit) placed.push(box);
    }
  };
  map.on('zoomend moveend resize', run);
  requestAnimationFrame(run);
  return run;
}

// Map frame with full screen, recenter and an info card that opens over the map.
export function mapShell({ onRecenter, centerLabel = 'Ver o cemitério inteiro' } = {}) {
  const el = h('div', { class: 'map map--tall' });
  const card = h('div', { class: 'map-card', hidden: true, tabindex: '-1', role: 'region', 'aria-label': 'Informações do ponto escolhido' });
  let returnFocus = null;
  const closeCard = () => {
    card.hidden = true;
    if (returnFocus?.isConnected && !returnFocus.closest('[hidden]')) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  };
  const hint = h('p', { class: 'map-hint', hidden: true }, 'Para mexer no mapa, use dois dedos ou abra em tela cheia');
  const fullButton = h('button', { class: 'map-btn', type: 'button' });
  const centerButton = h('button', { class: 'map-btn map-btn--round', type: 'button', title: centerLabel, 'aria-label': centerLabel }, icon('locate', { size: 20 }));
  const shell = h('div', { class: 'map-shell' }, el, h('div', { class: 'map-tools' }, fullButton, onRecenter ? centerButton : null), hint, card);
  let map;

  const setFull = (on) => {
    shell.classList.toggle('map-shell--full', on);
    document.documentElement.classList.toggle('is-locked', on);
    fullButton.replaceChildren(icon(on ? 'close' : 'expand', { size: 20 }), h('span', null, on ? 'Fechar' : 'Tela cheia'));
    fullButton.setAttribute('aria-label', on ? 'Fechar a tela cheia' : 'Abrir o mapa em tela cheia');
    if (map?.touchLocked) {
      if (on) map.dragging.enable();
      else map.dragging.disable();
    }
    if (map) setTimeout(() => map.invalidateSize(), 60);
  };
  setFull(false);
  fullButton.addEventListener('click', () => setFull(!shell.classList.contains('map-shell--full')));
  centerButton.addEventListener('click', () => onRecenter?.());
  shell.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!card.hidden) closeCard();
    else setFull(false);
  });

  return {
    shell,
    el,
    attach(leafletMap) {
      map = leafletMap;
      if (!map.touchLocked) return;
      let timer;
      el.addEventListener('touchmove', (event) => {
        if (event.touches.length !== 1 || shell.classList.contains('map-shell--full')) return;
        hint.hidden = false;
        clearTimeout(timer);
        timer = setTimeout(() => { hint.hidden = true; }, 1800);
      }, { passive: true });
    },
    show(...content) {
      if (!card.contains(document.activeElement)) returnFocus = document.activeElement;
      this.peek(...content);
      card.focus({ preventScroll: true });
    },
    // Same card without moving focus, for what the page opens on by itself.
    peek(...content) {
      if (card.hidden) returnFocus = document.activeElement;
      card.replaceChildren(
        h('button', { class: 'map-card__close', type: 'button', 'aria-label': 'Fechar', onclick: closeCard }, icon('close', { size: 18 })),
        ...content);
      card.hidden = false;
    },
    hide() { card.hidden = true; },
    setFull,
  };
}
