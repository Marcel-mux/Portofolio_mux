import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-01T00:00:00+08:00');
  return [
    {
      url: 'https://marcelt.is-a.dev/',
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: 'https://marcelt.is-a.dev/CV_Marcelino_M_Turangan.pdf',
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];
}
