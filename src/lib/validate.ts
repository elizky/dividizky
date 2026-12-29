import { parseAmount, parseCount, parseName, type Locale, type ParseError } from './parse';
import type { PersonInput } from './settle';

export type Row = { id: string; name: string; paid: string };

export function newRowId(): string {
  return crypto.randomUUID();
}

export function applyRows(
  current: Row[],
  update: Row[] | ((current: Row[]) => Row[])
): Row[] {
  return typeof update === 'function' ? update(current) : update;
}

export function removeRowById(current: Row[], id: string): Row[] {
  if (current.length <= 1) return [{ id: newRowId(), name: '', paid: '' }];
  return current.filter((row) => row.id !== id);
}

export type FieldError = { field: string; error: ParseError };

export type FormErrors = {
  summary: boolean;
  rows: { name?: ParseError; paid?: ParseError }[];
  anon?: ParseError;
  form?: 'minPeople' | 'zeroTotal' | 'tooManyNamed';
};

export const MAX_NAMED = 50;

export function isRowBlank(row: Row): boolean {
  return row.name.trim() === '' && row.paid.trim() === '';
}

export function validateForm(
  rows: Row[],
  anonRaw: string,
  locale: Locale
): { ok: true; people: PersonInput[]; anon: number } | { ok: false; errors: FormErrors } {
  const errors: FormErrors = { summary: false, rows: rows.map(() => ({})) };
  const people: PersonInput[] = [];
  if (rows.length > MAX_NAMED) {
    errors.form = 'tooManyNamed';
    errors.summary = true;
  }

  rows.forEach((row, i) => {
    if (isRowBlank(row) && rows.length > 1) return;
    const name = parseName(row.name);
    const paid = parseAmount(row.paid, locale);
    if (!name.ok) errors.rows[i].name = name.error;
    if (!paid.ok) errors.rows[i].paid = paid.error;
    if (name.ok && paid.ok) people.push({ name: name.name, cents: paid.cents });
  });

  const anon = parseCount(anonRaw);
  if (!anon.ok) errors.anon = anon.error;

  const anonN = anon.ok ? anon.n : 0;
  const participants = people.length + anonN;
  if (participants < 2 && !errors.anon && errors.rows.every((r) => !r.name && !r.paid)) {
    errors.form = 'minPeople';
  }

  const hasField = errors.rows.some((r) => r.name || r.paid) || !!errors.anon;
  if (hasField) errors.summary = true;

  if (errors.form || hasField) {
    errors.summary = true;
    return { ok: false, errors };
  }

  const total = people.reduce((a, p) => a + p.cents, 0);
  if (total === 0) {
    return { ok: false, errors: { ...errors, summary: true, form: 'zeroTotal' } };
  }

  return { ok: true, people, anon: anonN };
}

export function amountErrorMessage(error: ParseError, locale: Locale): string {
  const es: Record<ParseError, string> = {
    empty: 'Ingresá cuánto pagó. Si no pagó, poné 0.',
    negative: 'El monto no puede ser negativo.',
    decimals: 'Usá hasta 2 decimales.',
    invalid: 'Usá solo números, por ejemplo 10.000,50.',
    tooBig: 'El monto máximo es 999.999.999,99.',
    tooLong: 'Usá hasta 40 caracteres.',
    integer: 'Ingresá un número entero.',
  };
  const en: Record<ParseError, string> = {
    empty: 'Enter how much they paid, or 0.',
    negative: 'The amount can\'t be negative.',
    decimals: 'Use up to 2 decimals.',
    invalid: 'Use numbers only, for example 10,000.50.',
    tooBig: 'The maximum amount is 999,999,999.99.',
    tooLong: 'Use up to 40 characters.',
    integer: 'Enter a whole number.',
  };
  const table = locale === 'en' ? en : es;
  if (error === 'invalid') {
    return table.invalid;
  }
  return table[error];
}

export function amountSeparatorMessage(locale: Locale): string {
  return locale === 'en'
    ? 'Check the amount, for example 10,000.50.'
    : 'Revisá el monto, por ejemplo 10.000,50.';
}

export function nameErrorMessage(error: ParseError, locale: Locale): string {
  if (error === 'empty') return locale === 'en' ? 'Enter a name.' : 'Escribí un nombre.';
  if (error === 'tooLong') return locale === 'en' ? 'Use up to 40 characters.' : 'Usá hasta 40 caracteres.';
  return locale === 'en'
    ? "The name contains characters that can't be used."
    : 'El nombre tiene caracteres que no se pueden usar.';
}

export function countErrorMessage(error: ParseError, locale: Locale): string {
  if (error === 'negative') return locale === 'en' ? "Can't be negative." : 'No puede ser negativo.';
  if (error === 'tooBig') return locale === 'en' ? '50 at most.' : 'Como máximo 50.';
  return locale === 'en' ? 'Enter a whole number.' : 'Ingresá un número entero.';
}

export function formErrorMessage(
  error: NonNullable<FormErrors['form']>,
  locale: Locale
): string {
  if (error === 'minPeople') {
    return locale === 'en'
      ? 'Add at least 2 participants to split.'
      : 'Agregá al menos 2 participantes para dividir.';
  }
  if (error === 'zeroTotal') {
    return locale === 'en' ? 'Nobody has paid anything yet.' : 'Nadie pagó nada todavía.';
  }
  return locale === 'en' ? 'You can add up to 50 people.' : 'Podés cargar hasta 50 personas.';
}

export function isMalformedAmount(error: ParseError, raw: string): boolean {
  return error === 'invalid' && /[\d]/.test(raw) && /[.,]/.test(raw) && /^[\d.,\s$arsARS-]+$/i.test(raw);
}
