import { getTranslations } from 'next-intl/server';
import HomeComponent from '@/components/Home';

export default async function Home() {
  const t = await getTranslations('Seo');

  return (
    <>
      <section className='sr-only'>
        <h2>{t('howTitle')}</h2>
        <p>{t('howBody')}</p>
        <ol>
          <li>{t('how1')}</li>
          <li>{t('how2')}</li>
          <li>{t('how3')}</li>
        </ol>
      </section>
      <HomeComponent />
    </>
  );
}
