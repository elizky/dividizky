import { formatCents, type Locale } from './parse';
import { anonGroupingNote, displayName, remainderNote, type Settlement } from './settle';

export function buildShareText(settlement: Settlement, locale: Locale): string {
  const fmt = (c: number) => formatCents(c, locale);
  const namedCount = settlement.parts.filter((p) => !p.anon).length;
  const anonCount = settlement.parts.filter((p) => p.anon).length;
  const shownEach =
    settlement.r > settlement.n - settlement.r ? settlement.base + 1 : settlement.base;

  const lines: string[] = [];
  lines.push('*Dividizky*', '');
  if (locale === 'en') {
    lines.push(`Total: ${fmt(settlement.total)}`);
    lines.push(
      `People: ${settlement.n} (${namedCount} named${anonCount ? `, ${anonCount} unnamed` : ''})`
    );
    lines.push(`Each person pays: ${fmt(shownEach)}`);
    lines.push('', '*Who pays whom*');
  } else {
    lines.push(`Total: ${fmt(settlement.total)}`);
    lines.push(
      `Personas: ${settlement.n} (${namedCount} con nombre${anonCount ? `, ${anonCount} sin nombre` : ''})`
    );
    lines.push(`Cada persona pone: ${fmt(shownEach)}`);
    lines.push('', '*Quién le paga a quién*');
  }

  if (settlement.payments.length === 0) {
    lines.push(
      locale === 'en' ? 'All settled: nobody owes anything.' : 'Están a mano: nadie le debe a nadie.'
    );
  } else {
    for (const p of settlement.payments) {
      const from = displayName(p.from, settlement.parts, locale);
      const to = displayName(p.to, settlement.parts, locale);
      lines.push(`• ${from} → ${to}: ${fmt(p.cents)}`);
    }
  }

  const rem = remainderNote(settlement, locale);
  const grouping = anonGroupingNote(settlement, locale);
  if (rem) lines.push('', rem);
  else if (grouping) lines.push('', grouping);

  lines.push('');
  lines.push(
    locale === 'en'
      ? 'Calculated with https://dividizky.izky.dev'
      : 'Calculado con https://dividizky.izky.dev'
  );
  return lines.join('\n');
}

export function settledCopy(locale: Locale): string {
  return locale === 'en'
    ? 'All settled: nobody owes anything.'
    : 'Están a mano: nadie le debe a nadie.';
}

export { formatCents };
