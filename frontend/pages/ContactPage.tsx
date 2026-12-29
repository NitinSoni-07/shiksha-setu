import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import SiteHeader from '@frontend/components/SiteHeader';
import SiteFooter from '@frontend/components/SiteFooter';
import { getCallUrl, getWhatsAppUrl, siteConfig } from '@shared/site-config';

export default function ContactPage() {
  return (
    <main className="min-h-screen flex flex-col bg-mist">
      <SiteHeader />
      <section className="container py-14 flex-1 max-w-4xl">
        <div className="eyebrow">Support &amp; Enquiries</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-navy mt-2">Contact {siteConfig.siteName}</h1>
        <p className="muted mt-2 max-w-2xl">
          Need help choosing the right home or online tutor, onboarding as a teacher, or checking an active booking?
          Reach our coordination team directly.
        </p>

        <div className="grid sm:grid-cols-2 gap-5 mt-8">
          <a
            href={getWhatsAppUrl(`Hello ${siteConfig.siteName} team, I need help with a tuition enquiry.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="card card-hover p-6 border-emerald-200 bg-emerald-50/40"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white grid place-items-center">
              <MessageCircle size={22} />
            </div>
            <h2 className="text-lg font-extrabold text-navy mt-4">Chat on WhatsApp</h2>
            <p className="text-sm muted mt-1">Fastest response for parent enquiries &amp; demo scheduling.</p>
            <span className="inline-block text-sm font-bold text-emerald-700 mt-3">Message Now →</span>
          </a>

          <a href={getCallUrl()} className="card card-hover p-6">
            <div className="w-11 h-11 rounded-xl bg-navy text-white grid place-items-center">
              <Phone size={22} />
            </div>
            <h2 className="text-lg font-extrabold text-navy mt-4">Call Coordination Desk</h2>
            <p className="text-sm muted mt-1">Speak directly with our tutor support team.</p>
            <span className="inline-block text-sm font-bold text-blue mt-3">{siteConfig.supportPhone}</span>
          </a>

          <a href={`mailto:${siteConfig.supportEmail}`} className="card card-hover p-6">
            <div className="w-11 h-11 rounded-xl bg-blue text-white grid place-items-center">
              <Mail size={22} />
            </div>
            <h2 className="text-lg font-extrabold text-navy mt-4">Email Support</h2>
            <p className="text-sm muted mt-1">For feedback, tutor verification docs, or billing help.</p>
            <span className="inline-block text-sm font-bold text-blue mt-3 break-all">{siteConfig.supportEmail}</span>
          </a>

          <div className="card p-6">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-white grid place-items-center">
              <MapPin size={22} />
            </div>
            <h2 className="text-lg font-extrabold text-navy mt-4">Office Location</h2>
            <p className="text-sm muted mt-1">{siteConfig.officeAddress}</p>
            <p className="text-xs text-slate-500 mt-3">Primary service hub: {siteConfig.primaryCity} &amp; All India Online</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
