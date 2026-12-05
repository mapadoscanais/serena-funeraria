// Plan members: identity checks and the view a member sees after logging in with CPF and birth date.

export const onlyDigits = (value) => String(value ?? '').replace(/\D/g, '');

export function isValidCpf(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const check = (length) => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return check(9) === Number(cpf[9]) && check(10) === Number(cpf[10]);
}

const PIX_PATTERNS = [
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/, // e-mail
  /^\+55\d{10,11}$/, // celular
  /^\d{11}$|^\d{14}$/, // CPF ou CNPJ
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, // chave aleatória
];

export const isValidPixKey = (value) => PIX_PATTERNS.some((re) => re.test(String(value ?? '').trim()));

export function isRealDate(ymd) {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(ymd ?? '') ? Date.parse(`${ymd}T00:00:00Z`) : NaN;
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(ymd);
}

const addDays = (date, days) => new Date(Date.parse(date) + days * 86400e3).toISOString().slice(0, 10);
const maskCpf = (cpf) => `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;

// Dependents are typed in the painel as "Nome; data de entrada (aaaa-mm-dd)", one per line.
export function parseDependents(text) {
  return String(text ?? '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name, joined] = line.split(';').map((part) => part.trim());
    return { name, joined: isRealDate(joined) ? joined : null };
  });
}

export function memberView(member, plan, today) {
  const waiting = plan?.waitingDays ?? 0;
  const coveredFrom = (joined) => (joined ? addDays(joined, waiting) : null);
  return {
    name: member.name,
    number: member.number,
    cpf: maskCpf(onlyDigits(member.cpf)),
    plan: plan ? { name: plan.name, includes: plan.includes } : null,
    startDate: member.startDate,
    coveredFrom: coveredFrom(member.startDate),
    dependents: parseDependents(member.dependents).map((d) => ({ name: d.name, coveredFrom: coveredFrom(d.joined) })),
    paidUntil: member.paidUntil,
    upToDate: Boolean(member.paidUntil) && member.paidUntil >= today,
  };
}
