import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
    sitemap: 'https://marcelt.is-a.dev/sitemap.xml',
    host: 'https://marcelt.is-a.dev',
  };
}
