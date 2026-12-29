'use client';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react';

export default function Login() {
  const [mobile, S] = useState('');
  const [password, P] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, E] = useState('');
  const [busy, B] = useState(false);
  const router = useRouter();

  async function submit(e: FormEvent) {
    e.preventDefault();
    B(true);
    E('');
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, password }),
      });
      const d = await r.json();
      if (!r.ok) {
        E(d.error || 'Login failed');
        B(false);
        return;
      }
      router.push(
        d.role === 'SUPER_ADMIN' ? '/admin' : d.role === 'TEACHER' ? '/teacher' : '/parent'
      );
    } catch {
      E('Unable to sign in right now. Please try again.');
      B(false);
    }
  }

  return (
    <main className="min-h-screen grid md:grid-cols-2 bg-white">
      <div className="hidden md:flex bg-gradient-to-br from-[#0B1736] via-[#1B3A8A] to-[#4338CA] text-white p-12 lg:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 top-20 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none" />
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-2xl relative">
          <span className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 grid place-items-center">
            <GraduationCap size={22} className="text-amber-300" />
          </span>
          ShikshaSetu
        </Link>
        <div className="relative">
          <div className="eyebrow text-amber-300">Welcome back</div>
          <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight mt-4">
            The right connection makes{' '}
            <span className="bg-gradient-to-r from-amber-300 to-orange-300 bg-clip-text text-transparent">
              learning better.
            </span>
          </h1>
          <p className="text-blue-100/75 mt-5 max-w-md leading-7">
            Sign in to manage student profiles, track enquiry updates, and connect with verified tutors.
          </p>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs text-blue-100">
            <ShieldCheck size={15} className="text-emerald-300" />
            Role-protected parent, tutor &amp; admin workspace
          </div>
        </div>
        <p className="text-xs text-white/50 relative">© {new Date().getFullYear()} ShikshaSetu</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 bg-mist md:bg-white">
        <form onSubmit={submit} className="w-full max-w-md card md:border-0 md:shadow-none p-6 sm:p-8 md:p-0">
          <Link href="/" className="text-sm font-semibold text-blue hover:underline">
            ← Back to home
          </Link>
          <h2 className="text-3xl font-extrabold text-navy mt-8">Sign in</h2>
          <p className="muted mt-2 text-sm sm:text-base">Access your ShikshaSetu account.</p>

          <label className="block text-sm font-semibold text-slate-700 mt-7">
            Mobile number
            <input
              className="field mt-2"
              value={mobile}
              onChange={(e) => S(e.target.value)}
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              required
            />
          </label>

          <div className="mt-5">
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="login-password"
                className="field pr-11"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => P(e.target.value)}
                placeholder="Enter your password"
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
          </div>

          {error && <div className="alert-error mt-4">{error}</div>}

          <button
            disabled={busy}
            className="btn bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 w-full mt-6 hover:brightness-105"
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="text-sm text-right mt-3.5">
            <Link className="text-blue font-semibold hover:underline" href="/reset-password">
              Forgot password?
            </Link>
          </p>
          <p className="text-sm muted text-center mt-6 pt-5 border-t border-slate-100">
            New parent?{' '}
            <Link className="text-blue font-bold hover:underline" href="/register">
              Create parent account
            </Link>
            {' · '}
            Tutor?{' '}
            <Link className="text-emerald-700 font-bold hover:underline" href="/register/teacher">
              Register as tutor
            </Link>
          </p>
          <p className="text-xs muted mt-4 text-center">
            Password recovery sends a verification code to your registered mobile number.
          </p>
        </form>
      </div>
    </main>
  );
}
