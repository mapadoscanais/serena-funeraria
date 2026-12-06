import { CEREMONY_LABELS } from './tribute.js';
import { brasiliaToIso, cleanText } from './format.js';
import { isValidLatLng } from './geo.js';
import { STREAM_ACCESS, REPLAY_DAYS } from './stream.js';
import { isValidCpf, isValidPixKey, isRealDate, onlyDigits, parseDependents } from './members.js';

export const CATALOG_KINDS = {
  plan: 'Plano funerário',
  package: 'Funeral completo',
  addon: 'Item do funeral',
  flowers: 'Flores e coroas',
  care: 'Cuidado do jazigo',
  tribute: 'Homenagem online',
  support: 'Apoio depois da despedida',
  plot: 'Jazigo',
  petpackage: 'Pet: cremação',
  petaddon: 'Pet: item da despedida',
  petplan: 'Pet: plano',
};

export const PRICE_UNITS = { once: 'por serviço', month: 'por mês', year: 'por ano', km: 'por km' };

export const SCHEMAS = {
  deceased: {
    title: 'Falecidos',
    fields: {
      name: { label: 'Nome completo', type: 'text', max: 120, required: true },
      birthDate: { label: 'Nascimento', type: 'date' },
      deathDate: { label: 'Falecimento', type: 'date' },
      photo: { label: 'Foto', type: 'image' },
      epitaph: { label: 'Frase de homenagem', type: 'text', max: 160 },
      bio: { label: 'História', type: 'longText', max: 4000 },
      graveId: { label: 'Jazigo', type: 'ref', collection: 'graves' },
      premium: { label: 'Homenagem completa (mostra a galeria)', type: 'bool' },
      gallery: { label: 'Galeria de fotos (até 12)', type: 'gallery', max: 12 },
      published: { label: 'Página pública no ar', type: 'bool' },
      familyPix: { label: 'Chave Pix para ajudar a família (só se a família pedir)', type: 'pix' },
      familyPixName: { label: 'Nome de quem recebe o Pix', type: 'text', max: 80 },
    },
  },
  ceremonies: {
    title: 'Velório e sepultamento',
    fields: {
      deceasedId: { label: 'Falecido', type: 'ref', collection: 'deceased', required: true },
      kind: { label: 'Tipo', type: 'choice', options: CEREMONY_LABELS, required: true },
      startsAt: { label: 'Data e hora (Brasília)', type: 'datetime', required: true },
      durationMin: { label: 'Duração em minutos', type: 'number', min: 10, max: 1440 },
      place: { label: 'Local', type: 'text', max: 200, required: true },
      roomId: { label: 'Sala de velório', type: 'ref', collection: 'rooms' },
      lat: { label: 'Latitude do local', type: 'lat' },
      lng: { label: 'Longitude do local', type: 'lng' },
      streamUrl: { label: 'Link da transmissão ao vivo (YouTube, Vimeo ou outro)', type: 'url' },
      streamAccess: { label: 'Quem pode assistir', type: 'choice', options: STREAM_ACCESS },
      streamPassword: { label: 'Senha da transmissão (se for com senha)', type: 'text', max: 40 },
      replayDays: { label: 'Gravação depois da cerimônia', type: 'choice', options: REPLAY_DAYS },
      liveWall: { label: 'Mostrar o mural de mensagens junto da transmissão', type: 'bool' },
      streamPaused: { label: 'Transmissão pausada a pedido da família (marque e salve para tirar o vídeo da tela na hora)', type: 'bool' },
    },
  },
  graves: {
    title: 'Jazigos',
    fields: {
      cemeteryId: { label: 'Cemitério', type: 'ref', collection: 'cemeteries', required: true },
      sectionId: { label: 'Quadra', type: 'ref', collection: 'sections' },
      street: { label: 'Rua ou alameda', type: 'text', max: 60 },
      number: { label: 'Número', type: 'text', max: 20, required: true },
      lat: { label: 'Latitude', type: 'lat', required: true },
      lng: { label: 'Longitude', type: 'lng', required: true },
      accuracyM: { label: 'Precisão da marcação em metros', type: 'number', min: 0, max: 5000 },
      careUntil: { label: 'Manutenção paga até', type: 'date' },
      forSaleCents: { label: 'À venda por (R$, deixe vazio se não estiver à venda)', type: 'money' },
    },
  },
  sections: {
    title: 'Quadras',
    fields: {
      cemeteryId: { label: 'Cemitério', type: 'ref', collection: 'cemeteries', required: true },
      name: { label: 'Nome da quadra', type: 'text', max: 60, required: true },
      polygon: { label: 'Desenho da quadra', type: 'polygon' },
    },
  },
  cemeteries: {
    title: 'Cemitérios',
    fields: {
      name: { label: 'Nome', type: 'text', max: 120, required: true },
      address: { label: 'Endereço', type: 'text', max: 200 },
      lat: { label: 'Latitude do portão principal', type: 'lat', required: true },
      lng: { label: 'Longitude do portão principal', type: 'lng', required: true },
      hours: { label: 'Horário de visita', type: 'text', max: 160 },
      rules: { label: 'Regras e avisos (um por linha)', type: 'longText', max: 1500 },
      outline: { label: 'Contorno do cemitério', type: 'polygon' },
      pois: { label: 'Portões e serviços', type: 'pois' },
      paths: { label: 'Ruas internas', type: 'paths' },
      overlay: { label: 'Planta por cima do mapa', type: 'overlay' },
    },
  },
  rooms: {
    title: 'Salas de velório',
    fields: {
      name: { label: 'Nome da sala', type: 'text', max: 60, required: true },
      tier: { label: 'Categoria', type: 'choice', options: { standard: 'Standard', premium: 'Premium' }, required: true },
      summary: { label: 'Resumo', type: 'text', max: 160 },
      features: { label: 'O que a sala tem (um item por linha)', type: 'longText', max: 1500 },
      capacity: { label: 'Pessoas sentadas', type: 'number', min: 0, max: 1000 },
      photo: { label: 'Foto', type: 'image' },
    },
  },
  masses: {
    title: 'Missas',
    fields: {
      title: { label: 'Título', type: 'text', max: 100, required: true },
      startsAt: { label: 'Data e hora (Brasília)', type: 'datetime', required: true },
      place: { label: 'Local', type: 'text', max: 160, required: true },
      notes: { label: 'Observação', type: 'text', max: 200 },
    },
  },
  articles: {
    title: 'Artigos e notícias',
    fields: {
      kind: { label: 'Tipo', type: 'choice', options: { article: 'Artigo', news: 'Notícia' }, required: true },
      title: { label: 'Título', type: 'text', max: 140, required: true },
      date: { label: 'Data', type: 'date', required: true },
      author: { label: 'Autor ou fonte', type: 'text', max: 100 },
      summary: { label: 'Resumo', type: 'text', max: 240 },
      body: { label: 'Texto (parágrafos separados por linha em branco)', type: 'longText', max: 12000, required: true },
      photo: { label: 'Foto', type: 'image' },
      published: { label: 'Publicado', type: 'bool' },
    },
  },
  info: {
    title: 'Dados da empresa',
    fields: {
      about: { label: 'Quem somos', type: 'longText', max: 3000 },
      structure: { label: 'Estrutura (um item por linha)', type: 'longText', max: 2000 },
      address: { label: 'Endereço', type: 'text', max: 200 },
      officeHours: { label: 'Horário da administração', type: 'text', max: 200 },
      dutyHours: { label: 'Plantão', type: 'text', max: 200 },
      visitHours: { label: 'Horário de visita', type: 'text', max: 200 },
      phone: { label: 'Telefone', type: 'text', max: 30 },
      whatsapp: { label: 'WhatsApp com DDD', type: 'text', max: 30 },
      email: { label: 'E-mail', type: 'text', max: 120 },
      instagram: { label: 'Instagram (link)', type: 'url' },
      facebook: { label: 'Facebook (link)', type: 'url' },
      legalName: { label: 'Razão social e CNPJ', type: 'text', max: 200 },
      gallery: { label: 'Galeria de fotos (até 24)', type: 'gallery', max: 24 },
    },
  },
  members: {
    title: 'Associados',
    fields: {
      name: { label: 'Nome do titular', type: 'text', max: 120, required: true },
      cpf: { label: 'CPF do titular', type: 'cpf', required: true },
      birthDate: { label: 'Nascimento do titular', type: 'date', required: true },
      number: { label: 'Número do contrato', type: 'text', max: 20, required: true },
      planId: { label: 'Plano', type: 'ref', collection: 'catalog', required: true },
      startDate: { label: 'Entrada no plano', type: 'date', required: true },
      dependents: { label: 'Dependentes (um por linha: nome; data de entrada aaaa-mm-dd)', type: 'longText', max: 2000 },
      paidUntil: { label: 'Mensalidades pagas até', type: 'date' },
    },
  },
  catalog: {
    title: 'Planos e produtos',
    fields: {
      kind: { label: 'Tipo', type: 'choice', options: CATALOG_KINDS, required: true },
      name: { label: 'Nome', type: 'text', max: 100, required: true },
      summary: { label: 'Resumo', type: 'text', max: 160 },
      includes: { label: 'O que inclui (um item por linha)', type: 'longText', max: 1500 },
      priceCents: { label: 'Preço (R$)', type: 'money', required: true },
      unit: { label: 'Cobrança', type: 'choice', options: PRICE_UNITS, required: true },
      dependentCents: { label: 'Valor por dependente (R$, só planos)', type: 'money' },
      maxDependents: { label: 'Máximo de dependentes (só planos)', type: 'number', min: 0, max: 20 },
      waitingDays: { label: 'Carência em dias (só planos)', type: 'number', min: 0, max: 365 },
      group: { label: 'Grupo de escolha única (itens do mesmo grupo não vão juntos, ex.: transmissão)', type: 'text', max: 30 },
      includedAddonIds: { label: 'Itens já inclusos (funerais e cremação pet)', type: 'refList', collection: 'catalog', kind: ['addon', 'petaddon'], max: 30 },
      excludedAddonIds: { label: 'Itens que não combinam com esta opção (ex.: pingente na cremação coletiva)', type: 'refList', collection: 'catalog', kind: ['addon', 'petaddon'], max: 30 },
      photo: { label: 'Foto', type: 'image' },
      featured: { label: 'Destaque', type: 'bool' },
      active: { label: 'À venda', type: 'bool' },
    },
  },
};

