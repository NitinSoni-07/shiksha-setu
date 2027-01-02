import '@frontend/styles/globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import WhatsAppWidget from '@frontend/components/WhatsAppWidget';
import ChatbotWidget from '@frontend/components/ChatbotWidget';
import PwaRegister from '@frontend/components/PwaRegister';
import { siteConfig } from '@shared/site-config';

export const viewport: Viewport = {
  themeColor: '#10233F',
};

export const metadata: Metadata = {
  title: `${siteConfig.siteName} | ${siteConfig.tagline}`,
  description: siteConfig.description,
  applicationName: siteConfig.siteName,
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
        {children}
        <WhatsAppWidget />
        <ChatbotWidget />
        <PwaRegister />
      </body>
    </html>
  );
}
