import { formatDateTime } from './format.js';

export const CEREMONY_LABELS = {
  wake: 'Velório',
  burial: 'Sepultamento',
  cremation: 'Cremação',
  mass: 'Missa de sétimo dia',
};

export function publicMessages(messages, deceasedId) {
  return messages
    .filter((m) => m.deceasedId === deceasedId && m.kind === 'message' && m.status === 'approved')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id, author, text, createdAt }) => ({ id, author, text, createdAt }));
}

// Candles count as soon as they are lit; only the moderated messages are shown with a name.
export function candleCount(messages, deceasedId) {
  return messages.filter((m) => m.deceasedId === deceasedId && m.kind === 'candle' && m.status !== 'rejected').length;
}

export function whatsappUrl(text, phone = '') {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function familyNotice(deceased, ceremonies, tributeUrl) {
  const lines = [`Com pesar, comunicamos o falecimento de ${deceased.name}.`];
  for (const c of ceremonies) lines.push(`${CEREMONY_LABELS[c.kind] ?? 'Cerimônia'}: ${formatDateTime(c.startsAt)}, ${c.place}`);
  lines.push(`Homenagens e endereço: ${tributeUrl}`);
  return lines.join('\n');
}

const icsStamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

export function ceremonyIcs(ceremony, deceased, url, now = new Date()) {
  const endsAt = new Date(new Date(ceremony.startsAt).getTime() + (ceremony.durationMin || 120) * 60000);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//funeraria//pt-BR',
    'BEGIN:VEVENT',
    `UID:${ceremony.id}@funeraria`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(ceremony.startsAt)}`,
    `DTEND:${icsStamp(endsAt)}`,
    `SUMMARY:${icsText(`${CEREMONY_LABELS[ceremony.kind] ?? 'Cerimônia'} de ${deceased.name}`)}`,
    `LOCATION:${icsText(ceremony.place)}`,
    `DESCRIPTION:${icsText(url)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
