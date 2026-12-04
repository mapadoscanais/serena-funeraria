import { api, h } from '../ui.js';
import { satelliteMap, drawSections, drawOverlay, graveIcon, youIcon, vertexIcon, handleIcon, cssColor } from '../maps.js';

const GPS_SAMPLE_MS = 15000;
const FALLBACK_CENTER = [-15.79, -47.88];

function defaultCenter(values, ctx) {
  if (!values.cemeteryId && Number.isFinite(Number(values.lat)) && values.lat !== null && values.lat !== '') return [Number(values.lat), Number(values.lng)];
  const cemetery = ctx.find('cemeteries', values.cemeteryId) ?? ctx.data.cemeteries[0];
  return cemetery ? [cemetery.lat, cemetery.lng] : FALLBACK_CENTER;
}

function drawContext(map, values, ctx) {
  const cemetery = ctx.find('cemeteries', values.cemeteryId) ?? ctx.data.cemeteries[0];
  drawOverlay(map, cemetery?.overlay);
  drawSections(map, ctx.data.sections.filter((s) => !cemetery || s.cemeteryId === cemetery.id));
}

// Phone photos can be 10 MB; resize on the device before upload.
function resizeImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = h('canvas', { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      resolve({ dataUrl: canvas.toDataURL(type, 0.85), ratio: img.height / img.width });
    };
    img.onerror = () => reject(new Error('Não foi possível abrir esta imagem'));
    img.src = URL.createObjectURL(file);
  });
}

export async function uploadImage(file, maxSide) {
  const { dataUrl, ratio } = await resizeImage(file, maxSide);
  const { url } = await api('/api/admin/uploads', { method: 'POST', body: { dataUrl } });
  return { url, ratio };
}

const hasPoint = (values) => values.lat != null && values.lat !== '' && values.lng != null && values.lng !== '';

export function pointPicker(values, inputs, ctx) {
  const mapEl = h('div', { class: 'map' });
  const hint = h('p', { class: 'small', 'aria-live': 'polite' }, 'Toque no satélite onde fica o ponto, ou arraste o marcador. Em pé no local, use o GPS.');
  let map;
  let marker;

  function place(lat, lng, accuracy) {
    values.lat = Number(lat.toFixed(6));
    values.lng = Number(lng.toFixed(6));
    inputs.lat.value = values.lat;
    inputs.lng.value = values.lng;
    if (inputs.accuracyM) {
      values.accuracyM = accuracy ?? values.accuracyM ?? null;
      inputs.accuracyM.value = values.accuracyM ?? '';
    }
    if (!marker) {
      marker = L.marker([lat, lng], { icon: graveIcon(), draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        place(p.lat, p.lng, 1);
      });
    }
    marker.setLatLng([lat, lng]);
  }

  function useGps() {
    if (!navigator.geolocation) {
      hint.textContent = 'Este aparelho não informa a localização.';
      return;
    }
    hint.textContent = 'Lendo o GPS. Fique parado por alguns segundos.';
    let best = null;
    let you = null;
    const watchId = navigator.geolocation.watchPosition(({ coords }) => {
      const here = [coords.latitude, coords.longitude];
      you ??= L.marker(here, { icon: youIcon() }).addTo(map);
      you.setLatLng(here);
      if (!best || coords.accuracy < best.accuracy) {
        best = coords;
        place(coords.latitude, coords.longitude, Math.round(coords.accuracy));
        map.setView(here, 20);
      }
      hint.textContent = coords.accuracy > 6
        ? `Precisão de ${Math.round(coords.accuracy)} m. Se o marcador ficou fora do túmulo, arraste até ele no satélite.`
        : `Precisão de ${Math.round(coords.accuracy)} m. Boa marcação.`;
    }, (err) => {
      hint.textContent = err.code === err.PERMISSION_DENIED ? 'Permita o acesso à localização.' : 'Não foi possível ler o GPS.';
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    setTimeout(() => navigator.geolocation.clearWatch(watchId), GPS_SAMPLE_MS);
  }

  for (const key of ['lat', 'lng']) {
    inputs[key].addEventListener('change', () => {
      if (!hasPoint(values)) return;
      place(Number(values.lat), Number(values.lng));
      map.panTo([values.lat, values.lng]);
    });
  }

  requestAnimationFrame(() => {
    map = satelliteMap(mapEl, hasPoint(values) ? [values.lat, values.lng] : defaultCenter(values, ctx), 19);
    drawContext(map, values, ctx);
    if (hasPoint(values)) place(Number(values.lat), Number(values.lng));
    map.on('click', (e) => place(e.latlng.lat, e.latlng.lng, 1));
  });

  return h('div', { class: 'stack' }, mapEl,
    h('div', { class: 'actions' }, h('button', { class: 'link-action', type: 'button', onclick: useGps }, 'Usar o GPS do celular')),
    hint);
}

export function polygonDrawer(values, key, ctx) {
  values[key] = [...(values[key] ?? [])];
  const mapEl = h('div', { class: 'map' });
  let map;
  let shape;
  let vertices = [];

  function redraw() {
    shape?.remove();
    vertices.forEach((v) => v.remove());
    vertices = values[key].map((p) => L.marker(p, { icon: vertexIcon(), interactive: false }).addTo(map));
    if (values[key].length >= 2) shape = L.polygon(values[key], { color: cssColor('--color-gold-2'), weight: 2, fillOpacity: 0.2 }).addTo(map);
  }

  requestAnimationFrame(() => {
    const points = values[key];
    map = satelliteMap(mapEl, points[0] ?? defaultCenter(values, ctx), 18);
    drawContext(map, values, ctx);
    if (points.length >= 3) map.fitBounds(points);
    map.on('click', (e) => {
      values[key].push([Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))]);
      redraw();
    });
    redraw();
  });

  return h('div', { class: 'stack' },
    h('p', { class: 'small' }, 'Toque nos cantos da quadra, um depois do outro.'),
    mapEl,
    h('div', { class: 'actions' },
      h('button', { class: 'link-action', type: 'button', onclick: () => { values[key].pop(); redraw(); } }, 'Desfazer o último ponto'),
      h('button', { class: 'link-action', type: 'button', onclick: () => { values[key] = []; redraw(); } }, 'Limpar')));
}

