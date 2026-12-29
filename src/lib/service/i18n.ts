'use server';

import { cookies } from 'next/headers';
import { defaultLocale, Locale } from '../utils';

const COOKIE_NAME = 'NEXT_LOCALE';

export async function getUserLocale() {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value || defaultLocale;
}

export async function setUserLocale(locale: Locale) {
  const store = await cookies();
  store.set(COOKIE_NAME, locale);
}