const UPLOAD_RE = /^\/uploads\/[a-z0-9]+\.(jpg|png|webp)$/;
const PUBLIC_IMAGE_RE = /^(\/uploads\/[a-z0-9]+|\/img\/[a-z0-9-]+)\.(jpg|png|webp)$/;
const DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function parsePolygon(value, label) {
  const ok = Array.isArray(value) && value.length <= 200 && (value.length === 0 || value.length >= 3) &&
    value.every((p) => Array.isArray(p) && isValidLatLng(p[0], p[1]));
  if (!ok) throw new Error(`${label} inválido`);
  return value.map(([lat, lng]) => [Number(lat), Number(lng)]);
}

// The overlay is axis-aligned (no rotation); a rotated plan needs a rotatable image layer.
function parseOverlay(value, label, options) {
  const urlOk = UPLOAD_RE.test(value?.url) || (options.allowDataImages && DATA_IMAGE_RE.test(value?.url));
  const ok = value && urlOk && Array.isArray(value.sw) && Array.isArray(value.ne) &&
    isValidLatLng(value.sw[0], value.sw[1]) && isValidLatLng(value.ne[0], value.ne[1]);
  if (!ok) throw new Error(`${label} inválida`);
  const opacity = Number(value.opacity);
  return { url: value.url, sw: value.sw.map(Number), ne: value.ne.map(Number), opacity: opacity >= 0 && opacity <= 1 ? opacity : 0.6 };
}

