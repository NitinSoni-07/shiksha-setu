import Link from 'next/link';
import { CheckCircle2, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import SiteHeader from '@frontend/components/SiteHeader';
import SiteFooter from '@frontend/components/SiteFooter';
import { siteConfig } from '@shared/site-config';

export default function AboutPage() {
  return (
    <main className="min-h-screen flex flex-col bg-mist">
      <SiteHeader />
      <section className="bg-gradient-to-br from-[#0F2147] via-[#1E40AF] to-[#5B21B6] text-white py-16">
        <div className="container max-w-4xl">
          <div className="eyebrow text-amber-300">About {siteConfig.siteName}</div>
          <h1 className="text-3xl sm:text-5xl font-extrabold mt-2">{siteConfig.tagline}</h1>
          <p className="text-blue-100/85 mt-4 text-base sm:text-lg leading-7">{siteConfig.description}</p>
        </div>
      </section>

      <section className="container py-12 flex-1 max-w-5xl">
        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: <ShieldCheck className="text-blue" size={26} />,
              title: 'Verified Educators',
              body: 'Every tutor profile is reviewed for qualifications, teaching subjects, experience, and preferred localities.',
            },
            {
              icon: <GraduationCap className="text-emerald-600" size={26} />,
              title: 'Transparent Pricing',
              body: 'Compare hourly, weekly, and monthly tuition options upfront before sending an enquiry or booking.',
            },
            {
              icon: <Users className="text-violet-600" size={26} />,
              title: 'Dedicated Support',
              body: `Local coverage across ${siteConfig.primaryCity} and online tutoring nationwide with responsive WhatsApp and phone coordination.`,
            },
          ].map((c) => (
            <div className="card p-6" key={c.title}>
              {c.icon}
              <h2 className="text-lg font-extrabold text-navy mt-3">{c.title}</h2>
              <p className="text-sm muted mt-2 leading-6">{c.body}</p>
            </div>
          ))}
        </div>

        <div className="card p-6 sm:p-8 mt-8">
          <h2 className="text-2xl font-extrabold text-navy">How {siteConfig.siteName} works</h2>
          <div className="grid sm:grid-cols-2 gap-4 mt-5">
            {[
              'Parents register once and manage one or more student profiles with class, board, and subjects.',
              'Verified tutors showcase transparent class-wise and subject-wise fee structures.',
              'Tutors can register directly, manage availability, apply to student needs, and respond to enquiries.',
              'Secure online booking payments and clear status tracking keep parents and tutors aligned.',
            ].map((item) => (
              <div className="flex items-start gap-2.5 text-sm text-slate-700" key={item}>
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link href="/register" className="btn btn-primary">
              Register as Parent
            </Link>
            <Link href="/register/teacher" className="btn btn-light">
              Register as Tutor
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
