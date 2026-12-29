export const SITE_URL = 'https://dividizky.izky.dev';
export const CANONICAL_HOST = 'dividizky.izky.dev';

export function requestHost(headerList: Headers): string {
  const raw = headerList.get('x-forwarded-host') ?? headerList.get('host') ?? '';
  return raw.split(',')[0].trim().split(':')[0].toLowerCase();
}

export function shouldNoindex(host: string): boolean {
  return host !== CANONICAL_HOST;
}
