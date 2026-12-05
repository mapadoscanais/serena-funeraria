export const REQUEST_TYPES = {
  urgent: 'Chamado 24 horas', quote: 'Orçamento de funeral', petquote: 'Despedida de pet', plan: 'Plano funerário', order: 'Pedido',
  mass: 'Intenção de missa', reserve: 'Reserva de sala', contact: 'Fale conosco', update: 'Recadastramento',
};
export const MASS_REASONS = { seventh: 'Missa de 7º dia', thanks: 'Ação de graças', death: 'Falecimento', soul: 'Pela alma', anniversary: 'Aniversário de falecimento' };
export const CONTACT_SUBJECTS = { general: 'Geral', plot: 'Compra de jazigo', wake: 'Velório e sepultamento', documents: 'Documentos e certidões', maintenance: 'Manutenção do jazigo', complaint: 'Reclamação' };
export const CIVIL_STATUS = { single: 'Solteiro(a)', married: 'Casado(a)', stable: 'União estável', divorced: 'Divorciado(a)', widowed: 'Viúvo(a)' };

// What the family sees when following a request by its protocol.
export const STAGES = {
  pet: ['Pedido recebido', 'Pet buscado, com a plaqueta numerada', 'Cremação feita', 'Cinzas prontas', 'Entregue à família'],
  petShared: ['Pedido recebido', 'Pet buscado', 'Cremação feita', 'Certificado entregue'],
  funeral: ['Chamado recebido', 'Equipe a caminho', 'Sob os nossos cuidados', 'Cerimônia marcada', 'Atendimento concluído'],
  direct: ['Chamado recebido', 'Equipe a caminho', 'Sob os nossos cuidados', 'Cremação feita', 'Cinzas entregues'],
};
// Options with no ceremony or no ashes back get their own steps.
const STAGE_BY_PACKAGE = { pk0: 'direct', pp1: 'petShared' };
export const stagesFor = (request) => STAGES[STAGE_BY_PACKAGE[request.details?.lines?.[0]?.id] ?? (request.type === 'petquote' ? 'pet' : 'funeral')];
export const TRACKED_TYPES = ['urgent', 'quote', 'petquote'];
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
