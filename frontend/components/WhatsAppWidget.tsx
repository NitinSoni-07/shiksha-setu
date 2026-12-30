'use client';
import { usePathname } from 'next/navigation';
import { MessageCircle, Phone } from 'lucide-react';
import { getCallUrl, getWhatsAppUrl, siteConfig } from '@shared/site-config';

export default function WhatsAppWidget() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-[72px] right-5 z-30 flex flex-col items-end gap-2">
      <a
        href={getCallUrl()}
        aria-label={`Call ${siteConfig.siteName}`}
        className="w-10 h-10 rounded-full bg-navy text-white shadow-lg shadow-navy/30 grid place-items-center hover:scale-105 transition-transform border border-white/15"
        title={`Call ${siteConfig.supportPhone}`}
      >
        <Phone size={16} />
      </a>
      <a
        href={getWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white grid place-items-center shadow-lg shadow-emerald-600/30 hover:scale-105 transition-all"
        title="WhatsApp Support"
      >
        <MessageCircle size={18} />
      </a>
    </div>
  );
}
