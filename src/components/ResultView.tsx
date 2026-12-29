'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Check, Copy, Pencil } from 'lucide-react';
import { formatCents, splitCurrency } from '@/lib/parse';
import { anonGroupingNote, displayName, remainderNote, type Settlement } from '@/lib/settle';
import { buildShareText, settledCopy } from '@/lib/share';
import { cn } from '@/lib/utils';
import type { Locale } from '@/lib/locale';

type Props = {
  settlement: Settlement;
  onEdit: () => void;
  onStartOver: () => void;
};

export default function ResultView({ settlement, onEdit, onStartOver }: Props) {
  const t = useTranslations('Result');
  const locale = useLocale() as Locale;
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const fmt = (c: number) => formatCents(c, locale);
  const majority =
    settlement.r > settlement.n - settlement.r ? settlement.base + 1 : settlement.base;
  const hero = splitCurrency(majority, locale);
  const named = settlement.parts.filter((p) => !p.anon);
  const shareText = buildShareText(settlement, locale);
  const wa = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
  const rem = remainderNote(settlement, locale);
  const grouping = anonGroupingNote(settlement, locale);

  const copy = async () => {
    setCopyError(false);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <main className='mx-auto w-full max-w-[480px] flex-1 px-5 pb-12 pt-10 lg:max-w-[520px] lg:pt-[72px]'>
      <div className='mb-7 border-b border-border pb-7'>
        <p className='mb-1.5 text-[15px] text-muted-foreground'>{t('each')}</p>
        <p className='m-0 font-mono text-[46px] leading-none font-medium tracking-[-0.03em] lg:text-[56px]'>
          <span className='mr-1.5 align-[6px] text-[30px] font-normal text-muted-foreground'>
            {hero.currency}
          </span>
          {hero.integer}
          <span className='text-2xl font-normal text-muted-foreground'>{hero.decimal}</span>
        </p>
        <div className='mt-[22px] grid grid-cols-2 gap-4'>
          <div className='flex flex-col gap-1'>
            <span className='text-[13px] text-muted-foreground'>{t('total')}</span>
            <span className='font-mono text-base'>{fmt(settlement.total)}</span>
          </div>
          <div className='flex flex-col gap-1'>
            <span className='text-[13px] text-muted-foreground'>{t('people')}</span>
            <span className='font-mono text-base'>{settlement.n}</span>
          </div>
        </div>
      </div>

      <section className='mb-9'>
        <h2 className='mb-3.5 text-[17px] font-semibold'>{t('whoPays')}</h2>
        {settlement.payments.length === 0 ? (
          <p>{settledCopy(locale)}</p>
        ) : (
          <ul className='m-0 list-none p-0'>
            {settlement.payments.map((payment, index) => {
              const from = displayName(payment.from, settlement.parts, locale);
              const to = displayName(payment.to, settlement.parts, locale);
              return (
                <li
                  key={index}
                  className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-4 first:border-t'
                >
                  <div className='flex min-w-0 flex-wrap items-center gap-2.5 text-base'>
                    <span className={payment.from.anon ? 'text-muted-foreground' : undefined}>{from}</span>
                    <span className='inline-flex text-[#6B6B6B]' aria-hidden='true'>
                      <ArrowRight className='size-4' />
                    </span>
                    <span>{to}</span>
                  </div>
                  <span className='whitespace-nowrap font-mono text-base'>{fmt(payment.cents)}</span>
                </li>
              );
            })}
          </ul>
        )}
        {rem ? <p className='mt-3 text-[13px] leading-snug text-muted-foreground'>{rem}</p> : null}
        {!rem && grouping ? (
          <p className='mt-3 text-[13px] leading-snug text-muted-foreground'>{grouping}</p>
        ) : null}
      </section>

      <section className='mb-9'>
        <h2 className='mb-3.5 text-[17px] font-semibold'>{t('balances')}</h2>
        <ul className='m-0 list-none p-0'>
          {named.map((part) => (
            <li
              key={part.id}
              className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-border py-3 text-[15px] first:border-t'
            >
              <span>{displayName(part, settlement.parts, locale)}</span>
              <span
                className={cn(
                  'row-span-2 self-center font-mono text-[15px]',
                  part.balance > 0 && 'text-primary'
                )}
              >
                {part.balance > 0 ? '+' : part.balance < 0 ? '−' : ''}
                {fmt(Math.abs(part.balance))}
              </span>
              <span className='text-[13px] text-muted-foreground'>{t('paid', { amount: fmt(part.paid) })}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className='flex flex-col gap-2.5'>
        <a
          href={wa}
          target='_blank'
          rel='noopener'
          className='press hover-primary inline-flex h-[52px] items-center justify-center gap-2.5 rounded-[10px] bg-primary text-base font-semibold text-primary-foreground'
        >
          <WhatsAppIcon />
          {t('whatsapp')}
        </a>
        <div className='grid grid-cols-2 gap-2.5'>
          <button
            type='button'
            onClick={onEdit}
            className='press hover-secondary inline-flex h-[52px] items-center justify-center gap-2 rounded-[10px] border border-border bg-secondary text-[15px] font-medium'
          >
            <Pencil className='size-4' />
            {t('edit')}
          </button>
          <button
            type='button'
            onClick={copy}
            className={cn(
              'press inline-flex h-[52px] items-center justify-center gap-2 rounded-[10px] border border-border bg-secondary text-[15px] font-medium',
              copied ? 'border-transparent bg-primary/15 text-primary' : 'hover-secondary'
            )}
          >
            {copied ? <Check className='size-[18px]' /> : <Copy className='size-[18px]' />}
            {copied ? t('copied') : t('copy')}
          </button>
        </div>
        <button
          type='button'
          onClick={onStartOver}
          className='press hover-ghost inline-flex h-11 items-center justify-center rounded-[10px] text-base font-medium text-muted-foreground'
        >
          {t('startOver')}
        </button>
        {copied ? (
          <p className='mt-3 flex items-center gap-2 text-sm text-primary' role='status'>
            <Check className='size-[18px]' />
            {t('copiedStatus')}
          </p>
        ) : null}
        {copyError ? (
          <p className='text-sm text-destructive' role='status'>
            {t('copyError')}
          </p>
        ) : null}
      </div>
    </main>
  );
}

function WhatsAppIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
      <path
        d='M4 20l1.3-4A8 8 0 1 1 8 18.7z'
        stroke='currentColor'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}
