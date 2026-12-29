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
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
