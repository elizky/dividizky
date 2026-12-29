import { describe, expect, it } from 'vitest';
import { parseAmount } from './parse';
import { applyRows, removeRowById, validateForm, type Row } from './validate';

const row = (name: string, paid: string, id = name || paid || 'empty'): Row => ({ id, name, paid });

describe('validateForm', () => {
  it('accepts a named person who paid 0 with another payer', () => {
    const r = validateForm(
      [
        row('Ana', '10.000'),
        row('Caro', '0'),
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
    const r = validateForm([row('Ana', '1000')], '2.5', 'es');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.anon).toBe('integer');
  });

  it('ignores a fully empty extra row and still errors a half-filled one', () => {
    const skipped = validateForm(
      [
        row('Ana', '10'),
        row('', '', 'blank'),
        row('Beto', '10'),
      ],
      '0',
      'es'
    );
    expect(skipped.ok).toBe(true);
    if (skipped.ok) expect(skipped.people).toHaveLength(2);

    const spaces = validateForm(
      [
        row('Ana', '10'),
        row('   ', '  ', 'spaces'),
        row('Beto', '10'),
      ],
      '0',
      'es'
    );
    expect(spaces.ok).toBe(true);

    const half = validateForm(
      [
        row('Ana', '10'),
        row('', '5', 'half'),
        row('Beto', '10'),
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
    const r = validateForm([row('Ana', '10')], '0', 'es');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.form).toBe('minPeople');
  });

  it('rejects total 0', () => {
    const r = validateForm(
      [
        row('Ana', '0'),
        row('Beto', '0'),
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

describe('removeRowById', () => {
  it('keeps a concurrent edit when a row is removed from current state', () => {
    const initial = [row('Ana', '10', 'a'), row('Beto', '20', 'b')];
    const afterEdit = applyRows(initial, (current) =>
      current.map((r) => (r.id === 'b' ? { ...r, paid: '99' } : r))
    );
    const afterRemove = applyRows(afterEdit, (current) => removeRowById(current, 'a'));
    expect(afterRemove).toEqual([{ id: 'b', name: 'Beto', paid: '99' }]);
  });

  it('keeps a concurrent remove of another row', () => {
    const initial = [row('Ana', '10', 'a'), row('Beto', '20', 'b'), row('Caro', '30', 'c')];
    const afterFirst = applyRows(initial, (current) => removeRowById(current, 'a'));
    const afterSecond = applyRows(afterFirst, (current) => removeRowById(current, 'c'));
    expect(afterSecond).toEqual([{ id: 'b', name: 'Beto', paid: '20' }]);
  });

  it('replaces the last remaining row with an empty one', () => {
    const next = removeRowById([row('Ana', '10', 'a')], 'a');
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ name: '', paid: '' });
    expect(next[0].id).not.toBe('a');
  });
});
