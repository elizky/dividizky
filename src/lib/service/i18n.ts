'use server';

import { cookies } from 'next/headers';
import { defaultLocale, type Locale } from '@/lib/locale';

const COOKIE_NAME = 'NEXT_LOCALE';
const MAX_AGE = 60 * 60 * 24 * 365;

function isLocale(value: string): value is Locale {
  return value === 'en' || value === 'es';
}

export async function getUserLocale() {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  if (value && isLocale(value)) return value;
  return defaultLocale;
}

export async function setUserLocale(locale: Locale) {
  if (!isLocale(locale)) return;
  const store = await cookies();
  store.set(COOKIE_NAME, locale, {
    path: '/',
    maxAge: MAX_AGE,
    sameSite: 'lax',
    secure: true,
  });
}
