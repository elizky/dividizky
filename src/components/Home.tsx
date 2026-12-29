'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import Header from './Header';
import LoadView from './LoadView';
import ResultView from './ResultView';
import ConfirmReset from './ConfirmReset';
import Footer from './Footer';
import { clearDraft, draftHasData, emptyRows, loadDraft, saveDraft, type DraftView } from '@/lib/draft';
import { validateForm, type FormErrors, type Row } from '@/lib/validate';
import { settle, type Settlement } from '@/lib/settle';
import type { Locale } from '@/lib/locale';

export default function HomeComponent() {
  const locale = useLocale() as Locale;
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
      // Client-only restore from localStorage; the server render has no draft.
      /* eslint-disable react-hooks/set-state-in-effect */
      setRows(draft.rows);
      setAnon(draft.anon);
      setShowDraft(true);
      if (draft.view === 'resultado') {
        const parsed = validateForm(draft.rows, draft.anon, locale);
        if (parsed.ok) {
          setSettlement(settle(parsed.people, parsed.anon));
          setView('resultado');
        }
      }
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    setReady(true);
    // Restore once per visit; locale only formats the restored data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveDraft({ rows, anon, view });
  }, [rows, anon, view, ready]);

  const calculate = () => {
    const parsed = validateForm(rows, anon, locale);
    if (!parsed.ok) {
      setErrors(parsed.errors);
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

  const revalidate = (nextRows: Row[], nextAnon: string) => {
    if (!errors) {
      setRows(nextRows);
      setAnon(nextAnon);
      return;
    }
    const parsed = validateForm(nextRows, nextAnon, locale);
    setRows(nextRows);
    setAnon(nextAnon);
    setErrors(parsed.ok ? null : parsed.errors);
  };

  return (
    <div className='flex min-h-dvh flex-col'>
      <Header />
      {view === 'resultado' && settlement ? (
        <ResultView settlement={settlement} onEdit={edit} onStartOver={() => setConfirmOpen(true)} />
      ) : (
        <LoadView
          rows={rows}
          anon={anon}
          showDraft={showDraft}
          errors={errors}
          onRows={setRows}
          onAnon={setAnon}
          onRevalidate={revalidate}
          onCalculate={calculate}
          onStartOver={() => setConfirmOpen(true)}
        />
      )}
      <Footer />
      <ConfirmReset open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={reset} />
    </div>
  );
}
