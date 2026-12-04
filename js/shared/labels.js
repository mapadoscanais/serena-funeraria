export const REQUEST_TYPES = { urgent: 'Chamado 24 horas', quote: 'Orçamento de funeral', plan: 'Plano funerário', order: 'Pedido' };
export const REQUEST_STATUS = { new: 'Novo', contacted: 'Em contato', closed: 'Fechado', canceled: 'Cancelado' };
export const MESSAGE_STATUS = { pending: 'Aguardando', approved: 'Aprovada', rejected: 'Recusada' };
export const URGENT_PLACES = { hospital: 'No hospital', home: 'Em casa', other: 'Em outro lugar' };

export const PROPOSAL_VALID_DAYS = 7;

// Accepts what people actually type: "(19) 99999-0000", "019 9999 0000", "+55 19 ..." → E.164 digits without "+".
export function phoneE164(value) {
  let digits = String(value ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  return /^55\d{10,11}$/.test(digits) ? digits : null;
}

export function formatPhone(e164) {
  const m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(String(e164 ?? ''));
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : String(e164 ?? '');
}
