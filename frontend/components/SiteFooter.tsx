import Link from 'next/link';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getCallUrl, getWhatsAppUrl, siteConfig } from '@shared/site-config';

export default function SiteFooter() {
  return (
    <footer className="bg-[#0b192d] text-white/80 pt-14 pb-9 border-t border-white/10">
      <div className="container grid sm:grid-cols-2 lg:grid-cols-4 gap-9">
        <div>
          <div className="text-white font-extrabold text-xl">{siteConfig.siteName}</div>
          <p className="text-sm mt-2 text-white/65 leading-6">{siteConfig.description}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold transition-colors"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
            <a
              href={getCallUrl()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 text-xs font-bold transition-colors"
            >
              <Phone size={14} /> Call Now
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-wider">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link href="/#teachers" className="hover:text-white transition-colors">
                Find Verified Tutors
              </Link>
            </li>
            <li>
              <Link href="/#for-students" className="hover:text-white transition-colors">
                Student Tuition Board
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white transition-colors">
                Parent Registration
              </Link>
            </li>
            <li>
              <Link href="/register/teacher" className="hover:text-white transition-colors">
                Tutor Registration
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white transition-colors">
                Sign in (Parent / Tutor / Admin)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-wider">Company &amp; Legal</h3>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link href="/about" className="hover:text-white transition-colors">
                About {siteConfig.siteName}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white transition-colors">
                Contact &amp; Support
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white transition-colors">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold text-sm uppercase tracking-wider">Help &amp; Office</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-white/70">
            <li className="flex items-start gap-2">
              <Phone size={15} className="text-amber-300 shrink-0 mt-0.5" />
              <a href={getCallUrl()} className="hover:text-white">
                {siteConfig.supportPhone}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Mail size={15} className="text-amber-300 shrink-0 mt-0.5" />
              <a href={`mailto:${siteConfig.supportEmail}`} className="hover:text-white break-all">
                {siteConfig.supportEmail}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={15} className="text-amber-300 shrink-0 mt-0.5" />
              <span>{siteConfig.officeAddress}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="container mt-10 pt-6 border-t border-white/10 flex flex-wrap justify-between items-center gap-4 text-xs text-white/50">
        <p>© {new Date().getFullYear()} {siteConfig.siteName}. All rights reserved.</p>
        <p>{siteConfig.tagline}</p>
      </div>
    </footer>
  );
}
