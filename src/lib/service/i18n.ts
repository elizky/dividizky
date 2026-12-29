'use server';

import { cookies } from 'next/headers';
import { defaultLocale, type Locale } from '@/lib/locale';

const COOKIE_NAME = 'NEXT_LOCALE';

export async function getUserLocale() {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  if (value === 'en' || value === 'es') return value;
  return defaultLocale;
}

export async function setUserLocale(locale: Locale) {
  const store = await cookies();
  store.set(COOKIE_NAME, locale);
}
