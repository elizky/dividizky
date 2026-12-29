import { describe, expect, it } from 'vitest';
import { graphemeCount, parseAmount, parseCount, parseName, reformatPaid } from './parse';

describe('parseAmount ES', () => {
  const es = (v: string) => parseAmount(v, 'es');

  it('parses 10000,50 as 1000050 cents', () => {
    expect(es('10000,50')).toEqual({ ok: true, cents: 1000050 });
  });
  it('parses 10.000,50 as 1000050 cents', () => {
    expect(es('10.000,50')).toEqual({ ok: true, cents: 1000050 });
  });
  it('parses 10000.50 as 1000050 cents', () => {
    expect(es('10000.50')).toEqual({ ok: true, cents: 1000050 });
  });
  it('parses $ 10.000 and 10.000 as 1000000 cents', () => {
    expect(es('$ 10.000')).toEqual({ ok: true, cents: 1000000 });
    expect(es('10.000')).toEqual({ ok: true, cents: 1000000 });
  });
  it('parses ARS 2.500,5', () => {
    expect(es('ARS 2.500,5')).toEqual({ ok: true, cents: 250050 });
  });
  it('parses spaces including thin space', () => {
    expect(es('  1 000,50 ')).toEqual({ ok: true, cents: 100050 });
  });
  it('parses 0', () => {
    expect(es('0')).toEqual({ ok: true, cents: 0 });
  });
  it('parses ,5 and .5 as 50 cents', () => {
    expect(es(',5')).toEqual({ ok: true, cents: 50 });
    expect(es('.5')).toEqual({ ok: true, cents: 50 });
  });
  it('parses 1,234 as thousands', () => {
    expect(es('1,234')).toEqual({ ok: false, error: 'decimals' });
  });
  it('rejects 10,000 as three decimals', () => {
    expect(es('10,000')).toEqual({ ok: false, error: 'decimals' });
  });
  it('rejects more than 2 decimals', () => {
    expect(es('10.000,505')).toEqual({ ok: false, error: 'decimals' });
  });
  it('rejects negatives', () => {
    expect(es('-5')).toEqual({ ok: false, error: 'negative' });
  });
  it('rejects letters', () => {
    expect(es('abc')).toEqual({ ok: false, error: 'invalid' });
  });
  it('rejects empty', () => {
    expect(es('')).toEqual({ ok: false, error: 'empty' });
  });
  it('rejects hanging comma and malformed separators', () => {
    expect(es('100,')).toEqual({ ok: false, error: 'invalid' });
    expect(es('12,5,3')).toEqual({ ok: false, error: 'invalid' });
    expect(es('1.00.000')).toEqual({ ok: false, error: 'invalid' });
  });
  it('rejects too big', () => {
    expect(es('1.000.000.000')).toEqual({ ok: false, error: 'tooBig' });
  });
});

describe('parseAmount EN', () => {
  const en = (v: string) => parseAmount(v, 'en');

  it('parses 10,000.50 and 10000.50 as 1000050 cents', () => {
    expect(en('10,000.50')).toEqual({ ok: true, cents: 1000050 });
    expect(en('10000.50')).toEqual({ ok: true, cents: 1000050 });
  });
  it('parses 10,000 as thousands', () => {
    expect(en('10,000')).toEqual({ ok: true, cents: 1000000 });
  });
  it('parses 10000,50 with comma as decimal', () => {
    expect(en('10000,50')).toEqual({ ok: true, cents: 1000050 });
  });
  it('rejects 10.000,50 because decimal point then comma', () => {
    expect(en('10.000,50')).toEqual({ ok: false, error: 'invalid' });
  });
  it('treats 1.234 as three decimals', () => {
    expect(en('1.234')).toEqual({ ok: false, error: 'decimals' });
  });
  it('parses 10.00 as 10.00', () => {
    expect(en('10.00')).toEqual({ ok: true, cents: 1000 });
  });
});

describe('parseCount', () => {
  it('empty is 0', () => {
    expect(parseCount('')).toEqual({ ok: true, n: 0 });
  });
  it('accepts integers 0–50 and normalizes 007', () => {
    expect(parseCount('0')).toEqual({ ok: true, n: 0 });
    expect(parseCount('2')).toEqual({ ok: true, n: 2 });
    expect(parseCount('007')).toEqual({ ok: true, n: 7 });
    expect(parseCount('50')).toEqual({ ok: true, n: 50 });
  });
  it('rejects decimals instead of crashing', () => {
    expect(parseCount('2.5')).toEqual({ ok: false, error: 'integer' });
    expect(parseCount('2,5')).toEqual({ ok: false, error: 'integer' });
  });
  it('rejects negative, letters, over 50', () => {
    expect(parseCount('-1')).toEqual({ ok: false, error: 'negative' });
    expect(parseCount('a')).toEqual({ ok: false, error: 'invalid' });
    expect(parseCount('51')).toEqual({ ok: false, error: 'tooBig' });
  });
});

describe('parseName', () => {
  it('trims and collapses spaces', () => {
    expect(parseName('  Ana   Beto ')).toEqual({ ok: true, name: 'Ana Beto' });
  });
  it('rejects empty', () => {
    expect(parseName('')).toEqual({ ok: false, error: 'empty' });
  });
  it('rejects over 40 graphemes', () => {
    expect(parseName('a'.repeat(41))).toEqual({ ok: false, error: 'tooLong' });
    expect(parseName('a'.repeat(40))).toEqual({ ok: true, name: 'a'.repeat(40) });
  });
  it('counts emoji clusters as one grapheme via Intl.Segmenter', () => {
    const family = '👨‍👩‍👧‍👦';
    expect(graphemeCount(family)).toBe(1);
    expect(parseName(family.repeat(40)).ok).toBe(true);
    expect(parseName(family.repeat(41))).toEqual({ ok: false, error: 'tooLong' });
  });
  it('reformats a valid ES amount into EN from cents', () => {
    expect(reformatPaid('10.000,50', 'es', 'en')).toBe('10,000.50');
    expect(reformatPaid('10,000.50', 'en', 'es')).toBe('10.000,50');
    expect(reformatPaid('1,234', 'es', 'en')).toBe('1,234');
  });
  it('rejects control and angle brackets', () => {
    expect(parseName('Ana<script>')).toEqual({ ok: false, error: 'invalid' });
    expect(parseName('Ana\u200B')).toEqual({ ok: false, error: 'invalid' });
  });
  it('allows letters, numbers, apostrophes, hyphens, dots, emoji', () => {
    expect(parseName("María-José 2.0 😊")).toEqual({ ok: true, name: "María-José 2.0 😊" });
  });
});
