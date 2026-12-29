import type { Row } from './validate';

export const DRAFT_KEY = 'dividizky:draft:v1';

export type DraftView = 'carga' | 'resultado';

export type DraftV1 = {
  v: 1;
  rows: Row[];
  anon: string;
  view: DraftView;
};

function isRow(value: unknown): value is Row {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as Row).name === 'string' &&
    typeof (value as Row).paid === 'string'
  );
}

export function emptyRows(): Row[] {
  return [{ name: '', paid: '' }];
}

export function draftHasData(draft: DraftV1): boolean {
  const anonN = draft.anon.trim() !== '' && draft.anon.trim() !== '0';
  return anonN || draft.rows.some((row) => row.name.trim() !== '' || row.paid.trim() !== '');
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
    return { v: 1, rows: data.rows, anon: data.anon, view: data.view };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Omit<DraftV1, 'v'>): void {
  const payload: DraftV1 = { v: 1, ...draft };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}
