'use client';
import { usePathname } from 'next/navigation';
import { MessageCircle, Phone } from 'lucide-react';
import { getCallUrl, getWhatsAppUrl, siteConfig } from '@shared/site-config';

export default function WhatsAppWidget() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      <a
        href={getCallUrl()}
        aria-label={`Call ${siteConfig.siteName}`}
        className="w-11 h-11 rounded-full bg-navy text-white shadow-lg shadow-navy/30 grid place-items-center hover:scale-105 transition-transform border border-white/15"
        title={`Call ${siteConfig.supportPhone}`}
      >
        <Phone size={18} />
      </a>
      <a
        href={getWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-4 py-3 shadow-xl shadow-emerald-600/30 hover:scale-105 transition-all"
      >
        <MessageCircle size={18} />
        <span className="hidden sm:inline">WhatsApp Help</span>
      </a>
    </div>
  );
}
