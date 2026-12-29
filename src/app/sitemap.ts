import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

const siteUrl = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: 'yearly',
      priority: 1,
    },
  ];
}
