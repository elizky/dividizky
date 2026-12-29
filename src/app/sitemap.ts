import type { MetadataRoute } from 'next';

const siteUrl = 'https://dividizky.izky.dev';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: 'yearly',
      priority: 1,
    },
  ];
}
