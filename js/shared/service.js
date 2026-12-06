import { SCHEMAS, validateRecord } from './schema.js';
import { buildQuote, simulatePlan, orderTotal, PET_KINDS } from './pricing.js';
import { publicMessages, candleCount, ceremonyIcs } from './tribute.js';
import { brasiliaDay, brasiliaToIso, cleanText, shortId } from './format.js';
import { URGENT_PLACES, phoneE164, stagesFor, TRACKED_TYPES, MASS_REASONS, CONTACT_SUBJECTS, CIVIL_STATUS } from './labels.js';
import { embedFor, publicCeremony, streamState } from './stream.js';
import { memberView, onlyDigits, isValidCpf, isRealDate } from './members.js';

export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const OFFER_KINDS = ['flowers', 'care', 'tribute'];
const NOTICES = {
  urgent: 'Recebemos seu chamado. Nossa equipe liga para você em poucos minutos.',
  mass: 'Intenção recebida. Ela será lida na missa escolhida.',
  reserve: 'Pedido de reserva recebido. A administração confirma pelo telefone informado.',
  contact: 'Mensagem recebida. Respondemos no próximo horário de atendimento.',
  update: 'Dados recebidos. Obrigado por manter o cadastro em dia.',
};
const PRICED_TYPES = new Set(['quote', 'petquote', 'plan', 'order']);
const REQUEST_STATUSES = { messages: ['pending', 'approved', 'rejected'], requests: ['new', 'contacted', 'closed', 'canceled'] };

// Business rules shared by the Node server and the in-browser demo, so both behave the same.
const normalize = (s) => String(s ?? '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');