export const POI_KINDS = {
  gate: 'Portão',
  office: 'Administração',
  chapel: 'Capela',
  restroom: 'Banheiro',
  water: 'Torneira',
  parking: 'Estacionamento',
  flowers: 'Floricultura',
  landmark: 'Referência',
};

function parsePois(value, label) {
  if (!Array.isArray(value) || value.length > 60) throw new Error(`${label} inválidos`);
  return value.map((p) => {
    if (!Object.hasOwn(POI_KINDS, p?.kind) || !isValidLatLng(p.lat, p.lng)) throw new Error(`${label} inválidos`);
    return { kind: p.kind, name: cleanText(p.name, 80) || POI_KINDS[p.kind], lat: Number(p.lat), lng: Number(p.lng) };
  });
}

// Imported, not drawn by hand: crossings must share an exact vertex for routing.
function parsePaths(value, label) {
  if (!Array.isArray(value) || value.length > 500) throw new Error(`${label} inválidas`);
  return value.map((p) => {
    const line = p?.line;
    const ok = Array.isArray(line) && line.length >= 2 && line.length <= 300 && line.every((q) => Array.isArray(q) && isValidLatLng(q[0], q[1]));
    if (!ok) throw new Error(`${label} inválidas`);
    return { name: cleanText(p.name, 60), line: line.map(([lat, lng]) => [Number(lat), Number(lng)]) };
  });
}

