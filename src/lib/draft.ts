import { graphemeCount } from './parse';
import { MAX_NAMED, newRowId, type Row } from './validate';

export const DRAFT_KEY = 'dividizky:draft:v1';
const MAX_PAID_CHARS = 32;
const MAX_ANON_CHARS = 3;

export type DraftView = 'carga' | 'resultado';

export type DraftV1 = {
  v: 1;
  rows: Row[];
  anon: string;
  view: DraftView;
};

function isRow(value: unknown): value is { name: string; paid: string; id?: string } {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as { name?: unknown }).name === 'string' &&
    typeof (value as { paid?: unknown }).paid === 'string' &&
    (typeof (value as { id?: unknown }).id === 'string' || (value as { id?: unknown }).id === undefined)
  );
}

function withRowId(row: { name: string; paid: string; id?: string }): Row {
  return { id: row.id || newRowId(), name: row.name, paid: row.paid };
}

function rowWithinLimits(row: Row): boolean {
  return graphemeCount(row.name) <= 40 && row.paid.length <= MAX_PAID_CHARS;
}

export function emptyRows(): Row[] {
  return [{ id: newRowId(), name: '', paid: '' }];
}

export function draftHasData(draft: DraftV1): boolean {
  const anonN = draft.anon.trim() !== '' && draft.anon.trim() !== '0';
  return anonN || draft.rows.some((row) => row.name.trim() !== '' || row.paid.trim() !== '');
}

export function draftWithinLimits(draft: DraftV1): boolean {
  if (draft.rows.length < 1 || draft.rows.length > MAX_NAMED) return false;
  if (draft.anon.length > MAX_ANON_CHARS) return false;
  return draft.rows.every(rowWithinLimits);
}

export function loadDraft(): DraftV1 | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<DraftV1>;
    if (data?.v !== 1 || !Array.isArray(data.rows) || data.rows.length === 0) return null;
    if (!data.rows.every(isRow)) return null;
    if (typeof data.anon !== 'string') return null;
    if (data.view !== 'carga' && data.view !== 'resultado') return null;
    const draft: DraftV1 = {
      v: 1,
      rows: data.rows.map(withRowId),
      anon: data.anon,
      view: data.view,
    };
    if (!draftWithinLimits(draft)) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Omit<DraftV1, 'v'>): void {
  try {
    const payload: DraftV1 = { v: 1, ...draft };
    if (!draftHasData(payload)) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    if (!draftWithinLimits(payload)) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // localStorage blocked or full: keep the session in memory only.
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}
