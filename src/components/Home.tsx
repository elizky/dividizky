'use client';

import { useCallback, useState } from 'react';
import { useLocale } from 'next-intl';
import FormComponent from './Form';
import Results from './Result';
import { validateForm, type Row } from '@/lib/validate';
import { settle, type Settlement } from '@/lib/settle';
import type { Locale } from '@/lib/locale';

const emptyRows: Row[] = [{ name: '', paid: '' }];

export default function HomeComponent() {
  const locale = useLocale() as Locale;
  const [rows, setRows] = useState<Row[]>(emptyRows);
  const [anon, setAnon] = useState('0');
  const [settlement, setSettlement] = useState<Settlement | null>(null);

  const calculate = useCallback(
    (nextRows: Row[], nextAnon: string) => {
      const parsed = validateForm(nextRows, nextAnon, locale);
      if (!parsed.ok) return parsed;
      setRows(nextRows);
      setAnon(nextAnon);
      setSettlement(settle(parsed.people, parsed.anon));
      return parsed;
    },
    [locale]
  );

  const clear = useCallback(() => {
    setRows(emptyRows);
    setAnon('0');
    setSettlement(null);
  }, []);

  return (
    <main className='flex min-h-[calc(100vh-32px)] flex-col items-center justify-center sm:p-24 py-8'>
      {settlement ? (
        <Results
          settlement={settlement}
          onEdit={() => setSettlement(null)}
          onClear={clear}
        />
      ) : (
        <FormComponent rows={rows} setRows={setRows} anon={anon} setAnon={setAnon} calculate={calculate} />
      )}
    </main>
  );
}
