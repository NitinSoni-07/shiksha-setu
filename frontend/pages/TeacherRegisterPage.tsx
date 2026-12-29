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
} from 'lucide-react';
import { EMAIL_REGEX, INDIAN_MOBILE_REGEX, PASSWORD_MIN_LENGTH } from '@shared/constants';
import { checkPasswordStrength, normalizeIndianMobile } from '@shared/validation';
import { siteConfig } from '@shared/site-config';

type RefItem = { id: string; name: string };

export default function TeacherRegisterPage() {
  const [classes, setClasses] = useState<RefItem[]>([]);
  const [subjects, setSubjects] = useState<RefItem[]>([]);
  const [f, setF] = useState({
    name: '',
    mobile: '',
    email: '',
    password: '',
    qualification: '',
    experienceYears: '1',
    city: siteConfig.primaryCity,
    localities: '',
    mode: 'BOTH',
    bio: '',
  });
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [board, setBoard] = useState('CBSE');
  const [offerings, setOfferings] = useState<{ classId: string; subjectId: string; board: string }[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [registeredEmail, setRegisteredEmail] = useState('');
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
        setClasses(d.classes || []);
        setSubjects(d.subjects || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  function addOffering() {
    if (!classId || !subjectId) return;
    if (offerings.some((o) => o.classId === classId && o.subjectId === subjectId && o.board === board)) return;
    setOfferings((prev) => [...prev, { classId, subjectId, board }]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (f.name.trim().length < 2) return setError('Full name must be at least 2 characters.');
    if (!INDIAN_MOBILE_REGEX.test(f.mobile.trim())) return setError('Enter a valid 10-digit Indian mobile number.');
    if (!EMAIL_REGEX.test(f.email.trim())) return setError('Enter a valid email address.');
    const pass = checkPasswordStrength(f.password);
    if (!pass.valid) return setError(pass.error || `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
    const locs = f.localities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!locs.length) return setError('Enter at least one teaching locality.');

    setBusy(true);
    try {
      const r = await fetch('/api/auth/register-teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...f,
          experienceYears: Number(f.experienceYears) || 0,
          localities: locs,
          offerings,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || 'Could not complete tutor registration.');
        return;
      }
      setRegisteredEmail(d.email || f.email.trim().toLowerCase());
      if (d.emailSent) {
        setResendErr(false);
        setResendMsg(`We sent a 6-digit OTP to ${d.email || f.email}. It expires in ${d.expiresInMinutes || 30} minutes.`);
        setCooldown(Number(d.cooldownSeconds) || 60);
      } else {
        setResendErr(true);
        setResendMsg(d.emailError || 'Account created! You can verify email from your dashboard.');
      }
    } catch {
      setError('Unable to complete tutor registration right now.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: FormEvent) {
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
      if (r.ok) setEmailVerified(true);
    } finally {
      setVerifyBusy(false);
    }
  }

  async function resendOtp() {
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
      setResendMsg(d.message || d.error || 'Could not resend OTP.');
      if (r.ok) setCooldown(Number(d.cooldownSeconds) || 60);
    } finally {
      setResendBusy(false);
    }
  }

  if (registeredEmail) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-sky-50 to-indigo-50 py-12 px-4">
        <div className="max-w-xl mx-auto card p-7 sm:p-9 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 grid place-items-center mx-auto">
            {emailVerified ? <CheckCircle2 size={28} /> : <Mail size={28} />}
          </div>
          <h1 className="text-2xl font-extrabold text-navy mt-4">
            {emailVerified ? 'Tutor account verified!' : 'Verify your tutor email'}
          </h1>
          <p className="text-sm muted mt-2">
            OTP sent to <b className="text-navy">{registeredEmail}</b>.
          </p>

          {!emailVerified && (
            <form onSubmit={verifyOtp} className="mt-5 flex gap-2">
              <input
                className="field text-center tracking-widest font-bold"
                maxLength={6}
                placeholder="6-digit OTP"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              <button type="submit" disabled={verifyBusy || otpCode.length !== 6} className="btn btn-primary shrink-0">
                {verifyBusy ? 'Verifying…' : 'Verify OTP'}
              </button>
            </form>
          )}

          {resendMsg && (
            <div className={`${resendErr ? 'alert-error' : 'alert-success'} mt-4 text-left`}>{resendMsg}</div>
          )}

          <div className="flex gap-3 mt-6">
            {!emailVerified && (
              <button type="button" onClick={resendOtp} disabled={resendBusy || cooldown > 0} className="btn btn-light flex-1">
                <RefreshCw size={15} /> {cooldown > 0 ? `Resend (${cooldown}s)` : 'Resend OTP'}
              </button>
            )}
            <Link href="/teacher" className="btn btn-primary flex-1">
              Open Tutor Dashboard <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50/80 via-sky-50/70 to-indigo-50/70 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-6">
          <Link href="/" className="inline-flex items-center gap-2.5 font-extrabold text-xl text-navy">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy via-blue to-indigo-600 text-white grid place-items-center">
              <GraduationCap size={20} />
            </span>
            <span>{siteConfig.siteName}</span>
          </Link>
          <Link href="/login" className="btn btn-light py-2 px-4 text-xs sm:text-sm">
            Already a tutor? Sign in →
          </Link>
        </div>

        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-6 items-start">
          <aside className="rounded-[24px] bg-gradient-to-br from-[#064e3b] via-[#0f766e] to-[#1d4ed8] text-white p-7 sm:p-8 shadow-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <Sparkles size={13} /> Tutor Portal
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-4">Teach students near you or online.</h2>
            <p className="text-sm text-emerald-50/85 mt-3 leading-6">
              Create your verified educator profile, set class and subject fees, receive student enquiries, and apply
              directly to tuition requirements.
            </p>
            <div className="mt-6 space-y-2.5 text-xs text-emerald-50/90">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-amber-300 shrink-0" /> Dedicated Tutor Dashboard (`/teacher`)
              </div>
              <div className="flex items-center gap-2">
                <BookOpen size={15} className="text-amber-300 shrink-0" /> Manage fees, timings &amp; student requests
              </div>
            </div>
          </aside>

          <form onSubmit={submit} className="card p-6 sm:p-8 shadow-xl">
            <div className="eyebrow">Tutor Registration</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">Create tutor account</h1>

            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <label className="text-sm font-semibold text-slate-700">
                Full name
                <input
                  className="field mt-1"
                  required
                  value={f.name}
                  onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))}
                  placeholder="Your full name"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Mobile number
                <input
                  className="field mt-1"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  value={f.mobile}
                  onChange={(e) => setF((x) => ({ ...x, mobile: normalizeIndianMobile(e.target.value) }))}
                  placeholder="10-digit mobile"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Email address
                <input
                  className="field mt-1"
                  type="email"
                  required
                  value={f.email}
                  onChange={(e) => setF((x) => ({ ...x, email: e.target.value }))}
                  placeholder="tutor@example.com"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Password
                <div className="relative mt-1">
                  <input
                    className="field pr-10"
                    type={showPass ? 'text' : 'password'}
                    required
                    value={f.password}
                    onChange={(e) => setF((x) => ({ ...x, password: e.target.value }))}
                    placeholder="Min 8 chars + number"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Primary qualification
                <input
                  className="field mt-1"
                  required
                  value={f.qualification}
                  onChange={(e) => setF((x) => ({ ...x, qualification: e.target.value }))}
                  placeholder="e.g. M.Sc. Maths, B.Ed."
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Experience (years)
                <input
                  className="field mt-1"
                  type="number"
                  min="0"
                  max="60"
                  value={f.experienceYears}
                  onChange={(e) => setF((x) => ({ ...x, experienceYears: e.target.value }))}
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                City
                <input
                  className="field mt-1"
                  required
                  value={f.city}
                  onChange={(e) => setF((x) => ({ ...x, city: e.target.value }))}
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Localities (comma separated)
                <input
                  className="field mt-1"
                  required
                  value={f.localities}
                  onChange={(e) => setF((x) => ({ ...x, localities: e.target.value }))}
                  placeholder="e.g. Lalpur, Morabadi"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                Teaching mode
                <select
                  className="field mt-1"
                  value={f.mode}
                  onChange={(e) => setF((x) => ({ ...x, mode: e.target.value }))}
                >
                  <option value="BOTH">Online &amp; Home Tuition</option>
                  <option value="OFFLINE">Home Tuition Only</option>
                  <option value="ONLINE">Online Only</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                Short bio &amp; teaching approach
                <textarea
                  className="field mt-1"
                  rows={3}
                  required
                  minLength={10}
                  value={f.bio}
                  onChange={(e) => setF((x) => ({ ...x, bio: e.target.value }))}
                  placeholder="Describe your experience, board expertise, and results."
                />
              </label>
            </div>

            <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-bold text-navy block">Classes &amp; subjects you teach (optional now, editable later)</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                <select className="field text-xs" value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select className="field text-xs" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select className="field text-xs" value={board} onChange={(e) => setBoard(e.target.value)}>
                  <option>CBSE</option>
                  <option>ICSE</option>
                  <option value="STATE_BOARD">State Board</option>
                  <option value="OTHER">Other</option>
                </select>
                <button type="button" onClick={addOffering} className="btn btn-light py-2 text-xs">
                  + Add
                </button>
              </div>
              {offerings.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {offerings.map((o, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setOfferings((prev) => prev.filter((_, idx) => idx !== i))}
                      className="pill !text-xs cursor-pointer"
                    >
                      {classes.find((c) => c.id === o.classId)?.name} · {subjects.find((s) => s.id === o.subjectId)?.name} · {o.board} ×
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && <div className="alert-error mt-4">{error}</div>}

            <button disabled={busy} className="btn btn-primary w-full mt-6">
              {busy ? 'Creating tutor account…' : 'Create Tutor Account'} <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
