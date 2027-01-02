import '@frontend/styles/globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import WhatsAppWidget from '@frontend/components/WhatsAppWidget';
import ChatbotWidget from '@frontend/components/ChatbotWidget';
import PwaRegister from '@frontend/components/PwaRegister';
import { siteConfig } from '@shared/site-config';
import { getSiteUrl } from '@shared/seo';

const siteUrl = getSiteUrl();
const pageTitle = `${siteConfig.siteName} | ${siteConfig.tagline}`;
const hasRealPhone = !siteConfig.supportPhone.endsWith('9693000000');

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: siteConfig.siteName,
  url: siteUrl,
  description: siteConfig.description,
  logo: `${siteUrl}/icons/icon-512.png`,
  areaServed: [
    { '@type': 'City', name: siteConfig.primaryCity },
    { '@type': 'Country', name: 'India' },
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: siteConfig.primaryCity,
    addressCountry: 'IN',
  },
  ...(hasRealPhone ? { telephone: siteConfig.supportPhone } : {}),
  email: siteConfig.supportEmail,
};

export const viewport: Viewport = {
  themeColor: '#10233F',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: pageTitle,
    template: `%s | ${siteConfig.siteName}`,
  },
  description: siteConfig.description,
  keywords: [
    siteConfig.siteName,
    `home tutor in ${siteConfig.primaryCity}`,
    `private tutors ${siteConfig.primaryCity}`,
    'online tutors India',
    'CBSE tutor',
    'ICSE tutor',
    'maths tutor',
    'science tutor',
    'home tuition near me',
  ],
  applicationName: siteConfig.siteName,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: siteConfig.siteName,
    title: pageTitle,
    description: siteConfig.description,
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: siteConfig.siteName }],
  },
  twitter: {
    card: 'summary',
    title: pageTitle,
    description: siteConfig.description,
    images: ['/icons/icon-512.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: siteConfig.siteName,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-mist text-slate-900 antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
        <WhatsAppWidget />
        <ChatbotWidget />
        <PwaRegister />
      </body>
    </html>
  );
}
