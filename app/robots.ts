import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@shared/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/contact', '/privacy', '/terms', '/teachers/'],
        disallow: ['/admin', '/parent', '/teacher', '/api/', '/offline', '/login', '/reset-password', '/verify-email'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
