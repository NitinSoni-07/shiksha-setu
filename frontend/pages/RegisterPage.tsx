'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { EMAIL_REGEX, INDIAN_MOBILE_REGEX, PASSWORD_MIN_LENGTH } from '@shared/constants';
import { checkPasswordStrength, normalizeIndianMobile } from '@shared/validation';

type C = { id: string; name: string };

export default function Register() {
  const [classes, S] = useState<C[]>([]);
  const [subjects, setSubjects] = useState<C[]>([]);
  const [f, F] = useState({
    parentName: '',
    mobile: '',
    email: '',
    password: '',
    studentName: '',
    classId: '',
    city: '',
    locality: '',
    preferredMode: 'BOTH',
    board: 'CBSE',
    subjectIds: [] as string[],
    subjectNote: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, E] = useState('');
  const [busy, B] = useState(false);

  const [registeredEmail, setRegisteredEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendErr, setResendErr] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    fetch('/api/meta')
      .then((r) => r.json())
      .then((d) => {
        S(d.classes || []);
        setSubjects(d.subjects || []);
      });
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  function set(k: string, v: string) {
    const nextVal = k === 'mobile' ? normalizeIndianMobile(v) : v;
    F((x) => ({ ...x, [k]: nextVal }));
  }

  function toggleSubject(subjectId: string) {
    F((x) => ({
      ...x,
      subjectIds: x.subjectIds.includes(subjectId)
        ? x.subjectIds.filter((id) => id !== subjectId)
        : [...x.subjectIds, subjectId],
    }));
  }

  const passChecks = checkPasswordStrength(f.password);

  async function submit(e: FormEvent) {
    e.preventDefault();
    E('');

    if (f.parentName.trim().length < 2) {
      E('Parent full name must be at least 2 characters.');
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(f.mobile.trim())) {
      E('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (!EMAIL_REGEX.test(f.email.trim())) {
      E('Enter a valid email address.');
      return;
    }
    if (!passChecks.valid) {
      E(passChecks.error || `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
      return;
    }
    if (f.studentName.trim().length < 2) {
      E('Student name must be at least 2 characters.');
      return;
    }
    if (!f.classId) {
      E('Please select the student class.');
      return;
    }
    if (f.city.trim().length < 2) {
      E('City must be at least 2 characters.');
      return;
    }
    if (f.locality.trim().length < 2) {
      E('Locality must be at least 2 characters.');
      return;
    }

    B(true);
    try {
      const r = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      });
      const d = await r.json();
      if (!r.ok) {
        E(d.error || 'Registration failed');
        B(false);
        return;
      }

      setRegisteredEmail(d.email || f.email.trim().toLowerCase());
      setEmailSent(Boolean(d.emailSent));
      if (d.emailSent) {
        setResendErr(false);
        setResendMsg(
          `We sent a 6-digit OTP to ${d.email || f.email}. It expires in ${d.expiresInMinutes || 30} minutes.`
        );
        setCooldown(Number(d.cooldownSeconds) > 0 ? Number(d.cooldownSeconds) : 60);
      } else {
        setResendErr(true);
        setResendMsg(d.emailError || 'Account created, but we could not send the verification OTP yet. Click Resend OTP below.');
        setCooldown(0);
      }
      B(false);
    } catch {
      E('Unable to complete registration right now.');
      B(false);
    }
  }

  async function resendVerification() {
    setResendBusy(true);
    setResendMsg('');
    setResendErr(false);
    try {
      const r = await fetch('/api/auth/verify-email/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail }),
      });
      const d = await r.json();
      setResendErr(!r.ok);
      setResendMsg(d.message || d.error || 'Could not resend verification OTP.');
      if (r.ok) {
        setEmailSent(true);
        setCooldown(Number(d.cooldownSeconds) > 0 ? Number(d.cooldownSeconds) : 60);
      } else if (r.status === 429 && Number(d.retryAfterSeconds) > 0) {
        setCooldown(Number(d.retryAfterSeconds));
      }
    } catch {
      setResendErr(true);
      setResendMsg('Unable to resend verification OTP right now.');
    } finally {
      setResendBusy(false);
    }
  }

  async function verifyEmailOtp(e: FormEvent) {
    e.preventDefault();
    setVerifyBusy(true);
    setResendMsg('');
    setResendErr(false);
    try {
      const r = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail, code: otpCode }),
      });
      const d = await r.json();
      setResendErr(!r.ok);
      setResendMsg(d.message || d.error || 'Could not verify OTP.');
      if (r.ok) {
        setEmailVerified(true);
      }
    } catch {
      setResendErr(true);
      setResendMsg('Unable to verify OTP right now.');
    } finally {
      setVerifyBusy(false);
    }
  }

  if (registeredEmail) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-50/90 via-sky-50/70 to-amber-50/60 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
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
            <div className="p-6 sm:p-8 text-center">
              <div
                className={`w-14 h-14 rounded-2xl mx-auto grid place-items-center border ${
                  emailVerified
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-blue-50 text-blue border-blue-200'
                }`}
              >
                {emailVerified ? <CheckCircle2 size={28} /> : <Mail size={26} />}
              </div>
              <h1 className="text-2xl font-extrabold text-navy mt-4">
                {emailVerified
                  ? 'Email verified'
                  : emailSent
                    ? 'Enter your email OTP'
                    : 'Verify your email address'}
              </h1>
              <p className="text-sm muted mt-2">
                {emailVerified ? (
                  <>
                    <b className="text-navy">{registeredEmail}</b> is verified and ready.
                  </>
                ) : (
                  <>
                    Account created for <b className="text-navy">{registeredEmail}</b>. Enter the 6-digit OTP sent to
                    your email (valid for 30 minutes).
                  </>
                )}
              </p>

              {!emailVerified && (
                <form onSubmit={verifyEmailOtp} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    className="field text-center tracking-widest font-bold flex-1"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="Enter 6-digit OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button
                    type="submit"
                    disabled={verifyBusy || otpCode.length !== 6}
                    className="btn btn-primary shrink-0"
                  >
                    {verifyBusy ? 'Verifying…' : 'Verify OTP'}
                  </button>
                </form>
              )}

              {resendMsg && (
                <div
                  className={`${resendErr ? 'alert-error' : emailVerified ? 'alert-success' : 'alert-info'} mt-4 text-left`}
                >
                  {resendMsg}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                {!emailVerified && (
                  <button
                    type="button"
                    onClick={resendVerification}
                    disabled={resendBusy || cooldown > 0}
                    className="btn btn-light flex-1"
                  >
                    <RefreshCw size={15} className={resendBusy ? 'animate-spin' : ''} />
                    {resendBusy
                      ? 'Sending…'
                      : cooldown > 0
                        ? `Resend OTP (${cooldown}s)`
                        : 'Resend OTP'}
                  </button>
                )}
                <Link href="/parent" className="btn btn-primary flex-1">
                  Continue to Dashboard <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50/90 via-sky-50/70 to-amber-50/60 py-8 sm:py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link href="/" className="inline-flex items-center gap-2.5 font-extrabold text-xl text-navy">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy via-blue to-indigo-600 text-white grid place-items-center shadow-md shadow-blue/25">
              <GraduationCap size={20} />
            </span>
            <span>
              Shiksha<span className="bg-gradient-to-r from-blue to-violet-600 bg-clip-text text-transparent">Setu</span>
            </span>
          </Link>
          <Link href="/login" className="btn btn-light py-2 px-4 text-xs sm:text-sm">
            Already registered? Sign in →
          </Link>
        </div>

        <div className="grid lg:grid-cols-[0.82fr_1.18fr] gap-6 items-start">
          {/* Left Colourful Info Panel */}
          <aside className="rounded-[24px] bg-gradient-to-br from-[#0B1736] via-[#1B3A8A] to-[#4338CA] text-white p-7 sm:p-8 shadow-xl relative overflow-hidden lg:sticky lg:top-8">
            <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
            <div className="absolute -left-14 -bottom-14 w-52 h-52 rounded-full bg-cyan-400/20 blur-2xl pointer-events-none" />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3.5 py-1 text-xs font-semibold text-amber-200">
                <Sparkles size={13} className="text-amber-300" /> Free Parent Account
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight mt-4">
                Start your child&apos;s{' '}
                <span className="bg-gradient-to-r from-amber-300 to-orange-300 bg-clip-text text-transparent">
                  smarter learning
                </span>{' '}
                journey.
              </h2>
              <p className="text-sm text-blue-100/85 mt-3 leading-6">
                Create one parent account to compare verified tutors, receive tutor applications, and track every
                tuition enquiry in one place.
              </p>

              <div className="mt-6 space-y-3">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-start gap-3">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 text-navy grid place-items-center font-extrabold text-xs shrink-0">
                    1
                  </span>
                  <div>
                    <b className="text-sm block">Parent Account &amp; Email OTP</b>
                    <span className="text-xs text-blue-100/80">
                      Sign up without phone OTP — verify your email using the 6-digit OTP sent to your inbox.
                    </span>
                  </div>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-start gap-3">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-navy grid place-items-center font-extrabold text-xs shrink-0">
                    2
                  </span>
                  <div>
                    <b className="text-sm block">Student Learning Profile</b>
                    <span className="text-xs text-blue-100/80">
                      Add class, board, and area so matching tutors can reach you via admin.
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15 space-y-2.5 text-xs text-blue-100/90">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-300 shrink-0" />
                  Student names &amp; contact details stay private
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-amber-300 shrink-0" />
                  Zero registration or enquiry charges
                </div>
              </div>
            </div>
          </aside>

          {/* Right Form Card */}
          <form onSubmit={submit} className="card overflow-hidden shadow-xl border-white/80">
            <div className="h-1.5 bg-gradient-to-r from-blue-600 via-violet-500 to-amber-400" />
            <div className="p-6 sm:p-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                Parent Registration
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-2">Create a parent account</h1>
              <p className="muted mt-1.5 text-sm sm:text-base">
                Register your details and your student&apos;s learning needs.
              </p>

              <div className="flex flex-wrap gap-2 mt-4 text-xs font-semibold">
                <span className="pill !bg-blue-50 !text-blue-700 border border-blue-200">
                  1. Parent details &amp; email
                </span>
                <span className="pill !bg-teal-50 !text-teal-700 border border-teal-200">2. Student profile</span>
              </div>

              {/* Section 1: Parent Details */}
              <div className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-slate-50/90 to-indigo-50/35 p-5">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center shadow-sm">
                    <UserCheck size={16} />
                  </span>
                  <h2 className="font-extrabold text-navy text-base sm:text-lg">Parent details</h2>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="text-sm font-semibold text-slate-700">
                    Full name
                    <input
                      className="field mt-1.5"
                      required
                      placeholder="Parent full name"
                      value={f.parentName}
                      onChange={(e) => set('parentName', e.target.value)}
                    />
                  </label>

                  <label className="text-sm font-semibold text-slate-700">
                    Mobile number
                    <input
                      className="field mt-1.5"
                      required
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="10-digit Indian mobile"
                      value={f.mobile}
                      onChange={(e) => set('mobile', e.target.value)}
                    />
                  </label>

                  <label className="text-sm font-semibold text-slate-700">
                    Email address
                    <input
                      className="field mt-1.5"
                      required
                      type="email"
                      placeholder="name@example.com"
                      value={f.email}
                      onChange={(e) => set('email', e.target.value)}
                    />
                    <small className="muted block mt-1 font-normal">
                      We will send a 6-digit OTP to this email after signup.
                    </small>
                  </label>

                  <div>
                    <label htmlFor="register-password" className="text-sm font-semibold text-slate-700">
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="register-password"
                        className="field pr-11"
                        type={showPass ? 'text' : 'password'}
                        minLength={8}
                        required
                        placeholder="At least 8 characters"
                        value={f.password}
                        onChange={(e) => set('password', e.target.value)}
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
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-semibold">
                      <span className={passChecks.len ? 'text-emerald-700' : 'text-slate-500'}>
                        {passChecks.len ? '✓' : '•'} 8+ chars
                      </span>
                      <span className={passChecks.letter ? 'text-emerald-700' : 'text-slate-500'}>
                        {passChecks.letter ? '✓' : '•'} Letter (A–Z / a–z)
                      </span>
                      <span className={passChecks.num ? 'text-emerald-700' : 'text-slate-500'}>
                        {passChecks.num ? '✓' : '•'} Number (0–9)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Student Details */}
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-gradient-to-br from-slate-50/90 to-emerald-50/35 p-5">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white grid place-items-center shadow-sm">
                    <BookOpen size={16} />
                  </span>
                  <h2 className="font-extrabold text-navy text-base sm:text-lg">Student details</h2>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="text-sm font-semibold text-slate-700">
                    Student name
                    <input
                      className="field mt-1.5"
                      required
                      placeholder="Student full name"
                      value={f.studentName}
                      onChange={(e) => set('studentName', e.target.value)}
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Class
                    <select
                      className="field mt-1.5"
                      required
                      value={f.classId}
                      onChange={(e) => set('classId', e.target.value)}
                    >
                      <option value="">Select class</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    City
                    <input
                      className="field mt-1.5"
                      required
                      placeholder="e.g. Ranchi"
                      value={f.city}
                      onChange={(e) => set('city', e.target.value)}
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Locality
                    <input
                      className="field mt-1.5"
                      required
                      placeholder="e.g. Morabadi"
                      value={f.locality}
                      onChange={(e) => set('locality', e.target.value)}
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Preferred mode
                    <select
                      className="field mt-1.5"
                      value={f.preferredMode}
                      onChange={(e) => set('preferredMode', e.target.value)}
                    >
                      <option value="BOTH">Online or offline</option>
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Home tuition</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Board
                    <select
                      className="field mt-1.5"
                      value={f.board}
                      onChange={(e) => set('board', e.target.value)}
                    >
                      <option>CBSE</option>
                      <option>ICSE</option>
                      <option value="STATE_BOARD">State Board</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </label>
                </div>

                {subjects.length > 0 && (
                  <div className="mt-4">
                    <span className="block text-sm font-semibold text-slate-700">
                      Subjects needed <span className="text-xs muted font-normal">(select one or more)</span>
                    </span>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {subjects.map((sub) => {
                        const selected = f.subjectIds.includes(sub.id);
                        return (
                          <button
                            type="button"
                            key={sub.id}
                            onClick={() => toggleSubject(sub.id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                              selected
                                ? 'bg-blue text-white border-blue shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label className="block text-sm font-semibold text-slate-700 mt-4">
                  Subject / requirement note <span className="text-xs muted font-normal">(optional)</span>
                  <input
                    className="field mt-1.5"
                    maxLength={200}
                    placeholder="e.g. Maths & Science board prep, evening slot"
                    value={f.subjectNote}
                    onChange={(e) => set('subjectNote', e.target.value)}
                  />
                </label>
              </div>

              {error && <div className="alert-error mt-5">{error}</div>}

              <button
                disabled={busy || !classes.length}
                className="btn bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 w-full mt-6 hover:brightness-105"
              >
                {busy ? 'Creating account…' : 'Create account'} <ArrowRight size={17} />
              </button>

              <p className="text-sm muted text-center mt-5">
                Already registered?{' '}
                <Link className="text-blue font-bold hover:underline" href="/login">
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
