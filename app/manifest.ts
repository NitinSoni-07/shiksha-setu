import type { MetadataRoute } from 'next';
import { siteConfig } from '@shared/site-config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.siteName} — ${siteConfig.tagline}`,
    short_name: siteConfig.siteName,
    description: siteConfig.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#10233F',
    theme_color: '#10233F',
    categories: ['education', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
