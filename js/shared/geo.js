const EARTH_RADIUS_M = 6371000;
const COMPASS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];

const toRad = (deg) => (deg * Math.PI) / 180;

// Navigation apps reject locale-formatted numbers ("-23,5"), so coordinates are always dot-decimal.
export function formatCoord(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error('Coordenada inválida');
  return n.toFixed(6);
}

export function isValidLatLng(lat, lng) {
  if (lat === '' || lng === '' || lat == null || lng == null) return false;
  const a = Number(lat);
  const b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
}

export function googleMapsUrl(lat, lng, mode = 'walking') {
  return `https://www.google.com/maps/dir/?api=1&destination=${formatCoord(lat)},${formatCoord(lng)}&travelmode=${mode}`;
}

export function wazeUrl(lat, lng) {
  return `https://waze.com/ul?ll=${formatCoord(lat)},${formatCoord(lng)}&navigate=yes`;
}

export function distanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function bearing(lat1, lng1, lat2, lng2) {
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  const degrees = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { degrees, direction: COMPASS[Math.round(degrees / 45) % 8] };
}

export function distanceLabel(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}
