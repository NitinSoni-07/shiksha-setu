'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';

export default function ResetPassword() {
  const [email, M] = useState('');
  const [otp, O] = useState('');
  const [password, P] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [sent, S] = useState(false);
  const [verified, V] = useState(false);
  const [msg, G] = useState('');
  const [msgErr, setMsgErr] = useState(false);
  const [busy, B] = useState(false);
  const [otpBusy, OB] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function send() {
    G('');
    setMsgErr(false);
    OB(true);
    try {
      const r = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose: 'PASSWORD_RESET' }),
      });
      const d = await r.json();
      setMsgErr(!r.ok);
      G(d.error || d.message);
      if (r.ok) {
        S(true);
        setCooldown(Number(d.cooldownSeconds) > 0 ? Number(d.cooldownSeconds) : 60);
      } else if (r.status === 429 && d.reason === 'COOLDOWN' && Number(d.retryAfterSeconds) > 0) {
        setCooldown(Number(d.retryAfterSeconds));
      }
    } catch {
      setMsgErr(true);
      G('Could not send OTP.');
    } finally {
      OB(false);
    }
  }

  async function verify() {
    G('');
    setMsgErr(false);
    OB(true);
    try {
      const r = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose: 'PASSWORD_RESET', code: otp }),
      });
      const d = await r.json();
      setMsgErr(!r.ok);
      G(d.error || 'OTP verified.');
      if (r.ok) {
        V(true);
        setCooldown(0);
      }
    } catch {
      setMsgErr(true);
      G('Could not verify OTP.');
    } finally {
      OB(false);
    }
  }

  async function reset(e: FormEvent) {
    e.preventDefault();
    B(true);
    setMsgErr(false);
    try {
      const r = await fetch('/api/auth/password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const d = await r.json();
      B(false);
      setMsgErr(!r.ok);
      G(d.error || d.message);
      if (r.ok) setTimeout(() => router.push('/login'), 1200);
    } catch {
      B(false);
      setMsgErr(true);
      G('Unable to reset password right now.');
    }
  }

  const sendLabel = otpBusy
    ? 'Sending…'
    : cooldown > 0
      ? `Resend OTP (${cooldown}s)`
      : sent
        ? 'Resend OTP'
        : 'Send OTP';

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
        <form onSubmit={reset} className="card overflow-hidden shadow-xl">
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-violet-500 to-amber-400" />
          <div className="p-6 sm:p-8">
          <Link href="/login" className="text-sm font-semibold text-blue hover:underline">
            ← Back to sign in
          </Link>
          <h1 className="text-2xl font-extrabold text-navy mt-6">Reset your password</h1>
          <p className="text-sm muted mt-1.5">Verify your registered email address via Gmail OTP to set a new password.</p>

          <label className="block text-sm font-semibold text-slate-700 mt-6">
            Registered email address
            <input
              className="field mt-1.5"
              type="email"
              value={email}
              onChange={(e) => {
                M(e.target.value);
                S(false);
                V(false);
                setCooldown(0);
                O('');
                G('');
                setMsgErr(false);
              }}
              placeholder="name@example.com"
              required
            />
          </label>
          <button
            type="button"
            onClick={send}
            disabled={otpBusy || cooldown > 0 || !email.includes('@') || verified}
            className="btn btn-light w-full mt-3"
          >
            {sendLabel}
          </button>

          {sent && !verified && (
            <div className="mt-4">
              <label className="block text-sm font-semibold text-slate-700">
                OTP
                <input
                  className="field mt-1.5"
                  value={otp}
                  onChange={(e) => O(e.target.value)}
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="6-digit OTP"
                />
              </label>
              <button
                type="button"
                onClick={verify}
                disabled={otpBusy || otp.length !== 6}
                className="btn btn-light w-full mt-2"
              >
                Verify OTP
              </button>
            </div>
          )}

          {verified && (
            <div className="mt-4">
              <label htmlFor="reset-password" className="block text-sm font-semibold text-slate-700">
                New password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reset-password"
                  className="field pr-11"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => P(e.target.value)}
                  minLength={10}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide input value' : 'Reveal input value'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <small className="muted block mt-1">10+ characters including uppercase, lowercase and number.</small>
            </div>
          )}

          {msg && <div className={`${msgErr ? 'alert-error' : 'alert-info'} mt-4`}>{msg}</div>}

          {verified && (
            <button
              disabled={busy || password.length < 10}
              className="btn bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md w-full mt-5"
            >
              {busy ? 'Updating…' : 'Reset password'}
            </button>
          )}
          </div>
        </form>
      </div>
    </main>
  );
}
