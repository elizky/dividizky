import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Dividizky',
    short_name: 'Dividizky',
    description: 'Dividí gastos entre un grupo. Cargá quién pagó y cuánto; te decimos quién le paga a quién.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1C1C1C',
    theme_color: '#1C1C1C',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
