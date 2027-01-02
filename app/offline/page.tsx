'use client';

import { siteConfig } from '@shared/site-config';

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-mist flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-soft border border-slate-200 p-8 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-navy grid place-items-center mb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt={siteConfig.siteName} className="w-12 h-12 rounded-xl" />
        </div>
        <h1 className="text-2xl font-extrabold text-navy">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-slate-600 leading-6">
          Please check your internet connection and try again to browse tutors and manage your {siteConfig.siteName}{' '}
          account.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 w-full rounded-xl bg-navy text-white font-bold text-sm py-3 px-4 hover:opacity-95 transition"
        >
          Retry
        </button>
      </div>
    </main>
  );
}
