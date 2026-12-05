const TIME_ZONE = 'America/Sao_Paulo';
// Brazil dropped daylight saving in 2019; Brasília is a fixed UTC-3.
const BRASILIA_OFFSET_MS = 3 * 60 * 60 * 1000;

const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, day: 'numeric', month: 'long' });
const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatDateTime = (iso) => dateTimeFormat.format(new Date(iso));
export const formatTime = (iso) => timeFormat.format(new Date(iso));
export const formatDay = (iso) => dayFormat.format(new Date(iso));
export const formatMoney = (cents) => moneyFormat.format(cents / 100);

export function formatDate(ymd) {
  if (!ymd) return '';
  const [year, month, day] = ymd.split('-');
  return `${day}/${month}/${year}`;
}

export function brasiliaToIso(local) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) throw new Error('Data e hora inválidas');
  return new Date(`${local}:00-03:00`).toISOString();
}

export function isoToBrasilia(iso) {
  return new Date(new Date(iso).getTime() - BRASILIA_OFFSET_MS).toISOString().slice(0, 16);
}

export function ageAt(birth, death) {
  if (!birth || !death) return null;
  const [y1, m1, d1] = birth.split('-').map(Number);
  const [y2, m2, d2] = death.split('-').map(Number);
  const beforeBirthday = m2 < m1 || (m2 === m1 && d2 < d1);
  return y2 - y1 - (beforeBirthday ? 1 : 0);
}

// Calendar day in Brasília (aaaa-mm-dd), days from now.
export const brasiliaDay = (offsetDays = 0, now = Date.now()) => isoToBrasilia(new Date(now + offsetDays * 86400e3).toISOString()).slice(0, 10);

export function cleanText(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

export function onlyDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function shortId(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
}