function parseField(field, value, exists, options) {
  const isImage = (v) => PUBLIC_IMAGE_RE.test(String(v)) || (options.allowDataImages && DATA_IMAGE_RE.test(String(v)));
  switch (field.type) {
    case 'text':
    case 'longText': {
      const text = cleanText(value, field.max);
      if (field.required && !text) throw new Error(`Preencha: ${field.label}`);
      return text;
    }
    case 'lat':
    case 'lng': {
      const n = Number(value);
      const limit = field.type === 'lat' ? 90 : 180;
      if (!Number.isFinite(n) || Math.abs(n) > limit) throw new Error(`${field.label} inválida`);
      return n;
    }
    case 'number': {
      const n = Number(value);
      if (!Number.isFinite(n) || n < field.min || n > field.max) throw new Error(`${field.label} inválido`);
      return n;
    }
    case 'money': {
      // "4.900" would be read as R$ 4,90.
      if (/[.,]\d{3}$/.test(String(value).trim())) throw new Error(`${field.label}: escreva sem ponto de milhar, ex.: 4900,00`);
      const cents = Math.round(Number(String(value).replace(',', '.')) * 100);
      if (!Number.isFinite(cents) || cents < 0) throw new Error(`${field.label} inválido`);
      return cents;
    }
    case 'bool':
      return value === true || value === 'true' || value === 'on';
    case 'date':
      if (!isRealDate(value)) throw new Error(`${field.label} inválida`);
      return value;
    case 'datetime':
      return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? brasiliaToIso(value) : new Date(value).toISOString();
    case 'choice':
      if (!Object.hasOwn(field.options, value)) throw new Error(`${field.label} inválido`);
      return value;
    case 'ref':
      if (!exists(field.collection, String(value))) throw new Error(`${field.label} não encontrado`);
      return String(value);
    case 'url': {
      const url = cleanText(value, 500);
      // The sample ceremonies point at a local still instead of a real stream.
      if (!/^https:\/\/\S+$/.test(url) && !/^\/img\/[a-z0-9-]+\.jpg$/.test(url)) throw new Error(`${field.label}: use um link que começa com https://`);
      return url;
    }
    case 'image':
      if (!isImage(value)) throw new Error(`${field.label} inválida`);
      return String(value);
    case 'gallery':
      if (!Array.isArray(value) || value.length > field.max || !value.every(isImage)) {
        throw new Error(`${field.label}: fotos inválidas`);
      }
      return value.map(String);
    case 'refList':
      if (!Array.isArray(value) || value.length > field.max || !value.every((id) => exists(field.collection, String(id)))) {
        throw new Error(`${field.label}: item não encontrado`);
      }
      return [...new Set(value.map(String))];
    case 'cpf':
      if (!isValidCpf(value)) throw new Error(`${field.label} inválido`);
      return onlyDigits(value);
    case 'pix': {
      const key = cleanText(value, 77);
      if (!isValidPixKey(key)) throw new Error(`${field.label}: use e-mail, celular com +55, CPF, CNPJ ou chave aleatória`);
      return key;
    }
    case 'polygon':
      return parsePolygon(value, field.label);
    case 'overlay':
      return parseOverlay(value, field.label, options);
    case 'pois':
      return parsePois(value, field.label);
    case 'paths':
      return parsePaths(value, field.label);
    default:
      throw new Error(`Campo desconhecido: ${field.label}`);
  }
}

// allowDataImages is only for the in-browser demo, which has no upload folder.
export function validateRecord(collection, input, exists = () => true, options = {}) {
  const schema = SCHEMAS[collection];
  if (!schema) throw new Error('Cadastro desconhecido');
  const record = {};
  for (const [key, field] of Object.entries(schema.fields)) {
    const value = input?.[key];
    if (value === undefined || value === null || value === '') {
      if (field.required) throw new Error(`Preencha: ${field.label}`);
      record[key] = field.type === 'bool' ? false : null;
      continue;
    }
    record[key] = parseField(field, value, exists, options);
  }
  if ('lat' in record && (record.lat == null) !== (record.lng == null)) throw new Error('Preencha latitude e longitude juntas');
  if (record.dependents && parseDependents(record.dependents).some((d) => !d.name || !d.joined)) {
    throw new Error('Dependentes: escreva um por linha, no formato nome; aaaa-mm-dd');
  }
  if (record.familyPix && !record.familyPixName) throw new Error('Informe o nome de quem recebe o Pix');
  if (record.streamAccess === 'password' && !record.streamPassword) throw new Error('Defina a senha da transmissão');
  return record;
}

const MAGIC_BYTES = { jpeg: '\xFF\xD8\xFF', png: '\x89PNG', webp: 'RIFF' };

export function parseImageDataUrl(dataUrl, maxBytes = 6 * 1024 * 1024) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!match) throw new Error('Envie uma imagem JPG, PNG ou WEBP');
  const [, type, base64] = match;
  if (Math.floor((base64.length * 3) / 4) > maxBytes) throw new Error('Imagem grande demais');
  if (!atob(base64.slice(0, 16)).startsWith(MAGIC_BYTES[type])) throw new Error('Arquivo de imagem inválido');
  return { extension: type === 'jpeg' ? 'jpg' : type, base64 };
}
