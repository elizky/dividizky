'use client';

import { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { setUserLocale } from '@/lib/service/i18n';
import type { Locale } from '@/lib/locale';
import { cn } from '@/lib/utils';

function BrandMark() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
      <path d='M5 19 19 5' stroke='#22C55E' strokeWidth='2.2' strokeLinecap='round' />
      <circle cx='7' cy='7' r='1.6' fill='#22C55E' />
      <circle cx='17' cy='17' r='1.6' fill='#22C55E' />
    </svg>
  );
}

export default function Header() {
  const t = useTranslations('Header');
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [, start] = useTransition();

  const setLocale = (next: Locale) => {
    if (next === locale) return;
    start(async () => {
      await setUserLocale(next);
      router.refresh();
    });
  };

  return (
    <header className='flex items-center justify-between border-b border-border px-5 py-[18px] lg:px-[max(40px,calc((100%-1080px)/2))] lg:py-[22px]'>
      <div className='flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em]'>
        <BrandMark />
        <span>{t('brand')}</span>
      </div>
      <div className='inline-flex gap-0.5 rounded-[10px] border border-border p-[3px]' role='group' aria-label={t('language')}>
        {(['es', 'en'] as const).map((code) => (
          <button
            key={code}
            type='button'
            aria-current={locale === code}
            onClick={() => setLocale(code)}
            className={cn(
              'press min-h-11 min-w-11 rounded-[7px] px-[11px] py-2.5 font-mono text-xs leading-none uppercase focus-visible:border-[#4A4A4A] focus-visible:shadow-[0_0_0_3px_rgba(237,237,237,0.08)]',
              locale === code ? 'bg-accent text-foreground' : 'text-muted-foreground'
            )}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  );
}
