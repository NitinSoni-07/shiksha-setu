'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, GraduationCap, IndianRupee, LogOut, ShieldCheck, Users } from 'lucide-react';
import { siteConfig } from '@shared/site-config';

export default function TeacherDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [msgErr, setMsgErr] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Profile form state
  const [form, setForm] = useState({
    name: '',
    qualification: '',
    experienceYears: 0,
    city: '',
    localities: '',
    mode: 'BOTH',
    bio: '',
    available: true,
  });
  const [offerings, setOfferings] = useState<{ classId: string; subjectId: string; board: string }[]>([]);
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [board, setBoard] = useState('CBSE');

  // Fee editor state
  const [feePair, setFeePair] = useState('');
  const [feePeriod, setFeePeriod] = useState('MONTHLY');
  const [feeMode, setFeeMode] = useState('BOTH');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeMsg, setFeeMsg] = useState('');
  const [feeErr, setFeeErr] = useState(false);
  const [savingFee, setSavingFee] = useState(false);

  const [busyEnqId, setBusyEnqId] = useState<string | null>(null);
  const router = useRouter();

  async function load() {
    const r = await fetch('/api/teacher/dashboard');
    if (!r.ok) {
      setErr('Please sign in with a tutor account to access the Tutor Dashboard.');
      return;
    }
    const d = await r.json();
    setData(d);
    const t = d.teacher;
    setForm({
      name: t.name,
      qualification: t.qualification,
      experienceYears: t.experienceYears,
      city: t.city,
      localities: (t.localities || []).join(', '),
      mode: t.mode,
      bio: t.bio,
      available: t.available,
    });
    setOfferings((t.offerings || []).map((o: any) => ({ classId: o.classId, subjectId: o.subjectId, board: o.board })));
    if (t.mode !== 'BOTH') setFeeMode(t.mode);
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

  function addOffering() {
    if (!classId || !subjectId) return;
    if (offerings.some((o) => o.classId === classId && o.subjectId === subjectId && o.board === board)) return;
    setOfferings((prev) => [...prev, { classId, subjectId, board }]);
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setMsg('');
    setMsgErr(false);
    try {
      const locs = form.localities
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      const r = await fetch('/api/teacher/dashboard', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          experienceYears: Number(form.experienceYears) || 0,
          localities: locs,
          offerings,
        }),
      });
      const d = await r.json();
      setMsgErr(!r.ok);
      setMsg(r.ok ? 'Tutor profile updated.' : d.error || 'Could not update profile.');
      if (r.ok && d.teacher) {
        setData((prev: any) => (prev ? { ...prev, teacher: d.teacher } : prev));
        if (d.teacher.mode !== 'BOTH') setFeeMode(d.teacher.mode);
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveFee() {
    const [cId, sId] = feePair.split('|');
    if (!cId || !sId) {
      setFeeErr(true);
      setFeeMsg('Select a class and subject first.');
      return;
    }
    const amt = Math.round(Number(feeAmount));
    if (!Number.isFinite(amt) || amt < 1) {
      setFeeErr(true);
      setFeeMsg('Enter a valid fee amount.');
      return;
    }
    setSavingFee(true);
    setFeeErr(false);
    setFeeMsg('');
    try {
      const r = await fetch('/api/teacher/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId: cId, subjectId: sId, period: feePeriod, mode: feeMode, amount: amt }),
      });
      const d = await r.json();
      setFeeErr(!r.ok);
      setFeeMsg(r.ok ? 'Fee saved.' : d.error || 'Could not save fee.');
      if (r.ok) {
        setFeeAmount('');
        setData((prev: any) => (prev ? { ...prev, teacher: { ...prev.teacher, prices: d.prices } } : prev));
      }
    } finally {
      setSavingFee(false);
    }
  }

  async function removeFee(id: string) {
    const r = await fetch(`/api/teacher/pricing?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const d = await r.json();
    if (r.ok) {
      setData((prev: any) => (prev ? { ...prev, teacher: { ...prev.teacher, prices: d.prices } } : prev));
    }
  }

  async function updateEnquiry(id: string, status: string) {
    setBusyEnqId(id);
    try {
      const r = await fetch('/api/teacher/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const d = await r.json();
      if (r.ok && d.item) {
        setData((prev: any) =>
          prev
            ? {
                ...prev,
                enquiries: prev.enquiries.map((e: any) => (e.id === id ? d.item : e)),
              }
            : prev
        );
      }
    } finally {
      setBusyEnqId(null);
    }
  }

  if (err) {
    return (
      <main className="container py-20">
        <div className="card p-8 max-w-md mx-auto text-center">
          <h1 className="text-xl font-extrabold text-navy">{err}</h1>
          <Link href="/login" className="btn btn-primary mt-5">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="container py-16">
        <div className="card p-8 animate-pulse">
          <div className="h-7 w-48 bg-slate-200 rounded" />
          <div className="h-4 w-80 bg-slate-100 rounded mt-3" />
        </div>
      </main>
    );
  }

  const teacher = data.teacher;
  const totalEarnings = (data.payments || []).reduce((sum: number, p: any) => sum + Number(p.teacherPayout || 0), 0);
  const offeringMap: Record<string, { key: string; label: string }> = {};
  for (const o of (teacher.offerings || []) as any[]) {
    const key = `${o.classId}|${o.subjectId}`;
    if (!offeringMap[key]) {
      offeringMap[key] = { key, label: `${o.schoolClass.name} · ${o.subject.name}` };
    }
  }
  const dedupedOfferings = Object.values(offeringMap);

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="container h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-lg text-navy">
            <span className="w-8 h-8 rounded-lg bg-navy text-white grid place-items-center">
              <GraduationCap size={17} />
            </span>
            {siteConfig.siteName}
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/#for-students" className="text-xs sm:text-sm font-semibold text-blue hover:underline">
              Browse Student Needs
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
              <span className="eyebrow">Tutor Dashboard</span>
              <span
                className={`pill ${
                  teacher.verified
                    ? '!bg-emerald-50 !text-emerald-700 border border-emerald-200'
                    : '!bg-amber-50 !text-amber-800 border border-amber-200'
                }`}
              >
                <ShieldCheck size={12} /> {teacher.verified ? 'Admin Verified' : 'Pending Verification'}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-navy mt-1">Welcome, {teacher.name}</h1>
            <p className="muted text-sm mt-1">Manage your profile, fees, student enquiries, and payouts.</p>
          </div>
          <Link href={`/teachers/${teacher.id}`} className="btn btn-light text-xs">
            View Public Profile
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          <div className="card p-5">
            <div className="flex justify-between text-xs font-semibold muted">
              <span>Enquiries Received</span>
              <Users size={17} className="text-blue" />
            </div>
            <p className="text-3xl font-extrabold text-navy mt-2 tabular-nums">{data.enquiries.length}</p>
          </div>
          <div className="card p-5">
            <div className="flex justify-between text-xs font-semibold muted">
              <span>Active Fee Options</span>
              <CheckCircle2 size={17} className="text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-navy mt-2 tabular-nums">
              {(teacher.prices || []).filter((p: any) => p.active).length}
            </p>
          </div>
          <div className="card p-5 col-span-2 lg:col-span-1">
            <div className="flex justify-between text-xs font-semibold muted">
              <span>Online Payouts Earned</span>
              <IndianRupee size={17} className="text-amber-500" />
            </div>
            <p className="text-3xl font-extrabold text-navy mt-2 tabular-nums">
              ₹{totalEarnings.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mt-7 items-start">
          {/* Left: Profile & Fees */}
          <div className="space-y-6">
            <form onSubmit={saveProfile} className="card p-6">
              <h2 className="text-xl font-extrabold text-navy">Profile &amp; Offerings</h2>
              <div className="grid sm:grid-cols-2 gap-3 mt-4">
                <label className="text-xs font-semibold text-slate-700">
                  Name
                  <input
                    className="field mt-1"
                    value={form.name}
                    onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))}
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Qualification
                  <input
                    className="field mt-1"
                    value={form.qualification}
                    onChange={(e) => setForm((x) => ({ ...x, qualification: e.target.value }))}
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Experience (years)
                  <input
                    className="field mt-1"
                    type="number"
                    min="0"
                    max="60"
                    value={form.experienceYears}
                    onChange={(e) => setForm((x) => ({ ...x, experienceYears: Number(e.target.value) }))}
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Mode
                  <select
                    className="field mt-1"
                    value={form.mode}
                    onChange={(e) => setForm((x) => ({ ...x, mode: e.target.value }))}
                  >
                    <option value="BOTH">Online &amp; Home</option>
                    <option value="ONLINE">Online</option>
                    <option value="OFFLINE">Home Tuition</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  City
                  <input
                    className="field mt-1"
                    value={form.city}
                    onChange={(e) => setForm((x) => ({ ...x, city: e.target.value }))}
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Localities (comma separated)
                  <input
                    className="field mt-1"
                    value={form.localities}
                    onChange={(e) => setForm((x) => ({ ...x, localities: e.target.value }))}
                  />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700 mt-3">
                Bio
                <textarea
                  className="field mt-1"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((x) => ({ ...x, bio: e.target.value }))}
                />
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 mt-3">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => setForm((x) => ({ ...x, available: e.target.checked }))}
                />
                Available for new students
              </label>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                  Classes &amp; Subjects Taught
                </span>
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
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {offerings.map((o, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setOfferings((prev) => prev.filter((_, idx) => idx !== i))}
                      className="pill !text-xs cursor-pointer"
                    >
                      {classes.find((c) => c.id === o.classId)?.name} ·{' '}
                      {subjects.find((s) => s.id === o.subjectId)?.name} · {o.board} ×
                    </button>
                  ))}
                </div>
              </div>

              {msg && <div className={`${msgErr ? 'alert-error' : 'alert-success'} mt-4`}>{msg}</div>}
              <button disabled={savingProfile} className="btn btn-primary w-full mt-4">
                {savingProfile ? 'Saving…' : 'Save Profile Changes'}
              </button>
            </form>

            <section className="card p-6">
              <h2 className="text-xl font-extrabold text-navy">Your Fee Schedule</h2>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <select className="field text-xs col-span-2" value={feePair} onChange={(e) => setFeePair(e.target.value)}>
                  <option value="">Select class and subject</option>
                  {dedupedOfferings.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <select className="field text-xs" value={feePeriod} onChange={(e) => setFeePeriod(e.target.value)}>
                  <option value="MONTHLY">Monthly</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="HOURLY">Hourly</option>
                </select>
                <select
                  className="field text-xs"
                  value={feeMode}
                  disabled={teacher.mode !== 'BOTH'}
                  onChange={(e) => setFeeMode(e.target.value)}
                >
                  {teacher.mode === 'BOTH' ? (
                    <>
                      <option value="BOTH">Both modes</option>
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Offline</option>
                    </>
                  ) : (
                    <option value={teacher.mode}>{teacher.mode}</option>
                  )}
                </select>
                <input
                  className="field text-xs"
                  type="number"
                  min="1"
                  placeholder="Fee ₹"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                />
                <button type="button" disabled={savingFee} onClick={saveFee} className="btn btn-primary py-2 text-xs">
                  {savingFee ? 'Saving…' : 'Save Fee'}
                </button>
              </div>
              {feeMsg && (
                <p className={`text-xs font-semibold mt-2 ${feeErr ? 'text-red-600' : 'text-emerald-700'}`}>{feeMsg}</p>
              )}
              <div className="mt-4 divide-y divide-slate-100">
                {(teacher.prices || [])
                  .filter((p: any) => p.active)
                  .map((p: any) => (
                    <div key={p.id} className="py-2.5 flex justify-between items-center text-xs">
                      <span>
                        <b>₹{p.amount.toLocaleString('en-IN')}</b> / {p.period.toLowerCase()} · {p.mode} ·{' '}
                        {p.schoolClass.name} / {p.subject.name}
                      </span>
                      <button type="button" onClick={() => removeFee(p.id)} className="text-red-600 font-semibold">
                        Remove
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          {/* Right: Enquiries & Payouts */}
          <div className="space-y-6">
            <section className="card p-6">
              <h2 className="text-xl font-extrabold text-navy">Student Enquiries</h2>
              {data.enquiries.length ? (
                <div className="mt-3 divide-y divide-slate-100">
                  {data.enquiries.map((x: any) => (
                    <div key={x.id} className="py-4">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <b className="text-slate-900">
                            {x.student.name} ({x.schoolClass?.name || x.student.schoolClass.name})
                          </b>
                          <p className="text-xs muted mt-0.5">
                            Parent: {x.parent.name} · {x.parent.mobile} · {x.subject?.name || 'Subject'} · {x.mode}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {x.student.locality}, {x.student.city} · {x.student.board}
                          </p>
                        </div>
                        <span className="pill">{x.status.replaceAll('_', ' ')}</span>
                      </div>
                      {x.quotedAmount != null && (
                        <p className="text-xs font-bold text-navy mt-1.5">
                          Fee: ₹{x.quotedAmount.toLocaleString('en-IN')} / {x.pricePeriod?.toLowerCase()}
                        </p>
                      )}
                      {x.message && <p className="text-xs bg-slate-50 rounded-lg p-2.5 mt-2">{x.message}</p>}
                      {!['COMPLETED', 'CANCELLED', 'REJECTED'].includes(x.status) && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          <button
                            type="button"
                            disabled={busyEnqId === x.id}
                            onClick={() => updateEnquiry(x.id, 'CONTACTED')}
                            className="btn btn-light py-1.5 px-3 text-xs"
                          >
                            Mark Contacted
                          </button>
                          <button
                            type="button"
                            disabled={busyEnqId === x.id}
                            onClick={() => updateEnquiry(x.id, 'CONFIRMED')}
                            className="btn btn-primary py-1.5 px-3 text-xs"
                          >
                            Confirm Batch
                          </button>
                          <button
                            type="button"
                            disabled={busyEnqId === x.id}
                            onClick={() => updateEnquiry(x.id, 'REJECTED')}
                            className="btn btn-light py-1.5 px-3 text-xs text-red-600"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted text-sm mt-3">No enquiries yet.</p>
              )}
            </section>

            <section className="card p-6">
              <h2 className="text-xl font-extrabold text-navy">Recent Online Payouts</h2>
              {data.payments?.length ? (
                <div className="mt-3 divide-y divide-slate-100">
                  {data.payments.map((pay: any) => (
                    <div key={pay.id} className="py-3 flex justify-between items-center text-xs">
                      <div>
                        <b className="text-navy">₹{pay.teacherPayout.toLocaleString('en-IN')} tutor payout</b>
                        <p className="muted">
                          Total ₹{pay.amount.toLocaleString('en-IN')} · Platform fee ₹
                          {pay.commissionAmount.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <span className="pill !bg-emerald-50 !text-emerald-700">PAID</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted text-sm mt-3">No online payments settled yet.</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
