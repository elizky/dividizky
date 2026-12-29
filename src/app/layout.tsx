import type { Metadata } from 'next';
import { Jura } from 'next/font/google';
import './globals.css';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import Footer from '@/components/Footer';
import Script from 'next/script';

const jura = Jura({ subsets: ['latin'] });

const siteUrl = 'https://dividizky.izky.dev';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Dividizky',
    template: '%s | Dividizky',
  },
  description:
    'Dividí gastos entre un grupo. Cargá quién pagó y cuánto; Dividizky te dice quién le paga a quién.',
  applicationName: 'Dividizky',
  authors: [{ name: 'Izky', url: 'https://izky.dev/' }],
  keywords: [
    'dividir gastos',
    'repartir cuentas',
    'expense splitter',
    'who paid what',
    'gastos compartidos',
  ],
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: 'Dividizky',
    description:
      'Dividí gastos entre un grupo. Cargá quién pagó y cuánto; Dividizky te dice quién le paga a quién.',
    url: siteUrl,
    siteName: 'Dividizky',
    locale: 'es',
    type: 'website',
    images: [
      {
        url: 'opengraph-image.png',
        width: 800,
        height: 600,
        alt: 'Dividizky',
      },
    ],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className='dark'>
      <Script
        async
        defer
        src='https://cloud.umami.is/script.js'
        data-website-id='b555fbdb-ec1e-4630-805d-7ea68d4266e9'
      />
      <body className={jura.className}>
        <NextIntlClientProvider messages={messages}>
          {children}
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
