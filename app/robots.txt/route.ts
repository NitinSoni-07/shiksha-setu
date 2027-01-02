import { getSiteUrl } from '@shared/seo';

export const dynamic = 'force-dynamic';

export function GET() {
  const baseUrl = getSiteUrl();
  const body = [
    'User-Agent: *',
    'Allow: /',
    'Allow: /about',
    'Allow: /contact',
    'Allow: /privacy',
    'Allow: /terms',
    'Allow: /teachers/',
    'Disallow: /admin',
    'Disallow: /parent',
    'Disallow: /teacher',
    'Disallow: /api/',
    'Disallow: /offline',
    'Disallow: /login',
    'Disallow: /reset-password',
    'Disallow: /verify-email',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `Host: ${baseUrl}`,
    '',
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
