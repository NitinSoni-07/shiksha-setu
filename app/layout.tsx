import '@frontend/styles/globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import WhatsAppWidget from '@frontend/components/WhatsAppWidget';
import ChatbotWidget from '@frontend/components/ChatbotWidget';
import { siteConfig } from '@shared/site-config';

export const metadata: Metadata = {
  title: `${siteConfig.siteName} | ${siteConfig.tagline}`,
  description: siteConfig.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-mist text-slate-900 antialiased">
        {children}
        <WhatsAppWidget />
        <ChatbotWidget />
      </body>
    </html>
  );
}
