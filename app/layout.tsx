import '@frontend/styles/globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'ShikshaSetu | Find the right home tutor',
  description: 'Discover verified home tutors, compare tuition fees and send an enquiry.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-mist text-slate-900 antialiased">{children}</body>
    </html>
  );
}
