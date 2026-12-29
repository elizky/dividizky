import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DRAFT_KEY,
  draftHasData,
  draftWithinLimits,
  loadDraft,
  saveDraft,
  type DraftV1,
} from './draft';

const mem = new Map<string, string>();

const fake: Storage = {
  get length() {
    return mem.size;
  },
  clear: () => mem.clear(),
  getItem: (key) => mem.get(key) ?? null,
  key: (i) => [...mem.keys()][i] ?? null,
  removeItem: (key) => {
    mem.delete(key);
  },
  setItem: (key, value) => {
    mem.set(key, value);
  },
};

const r = (name: string, paid: string, id = name || 'row'): DraftV1['rows'][number] => ({
  id,
  name,
  paid,
});

const base = (): DraftV1 => ({
  v: 1,
  rows: [r('Ana', '10')],
  anon: '0',
  view: 'carga',
});

beforeEach(() => {
  mem.clear();
  vi.stubGlobal('localStorage', fake);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('draft limits', () => {
  it('rejects more than 50 rows or a name over 40 graphemes', () => {
    const tooMany: DraftV1 = {
      ...base(),
      rows: Array.from({ length: 51 }, (_, i) => r('Ana', '1', `n${i}`)),
    };
    expect(draftWithinLimits(tooMany)).toBe(false);
    const longName: DraftV1 = { ...base(), rows: [r('a'.repeat(41), '1')] };
    expect(draftWithinLimits(longName)).toBe(false);
    expect(draftWithinLimits(base())).toBe(true);
  });

  it('does not persist an empty draft', () => {
    saveDraft({ rows: [r('', '', 'empty')], anon: '0', view: 'carga' });
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    expect(draftHasData({ v: 1, rows: [r('', '', 'empty')], anon: '0', view: 'carga' })).toBe(false);
  });

  it('loads a valid draft and discards an oversized one', () => {
    saveDraft({ rows: [r('Ana', '10')], anon: '2', view: 'carga' });
    expect(loadDraft()?.rows[0].name).toBe('Ana');
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ v: 1, rows: [r('a'.repeat(41), '1')], anon: '0', view: 'carga' })
    );
    expect(loadDraft()).toBeNull();
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('keeps the last valid draft when a later edit exceeds limits', () => {
    saveDraft({ rows: [r('Ana', '10')], anon: '0', view: 'carga' });
    saveDraft({ rows: [r('a'.repeat(41), '1')], anon: '0', view: 'carga' });
    expect(loadDraft()?.rows[0].name).toBe('Ana');
    expect(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}').rows[0].name).toBe('Ana');
  });

  it('tolerates blocked localStorage', () => {
    const blocked: Storage = {
      ...fake,
      setItem: () => {
        throw new Error('blocked');
      },
    };
    vi.stubGlobal('localStorage', blocked);
    expect(() => saveDraft({ rows: [r('Ana', '10')], anon: '0', view: 'carga' })).not.toThrow();
  });
});