// The plan image is pinned by two draggable corners; it stays north-up.
export function overlayEditor(values, key, ctx) {
  const mapEl = h('div', { class: 'map map--tall' });
  const status = h('p', { class: 'small', 'aria-live': 'polite' });
  const opacity = h('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: values[key]?.opacity ?? 0.6, 'aria-label': 'Transparência da planta' });
  let map;
  let layer;
  let corners = [];

  function mount() {
    layer?.remove();
    corners.forEach((c) => c.remove());
    corners = [];
    const overlay = values[key];
    if (!overlay) return;
    layer = drawOverlay(map, overlay);
    const sync = () => {
      const [sw, ne] = corners.map((c) => c.getLatLng());
      overlay.sw = [sw.lat, sw.lng];
      overlay.ne = [ne.lat, ne.lng];
      layer.setBounds([overlay.sw, overlay.ne]);
    };
    corners = [overlay.sw, overlay.ne].map((point, i) =>
      L.marker(point, { draggable: true, icon: handleIcon(), title: i === 0 ? 'Canto inferior esquerdo' : 'Canto superior direito' })
        .addTo(map).on('drag', sync));
  }

  opacity.addEventListener('input', () => {
    if (!values[key]) return;
    values[key].opacity = Number(opacity.value);
    layer?.setOpacity(Number(opacity.value));
  });

  requestAnimationFrame(() => {
    map = satelliteMap(mapEl, hasPoint(values) ? [Number(values.lat), Number(values.lng)] : defaultCenter(values, ctx), 17);
    if (values[key]) {
      map.fitBounds([values[key].sw, values[key].ne]);
      mount();
    }
  });

  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async (e) => {
    const chosen = e.target.files[0];
    if (!chosen) return;
    status.textContent = 'Enviando…';
    try {
      const { url, ratio } = await uploadImage(chosen, 2400);
      const bounds = map.getBounds();
      const center = bounds.getCenter();
      const halfWidth = (bounds.getEast() - bounds.getWest()) * 0.35;
      const halfHeight = halfWidth * ratio * Math.cos((center.lat * Math.PI) / 180);
      values[key] = {
        url,
        sw: [center.lat - halfHeight, center.lng - halfWidth],
        ne: [center.lat + halfHeight, center.lng + halfWidth],
        opacity: Number(opacity.value),
      };
      mount();
      status.textContent = 'Arraste os dois quadrados até a planta coincidir com o satélite.';
    } catch (err) {
      status.textContent = err.message;
    }
  } });

  return h('div', { class: 'stack' }, file, status, mapEl,
    h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Transparência da planta'), opacity),
    h('div', { class: 'actions' }, h('button', { class: 'link-action', type: 'button', onclick: () => { values[key] = null; mount(); } }, 'Tirar a planta')));
}
