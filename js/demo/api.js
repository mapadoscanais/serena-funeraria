import { createService, ServiceError } from '../shared/service.js';
import { seedData } from '../shared/seed.js';
import { parseImageDataUrl } from '../shared/schema.js';
import { BASE } from '../ui.js';

const STORAGE_KEY = 'funeraria-demo-v6';
const ADMIN_KEY = 'funeraria-demo-admin';
const DEMO_PASSWORD = 'demo';
// Browser storage holds about 5 MB, so demo uploads stay small.
const DEMO_UPLOAD_BYTES = 1.5 * 1024 * 1024;
// The sample dates count from the first visit, so an old copy shows wakes that already passed.
const SEED_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Date.now() - saved?.meta?.seededAt < SEED_MAX_AGE_MS) return saved;
  } catch {
    // Corrupt or blocked storage: start again from the sample data.
  }
  return seedData();
}

const data = load();

// Another tab saved or reset the demo: reload so this one does not write over it.
window.addEventListener('storage', (e) => { if (e.key === STORAGE_KEY) location.reload(); });

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new ServiceError(507, 'O espaço da demonstração neste aparelho acabou. Use "Restaurar exemplo".');
  }
}

const service = createService({
  data,
  save,
  allowDataImages: true,
  site: {
    brand: document.documentElement.dataset.brand ?? document.title,
    tagline: 'Funerária e planos de assistência familiar',
    phone: '',
    whatsapp: '',
    city: '',
    publicUrl: `${location.origin}${BASE}`,
  },
});

const isAdmin = () => sessionStorage.getItem(ADMIN_KEY) === '1';

function route(url, method, body) {
  const { pathname, searchParams } = new URL(url, location.origin);
  let match;

  if (method === 'GET') {
    if (pathname === '/api/site') return service.siteInfo();
    if (pathname === '/api/obituaries') return service.searchObituaries(searchParams.get('q'), searchParams.get('mes'));
    if (pathname === '/api/buried') return service.buried(searchParams.get('q'));
    if ((match = /^\/api\/articles\/([a-z0-9]+)$/.exec(pathname))) return service.article(match[1]);
    if ((match = /^\/api\/tributes\/([a-z0-9]+)$/.exec(pathname))) return service.tribute(match[1]);
    if ((match = /^\/api\/graves\/([a-z0-9]+)$/.exec(pathname))) return service.graveDetails(match[1]);
    if ((match = /^\/api\/cemeteries\/([a-z0-9]+)$/.exec(pathname))) return service.cemeteryDetails(match[1]);
  }
  if (method === 'POST' && pathname === '/api/messages') return service.createMessage(body);
  if (method === 'POST' && pathname === '/api/requests') return service.createRequest(body);
  if (method === 'POST' && pathname === '/api/track') return service.trackRequest(body?.protocol, body?.phoneEnd);
  if (method === 'POST' && pathname === '/api/members') return service.memberLookup(body?.cpf, body?.birthDate);
  if (method === 'POST' && (match = /^\/api\/streams\/([a-z0-9]+)$/.exec(pathname))) return service.unlockStream(match[1], body?.password);

  if (pathname === '/api/session') {
    if (method === 'DELETE') {
      sessionStorage.removeItem(ADMIN_KEY);
      return { ok: true };
    }
    if (body?.password !== DEMO_PASSWORD) throw new ServiceError(401, 'Senha incorreta');
    sessionStorage.setItem(ADMIN_KEY, '1');
    return { ok: true };
  }

  if (!pathname.startsWith('/api/admin/')) throw new ServiceError(404, 'Não encontrado');
  if (!isAdmin()) throw new ServiceError(401, 'Entre com a senha do painel');

  if (pathname === '/api/admin/data') return structuredClone(data);
  if (pathname === '/api/admin/uploads') {
    parseImageDataUrl(body?.dataUrl, DEMO_UPLOAD_BYTES);
    return { url: body.dataUrl };
  }
  if ((match = /^\/api\/admin\/(messages|requests)\/([a-z0-9]+)$/.exec(pathname)) && method === 'PATCH') {
    if (match[1] === 'requests' && body?.stage !== undefined) return service.setStage(match[2], body.stage);
    return service.setStatus(match[1], match[2], body?.status);
  }
  match = /^\/api\/admin\/([a-z]+)(?:\/([a-z0-9]+))?$/.exec(pathname);
  if (match && method === 'POST' && !match[2]) return service.createRecord(match[1], body);
  if (match && method === 'PUT' && match[2]) return service.updateRecord(match[1], match[2], body);
  if (match && method === 'DELETE' && match[2]) return service.deleteRecord(match[1], match[2]);
  throw new ServiceError(404, 'Não encontrado');
}

export async function demoApi(url, { method = 'GET', body } = {}) {
  try {
    // Copies on the way in and out, so views never touch the stored data, like a real network call.
    return structuredClone(route(url, method, body ? structuredClone(body) : undefined));
  } catch (err) {
    const failure = new Error(err instanceof ServiceError || err.constructor === Error ? err.message : 'Não foi possível concluir. Tente de novo.');
    failure.status = err.status ?? 400;
    if (!(err instanceof ServiceError) && err.constructor !== Error) console.error(err);
    throw failure;
  }
}

export const demoIcs = (ceremonyId) => service.ceremonyFile(ceremonyId);

export function resetDemo() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(ADMIN_KEY);
}
