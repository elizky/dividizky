import type { Locale } from './locale';

export type { Locale };

export type ParseError =
  | 'empty'
  | 'negative'
  | 'invalid'
  | 'decimals'
  | 'tooBig'
  | 'tooLong'
  | 'integer';

export type ParseAmountResult = { ok: true; cents: number } | { ok: false; error: ParseError };
export type ParseCountResult = { ok: true; n: number } | { ok: false; error: ParseError };
export type ParseNameResult = { ok: true; name: string } | { ok: false; error: ParseError };

export function parseAmount(raw: unknown, locale: Locale): ParseAmountResult {
  if (raw == null) return { ok: false, error: 'empty' };
  let s = String(raw)
    .normalize('NFKC')
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .trim();
  if (s === '') return { ok: false, error: 'empty' };
  s = s.replace(/^(ars|\$)\s*/i, '').replace(/\s*(ars)$/i, '').trim();
  s = s.replace(/\s+/g, '');
  if (s === '') return { ok: false, error: 'empty' };
  if (/^-/.test(s)) return { ok: false, error: 'negative' };
  if (!/^[\d.,]+$/.test(s)) return { ok: false, error: 'invalid' };
  if (!/\d/.test(s)) return { ok: false, error: 'invalid' };

  const dec = locale === 'en' ? '.' : ',';
  const thou = locale === 'en' ? ',' : '.';
  const thouGroup = thou === '.' ? /^\d{1,3}(\.\d{3})+$/ : /^\d{1,3}(,\d{3})+$/;

  let intPart: string;
  let fracPart = '';
  const decCount = s.split(dec).length - 1;
  const thouCount = s.split(thou).length - 1;

  if (decCount > 1) return { ok: false, error: 'invalid' };
  if (decCount === 1) {
    const i = s.indexOf(dec);
    intPart = s.slice(0, i);
    fracPart = s.slice(i + 1);
    if (fracPart.includes(thou)) return { ok: false, error: 'invalid' };
    if (intPart.includes(thou) && !thouGroup.test(intPart)) return { ok: false, error: 'invalid' };
  } else if (thouCount > 0) {
    if (thouCount === 1) {
      const i = s.indexOf(thou);
      const after = s.slice(i + 1);
      if (after.length === 3 && thouGroup.test(s)) {
        intPart = s.replaceAll(thou, '');
      } else if (after.length >= 1 && after.length <= 2 && /^\d*$/.test(s.slice(0, i))) {
        intPart = s.slice(0, i);
        fracPart = after;
      } else {
        return { ok: false, error: 'invalid' };
      }
    } else {
      if (!thouGroup.test(s)) return { ok: false, error: 'invalid' };
      intPart = s.replaceAll(thou, '');
    }
  } else {
    intPart = s;
  }
  intPart = intPart.split(thou).join('');
  if (intPart === '') intPart = '0';
  if (fracPart === '' && decCount === 1) return { ok: false, error: 'invalid' };
  if (!/^\d+$/.test(intPart)) return { ok: false, error: 'invalid' };
  if (fracPart && !/^\d+$/.test(fracPart)) return { ok: false, error: 'invalid' };
  if (fracPart.length > 2) return { ok: false, error: 'decimals' };
  intPart = intPart.replace(/^0+(?=\d)/, '');
  if (intPart.length > 9) return { ok: false, error: 'tooBig' };
  const cents = parseInt(intPart, 10) * 100 + parseInt((fracPart + '00').slice(0, 2), 10);
  if (cents > 99999999999) return { ok: false, error: 'tooBig' };
  return { ok: true, cents };
}

export function parseCount(raw: unknown): ParseCountResult {
  let s = String(raw ?? '')
    .normalize('NFKC')
    .trim();
  if (s === '') return { ok: true, n: 0 };
  if (/^-/.test(s)) return { ok: false, error: 'negative' };
  if (!/^\d+$/.test(s)) {
    return { ok: false, error: /[.,]/.test(s) && /^\d+[.,]\d+$/.test(s) ? 'integer' : 'invalid' };
  }
  s = s.replace(/^0+(?=\d)/, '');
  if (s.length > 2) return { ok: false, error: 'tooBig' };
  const n = parseInt(s, 10);
  if (n > 50) return { ok: false, error: 'tooBig' };
  return { ok: true, n };
}

export function graphemeCount(s: string): number {
  return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;
}

export function parseName(raw: unknown): ParseNameResult {
  const s = String(raw ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
  if (s === '') return { ok: false, error: 'empty' };
  if (graphemeCount(s) > 40) return { ok: false, error: 'tooLong' };
  if (/[\u0000-\u001F\u007F\u200B-\u200C\u200E-\u200F\u202A-\u202E<>]/.test(s)) {
    return { ok: false, error: 'invalid' };
  }
  return { ok: true, name: s };
}

export function reformatPaid(raw: string, from: Locale, to: Locale): string {
  if (raw.trim() === '') return raw;
  const parsed = parseAmount(raw, from);
  if (!parsed.ok) return raw;
  return formatAmountInput(parsed.cents, to);
}

export function formatCents(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-AR', {
    style: 'currency',
    currency: 'ARS',
    currencyDisplay: 'narrowSymbol',
  })
    .format(cents / 100)
    .replace(/[\u00A0\u202F]/g, ' ');
}

export function splitCurrency(
  cents: number,
  locale: Locale
): { currency: string; integer: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-AR', {
    style: 'currency',
    currency: 'ARS',
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(cents / 100);
  const currency = parts.find((p) => p.type === 'currency')?.value ?? '$';
  const integer = parts
    .filter((p) => p.type === 'integer' || p.type === 'group')
    .map((p) => p.value)
    .join('');
  const decimal =
    (parts.find((p) => p.type === 'decimal')?.value ?? '') +
    (parts.find((p) => p.type === 'fraction')?.value ?? '');
  return { currency, integer, decimal };
}

export function formatAmountInput(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(cents / 100)
    .replace(/[\u00A0\u202F]/g, ' ');
}