export function createService({ data, save, site, allowDataImages = false, clock = () => Date.now() }) {
  const nowIso = () => new Date(clock()).toISOString();
  const find = (collection, id) => data[collection]?.find((r) => r.id === id) ?? null;
  const exists = (collection, id) => Boolean(find(collection, id));
  const tributeUrl = (id) => `${site.publicUrl}/homenagem/${id}`;

  const ceremoniesOf = (deceasedId) => data.ceremonies
    .filter((c) => c.deceasedId === deceasedId)
    .map((c) => publicCeremony(c, clock()))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  function publishedDeceased(id) {
    const person = find('deceased', id);
    return person?.published ? person : null;
  }

  const upcomingMasses = () => data.masses.filter((m) => Date.parse(m.startsAt) > clock()).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 20);

  function siteInfo() {
    // A ceremony stays listed until an hour after it ends, however long it lasts.
    const until = clock() + 3 * 86400e3;
    const endsAt = (c) => Date.parse(c.startsAt) + (c.durationMin || 120) * 60000;
    const upcoming = data.ceremonies
      .filter((c) => endsAt(c) > clock() - 3600e3 && Date.parse(c.startsAt) < until)
      .map((c) => ({ ceremony: c, person: publishedDeceased(c.deceasedId) }))
      .filter(({ person }) => person)
      .map(({ ceremony, person }) => {
        const pub = publicCeremony(ceremony, clock());
        // Only open streams are advertised on the home page.
        return { ...pub, stream: pub.stream?.access === 'public' ? pub.stream : null, deceased: { id: person.id, name: person.name } };
      })
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return {
      ...site,
      catalogVersion: data.meta.catalogVersion,
      catalog: data.catalog.filter((i) => i.active),
      upcoming,
      info: data.info[0] ?? {},
      rooms: data.rooms,
      masses: upcomingMasses(),
      articles: data.articles.filter((a) => a.published).sort((a, b) => b.date.localeCompare(a.date))
        .map(({ id, kind, title, date, author, summary, photo }) => ({ id, kind, title, date, author, summary, photo })),
    };
  }

  function searchObituaries(query, month = '') {
    const q = normalize(cleanText(query, 60));
    const ym = /^\d{4}-\d{2}$/.test(month ?? '') ? month : '';
    return data.deceased
      .filter((p) => p.published && (!q || normalize(p.name).includes(q)) && (!ym || (p.deathDate ?? '').startsWith(ym)))
      .sort((a, b) => (b.deathDate ?? '').localeCompare(a.deathDate ?? ''))
      .slice(0, ym ? 1000 : 60)
      .map(({ id, name, birthDate, deathDate, photo, epitaph }) => ({
        id, name, birthDate, deathDate, photo, epitaph,
        // Lists only advertise open streams; link-only ones stay on the tribute page.
        ceremonies: ceremoniesOf(id).map((c) => ({ ...c, stream: c.stream?.access === 'public' ? c.stream : null })),
      }));
  }

  function buried(query) {
    const q = normalize(cleanText(query, 60));
    if (q.length < 2) return [];
    return data.deceased
      .filter((p) => p.published && p.graveId && normalize(p.name).includes(q))
      .slice(0, 50)
      .map((p) => {
        const grave = find('graves', p.graveId);
        const cemetery = grave && find('cemeteries', grave.cemeteryId);
        const section = grave?.sectionId && find('sections', grave.sectionId);
        return {
          id: p.id, name: p.name, birthDate: p.birthDate, deathDate: p.deathDate, graveId: p.graveId,
          cemetery: cemetery?.name ?? '', place: grave ? [section?.name, grave.street, `número ${grave.number}`].filter(Boolean).join(', ') : '',
        };
      });
  }

  function article(id) {
    const found = find('articles', id);
    if (!found?.published) throw new ServiceError(404, 'Texto não encontrado');
    return found;
  }

  // The full record also holds what the family pays for upkeep and the sale price.
  const publicGrave = ({ id, cemeteryId, sectionId, street, number, lat, lng, accuracyM }) => ({ id, cemeteryId, sectionId, street, number, lat, lng, accuracyM });

  function tribute(id) {
    const person = publishedDeceased(id);
    if (!person) throw new ServiceError(404, 'Página não encontrada');
    const grave = person.graveId ? find('graves', person.graveId) : null;
    return {
      deceased: person,
      grave: grave && publicGrave(grave),
      section: grave?.sectionId ? find('sections', grave.sectionId) : null,
      cemetery: grave ? find('cemeteries', grave.cemeteryId) : null,
      ceremonies: ceremoniesOf(id),
      messages: publicMessages(data.messages, id),
      candles: candleCount(data.messages, id),
      offers: data.catalog.filter((i) => i.active && OFFER_KINDS.includes(i.kind)),
      url: tributeUrl(id),
    };
  }

  function graveDetails(id) {
    const grave = find('graves', id);
    if (!grave) throw new ServiceError(404, 'Jazigo não encontrado');
    return {
      grave: publicGrave(grave),
      cemetery: find('cemeteries', grave.cemeteryId),
      sections: data.sections.filter((s) => s.cemeteryId === grave.cemeteryId),
      deceased: data.deceased.filter((p) => p.published && p.graveId === id).map((p) => ({ id: p.id, name: p.name })),
    };
  }

  function cemeteryDetails(id) {
    const cemetery = find('cemeteries', id);
    if (!cemetery) throw new ServiceError(404, 'Cemitério não encontrado');
    const sections = data.sections.filter((s) => s.cemeteryId === id);
    const graves = new Map(data.graves.filter((g) => g.cemeteryId === id).map((g) => [g.id, g]));
    const buried = data.deceased
      .filter((p) => p.published && graves.has(p.graveId))
      .map((p) => {
        const grave = graves.get(p.graveId);
        return {
          id: p.id, name: p.name, birthDate: p.birthDate, deathDate: p.deathDate, graveId: grave.id, lat: grave.lat, lng: grave.lng,
          place: [sections.find((s) => s.id === grave.sectionId)?.name, grave.street, `número ${grave.number}`].filter(Boolean).join(', '),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    const occupied = new Set(data.deceased.map((p) => p.graveId));
    const forSale = [...graves.values()].filter((g) => g.forSaleCents && !occupied.has(g.id)).map((g) => ({
      id: g.id, lat: g.lat, lng: g.lng, priceCents: g.forSaleCents,
      place: [sections.find((s) => s.id === g.sectionId)?.name, g.street, `número ${g.number}`].filter(Boolean).join(', '),
    }));
    return { cemetery, sections, buried, forSale };
  }

  // Callers must rate-limit: this is the only check between a guess and the stream.
  function unlockStream(ceremonyId, password) {
    const ceremony = find('ceremonies', ceremonyId);
    if (!ceremony?.streamUrl || !publishedDeceased(ceremony.deceasedId)) throw new ServiceError(404, 'Transmissão não encontrada');
    if (ceremony.streamAccess === 'password' && String(password ?? '').trim() !== String(ceremony.streamPassword ?? '')) {
      throw new ServiceError(403, 'Senha incorreta. Confira com a família.');
    }
    const { state } = streamState(ceremony, clock());
    if (state !== 'live' && state !== 'replay') throw new ServiceError(409, 'A transmissão não está no ar agora.');
    if (state === 'live' && ceremony.streamPaused) throw new ServiceError(409, 'A transmissão está pausada a pedido da família. Tente de novo em instantes.');
    return { embed: embedFor(ceremony.streamUrl) };
  }

  // Callers must rate-limit. One answer for every miss, so a guess learns nothing about which CPFs exist.
  function memberLookup(cpf, birthDate) {
    const digits = onlyDigits(cpf);
    const member = digits.length === 11 && data.members.find((m) => m.cpf === digits && m.birthDate === String(birthDate ?? ''));
    if (!member) throw new ServiceError(404, 'Não encontramos um plano com esses dados. Confira o CPF e a data de nascimento do titular.');
    return memberView(member, find('catalog', member.planId), brasiliaDay(0, clock()));
  }

  function ceremonyFile(id) {
    const ceremony = find('ceremonies', id);
    const person = ceremony && publishedDeceased(ceremony.deceasedId);
    if (!person) throw new ServiceError(404, 'Não encontrado');
    return ceremonyIcs(ceremony, person, tributeUrl(person.id));
  }

  function createMessage(body) {
    const person = publishedDeceased(String(body.deceasedId));
    if (!person) throw new ServiceError(404, 'Página não encontrada');
    const kind = body.kind === 'candle' ? 'candle' : 'message';
    const author = cleanText(body.author, 60);
    const text = cleanText(body.text, kind === 'candle' ? 140 : 1000);
    if (!author) throw new ServiceError(400, 'Escreva seu nome');
    if (kind === 'message' && text.length < 2) throw new ServiceError(400, 'Escreva a mensagem');
    data.messages.push({ id: shortId(), deceasedId: person.id, kind, author, text, status: 'pending', createdAt: nowIso() });
    save();
    return { notice: kind === 'candle' ? 'Sua vela está acesa.' : 'Obrigado. A mensagem aparece depois que a família aprovar.' };
  }

  function orderDetails(body) {
    const order = orderTotal(data.catalog, String(body.itemId), body.qty ?? 1);
    const item = find('catalog', String(body.itemId));
    const deceasedId = body.deceasedId && publishedDeceased(String(body.deceasedId)) ? String(body.deceasedId) : null;
    const details = { ...order, deceasedId, cardText: cleanText(body.cardText, 120), ceremonyId: null, address: null, deliverBy: null };
    if (item.kind !== 'flowers') return details;

    const ceremony = body.ceremonyId ? find('ceremonies', String(body.ceremonyId)) : null;
    if (ceremony && publishedDeceased(ceremony.deceasedId)) {
      return { ...details, ceremonyId: ceremony.id, deceasedId: ceremony.deceasedId, deliverBy: ceremony.startsAt };
    }
    const address = cleanText(body.address, 200);
    if (address.length < 8) throw new ServiceError(400, 'Informe o endereço de entrega');
    return { ...details, address, deliverBy: body.deliverBy ? brasiliaToIso(String(body.deliverBy)) : null };
  }

  function planDetails(body) {
    const plan = find('catalog', String(body.planId));
    const simulation = simulatePlan(plan, body);
    const referrer = data.requests.find((r) => r.type === 'plan' && r.id === String(body.referralCode ?? '').toLowerCase());
    return {
      planId: plan.id,
      planName: plan.name,
      holderAge: Number(body.holderAge),
      dependents: Number(body.dependents ?? 0),
      referredBy: referrer ? { id: referrer.id, name: referrer.name } : null,
      ...simulation,
    };
  }

  const required = (value, message) => {
    if (!value) throw new ServiceError(400, message);
    return value;
  };

  function requestDetails(type, body) {
    switch (type) {
      case 'urgent':
        return {
          place: Object.hasOwn(URGENT_PLACES, body.place) ? body.place : 'other',
          hasPlan: ['yes', 'no', 'unknown'].includes(body.hasPlan) ? body.hasPlan : body.hasPlan === true ? 'yes' : 'unknown',
          deceasedName: cleanText(body.deceasedName, 120),
          notes: cleanText(body.notes, 500),
        };
      case 'quote':
        return { ...buildQuote(data.catalog, body), prepaid: body.prepaid === true };
      case 'petquote':
        return buildQuote(data.catalog, body, PET_KINDS);
      case 'plan':
        return planDetails(body);
      case 'order':
        return orderDetails(body);
      case 'mass':
        return {
          reason: Object.hasOwn(MASS_REASONS, body.reason) ? body.reason : 'soul',
          deceasedName: required(cleanText(body.deceasedName, 120), 'Informe o nome de quem vai ser lembrado'),
          massId: upcomingMasses().some((m) => m.id === String(body.massId)) ? String(body.massId) : null,
          email: cleanText(body.email, 120),
          message: cleanText(body.message, 500),
        };
      case 'reserve': {
        if (!find('rooms', String(body.roomId))) throw new ServiceError(400, 'Escolha a sala');
        const startsAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(body.startsAt ?? '') ? brasiliaToIso(body.startsAt) : null;
        if (!startsAt || Date.parse(startsAt) < clock() - 3600e3) throw new ServiceError(400, 'Informe a data e a hora do velório');
        return {
          roomId: String(body.roomId), startsAt,
          deceasedName: required(cleanText(body.deceasedName, 120), 'Informe o nome de quem faleceu'),
          funeralHome: required(cleanText(body.funeralHome, 120), 'Informe a funerária'),
          notes: cleanText(body.notes, 500),
        };
      }
      case 'contact':
        return {
          subject: Object.hasOwn(CONTACT_SUBJECTS, body.subject) ? body.subject : 'general',
          email: cleanText(body.email, 120),
          funeralHome: cleanText(body.funeralHome, 120),
          message: required(cleanText(body.message, 1500), 'Escreva a sua mensagem'),
        };
      case 'update': {
        if (!isValidCpf(body.cpf)) throw new ServiceError(400, 'CPF inválido');
        if (!isRealDate(body.birthDate)) throw new ServiceError(400, 'Data de nascimento inválida');
        const text = (key, max) => cleanText(body[key], max);
        return {
          cpf: onlyDigits(body.cpf), rg: text('rg', 20), birthDate: body.birthDate,
          civilStatus: Object.hasOwn(CIVIL_STATUS, body.civilStatus) ? body.civilStatus : null,
          profession: text('profession', 80), nationality: text('nationality', 60), birthplace: text('birthplace', 80),
          cep: onlyDigits(body.cep).slice(0, 8), street: required(text('street', 120), 'Informe o endereço'), number: text('number', 10),
          complement: text('complement', 60), district: text('district', 80), city: required(text('cityName', 80), 'Informe a cidade'),
          uf: /^[A-Z]{2}$/.test(String(body.uf ?? '').toUpperCase()) ? String(body.uf).toUpperCase() : '',
          email: text('email', 120), landline: text('landline', 20), contract: text('contract', 30),
        };
      }
      default:
        throw new ServiceError(400, 'Pedido inválido');
    }
  }

  function createRequest(body) {
    const type = String(body.type);
    const name = cleanText(body.name, 80);
    const phone = phoneE164(body.phone);
    if (name.length < 2) throw new ServiceError(400, 'Informe seu nome');
    if (!phone) throw new ServiceError(400, 'Informe um telefone com DDD');
    if (PRICED_TYPES.has(type) && Number(body.catalogVersion) !== data.meta.catalogVersion) {
      throw new ServiceError(409, 'Os preços foram atualizados agora há pouco. Recarregue a página para ver o valor novo.');
    }
    const details = requestDetails(type, body);
    const request = { id: shortId(), type, name, phone, city: cleanText(body.city, 80), details, status: 'new', createdAt: nowIso() };
    data.requests.push(request);
    save();

    const { referredBy, ...publicDetails } = details;
    return {
      id: request.id,
      type,
      details: publicDetails,
      referralUrl: type === 'plan' ? `${site.publicUrl}/planos?indicacao=${request.id}` : null,
      notice: NOTICES[type] ?? 'Pedido recebido. Vamos entrar em contato pelo telefone informado.',
    };
  }

  function requireCollection(collection) {
    if (!SCHEMAS[collection]) throw new ServiceError(404, 'Não encontrado');
  }

  function touch(collection) {
    if (collection === 'catalog') data.meta.catalogVersion += 1;
  }

  function createRecord(collection, input) {
    requireCollection(collection);
    const record = { id: shortId(), ...validateRecord(collection, input, exists, { allowDataImages }), createdAt: nowIso() };
    data[collection].push(record);
    touch(collection);
    save();
    return record;
  }

  function updateRecord(collection, id, input) {
    requireCollection(collection);
    const record = find(collection, id);
    if (!record) throw new ServiceError(404, 'Não encontrado');
    Object.assign(record, validateRecord(collection, input, exists, { allowDataImages }));
    touch(collection);
    save();
    return record;
  }

  function referencedBy(collection, id) {
    for (const [other, schema] of Object.entries(SCHEMAS)) {
      for (const [key, field] of Object.entries(schema.fields)) {
        if (field.type === 'ref' && field.collection === collection && data[other].some((r) => r[key] === id)) return schema.title;
      }
    }
    return null;
  }

  function deleteRecord(collection, id) {
    requireCollection(collection);
    if (!find(collection, id)) throw new ServiceError(404, 'Não encontrado');
    const usedBy = referencedBy(collection, id);
    if (usedBy) throw new ServiceError(409, `Não dá para apagar: ainda está ligado a ${usedBy.toLowerCase()}.`);
    data[collection] = data[collection].filter((r) => r.id !== id);
    if (collection === 'deceased') data.messages = data.messages.filter((m) => m.deceasedId !== id);
    touch(collection);
    save();
    return { ok: true };
  }

  // Callers must rate-limit. The last four phone digits stop a guessed protocol from showing anything.
  function trackRequest(protocol, phoneEnd) {
    const request = data.requests.find((r) => r.id === String(protocol ?? '').trim().toLowerCase());
    const digits = String(phoneEnd ?? '').replace(/\D/g, '');
    if (!request || !TRACKED_TYPES.includes(request.type) || digits.length !== 4 || !request.phone.endsWith(digits)) {
      throw new ServiceError(404, 'Não encontramos um atendimento com esse protocolo e telefone.');
    }
    return { protocol: request.id.toUpperCase(), type: request.type, stages: stagesFor(request), stage: request.stage ?? 0, canceled: request.status === 'canceled', updatedAt: request.stageAt ?? request.createdAt };
  }

  function setStage(id, stage) {
    const request = find('requests', id);
    if (!request || !TRACKED_TYPES.includes(request.type)) throw new ServiceError(404, 'Não encontrado');
    const n = Number(stage);
    if (!Number.isInteger(n) || n < 0 || n >= stagesFor(request).length) throw new ServiceError(400, 'Etapa inválida');
    request.stage = n;
    request.stageAt = nowIso();
    save();
    return request;
  }

  function setStatus(collection, id, status) {
    const allowed = REQUEST_STATUSES[collection];
    const record = allowed && find(collection, id);
    if (!record) throw new ServiceError(404, 'Não encontrado');
    if (!allowed.includes(status)) throw new ServiceError(400, 'Situação inválida');
    record.status = status;
    save();
    return record;
  }

  return {
    siteInfo,
    searchObituaries,
    tribute,
    graveDetails,
    cemeteryDetails,
    unlockStream,
    memberLookup,
    trackRequest,
    buried,
    article,
    setStage,
    ceremonyFile,
    createMessage,
    createRequest,
    createRecord,
    updateRecord,
    deleteRecord,
    setStatus,
  };
}
