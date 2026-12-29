import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: '404',
};

export default async function NotFound() {
  const t = await getTranslations('NotFound');

  return (
    <main className='mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-16'>
      <meta name='robots' content='noindex, nofollow' />
      <p className='mb-3 font-mono text-sm text-muted-foreground'>404</p>
      <h1 className='mb-2.5 text-[30px] leading-[1.1] font-semibold tracking-[-0.02em]'>{t('title')}</h1>
      <p className='mb-8 text-base leading-[1.5] text-muted-foreground'>{t('body')}</p>
      <Link
        href='/'
        className='press hover-primary inline-flex h-[52px] items-center justify-center rounded-[10px] bg-primary text-base font-semibold text-primary-foreground'
      >
        {t('home')}
      </Link>
    </main>
  );
}
