// Monthly plan price multiplier by the holder's age. Above the last band the plan is sold by phone only.
const AGE_BANDS = [
  { upTo: 50, factor: 1 },
  { upTo: 60, factor: 1.3 },
  { upTo: 70, factor: 1.7 },
  { upTo: 80, factor: 2.2 },
];

export const MAX_TRANSFER_KM = 3000;
export const MAX_ADDON_QTY = 10;

export function ageFactor(age) {
  const n = Number(age);
  if (!Number.isInteger(n) || n < 18) throw new Error('Informe a idade do titular (18 anos ou mais)');
  return AGE_BANDS.find((band) => n <= band.upTo)?.factor ?? null;
}

export function simulatePlan(plan, { holderAge, dependents = 0 }) {
  if (!plan || plan.kind !== 'plan' || !plan.active) throw new Error('Plano indisponível');
  const deps = Number(dependents);
  if (!Number.isInteger(deps) || deps < 0 || deps > (plan.maxDependents ?? 0)) {
    throw new Error(`Este plano aceita até ${plan.maxDependents ?? 0} dependentes`);
  }
  const factor = ageFactor(holderAge);
  if (factor === null) return { monthlyCents: null, byPhone: true, waitingDays: plan.waitingDays ?? 0 };
  const monthlyCents = Math.round(plan.priceCents * factor) + deps * (plan.dependentCents ?? 0);
  return { monthlyCents, byPhone: false, waitingDays: plan.waitingDays ?? 0 };
}

export const isIncluded = (pkg, addonId) => Boolean(pkg?.includedAddonIds?.includes(addonId));
export const isExcluded = (pkg, addonId) => Boolean(pkg?.excludedAddonIds?.includes(addonId));

const lineFor = (item, qty) => ({ id: item.id, name: item.name, unit: item.unit, qty, unitCents: item.priceCents, totalCents: item.priceCents * qty });

// Rebuilt on the server from catalog ids so a tampered total from the browser is never trusted.
export function buildQuote(catalog, { packageId, addons = {}, distanceKm = 0 }, { packageKind = 'package', addonKind = 'addon' } = {}) {
  const active = new Map(catalog.filter((i) => i.active).map((i) => [i.id, i]));
  const base = active.get(packageId);
  if (!base || base.kind !== packageKind) throw new Error(packageKind === 'package' ? 'Escolha um dos funerais' : 'Escolha uma das opções');

  const lines = [lineFor(base, 1)];
  // One item per group (e.g. a single stream option), counting what the package already includes.
  const all = new Map(catalog.map((i) => [i.id, i]));
  const groups = new Map((base.includedAddonIds ?? []).map((id) => all.get(id)).filter((i) => i?.group).map((i) => [i.group, i.name]));
  for (const [id, rawQty] of Object.entries(addons)) {
    const item = active.get(id);
    if (!item || item.kind !== addonKind) throw new Error('Item do orçamento indisponível');
    if (isIncluded(base, id)) throw new Error(`${item.name} já está incluso em ${base.name}`);
    if (isExcluded(base, id)) throw new Error(`${item.name} não combina com ${base.name}`);
    if (item.group && groups.has(item.group)) throw new Error(`Escolha só uma opção: ${groups.get(item.group)} ou ${item.name}`);
    if (item.group) groups.set(item.group, item.name);
    const qty = item.unit === 'km' ? Number(distanceKm) : Number(rawQty);
    const max = item.unit === 'km' ? MAX_TRANSFER_KM : MAX_ADDON_QTY;
    if (!Number.isInteger(qty) || qty < 1 || qty > max) {
      throw new Error(item.unit === 'km' ? 'Informe a distância do translado em km' : `Quantidade inválida em ${item.name}`);
    }
    lines.push(lineFor(item, qty));
  }
  return { lines, totalCents: lines.reduce((sum, l) => sum + l.totalCents, 0) };
}

export const ORDERABLE_KINDS = ['flowers', 'care', 'tribute', 'support', 'petplan', 'plot'];
export const PET_KINDS = { packageKind: 'petpackage', addonKind: 'petaddon' };
export const MAX_SPLIT_PEOPLE = 12;

export function orderTotal(catalog, itemId, qty) {
  const item = catalog.find((i) => i.id === itemId && i.active);
  if (!item || !ORDERABLE_KINDS.includes(item.kind)) throw new Error('Produto indisponível');
  const n = Number(qty);
  if (!Number.isInteger(n) || n < 1 || n > MAX_ADDON_QTY) throw new Error('Quantidade inválida');
  return { lines: [lineFor(item, n)], totalCents: item.priceCents * n };
}

// Splits a total among relatives; the first shares absorb the leftover cents so the parts always add up.
export function splitCents(totalCents, people) {
  const n = Number(people);
  if (!Number.isInteger(n) || n < 1 || n > MAX_SPLIT_PEOPLE) throw new Error(`Divida entre 1 e ${MAX_SPLIT_PEOPLE} pessoas`);
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}
