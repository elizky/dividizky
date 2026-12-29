import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { displayName, remainderNote, settle, settlementInvariants, type PersonInput } from './settle';
import { buildShareText } from './share';
import { formatCents } from './parse';

const P = (name: string, pesos: number): PersonInput => ({
  name,
  cents: Math.round(pesos * 100),
});

function payLines(people: PersonInput[], anon: number, locale: 'es' | 'en' = 'es') {
  const s = settle(people, anon);
  return s.payments.map((p) => {
    const from = displayName(p.from, s.parts, locale);
    const to = displayName(p.to, s.parts, locale);
    return `${from} → ${to} ${p.cents}`;
  });
}

describe('settle cases from spec', () => {
  it('1: Ana 30000, Beto 30000, 2 anonymous pay each creditor', () => {
    const people = [P('Ana', 30000), P('Beto', 30000)];
    const s = settle(people, 2);
    expect(s.total).toBe(6000000);
    expect(s.n).toBe(4);
    expect(s.parts.every((p) => p.share === 1500000)).toBe(true);
    expect(payLines(people, 2)).toEqual(['Alguien (1) → Ana 1500000', 'Alguien (2) → Beto 1500000']);
    const text = buildShareText(s, 'es');
    expect(text).toContain('Alguien (1) → Ana: $ 15.000,00');
    expect(text).toContain('Alguien (2) → Beto: $ 15.000,00');
    expect(text).toContain('Personas: 4 (2 con nombre, 2 sin nombre)');
    expect(text).not.toContain('2 Alguien');
    expect(text).toContain('2 personas sin nombre ponen $ 15.000,00 cada una.');
    expect(text).not.toContain('deben pagar a Ana');
    const en = buildShareText(s, 'en');
    expect(en).toContain('People: 4 (2 named, 2 unnamed)');
    expect(en).toContain('Someone (1) → Ana');
    expect(en).not.toContain('2 Someone');
  });

  it('2: remainder cents Ana 6000, Beto 4000, Caro 0', () => {
    const people = [P('Ana', 6000), P('Beto', 4000), P('Caro', 0)];
    const s = settle(people, 0);
    expect(s.total).toBe(1000000);
    expect(s.n).toBe(3);
    expect(s.r).toBe(1);
    expect(s.parts.map((p) => p.share)).toEqual([333334, 333333, 333333]);
    expect(s.parts.map((p) => p.balance)).toEqual([266666, 66667, -333333]);
    expect(payLines(people, 0)).toEqual(['Caro → Ana 266666', 'Caro → Beto 66667']);
    const note = remainderNote(s, 'es') ?? '';
    expect(note).toContain('$ 10.000,00 ÷ 3 no da exacto');
    expect(note).toContain('Ana pone $ 3.333,34');
    expect(note).toContain('Beto y Caro');
    expect(note).toContain('$ 3.333,33');
    expect(displayName(s.parts[2], s.parts, 'es')).toBe('Caro');
  });

  it('3: one anonymous pays three creditors', () => {
    const people = [P('Ana', 1000), P('Beto', 1000), P('Caro', 1000)];
    const s = settle(people, 1);
    expect(s.parts.every((p) => p.share === 75000)).toBe(true);
    expect(payLines(people, 1)).toEqual([
      'Alguien → Ana 25000',
      'Alguien → Beto 25000',
      'Alguien → Caro 25000',
    ]);
    const text = buildShareText(s, 'es');
    expect(text).toContain('Alguien → Ana: $ 250,00');
    expect(text).toContain('Alguien pone $ 750,00');
    expect(text).not.toContain('1 persona sin nombre');
    expect(text).toContain('https://dividizky.izky.dev');
    expect(text).not.toContain('deben pagar a Ana $ 750');
  });

  it('4: decimals and named person who paid 0', () => {
    const people = [P('Ana', 10000.5), P('Beto', 0)];
    const s = settle(people, 1);
    expect(s.total).toBe(1000050);
    expect(s.n).toBe(3);
    expect(s.parts.every((p) => p.share === 333350)).toBe(true);
    expect(payLines(people, 1)).toEqual(['Beto → Ana 333350', 'Alguien → Ana 333350']);
  });

  it('5: all equal, nobody owes', () => {
    const people = [P('Ana', 10), P('Beto', 10), P('Caro', 10)];
    const s = settle(people, 0);
    expect(s.payments).toEqual([]);
    expect(buildShareText(s, 'es')).toContain('Están a mano: nadie le debe a nadie.');
    expect(buildShareText(s, 'en')).toContain('All settled: nobody owes anything.');
  });

  it('6: mixed Ana 30000, Beto 10000, Caro 5000, 2 anonymous', () => {
    const people = [P('Ana', 30000), P('Beto', 10000), P('Caro', 5000)];
    const s = settle(people, 2);
    expect(s.parts.every((p) => p.share === 900000)).toBe(true);
    expect(payLines(people, 2)).toEqual([
      'Alguien (1) → Ana 900000',
      'Alguien (2) → Ana 900000',
      'Caro → Ana 300000',
      'Caro → Beto 100000',
    ]);
  });
});

