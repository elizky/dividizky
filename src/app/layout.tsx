import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import Script from 'next/script';
import './globals.css';
import { requestHost, shouldNoindex, SITE_URL } from '@/lib/site';

const schibsted = localFont({
  src: [
    { path: '../fonts/SchibstedGrotesk-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/SchibstedGrotesk-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/SchibstedGrotesk-600.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/SchibstedGrotesk-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-schibsted',
  display: 'swap',
});

const jetbrains = localFont({
  src: '../fonts/JetBrainsMono-latin.woff2',
  variable: '--font-jetbrains',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: 'meta' });
  const host = requestHost(await headers());
  const noindex = shouldNoindex(host);
  const ogLocale = locale === 'en' ? 'en_US' : 'es_AR';

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t('title'),
      template: `%s | Dividizky`,
    },
    description: t('description'),
    applicationName: 'Dividizky',
    authors: [{ name: 'Izky', url: 'https://www.izky.dev/' }],
    keywords: t('keywords')
      .split(',')
      .map((k) => k.trim()),
    alternates: {
      canonical: SITE_URL,
    },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: SITE_URL,
      siteName: 'Dividizky',
      locale: ogLocale,
      alternateLocale: ogLocale === 'es_AR' ? ['en_US'] : ['es_AR'],
      type: 'website',
      images: [
        {
          url: 'opengraph-image.png',
          width: 1200,
          height: 630,
          alt: 'Dividizky',
        },
      ],
    },
    icons: {
      icon: [
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: [{ url: '/apple-icon.png', sizes: '180x180' }],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Dividizky',
    url: SITE_URL,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web browser',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    inLanguage: ['es', 'en'],
    author: {
      '@type': 'Organization',
      name: 'Izky',
      url: 'https://www.izky.dev/',
    },
  };

  return (
    <html lang={locale} className={`dark ${schibsted.variable} ${jetbrains.variable}`}>
      <body className='font-sans antialiased'>
        <script
          type='application/ld+json'
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
        <Script
          src='https://cloud.umami.is/script.js'
          data-website-id='b555fbdb-ec1e-4630-805d-7ea68d4266e9'
          strategy='afterInteractive'
          nonce={nonce}
        />
      </body>
    </html>
  );
}
