'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, BookOpen, CheckCircle2, CreditCard, GraduationCap, Heart, LogOut, Mail, RefreshCw, UserCheck, Users, X } from 'lucide-react';
import { siteConfig } from '@shared/site-config';

type Data = {
  user: { name: string; email: string | null; emailVerifiedAt?: string | null };
  students: any[];
  enquiries: any[];
  notifications: any[];
  favourites: any[];
  reviews?: { teacherId: string; rating: number; approved: boolean }[];
};

const STATUS_BADGE: Record<string, string> = {
  PENDING: '!bg-amber-50 !text-amber-800 border border-amber-200',
  UNDER_REVIEW: '!bg-blue-50 !text-blue-700 border border-blue-200',
  CONTACTED: '!bg-indigo-50 !text-indigo-700 border border-indigo-200',
  CONFIRMED: '!bg-emerald-50 !text-emerald-700 border border-emerald-200',
  COMPLETED: '!bg-emerald-100 !text-emerald-800 border border-emerald-300',
  REJECTED: '!bg-red-50 !text-red-700 border border-red-200',
  CANCELLED: '!bg-slate-100 !text-slate-600 border border-slate-200',
};

export default function Parent() {
  const [d, S] = useState<Data | null>(null);
  const [err, E] = useState('');
  const [profile, P] = useState(false);
  const [name, N] = useState('');
  const [email, EM] = useState('');
  const [msg, M] = useState('');
  const [msgErr, setMsgErr] = useState(false);
  const [enqMsg, setEnqMsg] = useState('');
  const [enqErr, setEnqErr] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyOtpCode, setVerifyOtpCode] = useState('');
  const [verifySubmitBusy, setVerifySubmitBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');
  const [verifyErr, setVerifyErr] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [payingEnquiryId, setPayingEnquiryId] = useState<string | null>(null);
  const [demoOrder, setDemoOrder] = useState<{
    orderId: string;
    amount: number;
    commissionAmount: number;
    teacherPayout: number;
    commissionPercent: number;
    description: string;
  } | null>(null);
  const [verifyingPay, setVerifyingPay] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = setInterval(() => {
      setVerifyCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [verifyCooldown]);

  async function load() {
    const r = await fetch('/api/parent/dashboard');
    if (!r.ok) {
      E('Please sign in to view your dashboard.');
      return;
    }
    const x = await r.json();
    S(x);
    N(x.user.name);
    EM(x.user.email || '');
  }

  useEffect(() => {
    load();
    fetch('/api/meta')
      .then((r) => r.json())
      .then((m) => {
        setClasses(m.classes || []);
        setSubjects(m.subjects || []);
      })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setMsgErr(false);
    const r = await fetch('/api/parent/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email }),
    });
    const x = await r.json();
    setMsgErr(!r.ok);
    M(r.ok ? 'Profile updated.' : x.error);
    if (r.ok) {
      P(false);
      load();
    }
  }

  async function resendVerificationEmail() {
    setVerifyBusy(true);
    setVerifyMsg('');
    setVerifyErr(false);
    try {
      const r = await fetch('/api/auth/verify-email/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const x = await r.json();
      setVerifyErr(!r.ok);
      setVerifyMsg(x.message || x.error || 'Could not send verification email.');
      if (r.ok) {
        if (x.alreadyVerified) {
          await load();
        } else if (Number(x.cooldownSeconds) > 0) {
          setVerifyCooldown(Number(x.cooldownSeconds));
        }
      } else if (r.status === 429 && Number(x.retryAfterSeconds) > 0) {
        setVerifyCooldown(Number(x.retryAfterSeconds));
      }
    } catch {
      setVerifyErr(true);
      setVerifyMsg('Unable to resend verification email right now.');
    } finally {
      setVerifyBusy(false);
    }
  }

  async function submitEmailOtp(e: FormEvent) {
    e.preventDefault();
    setVerifySubmitBusy(true);
    setVerifyMsg('');
    setVerifyErr(false);
    try {
      const r = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: d?.user.email || '', code: verifyOtpCode }),
      });
      const x = await r.json();
      setVerifyErr(!r.ok);
      setVerifyMsg(x.message || x.error || 'Could not verify OTP.');
      if (r.ok) {
        setVerifyOtpCode('');
        await load();
      }
    } catch {
      setVerifyErr(true);
      setVerifyMsg('Unable to verify OTP right now.');
    } finally {
      setVerifySubmitBusy(false);
    }
  }

  async function cancelEnquiry(id: string) {
    setCancellingId(id);
    setEnqMsg('');
    setEnqErr(false);
    try {
      const r = await fetch('/api/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const x = await r.json();
      setEnqErr(!r.ok);
      setEnqMsg(r.ok ? 'Enquiry cancelled.' : x.error || 'Could not cancel enquiry.');
      if (r.ok) await load();
    } finally {
      setCancellingId(null);
    }
  }

  async function markNotificationRead(payload: { id: string } | { all: true }) {
    setNotifBusy(true);
    try {
      const r = await fetch('/api/parent/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (r.ok) await load();
    } finally {
      setNotifBusy(false);
    }
  }

  async function removeFavourite(id: string) {
    await fetch(`/api/favourites?teacherId=${id}`, { method: 'DELETE' });
    load();
  }

  async function startPayment(enquiryId: string) {
    if (payingEnquiryId) return;
    setPayingEnquiryId(enquiryId);
    setEnqMsg('');
    setEnqErr(false);
    try {
      const r = await fetch('/api/payments/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enquiryId }),
      });
      const order = await r.json();
      if (!r.ok) {
        setEnqErr(true);
        setEnqMsg(order.error || 'Could not start payment.');
        return;
      }

      if (order.mode === 'DEMO') {
        setDemoOrder(order);
        return;
      }

      // Live Razorpay checkout mode
      await new Promise<void>((resolve, reject) => {
        if ((window as any).Razorpay) return resolve();
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Failed to load Razorpay'));
        document.body.appendChild(s);
      });

      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amount * 100,
        currency: order.currency || 'INR',
        name: siteConfig.siteName,
        description: order.description,
        order_id: order.orderId,
        prefill: { name: d?.user.name, email: d?.user.email || undefined },
        handler: async (resp: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          const vr = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            }),
          });
          const vd = await vr.json();
          setEnqErr(!vr.ok);
          setEnqMsg(vr.ok ? 'Fee payment verified and booking confirmed!' : vd.error || 'Payment verification failed.');
          if (vr.ok) await load();
        },
      });
      rzp.open();
    } catch {
      setEnqErr(true);
      setEnqMsg('Unable to start checkout right now.');
    } finally {
      setPayingEnquiryId(null);
    }
  }

  async function confirmDemoPayment() {
    if (!demoOrder || verifyingPay) return;
    setVerifyingPay(true);
    try {
      const r = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: demoOrder.orderId }),
      });
      const x = await r.json();
      setEnqErr(!r.ok);
      setEnqMsg(r.ok ? 'Payment completed and booking confirmed!' : x.error || 'Payment verification failed.');
      if (r.ok) {
        setDemoOrder(null);
        await load();
      }
    } finally {
      setVerifyingPay(false);
    }
  }

  if (err) {
    return (
      <main className="container py-20">
        <div className="card p-8 max-w-md mx-auto text-center">
          <h1 className="text-2xl font-extrabold text-navy">{err}</h1>
          <Link href="/login" className="btn btn-primary mt-5">
            Sign in
          </Link>
        </div>
      </main>
    );
  }
  if (!d) {
    return (
      <main className="container py-16">
        <div className="card p-8 animate-pulse">
          <div className="h-7 w-48 bg-slate-200 rounded" />
          <div className="h-4 w-72 bg-slate-100 rounded mt-3" />
        </div>
      </main>
    );
  }

  const unreadCount = d.notifications.filter((x) => !x.readAt).length;

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-20">
        <div className="container h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-lg text-navy">
            <span className="w-8 h-8 rounded-lg bg-navy text-white grid place-items-center">
              <GraduationCap size={17} />
            </span>
            ShikshaSetu
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm font-semibold text-slate-600 hover:text-navy">
              Find tutors
            </Link>
            <button onClick={logout} className="btn btn-light py-2 px-3.5 text-xs">
              <LogOut size={14} /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="container py-8 sm:py-10">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Parent dashboard</p>
              {d.user.email && d.user.emailVerifiedAt && (
                <span className="pill !bg-emerald-50 !text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                  <CheckCircle2 size={12} /> Email verified
                </span>
              )}
            </div>
            <h1 className="text-3xl font-extrabold text-navy mt-1">Welcome, {d.user.name}</h1>
            <p className="muted mt-1.5 text-sm sm:text-base">Manage your students, enquiries, and saved tutors.</p>
          </div>
          <button className="btn btn-light h-fit" onClick={() => P(!profile)}>
            {profile ? 'Close profile editor' : 'Edit profile'}
          </button>
        </div>

        {d.user.email && !d.user.emailVerifiedAt && (
          <div className="card p-4 sm:p-5 mt-5 border-amber-200 bg-amber-50/70">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 grid place-items-center shrink-0">
                  <Mail size={18} />
                </span>
                <div>
                  <p className="font-extrabold text-navy text-sm sm:text-base">Verify your email address</p>
                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                    Enter the 6-digit OTP sent to <b className="text-navy">{d.user.email}</b> (expires in 30 minutes).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={submitEmailOtp} className="flex items-center gap-2">
                  <input
                    className="field w-36 text-center tracking-widest font-bold"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit OTP"
                    value={verifyOtpCode}
                    onChange={(e) => setVerifyOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button
                    type="submit"
                    disabled={verifySubmitBusy || verifyOtpCode.length !== 6}
                    className="btn btn-primary text-xs sm:text-sm shrink-0"
                  >
                    {verifySubmitBusy ? 'Verifying…' : 'Verify OTP'}
                  </button>
                </form>
                <button
                  type="button"
                  onClick={resendVerificationEmail}
                  disabled={verifyBusy || verifyCooldown > 0}
                  className="btn btn-light text-xs sm:text-sm shrink-0"
                >
                  <RefreshCw size={14} className={verifyBusy ? 'animate-spin' : ''} />
                  {verifyBusy
                    ? 'Sending…'
                    : verifyCooldown > 0
                      ? `Resend OTP (${verifyCooldown}s)`
                      : 'Resend OTP'}
                </button>
              </div>
            </div>
            {verifyMsg && <div className={`${verifyErr ? 'alert-error' : 'alert-info'} mt-3`}>{verifyMsg}</div>}
          </div>
        )}

        {profile && (
          <form onSubmit={saveProfile} className="card p-5 mt-5 grid sm:grid-cols-3 gap-3.5 items-end">
            <label className="text-sm font-semibold text-slate-700">
              Name
              <input className="field mt-1.5" value={name} onChange={(e) => N(e.target.value)} required />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Email
              <input className="field mt-1.5" type="email" value={email} onChange={(e) => EM(e.target.value)} />
            </label>
            <button className="btn btn-primary">Save profile</button>
            {msg && (
              <div className={`${msgErr ? 'alert-error' : 'alert-success'} sm:col-span-3`}>{msg}</div>
            )}
          </form>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
          {[
            { t: 'Students', n: d.students.length, icon: <Users size={18} className="text-blue" /> },
            { t: 'Total enquiries', n: d.enquiries.length, icon: <BookOpen size={18} className="text-blue" /> },
            { t: 'Favourites', n: d.favourites.length, icon: <Heart size={18} className="text-rose-500" /> },
            { t: 'Unread notifications', n: unreadCount, icon: <Bell size={18} className="text-amber-500" /> },
          ].map((x) => (
            <div className="card p-5" key={x.t}>
              <div className="flex items-center justify-between">
                <p className="muted text-xs sm:text-sm font-semibold">{x.t}</p>
                {x.icon}
              </div>
              <p className="text-3xl font-extrabold text-navy mt-2 tabular-nums">{x.n}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mt-7">
          <StudentSection students={d.students} classes={classes} subjects={subjects} onChanged={load} />
          <section className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-navy">Tuition enquiries</h2>
              <Link href="/" className="text-xs font-bold text-blue hover:underline">
                + New enquiry
              </Link>
            </div>
            {enqMsg && <div className={`${enqErr ? 'alert-error' : 'alert-success'} mt-3`}>{enqMsg}</div>}
            {d.enquiries.length ? (
              <div className="mt-3 divide-y divide-slate-100">
                {d.enquiries.map((x) => (
                  <div className="py-4" key={x.id}>
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <b className="text-slate-900">{x.teacher.name}</b>
                        <p className="text-sm muted mt-0.5">
                          For {x.student.name} · {x.schoolClass?.name || x.student.schoolClass.name} ·{' '}
                          {x.subject?.name || 'Subject not specified'}
                          {x.mode ? ` · ${x.mode}` : ''}
                        </p>
                      </div>
                      <span className={`pill ${STATUS_BADGE[x.status] || ''}`}>{x.status.replaceAll('_', ' ')}</span>
                    </div>
                    {x.quotedAmount != null && (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <p className="text-sm font-semibold text-navy tabular-nums">
                          Quoted fee: ₹{x.quotedAmount.toLocaleString('en-IN')} / {x.pricePeriod?.toLowerCase()}
                        </p>
                        {x.payments?.length > 0 ? (
                          <span className="pill !bg-emerald-50 !text-emerald-700 border border-emerald-200">
                            <CheckCircle2 size={12} /> Paid online (₹{x.payments[0].amount.toLocaleString('en-IN')})
                          </span>
                        ) : (
                          !['CANCELLED', 'REJECTED'].includes(x.status) && (
                            <button
                              type="button"
                              disabled={payingEnquiryId === x.id}
                              onClick={() => startPayment(x.id)}
                              className="btn bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-3 text-xs"
                            >
                              <CreditCard size={13} />
                              {payingEnquiryId === x.id ? 'Starting…' : `Pay ₹${x.quotedAmount.toLocaleString('en-IN')}`}
                            </button>
                          )
                        )}
                      </div>
                    )}
                    {x.message && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 mt-2">
                        Your message: {x.message}
                      </p>
                    )}
                    {x.adminNote && (
                      <p className="text-xs text-blue bg-blue-50/70 rounded-lg px-3 py-2 mt-2 font-medium">
                        Admin note: {x.adminNote}
                      </p>
                    )}
                    {x.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={cancellingId === x.id}
                        onClick={() => cancelEnquiry(x.id)}
                        className="text-xs text-red-600 font-semibold hover:underline mt-2.5 disabled:opacity-50"
                      >
                        {cancellingId === x.id ? 'Cancelling…' : 'Cancel enquiry'}
                      </button>
                    )}
                    {x.status === 'COMPLETED' && (() => {
                      const existingReview = d.reviews?.find((rv) => rv.teacherId === x.teacher.id);
                      if (existingReview) {
                        return (
                          <p className="text-xs font-semibold text-emerald-700 mt-2.5">
                            Reviewed ({existingReview.rating}★ · {existingReview.approved ? 'Published' : 'Pending approval'})
                          </p>
                        );
                      }
                      return <ReviewComposer teacherId={x.teacher.id} onSubmitted={load} />;
                    })()}
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted text-sm mt-4">No enquiries yet. Browse tutors to get started.</p>
            )}
            <Link href="/" className="btn btn-primary mt-5">
              Find tutors
            </Link>
          </section>
        </div>

        <section className="card p-6 mt-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-xl font-extrabold text-navy">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={notifBusy}
                onClick={() => markNotificationRead({ all: true })}
                className="btn btn-light py-1.5 px-3 text-xs"
              >
                Mark all as read
              </button>
            )}
          </div>
          {d.notifications.length ? (
            <div className="mt-3 divide-y divide-slate-100">
              {d.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`py-3.5 flex flex-wrap justify-between items-start gap-3 ${
                    !n.readAt ? 'bg-blue-50/35 -mx-3 px-3 rounded-xl' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <b className="text-sm text-slate-900">{n.title}</b>
                      {!n.readAt && <span className="pill">Unread</span>}
                    </div>
                    <p className="text-sm muted mt-1">{n.body}</p>
                    <p className="text-xs muted mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                  {!n.readAt && (
                    <button
                      type="button"
                      disabled={notifBusy}
                      onClick={() => markNotificationRead({ id: n.id })}
                      className="text-xs text-blue font-semibold hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted text-sm mt-3">No notifications yet.</p>
          )}
        </section>

        <section className="card p-6 mt-6">
          <h2 className="text-xl font-extrabold text-navy">Saved tutors</h2>
          {d.favourites.length ? (
            <div className="grid md:grid-cols-3 gap-4 mt-4">
              {d.favourites.map((x) => (
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50" key={x.id}>
                  <b className="text-slate-900">{x.teacher.name}</b>
                  <p className="text-xs muted mt-1">
                    {x.teacher.qualification} · {x.teacher.city}
                  </p>
                  <div className="flex gap-4 mt-3.5">
                    <Link href={`/teachers/${x.teacher.id}`} className="text-sm text-blue font-bold hover:underline">
                      View profile
                    </Link>
                    <button
                      onClick={() => removeFavourite(x.teacher.id)}
                      className="text-sm text-red-600 font-semibold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted text-sm mt-3">You have not saved any tutors yet.</p>
          )}
        </section>
      </div>

      {demoOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-md w-full p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setDemoOrder(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              aria-label="Close payment modal"
            >
              <X size={18} />
            </button>
            <span className="pill !bg-amber-50 !text-amber-800 border border-amber-200">
              Razorpay Test / Demo Checkout
            </span>
            <h3 className="text-xl font-extrabold text-navy mt-3">Confirm Tuition Payment</h3>
            <p className="text-xs muted mt-1">{demoOrder.description}</p>

            <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="muted">Total Fee</span>
                <b className="text-navy">₹{demoOrder.amount.toLocaleString('en-IN')}</b>
              </div>
              <div className="flex justify-between text-xs">
                <span className="muted">Platform Fee ({demoOrder.commissionPercent}%)</span>
                <span>₹{demoOrder.commissionAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="muted">Tutor Payout</span>
                <span className="text-emerald-700 font-semibold">₹{demoOrder.teacherPayout.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-slate-500">
                Order: {demoOrder.orderId}
              </div>
            </div>

            <p className="text-[11px] muted mt-3">
              Add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in environment variables to switch
              automatically to live Razorpay UPI/Card checkout.
            </p>

            <button
              type="button"
              disabled={verifyingPay}
              onClick={confirmDemoPayment}
              className="btn btn-primary w-full mt-4"
            >
              {verifyingPay ? 'Confirming…' : `Pay ₹${demoOrder.amount.toLocaleString('en-IN')} (Confirm)`}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function StudentSection({
  students,
  classes,
  subjects,
  onChanged,
}: {
  students: any[];
  classes: any[];
  subjects: any[];
  onChanged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    classId: '',
    city: '',
    locality: '',
    preferredMode: 'BOTH',
    board: 'CBSE',
    subjectIds: [] as string[],
    subjectNote: '',
  });
  const [studentMsg, setStudentMsg] = useState('');
  const [studentErr, setStudentErr] = useState(false);

  function startEdit(s: any) {
    setEditingId(s.id);
    setStudentMsg('');
    setStudentErr(false);
    setEditForm({
      name: s.name,
      classId: s.classId,
      city: s.city,
      locality: s.locality,
      preferredMode: s.preferredMode,
      board: s.board,
      subjectIds: (s.subjects || []).map((x: any) => x.subjectId || x.subject?.id).filter(Boolean),
      subjectNote: s.subjectNote || '',
    });
  }

  function toggleEditSubject(subjectId: string) {
    setEditForm((x) => ({
      ...x,
      subjectIds: x.subjectIds.includes(subjectId)
        ? x.subjectIds.filter((id) => id !== subjectId)
        : [...x.subjectIds, subjectId],
    }));
  }

  async function saveEdit() {
    if (!editingId) return;
    setStudentMsg('');
    setStudentErr(false);
    const r = await fetch('/api/parent/students', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingId, ...editForm }),
    });
    const d = await r.json();
    setStudentErr(!r.ok);
    setStudentMsg(r.ok ? 'Student updated.' : d.error || 'Could not update student.');
    if (r.ok) {
      setEditingId(null);
      onChanged();
    }
  }

  async function deleteStudent(id: string) {
    setStudentMsg('');
    setStudentErr(false);
    const r = await fetch(`/api/parent/students?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const d = await r.json();
    setStudentErr(!r.ok);
    setStudentMsg(r.ok ? 'Student deleted.' : d.error || 'Could not delete student.');
    if (r.ok) onChanged();
  }

  return (
    <section className="card p-6">
      <div className="flex justify-between items-center gap-3">
        <h2 className="text-xl font-extrabold text-navy">Your students</h2>
        <AddStudent classes={classes} subjects={subjects} onCreated={onChanged} />
      </div>
      {studentMsg && <div className={`${studentErr ? 'alert-error' : 'alert-success'} mt-3`}>{studentMsg}</div>}
      <div className="mt-2 divide-y divide-slate-100">
        {students.map((s) => (
          <div className="py-4" key={s.id}>
            {editingId === s.id ? (
              <div className="grid sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                {([
                  ['name', 'Student name'],
                  ['city', 'City'],
                  ['locality', 'Locality'],
                ] as const).map(([k, l]) => (
                  <input
                    key={k}
                    className="field"
                    placeholder={l}
                    value={(editForm as any)[k]}
                    onChange={(e) => setEditForm((x) => ({ ...x, [k]: e.target.value }))}
                  />
                ))}
                <select
                  className="field"
                  value={editForm.classId}
                  onChange={(e) => setEditForm((x) => ({ ...x, classId: e.target.value }))}
                >
                  <option value="">Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  className="field"
                  value={editForm.board}
                  onChange={(e) => setEditForm((x) => ({ ...x, board: e.target.value }))}
                >
                  <option>CBSE</option>
                  <option>ICSE</option>
                  <option value="STATE_BOARD">State Board</option>
                  <option value="OTHER">Other</option>
                </select>
                <select
                  className="field"
                  value={editForm.preferredMode}
                  onChange={(e) => setEditForm((x) => ({ ...x, preferredMode: e.target.value }))}
                >
                  <option value="BOTH">Online or offline</option>
                  <option value="ONLINE">Online</option>
                  <option value="OFFLINE">Home tuition</option>
                </select>
                {subjects.length > 0 && (
                  <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                    {subjects.map((sub) => {
                      const active = editForm.subjectIds.includes(sub.id);
                      return (
                        <button
                          type="button"
                          key={sub.id}
                          onClick={() => toggleEditSubject(sub.id)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            active ? 'bg-blue text-white border-blue' : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {sub.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  className="field sm:col-span-2"
                  maxLength={200}
                  placeholder="Subject / requirement note (optional)"
                  value={editForm.subjectNote}
                  onChange={(e) => setEditForm((x) => ({ ...x, subjectNote: e.target.value }))}
                />
                <div className="flex gap-2 sm:col-span-2">
                  <button type="button" className="btn btn-primary py-2 text-xs" onClick={saveEdit}>
                    Save changes
                  </button>
                  <button type="button" className="btn btn-light py-2 text-xs" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-start gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <UserCheck size={15} className="text-blue" />
                    <b className="text-slate-900">{s.name}</b>
                  </div>
                  <p className="text-sm muted mt-1">
                    {s.schoolClass.name} · {s.board} · {s.preferredMode} · {s.city}, {s.locality}
                  </p>
                  {((s.subjects && s.subjects.length > 0) || s.subjectNote) && (
                    <p className="text-xs font-medium text-blue mt-1">
                      Subjects: {[...(s.subjects || []).map((x: any) => x.subject?.name), s.subjectNote].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex gap-3 text-xs shrink-0">
                  <button type="button" className="text-blue font-semibold hover:underline" onClick={() => startEdit(s)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-red-600 font-semibold hover:underline"
                    onClick={() => deleteStudent(s.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewComposer({ teacherId, onSubmitted }: { teacherId: string; onSubmitted: () => void }) {
  const [open, O] = useState(false);
  const [rating, R] = useState('5');
  const [comment, C] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, M] = useState('');
  const [err, setErr] = useState(false);
  async function submit() {
    if (busy) return;
    setBusy(true);
    M('');
    setErr(false);
    try {
      const r = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacherId, rating: Number(rating), comment }),
      });
      const d = await r.json();
      setErr(!r.ok);
      M(r.ok ? 'Review submitted for moderation.' : d.error || 'Could not submit review.');
      if (r.ok) {
        O(false);
        onSubmitted();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2.5">
      {!open ? (
        <button className="text-xs text-blue font-bold hover:underline" onClick={() => O(true)}>
          Write a review
        </button>
      ) : (
        <div className="mt-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <select className="field" value={rating} onChange={(e) => R(e.target.value)}>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
          <textarea
            className="field mt-2"
            rows={2}
            maxLength={1000}
            placeholder="Share your experience"
            value={comment}
            onChange={(e) => C(e.target.value)}
          />
          <div className="flex items-center gap-3 mt-2">
            <button className="btn btn-primary py-2 text-xs" disabled={busy} onClick={submit}>
              {busy ? 'Submitting…' : 'Submit review'}
            </button>
            <button className="text-xs text-blue font-semibold" onClick={() => O(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {msg && <p className={`text-xs mt-2 ${err ? 'text-red-600' : 'text-emerald-700'}`}>{msg}</p>}
    </div>
  );
}

function AddStudent({ classes, subjects, onCreated }: { classes: any[]; subjects: any[]; onCreated: () => void }) {
  const [open, O] = useState(false);
  const [f, F] = useState({
    name: '',
    classId: '',
    city: '',
    locality: '',
    preferredMode: 'BOTH',
    board: 'CBSE',
    subjectIds: [] as string[],
    subjectNote: '',
  });
  const [msg, M] = useState('');
  function toggleSub(subjectId: string) {
    F((x) => ({
      ...x,
      subjectIds: x.subjectIds.includes(subjectId)
        ? x.subjectIds.filter((id) => id !== subjectId)
        : [...x.subjectIds, subjectId],
    }));
  }
  async function submit() {
    const r = await fetch('/api/parent/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f),
    });
    const d = await r.json();
    M(r.ok ? 'Student added.' : d.error);
    if (r.ok) {
      F({ name: '', classId: '', city: '', locality: '', preferredMode: 'BOTH', board: 'CBSE', subjectIds: [], subjectNote: '' });
      O(false);
      onCreated();
    }
  }
  return (
    <div>
      {!open ? (
        <button className="text-xs sm:text-sm text-blue font-bold hover:underline" onClick={() => O(true)}>
          + Add student
        </button>
      ) : (
        <div className="mt-4 grid sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          {[
            ['name', 'Student name'],
            ['city', 'City'],
            ['locality', 'Locality'],
          ].map(([k, l]) => (
            <input
              key={k}
              className="field"
              placeholder={l}
              value={(f as any)[k]}
              onChange={(e) => F((x) => ({ ...x, [k]: e.target.value }))}
            />
          ))}
          <select
            className="field"
            value={f.classId}
            onChange={(e) => F((x) => ({ ...x, classId: e.target.value }))}
          >
            <option value="">Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="field"
            value={f.board}
            onChange={(e) => F((x) => ({ ...x, board: e.target.value }))}
          >
            <option>CBSE</option>
            <option>ICSE</option>
            <option value="STATE_BOARD">State Board</option>
            <option value="OTHER">Other</option>
          </select>
          <select
            className="field"
            value={f.preferredMode}
            onChange={(e) => F((x) => ({ ...x, preferredMode: e.target.value }))}
          >
            <option value="BOTH">Online or offline</option>
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Home tuition</option>
          </select>
          {subjects.length > 0 && (
            <div className="sm:col-span-2 flex flex-wrap gap-1.5">
              {subjects.map((sub) => {
                const active = f.subjectIds.includes(sub.id);
                return (
                  <button
                    type="button"
                    key={sub.id}
                    onClick={() => toggleSub(sub.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      active ? 'bg-blue text-white border-blue' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {sub.name}
                  </button>
                );
              })}
            </div>
          )}
          <input
            className="field sm:col-span-2"
            maxLength={200}
            placeholder="Subject / requirement note (optional)"
            value={f.subjectNote}
            onChange={(e) => F((x) => ({ ...x, subjectNote: e.target.value }))}
          />
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary py-2 text-xs" onClick={submit}>
              Save
            </button>
            <button className="btn btn-light py-2 text-xs" onClick={() => O(false)}>
              Cancel
            </button>
          </div>
          {msg && <p className="text-xs muted sm:col-span-2">{msg}</p>}
        </div>
      )}
    </div>
  );
}