describe('display names', () => {
  it('distinguishes repeated names as Ana (1), Ana (2)', () => {
    const s = settle([P('Ana', 30), P('Ana', 10)], 0);
    expect(displayName(s.parts[0], s.parts, 'es')).toBe('Ana (1)');
    expect(displayName(s.parts[1], s.parts, 'es')).toBe('Ana (2)');
    const text = buildShareText(s, 'es');
    expect(text).toContain('Ana (2) → Ana (1)');
  });

  it('labels a single anonymous as Alguien / Someone', () => {
    const s = settle([P('Ana', 10), P('Beto', 0)], 1);
    const anon = s.parts.find((p) => p.anon)!;
    expect(displayName(anon, s.parts, 'es')).toBe('Alguien');
    expect(displayName(anon, s.parts, 'en')).toBe('Someone');
  });
});

describe('invariants', () => {
  it('hold on the 6 spec cases', () => {
    const cases: [PersonInput[], number][] = [
      [[P('Ana', 30000), P('Beto', 30000)], 2],
      [[P('Ana', 6000), P('Beto', 4000), P('Caro', 0)], 0],
      [[P('Ana', 1000), P('Beto', 1000), P('Caro', 1000)], 1],
      [[P('Ana', 10000.5), P('Beto', 0)], 1],
      [[P('Ana', 10), P('Beto', 10), P('Caro', 10)], 0],
      [[P('Ana', 30000), P('Beto', 10000), P('Caro', 5000)], 2],
    ];
    for (const [people, anon] of cases) {
      const inv = settlementInvariants(settle(people, anon));
      expect(inv).toEqual({
        sharesSumToTotal: true,
        debtsCovered: true,
        creditsCovered: true,
        noSelfPay: true,
        noNonPositive: true,
      });
    }
  });

  it('holds for random integer-cent inputs (fast-check)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 8 }),
            cents: fc.integer({ min: 0, max: 1_000_000 }),
          }),
          { minLength: 1, maxLength: 8 }
        ),
        fc.integer({ min: 0, max: 5 }),
        (people, anon) => {
          if (people.length + anon < 1) return;
          const inv = settlementInvariants(settle(people, anon));
          expect(inv.sharesSumToTotal).toBe(true);
          expect(inv.debtsCovered).toBe(true);
          expect(inv.noSelfPay).toBe(true);
          expect(inv.noNonPositive).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('formatCents', () => {
  it('uses es-AR and en-US currency format', () => {
    expect(formatCents(1500000, 'es')).toMatch(/15\.000,00/);
    expect(formatCents(1500000, 'en')).toMatch(/15,000\.00/);
  });
});
