import SiteHeader from '@frontend/components/SiteHeader';
import SiteFooter from '@frontend/components/SiteFooter';
import { siteConfig } from '@shared/site-config';

export default function TermsPage() {
  return (
    <main className="min-h-screen flex flex-col bg-mist">
      <SiteHeader />
      <article className="container py-12 flex-1 max-w-3xl">
        <div className="card p-6 sm:p-10 space-y-5">
          <div className="eyebrow">Legal</div>
          <h1 className="text-3xl font-extrabold text-navy">Terms of Service</h1>
          <p className="text-sm text-slate-700 leading-7">
            By accessing or using {siteConfig.siteName}, parents, students, and tutors agree to provide accurate
            academic, contact, and qualification details and to use the platform solely for legitimate educational
            matching and tuition coordination.
          </p>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">1. Tutor Verification &amp; Conduct</h2>
            <p className="text-sm muted leading-6">
              Tutors submitting profiles or applying to student requests must provide truthful academic credentials and
              maintain professional conduct during demo and regular classes.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">2. Tuition Fees &amp; Online Payments</h2>
            <p className="text-sm muted leading-6">
              Listed fees are shown clearly per class, subject, mode, and billing period. When online payment is used for
              a confirmed booking, platform coordination charges ({siteConfig.platformCommissionPercent}%) and tutor
              payout shares are recorded transparently.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-bold text-navy text-lg">3. Account Safety &amp; Support</h2>
            <p className="text-sm muted leading-6">
              Accounts violating safety policies or sharing misleading information may be suspended by the platform
              administrator. For disputes or refund inquiries, contact {siteConfig.supportEmail}.
            </p>
          </section>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
