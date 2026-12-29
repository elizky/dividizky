import { useTranslations } from 'next-intl';
import Link from 'next/link';

export default function Footer() {
  const t = useTranslations('Footer');

  return (
    <footer className='px-5 py-5 text-center font-mono text-xs text-muted-foreground'>
      {t('createdBy')}{' '}
      <Link href='https://www.izky.dev/' target='_blank' rel='noopener' className='hover:underline'>
        {t('izky')}
      </Link>
    </footer>
  );
}
