'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import { parseAmount, parseCount, formatAmountInput } from '@/lib/parse';
import {
  MAX_NAMED,
  newRowId,
  removeRowById,
  type FormErrors,
  type Row,
} from '@/lib/validate';
import { amountErrorKey, countErrorKey, formErrorKey, nameErrorKey } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { Locale } from '@/lib/locale';
import type { FieldTarget } from './Home';

const ROW_GRID = 'grid-cols-[minmax(0,1fr)_164px_44px] sm:grid-cols-[minmax(0,1fr)_176px_44px]';

const fieldClass =
  'h-12 w-full rounded-[10px] border border-border bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDEDED]';

type Props = {
  rows: Row[];
  anon: string;
  showDraft: boolean;
  errors: FormErrors | null;
  onRows: (update: Row[] | ((current: Row[]) => Row[])) => void;
  onAnon: (anon: string) => void;
  onRevalidate: (rows: Row[], anon: string, target: FieldTarget) => void;
  onCalculate: () => void;
  onStartOver: (btn: HTMLButtonElement | null) => void;
};

export default function LoadView({
  rows,
  anon,
  showDraft,
  errors,
  onRows,
  onAnon,
  onRevalidate,
  onCalculate,
  onStartOver,
}: Props) {
  const t = useTranslations('Load');
  const te = useTranslations('Errors');
  const th = useTranslations('Seo');
  const locale = useLocale() as Locale;
  const filled = rows.filter((r) => r.name.trim() || r.paid.trim()).length;
  const hasData = filled > 0 || (anon.trim() !== '' && anon.trim() !== '0');
  const showCount = rows.length > 1 || hasData;
  const canAdd = rows.length < MAX_NAMED;
  const [leaving, setLeaving] = useState<string | null>(null);

  const update = (id: string, patch: Partial<Row>) => {
    onRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = () => {
    if (!canAdd) return;
    onRows((current) => [...current, { id: newRowId(), name: '', paid: '' }]);
    requestAnimationFrame(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>('input[data-name-input]');
      inputs[inputs.length - 1]?.focus();
    });
  };

  const removeRow = (id: string) => {
    const reduce =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      onRows((current) => removeRowById(current, id));
      return;
    }
    setLeaving(id);
    window.setTimeout(() => {
      onRows((current) => removeRowById(current, id));
      setLeaving(null);
    }, 120);
  };

  const bumpAnon = (delta: number) => {
    const parsed = parseCount(anon);
    const n = parsed.ok ? parsed.n : 0;
    const next = Math.min(50, Math.max(0, n + delta));
    onAnon(String(next));
  };

  const parsedAnon = parseCount(anon);
  const anonN = parsedAnon.ok ? parsedAnon.n : 0;

  return (
    <main className='mx-auto w-full max-w-[480px] flex-1 px-5 pb-12 pt-10 lg:max-w-[520px] lg:pt-[72px]'>
      <div className='mb-9'>
        <h1 className='mb-2.5 text-[30px] leading-[1.1] font-semibold tracking-[-0.02em] lg:text-4xl'>
          {t('title')}
        </h1>
        <p className='m-0 text-base leading-[1.5] text-muted-foreground'>{t('lead')}</p>
      </div>

      {showDraft ? (
        <p
          className='-mt-4 mb-7 rounded-[10px] bg-secondary px-3.5 py-2.5 text-sm text-muted-foreground'
          role='status'
        >
          {t('draft')}
        </p>
      ) : null}

      {errors?.form ? (
        <p className='mb-5 rounded-[10px] bg-destructive/10 px-3.5 py-3 text-sm text-[#FCA5A5]' role='alert'>
          {te(formErrorKey(errors.form))}
        </p>
      ) : null}
      {errors?.summary && !errors.form ? (
        <p className='mb-5 rounded-[10px] bg-destructive/10 px-3.5 py-3 text-sm text-[#FCA5A5]' role='alert'>
          {t('summary')}
        </p>
      ) : null}

      <section className='mb-9'>
        <div className='mb-3.5 flex items-baseline justify-between'>
          <h2 className='m-0 text-[17px] font-semibold tracking-[-0.01em]'>{t('whoPaid')}</h2>
          <span className='text-[13px] text-muted-foreground'>
            {showCount ? t('peopleCount', { count: filled }) : ''}
          </span>
        </div>
        <div className={cn('mb-2 grid gap-2 text-[13px] text-muted-foreground', ROW_GRID)}>
          <span>{t('name')}</span>
          <span className='pr-3 text-right'>{t('paid')}</span>
          <span />
        </div>
        <div className='flex flex-col gap-2.5'>
          {rows.map((row, index) => {
            const nameErr = errors?.rows[index]?.name;
            const paidErr = errors?.rows[index]?.paid;
            const nameErrId = `name-err-${index}`;
            const paidErrId = `paid-err-${index}`;
            const rowN = index + 1;
            return (
              <div
                key={row.id}
                className={cn('grid items-start gap-2', ROW_GRID, leaving === row.id && 'row-leave')}
              >
                <div className='flex min-w-0 flex-col gap-1.5'>
                  <input
                    data-name-input
                    id={`name-${index}`}
                    aria-label={t('nameRow', { row: rowN })}
                    aria-describedby={nameErr ? nameErrId : undefined}
                    placeholder={t('namePlaceholder')}
                    value={row.name}
                    aria-invalid={!!nameErr}
                    className={cn('px-3.5 text-base', fieldClass, nameErr && 'border-destructive bg-destructive/10')}
                    onChange={(e) => update(row.id, { name: e.target.value.replace(/[\r\n\t]/g, ' ') })}
                    onBlur={() => onRevalidate(rows, anon, { row: index, key: 'name' })}
                  />
                  {nameErr ? (
                    <p id={nameErrId} className='m-0 text-[13px] leading-snug text-destructive'>
                      {te(nameErrorKey(nameErr))}
                    </p>
                  ) : null}
                </div>
                <div className='flex min-w-0 flex-col gap-1.5'>
                  <input
                    id={`paid-${index}`}
                    aria-label={t('paidRow', { row: rowN })}
                    aria-describedby={paidErr ? paidErrId : undefined}
                    inputMode='decimal'
                    autoComplete='off'
                    placeholder={t('paidPlaceholder')}
                    value={row.paid}
                    aria-invalid={!!paidErr}
                    className={cn(
                      'px-2.5 text-right font-mono text-base tracking-normal',
                      fieldClass,
                      paidErr && 'border-destructive bg-destructive/10'
                    )}
                    onChange={(e) => update(row.id, { paid: e.target.value })}
                    onBlur={() => {
                      const parsed = parseAmount(row.paid, locale);
                      const nextPaid =
                        parsed.ok && row.paid.trim() !== ''
                          ? formatAmountInput(parsed.cents, locale)
                          : row.paid;
                      const next = rows.map((r) => (r.id === row.id ? { ...r, paid: nextPaid } : r));
                      onRevalidate(next, anon, { row: index, key: 'paid' });
                    }}
                  />
                  {paidErr ? (
                    <p id={paidErrId} className='m-0 text-right text-[13px] leading-snug text-destructive'>
                      {te(amountErrorKey(paidErr, row.paid))}
                    </p>
                  ) : null}
                </div>
                <button
                  type='button'
                  className='press hover-surface inline-flex h-12 w-11 items-center justify-center rounded-[10px] text-muted-foreground'
                  aria-label={t('removeRow', { row: rowN, name: row.name.trim() || t('namePlaceholder') })}
                  onClick={() => removeRow(row.id)}
                >
                  <Trash2 className='size-[18px]' />
                </button>
              </div>
            );
          })}
        </div>
        <button
          type='button'
          onClick={addRow}
          disabled={!canAdd}
          className='press-add hover-surface mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-[#3A3A3A] text-[15px] font-medium disabled:opacity-50'
        >
          <Plus className='size-4' />
          {t('add')}
        </button>
        {errors?.form === 'tooManyNamed' ? (
          <p className='mt-2 text-sm text-destructive'>{te('tooManyNamed')}</p>
        ) : null}
      </section>

      <section className='mb-9'>
        <div className='flex items-center justify-between gap-4'>
          <div className='flex flex-col gap-1'>
            <p className='m-0'>{t('anonTitle')}</p>
            <p className='m-0 text-[13px] text-muted-foreground'>{t('anonHelp')}</p>
          </div>
          <div
            className={cn(
              'inline-flex h-12 items-center rounded-[10px] border border-border bg-secondary',
              errors?.anon && 'border-destructive'
            )}
          >
            <button
              type='button'
              aria-label={t('minus')}
              disabled={anonN <= 0}
              onClick={() => bumpAnon(-1)}
              className='press-step h-[46px] min-h-11 w-11 min-w-11 rounded-[10px] text-xl disabled:text-[#555]'
            >
              −
            </button>
            <input
              inputMode='numeric'
              aria-label={t('anonField')}
              aria-describedby={errors?.anon ? 'anon-err' : undefined}
              aria-invalid={!!errors?.anon}
              value={anon}
              onChange={(e) => onAnon(e.target.value)}
              onBlur={() => {
                const parsed = parseCount(anon);
                const next = parsed.ok ? String(parsed.n) : anon;
                onRevalidate(rows, next, { key: 'anon' });
              }}
              className='h-[46px] w-[52px] border-0 bg-transparent p-0 text-center font-mono text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EDEDED]'
            />
            <button
              type='button'
              aria-label={t('plus')}
              disabled={anonN >= 50}
              onClick={() => bumpAnon(1)}
              className='press-step h-[46px] min-h-11 w-11 min-w-11 rounded-[10px] text-xl disabled:text-[#555]'
            >
              +
            </button>
          </div>
        </div>
        {errors?.anon ? (
          <p id='anon-err' className='mt-2 text-right text-[13px] text-destructive'>
            {te(countErrorKey(errors.anon))}
          </p>
        ) : null}
      </section>

      <div className='flex flex-col gap-2.5'>
        <button
          type='button'
          onClick={onCalculate}
          className='press hover-primary inline-flex h-[52px] items-center justify-center rounded-[10px] bg-primary text-base font-semibold text-primary-foreground'
        >
          {t('calculate')}
        </button>
        {hasData ? (
          <button
            type='button'
            onClick={(e) => onStartOver(e.currentTarget)}
            className='press hover-ghost inline-flex h-11 items-center justify-center rounded-[10px] text-base font-medium text-muted-foreground'
          >
            {t('startOver')}
          </button>
        ) : null}
      </div>

      <section className='mt-10 border-t border-[#2E2E2E] pt-8'>
        <h2 className='mb-2.5 text-[17px] font-semibold tracking-[-0.01em]'>{th('howTitle')}</h2>
        <p className='m-0 mb-3 text-[15px] leading-[1.5] text-[#9B9B9B]'>{th('howBody')}</p>
        <ol className='m-0 list-decimal space-y-1.5 pl-5 text-[15px] leading-[1.5] text-[#9B9B9B]'>
          <li>{th('how1')}</li>
          <li>{th('how2')}</li>
          <li>{th('how3')}</li>
        </ol>
      </section>
    </main>
  );
}
