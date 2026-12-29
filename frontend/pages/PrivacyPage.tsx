import SiteHeader from '@frontend/components/SiteHeader';
import SiteFooter from '@frontend/components/SiteFooter';
import { siteConfig } from '@shared/site-config';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen flex flex-col bg-mist">
      <SiteHeader />
      <article className="container py-12 flex-1 max-w-3xl">
        <div className="card p-6 sm:p-10 space-y-5">
          <div className="eyebrow">Legal</div>
          <h1 className="text-3xl font-extrabold text-navy">Privacy Policy</h1>
          <p className="text-sm text-slate-700 leading-7">
            {siteConfig.siteName} respects the privacy of parents, students, and tutors. We collect only the contact,
            class, subject, and location information required to match learners with suitable tutors and coordinate
            enquiries.
          </p>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">1. Student Privacy Protection</h2>
            <p className="text-sm muted leading-6">
              Public student requirement listings never expose parent names, email addresses, or phone numbers. Only
              class, board, preferred mode, and general locality are shown alongside an anonymized reference code.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">2. Security &amp; Cookies</h2>
            <p className="text-sm muted leading-6">
              Passwords are stored using strong cryptographic hashing, sessions use HTTP-only cookies, and email OTP
              verification protects account ownership.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">3. Contact for Data Requests</h2>
            <p className="text-sm muted leading-6">
              To update or delete your account information, write to {siteConfig.supportEmail} or call{' '}
              {siteConfig.supportPhone}.
            </p>
          </section>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
