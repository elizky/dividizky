import { describe, expect, it } from 'vitest';
import { parseAmount } from './parse';
import { validateForm } from './validate';

describe('validateForm', () => {
  it('accepts a named person who paid 0 with another payer', () => {
    const r = validateForm(
      [
        { name: 'Ana', paid: '10.000' },
        { name: 'Caro', paid: '0' },
      ],
      '0',
      'es'
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.people[1]).toEqual({ name: 'Caro', cents: 0 });
    }
  });

  it('rejects anonymous decimal 2.5 without throwing', () => {
    const r = validateForm([{ name: 'Ana', paid: '1000' }], '2.5', 'es');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.anon).toBe('integer');
  });

  it('ignores a fully empty extra row and still errors a half-filled one', () => {
    const skipped = validateForm(
      [
        { name: 'Ana', paid: '10' },
        { name: '', paid: '' },
        { name: 'Beto', paid: '10' },
      ],
      '0',
      'es'
    );
    expect(skipped.ok).toBe(true);
    if (skipped.ok) expect(skipped.people).toHaveLength(2);

    const spaces = validateForm(
      [
        { name: 'Ana', paid: '10' },
        { name: '   ', paid: '  ' },
        { name: 'Beto', paid: '10' },
      ],
      '0',
      'es'
    );
    expect(spaces.ok).toBe(true);

    const half = validateForm(
      [
        { name: 'Ana', paid: '10' },
        { name: '', paid: '5' },
        { name: 'Beto', paid: '10' },
      ],
      '0',
      'es'
    );
    expect(half.ok).toBe(false);
    if (!half.ok) {
      expect(half.errors.rows[1].name).toBe('empty');
      expect(half.errors.rows[1].paid).toBeUndefined();
    }
  });

  it('requires at least 2 participants', () => {
    const r = validateForm([{ name: 'Ana', paid: '10' }], '0', 'es');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.form).toBe('minPeople');
  });

  it('rejects total 0', () => {
    const r = validateForm(
      [
        { name: 'Ana', paid: '0' },
        { name: 'Beto', paid: '0' },
      ],
      '0',
      'es'
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.form).toBe('zeroTotal');
  });
});

describe('audit bugs: amount parsing from actual/', () => {
  it('does not eat the decimal comma (10000,50 is not 1,000,050)', () => {
    expect(parseAmount('10000,50', 'es')).toEqual({ ok: true, cents: 1000050 });
    expect(parseAmount('10000,50', 'es')).not.toEqual({ ok: true, cents: 100005000 });
  });

  it('does not treat es-AR thousands as decimals (10.000,50 is not ~10)', () => {
    expect(parseAmount('10.000,50', 'es')).toEqual({ ok: true, cents: 1000050 });
  });
});
