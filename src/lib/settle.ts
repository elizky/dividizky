import { formatCents, type Locale } from './parse';

export type PersonInput = { name: string; cents: number };

export type Part = {
  id: string;
  name: string | null;
  anon: boolean;
  order: number;
  paid: number;
  share: number;
  balance: number;
};

export type Payment = {
  from: Part;
  to: Part;
  cents: number;
};

export type Settlement = {
  total: number;
  n: number;
  base: number;
  r: number;
  parts: Part[];
  payments: Payment[];
};

export function settle(people: PersonInput[], anon: number): Settlement {
  const total = people.reduce((a, p) => a + p.cents, 0);
  const n = people.length + anon;
  if (n <= 0) {
    return { total, n: 0, base: 0, r: 0, parts: [], payments: [] };
  }
  const base = Math.floor(total / n);
  const r = total % n;
  const parts: Part[] = people.map((p, i) => ({
    id: 'p' + i,
    name: p.name,
    anon: false,
    order: i,
    paid: p.cents,
    share: 0,
    balance: 0,
  }));
  for (let k = 0; k < anon; k++) {
    parts.push({
      id: 'a' + k,
      name: null,
      anon: true,
      order: people.length + k,
      paid: 0,
      share: 0,
      balance: 0,
    });
  }
  parts.forEach((p, i) => {
    p.share = base + (i < r ? 1 : 0);
    p.balance = p.paid - p.share;
  });
  const debtors = parts
    .filter((p) => p.balance < 0)
    .map((p) => ({ ...p, bal: -p.balance }))
    .sort((a, b) => b.bal - a.bal || a.order - b.order);
  const creditors = parts
    .filter((p) => p.balance > 0)
    .map((p) => ({ ...p, bal: p.balance }))
    .sort((a, b) => b.bal - a.bal || a.order - b.order);
  const payments: Payment[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amt = Math.min(d.bal, c.bal);
    if (amt > 0) payments.push({ from: d, to: c, cents: amt });
    d.bal -= amt;
    c.bal -= amt;
    if (d.bal === 0) i++;
    if (c.bal === 0) j++;
  }
  return { total, n, base, r, parts, payments };
}

export function displayName(part: Pick<Part, 'name' | 'anon' | 'order'>, parts: Part[], locale: Locale): string {
  const someone = locale === 'en' ? 'Someone' : 'Alguien';
  if (part.anon) {
    const anons = parts.filter((p) => p.anon);
    if (anons.length <= 1) return someone;
    const idx = anons.findIndex((p) => p.order === part.order) + 1;
    return `${someone} (${idx})`;
  }
  const name = part.name ?? '';
  const same = parts.filter((p) => !p.anon && p.name === name);
  if (same.length <= 1) return name;
  const idx = same.findIndex((p) => p.order === part.order) + 1;
  return `${name} (${idx})`;
}

export function remainderNote(settlement: Settlement, locale: Locale): string | null {
  if (settlement.r === 0 || settlement.n === 0) return null;
  const fmt = (c: number) => formatCents(c, locale);
  const named = settlement.parts.filter((p) => !p.anon);
  const extra = named.filter((p) => p.share === settlement.base + 1);
  const baseOnly = settlement.parts.filter((p) => p.share === settlement.base);
  const extraNames = extra.map((p) => displayName(p, settlement.parts, locale));
  const baseNames = baseOnly.map((p) => displayName(p, settlement.parts, locale));
  const joinNames = (names: string[]) => {
    if (names.length === 0) return '';
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} ${locale === 'en' ? 'and' : 'y'} ${names[1]}`;
    return `${names.slice(0, -1).join(', ')} ${locale === 'en' ? 'and' : 'y'} ${names[names.length - 1]}`;
  };
  if (locale === 'en') {
    const extraBit =
      extraNames.length === 0
        ? ''
        : extraNames.length === 1
          ? `${extraNames[0]} pays ${fmt(settlement.base + 1)}`
          : `${joinNames(extraNames)} pay ${fmt(settlement.base + 1)}`;
    const baseBit =
      baseNames.length === 0
        ? ''
        : `${joinNames(baseNames)} ${baseNames.length === 1 ? 'pays' : 'pay'} ${fmt(settlement.base)}`;
    const who = [extraBit, baseBit].filter(Boolean).join(', and ');
    return `${fmt(settlement.total)} ÷ ${settlement.n} is not exact: ${who}.`;
  }
  const extraBit =
    extraNames.length === 0
      ? ''
      : extraNames.length === 1
        ? `${extraNames[0]} pone ${fmt(settlement.base + 1)}`
        : `${joinNames(extraNames)} ponen ${fmt(settlement.base + 1)}`;
  const baseBit =
    baseNames.length === 0
      ? ''
      : `${joinNames(baseNames)} ${baseNames.length === 1 ? 'pone' : ''} ${fmt(settlement.base)}`.replace(
          '  ',
          ' '
        );
  const who = extraBit && baseBit ? `${extraBit}, y ${baseBit}` : extraBit || baseBit;
  return `${fmt(settlement.total)} ÷ ${settlement.n} no da exacto: ${who}.`;
}

export function anonGroupingNote(settlement: Settlement, locale: Locale): string | null {
  if (settlement.r !== 0) return null;
  const anons = settlement.parts.filter((p) => p.anon);
  if (anons.length === 0) return null;
  const amount = formatCents(anons[0].share, locale);
  if (locale === 'en') {
    return anons.length === 1
      ? `1 unnamed person pays ${amount}`
      : `${anons.length} unnamed people pay ${amount} each.`;
  }
  return anons.length === 1
    ? `1 persona sin nombre pone ${amount}`
    : `${anons.length} personas sin nombre ponen ${amount} cada una.`;
}

export function settlementInvariants(s: Settlement): {
  sharesSumToTotal: boolean;
  debtsCovered: boolean;
  creditsCovered: boolean;
  noSelfPay: boolean;
  noNonPositive: boolean;
} {
  const paidBy: Record<string, number> = {};
  const gotBy: Record<string, number> = {};
  for (const p of s.payments) {
    paidBy[p.from.id] = (paidBy[p.from.id] || 0) + p.cents;
    gotBy[p.to.id] = (gotBy[p.to.id] || 0) + p.cents;
  }
  const debtsCovered = s.parts.every((p) => {
    if (p.balance < 0) return (paidBy[p.id] || 0) === -p.balance;
    if (p.balance > 0) return (gotBy[p.id] || 0) === p.balance;
    return !(paidBy[p.id] || gotBy[p.id]);
  });
  return {
    sharesSumToTotal: s.parts.reduce((a, p) => a + p.share, 0) === s.total,
    debtsCovered,
    creditsCovered: debtsCovered,
    noSelfPay: s.payments.every((p) => p.from.id !== p.to.id),
    noNonPositive: s.payments.every((p) => p.cents > 0),
  };
}
