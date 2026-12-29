'use client';
import { useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Menu, MessageCircle, X } from 'lucide-react';
import { getWhatsAppUrl, siteConfig } from '@shared/site-config';

export default function SiteHeader({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
      <div className="container h-[70px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy via-blue to-indigo-600 text-white grid place-items-center shadow-md shadow-blue/25">
            <GraduationCap size={20} />
          </span>
          <span className="font-extrabold text-lg sm:text-xl tracking-tight text-navy">{siteConfig.siteName}</span>
        </Link>

        {!compact && (
          <nav className="hidden lg:flex items-center gap-1.5 text-sm font-semibold text-slate-600">
            <Link href="/#teachers" className="px-3 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue transition-colors">
              For Tutors
            </Link>
            <Link
              href="/#for-students"
              className="px-3 py-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              For Students
            </Link>
            <Link href="/about" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-navy transition-colors">
              About
            </Link>
            <Link href="/contact" className="px-3 py-1.5 rounded-lg hover:bg-slate-100 hover:text-navy transition-colors">
              Contact
            </Link>
          </nav>
        )}

        <div className="hidden md:flex items-center gap-2">
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 py-2 px-3 text-xs"
          >
            <MessageCircle size={14} /> WhatsApp
          </a>
          <Link className="btn btn-light py-2 px-3 text-xs" href="/register/teacher">
            Become a Tutor
          </Link>
          <Link className="btn btn-light py-2 px-3.5 text-xs" href="/login">
            Log in
          </Link>
          <Link
            className="btn bg-gradient-to-r from-blue to-indigo-600 text-white shadow-md shadow-blue/20 py-2 px-3.5 text-xs hover:brightness-110"
            href="/register"
          >
            Get started →
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-2 text-sm font-semibold">
          <Link href="/#teachers" onClick={() => setOpen(false)} className="block py-1.5 text-slate-700">
            For Tutors
          </Link>
          <Link href="/#for-students" onClick={() => setOpen(false)} className="block py-1.5 text-slate-700">
            For Students
          </Link>
          <Link href="/about" onClick={() => setOpen(false)} className="block py-1.5 text-slate-700">
            About Us
          </Link>
          <Link href="/contact" onClick={() => setOpen(false)} className="block py-1.5 text-slate-700">
            Contact &amp; Support
          </Link>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <Link href="/login" onClick={() => setOpen(false)} className="btn btn-light text-xs">
              Log in
            </Link>
            <Link href="/register" onClick={() => setOpen(false)} className="btn btn-primary text-xs">
              Parent Signup
            </Link>
            <Link href="/register/teacher" onClick={() => setOpen(false)} className="btn btn-light text-xs col-span-2">
              Register as a Tutor
            </Link>
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn bg-emerald-600 text-white text-xs col-span-2"
            >
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
