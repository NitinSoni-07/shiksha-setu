'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, GraduationCap, Mail, RefreshCw } from 'lucide-react';

export default function VerifyEmailPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');
  const [verifyErr, setVerifyErr] = useState(false);

  const [resendBusy, setResendBusy] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendErr, setResendErr] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    fetch('/api/parent/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.email) {
          setEmail(d.user.email);
          if (d.user.emailVerifiedAt) setVerified(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setVerifyBusy(true);
    setVerifyMsg('');
    setVerifyErr(false);
    try {
      const r = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const d = await r.json();
      setVerifyErr(!r.ok);
      setVerifyMsg(d.message || d.error || 'Could not verify OTP.');
      if (r.ok) {
        setVerified(true);
      }
    } catch {
      setVerifyErr(true);
      setVerifyMsg('Unable to verify OTP right now. Please try again.');
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleResend() {
    setResendBusy(true);
    setResendMsg('');
    setResendErr(false);
    try {
      const r = await fetch('/api/auth/verify-email/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(email ? { email } : {}),
      });
      const d = await r.json();
      setResendErr(!r.ok);
      setResendMsg(d.message || d.error || 'Could not send verification OTP.');
      if (r.ok) {
        if (d.alreadyVerified) {
          setVerified(true);
        } else if (Number(d.cooldownSeconds) > 0) {
          setCooldown(Number(d.cooldownSeconds));
        }
      } else if (r.status === 429 && Number(d.retryAfterSeconds) > 0) {
        setCooldown(Number(d.retryAfterSeconds));
      }
    } catch {
      setResendErr(true);
      setResendMsg('Unable to send verification OTP right now.');
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50/90 via-sky-50/70 to-amber-50/60 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-5">
          <Link href="/" className="inline-flex items-center gap-2.5 font-extrabold text-xl text-navy">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy via-blue to-indigo-600 text-white grid place-items-center shadow-md shadow-blue/25">
              <GraduationCap size={20} />
            </span>
            ShikshaSetu
          </Link>
        </div>

        <div className="card overflow-hidden shadow-xl">
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-violet-500 to-emerald-400" />
          <div className="p-6 sm:p-8">
            {verified ? (
              <div className="text-center py-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto grid place-items-center border border-emerald-200">
                  <CheckCircle2 size={26} />
                </div>
                <h1 className="text-2xl font-extrabold text-navy mt-4">Email verified</h1>
                {email && <p className="text-xs font-semibold text-emerald-700 mt-1">{email}</p>}
                <p className="text-sm muted mt-2">
                  {verifyMsg || 'Your email address has been verified successfully.'}
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 mt-6">
                  <Link href="/parent" className="btn btn-primary flex-1">
                    Go to Parent Dashboard
                  </Link>
                  <Link href="/" className="btn btn-light flex-1">
                    Browse Tutors
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue border border-blue-200 grid place-items-center shrink-0">
                    <Mail size={22} />
                  </div>
                  <div>
                    <h1 className="text-xl font-extrabold text-navy">Verify your email with OTP</h1>
                    <p className="text-xs muted">Enter the 6-digit OTP sent to your email (valid for 30 minutes).</p>
                  </div>
                </div>

                <form onSubmit={handleVerify} className="mt-5 space-y-3">
                  <label className="block text-sm font-semibold text-slate-700">
                    Registered parent email
                    <input
                      className="field mt-1.5"
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>

                  <label className="block text-sm font-semibold text-slate-700">
                    6-digit Email OTP
                    <input
                      className="field mt-1.5 tracking-widest font-bold"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="Enter 6-digit OTP"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={verifyBusy || !email.includes('@') || code.length !== 6}
                    className="btn btn-primary w-full"
                  >
                    {verifyBusy ? 'Verifying…' : 'Verify Email OTP'}
                  </button>
                </form>

                {verifyMsg && (
                  <div className={`${verifyErr ? 'alert-error' : 'alert-info'} mt-3`}>{verifyMsg}</div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendBusy || cooldown > 0 || !email.includes('@')}
                    className="btn btn-light w-full"
                  >
                    <RefreshCw size={15} className={resendBusy ? 'animate-spin' : ''} />
                    {resendBusy
                      ? 'Sending OTP…'
                      : cooldown > 0
                        ? `Resend OTP (${cooldown}s)`
                        : 'Send / Resend Email OTP'}
                  </button>
                  {resendMsg && (
                    <div className={`${resendErr ? 'alert-error' : 'alert-info'} mt-3`}>{resendMsg}</div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between text-xs font-semibold">
                  <Link href="/login" className="text-blue hover:underline">
                    Back to sign in
                  </Link>
                  <Link href="/parent" className="text-slate-600 hover:text-navy">
                    Parent dashboard →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
