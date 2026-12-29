'use client';

import { useEffect, useRef, useState } from 'react';
import { setNonce } from 'get-nonce';
import { useLocale } from 'next-intl';
import Header from './Header';
import LoadView from './LoadView';
import ResultView from './ResultView';
import ConfirmReset from './ConfirmReset';
import Footer from './Footer';
import { clearDraft, draftHasData, emptyRows, loadDraft, saveDraft, type DraftView } from '@/lib/draft';
import { isRowBlank, validateForm, type FormErrors, type Row } from '@/lib/validate';
import { parseAmount, parseCount, parseName, reformatPaid } from '@/lib/parse';
import { settle, type Settlement } from '@/lib/settle';
import type { Locale } from '@/lib/locale';

export type FieldTarget = { row: number; key: 'name' | 'paid' } | { key: 'anon' };

export default function HomeComponent() {
  const locale = useLocale() as Locale;
  const prevLocale = useRef<Locale | null>(null);
  const startOverRef = useRef<HTMLButtonElement | null>(null);
  const [rows, setRows] = useState<Row[]>(emptyRows());
  const [anon, setAnon] = useState('0');
  const [view, setView] = useState<DraftView>('carga');
  const [settlement, setSettlement] = useState<Settlement | null>(null);
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const [showDraft, setShowDraft] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const draft = loadDraft();
    if (draft && draftHasData(draft)) {
      const nextRows = draft.rows.map((row) => ({
        ...row,
        paid: reformatPaid(row.paid, locale, locale),
      }));
      // Client-only restore from localStorage; the server render has no draft.
      /* eslint-disable react-hooks/set-state-in-effect */
      setRows(nextRows);
      setAnon(draft.anon);
      setShowDraft(true);
      if (draft.view === 'resultado') {
        const parsed = validateForm(nextRows, draft.anon, locale);
        if (parsed.ok) {
          setSettlement(settle(parsed.people, parsed.anon));
          setView('resultado');
        }
      }
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    setReady(true);
    prevLocale.current = locale;
    // Restore once per visit; locale only formats the restored data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (prevLocale.current === null) {
      prevLocale.current = locale;
      return;
    }
    if (prevLocale.current === locale) return;
    const from = prevLocale.current;
    prevLocale.current = locale;
    setRows((current) => current.map((row) => ({ ...row, paid: reformatPaid(row.paid, from, locale) })));
  }, [locale]);

  useEffect(() => {
    if (!ready) return;
    saveDraft({ rows, anon, view });
  }, [rows, anon, view, ready]);

  const calculate = () => {
    const parsed = validateForm(rows, anon, locale);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    setErrors(null);
    setSettlement(settle(parsed.people, parsed.anon));
    setView('resultado');
    window.scrollTo(0, 0);
  };

  const edit = () => {
    setView('carga');
    window.scrollTo(0, 0);
  };

  const reset = () => {
    clearDraft();
    setRows(emptyRows());
    setAnon('0');
    setSettlement(null);
    setErrors(null);
    setShowDraft(false);
    setView('carga');
    setConfirmOpen(false);
  };

  const revalidateField = (nextRows: Row[], nextAnon: string, target: FieldTarget) => {
    setRows(nextRows);
    setAnon(nextAnon);
    if (!errors) return;
    const next: FormErrors = {
      ...errors,
      rows: nextRows.map((_, i) => ({ ...errors.rows[i] })),
    };
    if (target.key === 'anon') {
      const parsed = parseCount(nextAnon);
      next.anon = parsed.ok ? undefined : parsed.error;
    } else {
      const row = nextRows[target.row];
      if (!row) return;
      if (isRowBlank(row) && nextRows.length > 1) {
        next.rows[target.row] = {};
      } else if (target.key === 'name') {
        const parsed = parseName(row.name);
        next.rows[target.row] = {
          ...next.rows[target.row],
          name: parsed.ok ? undefined : parsed.error,
        };
      } else {
        const parsed = parseAmount(row.paid, locale);
        next.rows[target.row] = {
          ...next.rows[target.row],
          paid: parsed.ok ? undefined : parsed.error,
        };
      }
    }
    const hasField = next.rows.some((r) => r.name || r.paid) || !!next.anon;
    if (!hasField && !next.form) {
      setErrors(null);
      return;
    }
    next.summary = hasField || !!next.form;
    setErrors(next);
  };

  const openReset = (btn: HTMLButtonElement | null) => {
    const nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce;
    if (nonce) setNonce(nonce);
    startOverRef.current = btn;
    setConfirmOpen(true);
  };

  return (
    <div className='flex min-h-dvh flex-col'>
      <Header />
      {view === 'resultado' && settlement ? (
        <ResultView settlement={settlement} onEdit={edit} onStartOver={openReset} />
      ) : (
        <LoadView
          rows={rows}
          anon={anon}
          showDraft={showDraft}
          errors={errors}
          onRows={setRows}
          onAnon={setAnon}
          onRevalidate={revalidateField}
          onCalculate={calculate}
          onStartOver={openReset}
        />
      )}
      <Footer />
      <ConfirmReset
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={reset}
        returnFocusRef={startOverRef}
      />
    </div>
  );
}
