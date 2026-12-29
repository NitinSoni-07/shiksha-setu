'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, LogOut } from 'lucide-react';
import { getTeacherAvatar } from '@shared/site-config';

type Dash = {
  users: number;
  active: number;
  inactive: number;
  teachers: number;
  bookings: number;
  pending: number;
  recent: any[];
  totalRevenue?: number;
  totalCommission?: number;
  paidBookings?: number;
};
type Ref = { id: string; name: string };

const STATUS_BADGE: Record<string, string> = {
  PENDING: '!bg-amber-50 !text-amber-800 border border-amber-200',
  UNDER_REVIEW: '!bg-blue-50 !text-blue-700 border border-blue-200',
  REVIEWED: '!bg-blue-50 !text-blue-700 border border-blue-200',
  CONTACTED: '!bg-indigo-50 !text-indigo-700 border border-indigo-200',
  CONFIRMED: '!bg-emerald-50 !text-emerald-700 border border-emerald-200',
  ACCEPTED: '!bg-emerald-50 !text-emerald-700 border border-emerald-200',
  COMPLETED: '!bg-emerald-100 !text-emerald-800 border border-emerald-300',
  REJECTED: '!bg-red-50 !text-red-700 border border-red-200',
  CANCELLED: '!bg-slate-100 !text-slate-600 border border-slate-200',
};

export default function Admin() {
  const [d, S] = useState<Dash | null>(null);
  const [error, E] = useState('');
  const [tab, T] = useState('overview');
  const router = useRouter();

  async function load() {
    const r = await fetch('/api/admin/dashboard');
    if (!r.ok) {
      E('Admin access required. Sign in with a Super Admin account.');
      return;
    }
    S(await r.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  }

  if (error) {
    return (
      <main className="container py-20">
        <div className="card p-8 max-w-md mx-auto text-center">
          <h1 className="text-2xl font-extrabold text-navy">{error}</h1>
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
          <div className="h-7 w-56 bg-slate-200 rounded" />
          <div className="h-4 w-80 bg-slate-100 rounded mt-3" />
        </div>
      </main>
    );
  }

  const tabs = [
    'overview',
    'teachers',
    'catalog',
    'users',
    'bookings',
    'applications',
    'reviews',
    'announcements',
    'audit',
  ];

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-navy text-white sticky top-0 z-20 border-b border-white/10">
        <div className="container h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-lg sm:text-xl">
            <span className="w-8 h-8 rounded-lg bg-white/10 grid place-items-center">
              <GraduationCap size={17} className="text-amber-300" />
            </span>
            <span>
              ShikshaSetu <span className="text-amber-300">Admin</span>
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-blue-100/80 hover:text-white font-medium hidden sm:inline">
              View public site
            </Link>
            <button onClick={logout} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-amber-300">
              <LogOut size={15} /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="container py-8 sm:py-9">
        <p className="eyebrow">Super admin console</p>
        <h1 className="text-3xl font-extrabold text-navy mt-1">Platform management</h1>

        <div className="flex gap-2 flex-wrap mt-6">
          {tabs.map((x) => (
            <button
              onClick={() => T(x)}
              className={`btn py-2 px-4 text-xs sm:text-sm ${tab === x ? 'btn-primary' : 'btn-light'}`}
              key={x}
            >
              {x[0].toUpperCase() + x.slice(1)}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mt-7">
              {[
                { t: 'Registered parents', n: d.users },
                { t: 'Active users', n: d.active },
                { t: 'Inactive / suspended', n: d.inactive },
                { t: 'Teacher profiles', n: d.teachers },
                { t: 'Total enquiries', n: d.bookings },
                { t: 'Pending enquiries', n: d.pending },
                { t: 'Online revenue', n: `₹${Number(d.totalRevenue || 0).toLocaleString('en-IN')}` },
                { t: 'Platform commission', n: `₹${Number(d.totalCommission || 0).toLocaleString('en-IN')}` },
                { t: 'Paid bookings', n: d.paidBookings || 0 },
              ].map((x) => (
                <div className="card p-5" key={x.t}>
                  <p className="muted text-xs sm:text-sm font-semibold">{x.t}</p>
                  <p className="text-3xl font-extrabold text-navy mt-2 tabular-nums">{x.n}</p>
                </div>
              ))}
            </div>
            <section className="card p-6 mt-7">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="text-xl font-extrabold text-navy">Recent enquiries</h2>
                <div className="flex gap-2 flex-wrap">
                  <a className="btn btn-light py-2 px-3.5 text-xs" href="/api/admin/export?type=users">
                    Export parents CSV
                  </a>
                  <a className="btn btn-light py-2 px-3.5 text-xs" href="/api/admin/export?type=bookings">
                    Export bookings CSV
                  </a>
                </div>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {d.recent.map((x) => (
                  <div className="py-3.5 flex justify-between items-center gap-4" key={x.id}>
                    <div>
                      <b className="text-slate-900">{x.parent.name}</b>
                      <p className="text-sm muted">
                        {x.teacher.name} · {x.parent.mobile}
                      </p>
                    </div>
                    <span className={`pill ${STATUS_BADGE[x.status] || ''}`}>{x.status.replaceAll('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'teachers' && <TeacherManager />}
        {tab === 'catalog' && <CatalogManager />}
        {tab === 'users' && <UserManager />}
        {tab === 'bookings' && <AdminBookings />}
        {tab === 'applications' && <ApplicationManager />}
        {tab === 'reviews' && <ReviewManager />}
        {tab === 'announcements' && <AnnouncementManager />}
        {tab === 'audit' && <AuditViewer />}
      </div>
    </main>
  );
}

function TeacherManager() {
  const [items, S] = useState<any[]>([]);
  const [classes, C] = useState<Ref[]>([]);
  const [subjects, U] = useState<Ref[]>([]);
  const [editing, I] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, M] = useState('');
  const empty = {
    name: '',
    qualification: '',
    experienceYears: 0,
    bio: '',
    city: '',
    localities: '',
    photoUrl: '',
    mode: 'BOTH',
    verified: false,
    available: true,
  };
  const [f, F] = useState<any>(empty);
  const [quals, Q] = useState<any[]>([]);
  const [offerings, O] = useState<any[]>([]);
  const [qDegree, QD] = useState('');
  const [qInstitution, QI] = useState('');
  const [qYear, QY] = useState('');
  const [classId, CI] = useState('');
  const [subjectId, SI] = useState('');
  const [board, B] = useState('CBSE');

  async function loadTeachers() {
    const t = await fetch('/api/admin/teachers').then((r) => r.json());
    S(t.items || []);
  }

  async function load() {
    const [t, m] = await Promise.all([
      fetch('/api/admin/teachers').then((r) => r.json()),
      fetch('/api/meta').then((r) => r.json()),
    ]);
    S(t.items || []);
    C(m.classes || []);
    U(m.subjects || []);
  }
  useEffect(() => {
    load();
  }, []);

  function edit(t: any) {
    I(t.id);
    F({
      name: t.name,
      qualification: t.qualification,
      experienceYears: t.experienceYears,
      bio: t.bio,
      city: t.city,
      localities: t.localities.join(', '),
      photoUrl: t.photoUrl || '',
      mode: t.mode,
      verified: t.verified,
      available: t.available,
    });
    Q(t.qualifications || []);
    O(t.offerings.map((x: any) => ({ classId: x.classId, subjectId: x.subjectId, board: x.board })));
    M('Editing ' + t.name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function reset() {
    I(null);
    F(empty);
    Q([]);
    O([]);
    M('Form cleared.');
  }

  async function upload(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      M('Choose JPG, PNG or WebP up to 5 MB.');
      return;
    }
    M('Uploading and validating image…');
    const fd = new FormData();
    fd.append('file', file);
    const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const d = await r.json();
    if (!r.ok) {
      M(d.error || 'Image upload failed.');
      return;
    }
    F((x: any) => ({ ...x, photoUrl: d.secureUrl }));
    M('Image uploaded securely.');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    M('Saving teacher…');
    try {
      const body = {
        ...f,
        experienceYears: Number(f.experienceYears),
        localities: f.localities
          .split(',')
          .map((x: string) => x.trim())
          .filter(Boolean),
        photoUrl: f.photoUrl || undefined,
        qualifications: quals,
        offerings,
      };
      const targetId = editing;
      const r = await fetch(targetId ? `/api/admin/teachers/${targetId}` : '/api/admin/teachers', {
        method: targetId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) {
        M(d.error || 'Could not save teacher.');
        return;
      }
      if (d.item) {
        S((prev) => (targetId ? prev.map((x) => (x.id === targetId ? d.item : x)) : [d.item, ...prev]));
      } else {
        await loadTeachers();
      }
      reset();
      M(targetId ? 'Teacher updated.' : 'Teacher created.');
    } catch {
      M('Could not save teacher right now.');
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(id: string) {
    if (!confirm('Deactivate this teacher profile?')) return;
    const r = await fetch(`/api/admin/teachers/${id}`, { method: 'DELETE' });
    M(r.ok ? 'Teacher deactivated.' : 'Could not deactivate teacher.');
    if (r.ok) {
      S((prev) => prev.map((x) => (x.id === id ? { ...x, active: false, available: false } : x)));
    } else {
      loadTeachers();
    }
  }

  function addQual() {
    if (!qDegree.trim() || !qInstitution.trim()) return;
    Q((x) => [...x, { degree: qDegree.trim(), institution: qInstitution.trim(), ...(qYear ? { year: Number(qYear) } : {}) }]);
    QD('');
    QI('');
    QY('');
  }

  function addOffering() {
    if (!classId || !subjectId) return;
    O((x) => [...x, { classId, subjectId, board }]);
  }

  return (
    <div className="grid lg:grid-cols-[1fr_1fr] gap-6 mt-7 items-start">
      <form onSubmit={save} className="card p-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-extrabold text-navy">{editing ? 'Edit teacher' : 'Add teacher'}</h2>
          {editing && (
            <button type="button" onClick={reset} className="text-sm font-semibold text-blue hover:underline">
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          {[
            ['name', 'Teacher name'],
            ['qualification', 'Primary qualification'],
            ['city', 'City'],
            ['localities', 'Localities (comma separated)'],
          ].map(([k, l]) => (
            <label className="block text-sm font-semibold text-slate-700" key={k}>
              {l}
              <input
                className="field mt-1"
                required
                value={f[k]}
                onChange={(e) => F((x: any) => ({ ...x, [k]: e.target.value }))}
              />
            </label>
          ))}
          <label className="block text-sm font-semibold text-slate-700">
            Experience years
            <input
              className="field mt-1"
              type="number"
              min="0"
              max="60"
              value={f.experienceYears}
              onChange={(e) => F((x: any) => ({ ...x, experienceYears: Number(e.target.value) }))}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Teaching mode
            <select
              className="field mt-1"
              value={f.mode}
              onChange={(e) => F((x: any) => ({ ...x, mode: e.target.value }))}
            >
              <option>BOTH</option>
              <option>ONLINE</option>
              <option>OFFLINE</option>
            </select>
          </label>
        </div>
        <label className="block text-sm font-semibold text-slate-700 mt-3">
          Short introduction
          <textarea
            className="field mt-1"
            rows={3}
            required
            value={f.bio}
            onChange={(e) => F((x: any) => ({ ...x, bio: e.target.value }))}
          />
        </label>
        <label className="block text-sm font-semibold text-slate-700 mt-3">
          Profile photograph (JPG/PNG/WebP, max 5 MB)
          <input
            className="field mt-1"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
        {f.photoUrl && (
          <div className="mt-2 flex items-center gap-3">
            <img src={f.photoUrl} alt="Teacher" className="w-16 h-16 object-cover rounded-xl border border-slate-200" />
            <button
              type="button"
              className="text-sm font-semibold text-blue"
              onClick={() => F((x: any) => ({ ...x, photoUrl: '' }))}
            >
              Remove photo
            </button>
          </div>
        )}
        <div className="flex gap-5 mt-4 text-sm font-medium text-slate-700">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={f.verified}
              onChange={(e) => F((x: any) => ({ ...x, verified: e.target.checked }))}
            />{' '}
            Verified
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={f.available}
              onChange={(e) => F((x: any) => ({ ...x, available: e.target.checked }))}
            />{' '}
            Available
          </label>
        </div>

        <div className="border-t border-slate-100 mt-6 pt-5">
          <h3 className="font-bold text-slate-900">Qualifications</h3>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <input className="field" placeholder="Degree" value={qDegree} onChange={(e) => QD(e.target.value)} />
            <input
              className="field"
              placeholder="Institution"
              value={qInstitution}
              onChange={(e) => QI(e.target.value)}
            />
            <input
              className="field"
              placeholder="Year (optional)"
              type="number"
              value={qYear}
              onChange={(e) => QY(e.target.value)}
            />
            <button type="button" className="btn btn-light" onClick={addQual}>
              Add qualification
            </button>
          </div>
          {quals.map((q, i) => (
            <div className="text-sm flex justify-between py-2 border-b border-slate-100 last:border-0" key={i}>
              <span>
                {q.degree} · {q.institution} {q.year || ''}
              </span>
              <button
                type="button"
                onClick={() => Q((x) => x.filter((_, j) => i !== j))}
                className="text-red-600 font-semibold"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 mt-5 pt-5">
          <h3 className="font-bold text-slate-900">Classes and subjects taught</h3>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <select className="field" value={classId} onChange={(e) => CI(e.target.value)}>
              <option value="">Class</option>
              {classes.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <select className="field" value={subjectId} onChange={(e) => SI(e.target.value)}>
              <option value="">Subject</option>
              {subjects.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <select className="field" value={board} onChange={(e) => B(e.target.value)}>
              <option>CBSE</option>
              <option>ICSE</option>
              <option value="STATE_BOARD">State Board</option>
              <option value="OTHER">Other</option>
            </select>
            <button type="button" className="btn btn-light" onClick={addOffering}>
              Add class/subject
            </button>
          </div>
          {offerings.map((o, i) => (
            <div className="text-sm flex justify-between py-2 border-b border-slate-100 last:border-0" key={i}>
              <span>
                {classes.find((x) => x.id === o.classId)?.name} · {subjects.find((x) => x.id === o.subjectId)?.name} ·{' '}
                {o.board}
              </span>
              <button
                type="button"
                onClick={() => O((x) => x.filter((_, j) => i !== j))}
                className="text-red-600 font-semibold"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <button disabled={saving} className="btn btn-primary w-full mt-6">
          {saving ? 'Saving…' : editing ? 'Save teacher changes' : 'Create teacher profile'}
        </button>
        {message && <p className="text-sm mt-3 muted">{message}</p>}
      </form>

      <section className="card p-6">
        <h2 className="text-xl font-extrabold text-navy">Teacher directory</h2>
        <p className="muted text-sm mt-1">
          Edit profiles, qualifications, subjects and fees. Deletion is a safe deactivation.
        </p>
        <div className="mt-3 divide-y divide-slate-100">
          {items.map((t) => (
            <div className="py-4" key={t.id}>
              <div className="flex gap-3 items-center">
                <img
                  src={getTeacherAvatar(t.id, t.photoUrl)}
                  alt=""
                  className="w-14 h-14 rounded-xl object-cover bg-mist border border-slate-100"
                />
                <div className="flex-1 min-w-0">
                  <b className="text-slate-900">{t.name}</b>
                  <p className="text-sm muted truncate">
                    {t.qualification} · {t.city}
                  </p>
                  <p className="text-xs mt-1 text-slate-600">
                    {t.active ? 'Active' : 'Inactive'} · {t.verified ? 'Verified' : 'Unverified'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button className="btn btn-light py-1.5 px-3 text-xs" onClick={() => edit(t)}>
                  Edit profile
                </button>
                <button className="btn btn-light py-1.5 px-3 text-xs" onClick={() => deactivate(t.id)}>
                  Deactivate
                </button>
              </div>
              <PriceEditor
                teacherId={t.id}
                teacherMode={t.mode}
                offerings={t.offerings}
                prices={t.prices}
                onUpdated={(nextPrices) =>
                  S((prev) => prev.map((x) => (x.id === t.id ? { ...x, prices: nextPrices } : x)))
                }
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function PriceEditor({
  teacherId,
  teacherMode,
  offerings,
  prices,
  onUpdated,
}: {
  teacherId: string;
  teacherMode: string;
  offerings: any[];
  prices: any[];
  onUpdated: (nextPrices: any[]) => void;
}) {
  const [amount, A] = useState('');
  const [period, P] = useState('MONTHLY');
  const [mode, M] = useState(teacherMode || 'BOTH');
  const [pair, Pair] = useState('');
  const [note, N] = useState('');
  const [noteErr, setNoteErr] = useState(false);
  const [savingFee, setSavingFee] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  useEffect(() => {
    setModeFromTeacher(teacherMode);
  }, [teacherMode]);

  function setModeFromTeacher(nextTeacherMode: string) {
    if (nextTeacherMode && nextTeacherMode !== 'BOTH') {
      M(nextTeacherMode);
    }
  }

  const dedupedChoices = Object.values(
    (offerings || []).reduce<Record<string, { key: string; label: string; boards: string[] }>>((acc, o: any) => {
      const key = `${o.classId}|${o.subjectId}`;
      if (!acc[key]) {
        acc[key] = {
          key,
          label: `${o.schoolClass.name} · ${o.subject.name}`,
          boards: [o.board],
        };
      } else if (!acc[key].boards.includes(o.board)) {
        acc[key].boards.push(o.board);
      }
      return acc;
    }, {})
  );

  async function save() {
    if (savingFee) return;
    const [classId, subjectId] = (pair || '').split('|');
    if (!classId || !subjectId) {
      setNoteErr(true);
      N('Select a class and subject first.');
      return;
    }
    const parsedAmount = Math.round(Number(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1 || parsedAmount > 1000000) {
      setNoteErr(true);
      N('Enter a valid fee between ₹1 and ₹10,00,000.');
      return;
    }
    setSavingFee(true);
    setNoteErr(false);
    N('');
    try {
      const r = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacherId, classId, subjectId, period, mode, amount: parsedAmount }),
      });
      const d = await r.json();
      setNoteErr(!r.ok);
      N(r.ok ? 'Fee saved.' : d.error || 'Could not save fee.');
      if (r.ok) {
        A('');
        if (Array.isArray(d.prices)) {
          onUpdated(d.prices);
        }
      }
    } catch {
      setNoteErr(true);
      N('Could not save fee right now.');
    } finally {
      setSavingFee(false);
    }
  }

  async function deactivateFee(id: string) {
    if (deactivatingId) return;
    setDeactivatingId(id);
    setNoteErr(false);
    try {
      const r = await fetch(`/api/admin/pricing?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const d = await r.json();
      setNoteErr(!r.ok);
      N(r.ok ? 'Fee deactivated.' : d.error || 'Could not deactivate fee.');
      if (r.ok && Array.isArray(d.prices)) {
        onUpdated(d.prices);
      }
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className="mt-3 grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
      <select className="field text-xs col-span-2" value={pair} onChange={(e) => Pair(e.target.value)}>
        <option value="">
          {dedupedChoices.length ? 'Select class and subject' : 'Add a class/subject to this teacher first'}
        </option>
        {dedupedChoices.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label} ({o.boards.join(', ')})
          </option>
        ))}
      </select>
      <select className="field text-xs" value={period} onChange={(e) => P(e.target.value)}>
        <option value="HOURLY">Hourly</option>
        <option value="WEEKLY">Weekly</option>
        <option value="MONTHLY">Monthly</option>
      </select>
      <select
        className="field text-xs"
        value={mode}
        onChange={(e) => M(e.target.value)}
        disabled={teacherMode !== 'BOTH'}
      >
        {teacherMode === 'BOTH' ? (
          <>
            <option value="BOTH">Both modes</option>
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Offline</option>
          </>
        ) : (
          <option value={teacherMode}>{teacherMode === 'ONLINE' ? 'Online only' : 'Offline only'}</option>
        )}
      </select>
      <input
        className="field text-xs"
        type="number"
        min="1"
        max="1000000"
        placeholder="Fee ₹"
        value={amount}
        onChange={(e) => A(e.target.value)}
      />
      <button
        type="button"
        disabled={savingFee || !dedupedChoices.length}
        onClick={save}
        className="btn btn-light py-2 text-xs"
      >
        {savingFee ? 'Saving…' : 'Save fee'}
      </button>
      {note && (
        <p className={`text-xs font-semibold col-span-2 ${noteErr ? 'text-red-600' : 'text-emerald-700'}`}>{note}</p>
      )}
      {(prices || [])
        .filter((p: any) => p.active)
        .map((p: any) => (
          <div key={p.id} className="col-span-2 flex justify-between items-center gap-2 text-xs border-t border-slate-200 pt-2">
            <span>
              ₹{p.amount.toLocaleString('en-IN')} · {p.period} · {p.mode} · {p.schoolClass.name}/{p.subject.name}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                className="text-blue font-semibold hover:underline"
                onClick={() => {
                  Pair(`${p.classId}|${p.subjectId}`);
                  P(p.period);
                  M(teacherMode !== 'BOTH' ? teacherMode : p.mode);
                  A(String(p.amount));
                  setNoteErr(false);
                  N('Editing selected fee. Update amount and click Save fee.');
                }}
              >
                Edit
              </button>
              <button
                type="button"
                disabled={deactivatingId === p.id}
                className="text-red-600 font-semibold hover:underline disabled:opacity-50"
                onClick={() => deactivateFee(p.id)}
              >
                {deactivatingId === p.id ? 'Removing…' : 'Deactivate'}
              </button>
            </div>
          </div>
        ))}
    </div>
  );
}

function CatalogManager() {
  const [classes, C] = useState<any[]>([]);
  const [subjects, S] = useState<any[]>([]);
  const [className, CN] = useState('');
  const [subjectName, SN] = useState('');
  const [order, O] = useState('');
  const [msg, M] = useState('');

  async function load() {
    const [a, b] = await Promise.all([
      fetch('/api/admin/classes').then((r) => r.json()),
      fetch('/api/admin/subjects').then((r) => r.json()),
    ]);
    C(a.items || []);
    S(b.items || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function addClass() {
    const r = await fetch('/api/admin/classes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: className, sortOrder: Number(order) }),
    });
    const d = await r.json();
    M(r.ok ? 'Class added.' : d.error);
    CN('');
    O('');
    load();
  }

  async function addSubject() {
    const r = await fetch('/api/admin/subjects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: subjectName }),
    });
    const d = await r.json();
    M(r.ok ? 'Subject added.' : d.error);
    SN('');
    load();
  }

  async function toggleSubject(s: any) {
    await fetch('/api/admin/subjects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: s.id, active: !s.active }),
    });
    load();
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6 mt-7">
      <section className="card p-6">
        <h2 className="text-xl font-extrabold text-navy">Class management</h2>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <input
            className="field"
            placeholder="Class name"
            value={className}
            onChange={(e) => CN(e.target.value)}
          />
          <input
            className="field"
            type="number"
            placeholder="Sort order"
            value={order}
            onChange={(e) => O(e.target.value)}
          />
        </div>
        <button className="btn btn-primary mt-2.5" onClick={addClass} disabled={!className || order === ''}>
          Add class
        </button>
        <div className="mt-4 divide-y divide-slate-100">
          {classes.map((c) => (
            <div className="flex justify-between items-center py-3" key={c.id}>
              <span>
                {c.name} <small className="muted">#{c.sortOrder}</small>
              </span>
              <div className="flex gap-3">
                <button
                  className="text-blue text-sm font-semibold"
                  onClick={async () => {
                    const n = prompt('Class name', c.name);
                    const o = prompt('Sort order', String(c.sortOrder));
                    if (!n || o === null) return;
                    const r = await fetch('/api/admin/classes', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ id: c.id, name: n, sortOrder: Number(o) }),
                    });
                    const d = await r.json();
                    M(d.error || 'Class updated.');
                    load();
                  }}
                >
                  Edit
                </button>
                <button
                  className="text-red-600 text-sm font-semibold"
                  onClick={async () => {
                    const r = await fetch(`/api/admin/classes?id=${c.id}`, { method: 'DELETE' });
                    const d = await r.json();
                    M(d.error || 'Class deleted.');
                    load();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-extrabold text-navy">Subject management</h2>
        <div className="flex gap-2 mt-4">
          <input
            className="field"
            placeholder="Subject name"
            value={subjectName}
            onChange={(e) => SN(e.target.value)}
          />
          <button className="btn btn-primary shrink-0" onClick={addSubject} disabled={!subjectName}>
            Add
          </button>
        </div>
        <div className="mt-4 divide-y divide-slate-100">
          {subjects.map((s) => (
            <div className="flex justify-between items-center py-3" key={s.id}>
              <span>
                {s.name} <small className="muted">{s.active ? 'Active' : 'Inactive'}</small>
              </span>
              <div className="flex gap-3">
                <button
                  className="text-blue text-sm font-semibold"
                  onClick={async () => {
                    const n = prompt('Subject name', s.name);
                    if (!n) return;
                    const r = await fetch('/api/admin/subjects', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ id: s.id, name: n }),
                    });
                    const d = await r.json();
                    M(d.error || 'Subject updated.');
                    load();
                  }}
                >
                  Rename
                </button>
                <button className="text-blue text-sm font-semibold" onClick={() => toggleSubject(s)}>
                  {s.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      {msg && <p className="text-sm muted lg:col-span-2">{msg}</p>}
    </div>
  );
}

function UserManager() {
  const [items, S] = useState<any[]>([]);
  const [q, Q] = useState('');
  const [msg, M] = useState('');

  async function load() {
    const d = await fetch('/api/admin/users?q=' + encodeURIComponent(q)).then((r) => r.json());
    S(d.items || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function change(id: string, status: string) {
    const r = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    M(r.ok ? 'Account status updated.' : 'Could not update account.');
    load();
  }

  return (
    <section className="card p-6 mt-7">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-xl font-extrabold text-navy">Parent account management</h2>
        <a href="/api/admin/export?type=users" className="btn btn-light py-2 px-3.5 text-xs">
          Export parent CSV
        </a>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex gap-2 mt-4"
      >
        <input
          className="field"
          placeholder="Search parent, mobile, email, student, class, or subject"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button type="submit" className="btn btn-primary shrink-0">
          Search
        </button>
      </form>
      <div className="mt-3 divide-y divide-slate-100">
        {items.map((u) => (
          <div className="py-4 flex flex-wrap items-start justify-between gap-3" key={u.id}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-slate-900">{u.name}</b>
                {u.email && (
                  <span
                    className={`pill text-[11px] ${
                      u.emailVerifiedAt
                        ? '!bg-emerald-50 !text-emerald-700 border border-emerald-200'
                        : '!bg-amber-50 !text-amber-800 border border-amber-200'
                    }`}
                  >
                    {u.emailVerifiedAt ? 'Email verified' : 'Email pending'}
                  </span>
                )}
              </div>
              <p className="text-sm muted mt-0.5">
                {u.mobile} · {u.email || 'No email'} · {u._count.students} students · {u._count.enquiries} enquiries
              </p>
              {Array.isArray(u.students) && u.students.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {u.students.map((st: any) => {
                    const subNames = [
                      ...(st.subjects || []).map((sb: any) => sb.subject?.name).filter(Boolean),
                      st.subjectNote,
                    ].filter(Boolean);
                    return (
                      <div
                        key={st.id}
                        className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                      >
                        <b className="text-navy">{st.name}</b> · <span className="font-semibold text-blue">{st.schoolClass?.name}</span> ·{' '}
                        {st.board} · {st.preferredMode} ·{' '}
                        <span className="font-semibold text-emerald-700">
                          {subNames.length ? subNames.join(', ') : 'Subject not specified'}
                        </span>{' '}
                        · {st.locality}, {st.city}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <select className="field !w-auto" value={u.status} onChange={(e) => change(u.id, e.target.value)}>
              <option>ACTIVE</option>
              <option>INACTIVE</option>
              <option>SUSPENDED</option>
            </select>
          </div>
        ))}
      </div>
      {msg && <p className="text-sm muted mt-3">{msg}</p>}
    </section>
  );
}

function AdminBookings() {
  const [items, S] = useState<any[]>([]);
  const [statusFilter, SF] = useState('');
  const [q, Q] = useState('');
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, M] = useState('');
  const [msgErr, setMsgErr] = useState(false);
  const allStatuses = ['PENDING', 'UNDER_REVIEW', 'CONTACTED', 'CONFIRMED', 'REJECTED', 'COMPLETED', 'CANCELLED'];

  async function load(filter = statusFilter, search = q) {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (filter) p.set('status', filter);
      if (search.trim()) p.set('q', search.trim());
      const qs = p.toString() ? `?${p.toString()}` : '';
      const x = await fetch('/api/admin/enquiries' + qs).then((r) => r.json());
      const list = x.items || [];
      S(list);
      setNotes(Object.fromEntries(list.map((i: any) => [i.id, i.adminNote || ''])));
      setStatuses(Object.fromEntries(list.map((i: any) => [i.id, i.status])));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load('', '');
  }, []);

  async function saveBooking(id: string) {
    setSavingId(id);
    M('');
    setMsgErr(false);
    try {
      const r = await fetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: statuses[id], adminNote: notes[id] ?? '' }),
      });
      const d = await r.json();
      if (r.ok) {
        M(d.unchanged ? 'No changes to save.' : 'Booking updated and parent notified.');
        if (d.item) {
          S((prev) => {
            const next = prev.map((x) => (x.id === id ? d.item : x));
            return statusFilter ? next.filter((x) => x.status === statusFilter) : next;
          });
        } else {
          await load(statusFilter, q);
        }
      } else {
        setMsgErr(true);
        M(d.error || 'Could not update booking.');
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="card p-6 mt-7">
      <div className="flex justify-between gap-3 flex-wrap items-center">
        <h2 className="text-xl font-extrabold text-navy">Booking and enquiry management</h2>
        <div className="flex gap-2 items-center flex-wrap">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              load(statusFilter, q);
            }}
          >
            <input
              className="field !w-52 text-xs"
              placeholder="Search parent, student, tutor"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <button type="submit" className="btn btn-light py-2 px-3 text-xs" disabled={loading}>
              Search
            </button>
          </form>
          <select
            aria-label="Filter by status"
            className="field !w-auto text-xs"
            disabled={loading}
            value={statusFilter}
            onChange={(e) => {
              const v = e.target.value;
              SF(v);
              load(v, q);
            }}
          >
            <option value="">All statuses</option>
            {allStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <a href="/api/admin/export?type=bookings" className="btn btn-light py-2 px-3.5 text-xs">
            Export CSV
          </a>
        </div>
      </div>

      {message && <div className={`${msgErr ? 'alert-error' : 'alert-success'} mt-3`}>{message}</div>}
      {loading && <p className="text-sm muted mt-4">Loading enquiries…</p>}
      {!loading && items.length === 0 && <p className="text-sm muted mt-4">No enquiries match this filter.</p>}

      <div className="mt-3 divide-y divide-slate-100">
        {!loading &&
          items.map((x) => (
            <div className="py-4 grid md:grid-cols-[1fr_auto] gap-4 items-start" key={x.id}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-slate-900">{x.parent.name}</b>
                  <span className="text-xs text-slate-500">· {x.parent.mobile}</span>
                  {x.student.board && (
                    <span className="pill !bg-slate-100 !text-slate-700 !text-[11px]">{x.student.board}</span>
                  )}
                  {x.payments?.length > 0 && (
                    <span className="pill !bg-emerald-50 !text-emerald-700 border border-emerald-200 !text-[11px]">
                      Paid ₹{x.payments[0].amount.toLocaleString('en-IN')} (Comm: ₹
                      {x.payments[0].commissionAmount.toLocaleString('en-IN')})
                    </span>
                  )}
                </div>
                <p className="text-sm muted mt-0.5">
                  {x.student.name} ({x.schoolClass?.name || x.student.schoolClass.name}) · {x.subject?.name || '—'} ·{' '}
                  {x.teacher.name}
                  {x.mode ? ` · ${x.mode}` : ''} ·{' '}
                  {x.quotedAmount != null ? `₹${x.quotedAmount.toLocaleString('en-IN')}/${x.pricePeriod?.toLowerCase()}` : 'Fee pending'}
                </p>
                {(x.student.locality || x.student.city) && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Location: {[x.student.locality, x.student.city].filter(Boolean).join(', ')}
                  </p>
                )}
                <p className="text-xs muted mt-1">{x.message || 'No message'}</p>
                <input
                  className="field text-xs mt-2.5"
                  aria-label={`Admin note for ${x.id}`}
                  placeholder="Admin note (visible to parent)"
                  value={notes[x.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [x.id]: e.target.value }))}
                />
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <span className={`pill ${STATUS_BADGE[x.status] || ''}`}>{x.status}</span>
                <select
                  aria-label={`Status for ${x.id}`}
                  className="field !w-auto"
                  value={statuses[x.id] ?? x.status}
                  onChange={(e) => setStatuses((prev) => ({ ...prev, [x.id]: e.target.value }))}
                >
                  {allStatuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary py-2 px-3.5 text-xs"
                  disabled={savingId === x.id}
                  onClick={() => saveBooking(x.id)}
                >
                  {savingId === x.id ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}

function ReviewManager() {
  const [items, S] = useState<any[]>([]);
  const [msg, M] = useState('');

  async function load() {
    const d = await fetch('/api/admin/reviews').then((r) => r.json());
    S(d.items || []);
  }
  useEffect(() => {
    load();
  }, []);

  async function moderate(id: string, approved: boolean) {
    const r = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approved }),
    });
    M(r.ok ? 'Review updated.' : 'Could not update review.');
    load();
  }

  return (
    <section className="card p-6 mt-7">
      <h2 className="text-xl font-extrabold text-navy">Review moderation</h2>
      <div className="mt-3 divide-y divide-slate-100">
        {items.map((x) => (
          <div className="py-4" key={x.id}>
            <div className="flex justify-between">
              <b>{x.teacher.name}</b>
              <span className="text-amber-500">{'★'.repeat(x.rating)}</span>
            </div>
            <p className="text-sm muted">
              By {x.parent.name} · {x.approved ? 'Approved' : 'Pending review'}
            </p>
            <p className="mt-2 text-sm text-slate-700">{x.comment}</p>
            <div className="flex gap-2 mt-3">
              <button className="btn btn-primary py-1.5 px-3 text-xs" onClick={() => moderate(x.id, true)}>
                Approve
              </button>
              <button className="btn btn-light py-1.5 px-3 text-xs" onClick={() => moderate(x.id, false)}>
                Reject / hide
              </button>
            </div>
          </div>
        ))}
      </div>
      {msg && <p className="text-sm muted mt-3">{msg}</p>}
    </section>
  );
}

function AnnouncementManager() {
  const [title, T] = useState('');
  const [body, B] = useState('');
  const [msg, M] = useState('');

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!confirm('Send this announcement to every active parent account?')) return;
    const r = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    });
    const d = await r.json();
    M(r.ok ? `Announcement sent to ${d.recipients} active parent accounts.` : d.error || 'Could not send announcement.');
    if (r.ok) {
      T('');
      B('');
    }
  }

  return (
    <form onSubmit={send} className="card p-6 mt-7 max-w-2xl">
      <h2 className="text-xl font-extrabold text-navy">Send platform announcement</h2>
      <p className="muted text-sm mt-2">This creates an in-app notification for all active parent accounts.</p>
      <label className="block text-sm font-semibold text-slate-700 mt-5">
        Announcement title
        <input className="field mt-1.5" value={title} onChange={(e) => T(e.target.value)} maxLength={120} required />
      </label>
      <label className="block text-sm font-semibold text-slate-700 mt-4">
        Message
        <textarea
          className="field mt-1.5"
          rows={5}
          value={body}
          onChange={(e) => B(e.target.value)}
          maxLength={2000}
          required
        />
      </label>
      <button className="btn btn-primary mt-5">Send announcement</button>
      {msg && <p className="text-sm mt-3 muted">{msg}</p>}
    </form>
  );
}

function ApplicationManager() {
  const [items, S] = useState<any[]>([]);
  const [statusFilter, SF] = useState('');
  const [msg, M] = useState('');
  const statuses = ['PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED'];

  async function load(filter = statusFilter) {
    const qs = filter ? `?status=${encodeURIComponent(filter)}` : '';
    const d = await fetch('/api/admin/applications' + qs).then((r) => r.json());
    S(d.items || []);
  }

  useEffect(() => {
    load('');
  }, []);

  async function updateStatus(id: string, status: string) {
    const r = await fetch('/api/admin/applications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    M(r.ok ? 'Application status updated.' : 'Could not update application.');
    load(statusFilter);
  }

  return (
    <section className="card p-6 mt-7">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-xl font-extrabold text-navy">Tutor applications for student requests</h2>
        <select
          aria-label="Filter applications by status"
          className="field !w-auto"
          value={statusFilter}
          onChange={(e) => {
            const v = e.target.value;
            SF(v);
            load(v);
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {msg && <div className="alert-success mt-3">{msg}</div>}
      {items.length === 0 ? (
        <p className="text-sm muted mt-4">No tutor applications yet.</p>
      ) : (
        <div className="mt-3 divide-y divide-slate-100">
          {items.map((a) => (
            <div className="py-4 flex flex-wrap justify-between items-start gap-4" key={a.id}>
              <div>
                <b className="text-slate-900">{a.applicantName}</b>{' '}
                <span className="text-sm muted">
                  ({a.applicantMobile}) · {a.qualification} · {a.experienceYears} yrs exp
                </span>
                <p className="text-sm text-slate-700 mt-1">
                  Subjects: {a.subjectNote}
                  {a.expectedFee ? ` · Expected: ₹${a.expectedFee}/mo` : ''}
                </p>
                <p className="text-xs muted mt-1">
                  For {a.student.name} ({a.student.schoolClass.name}, {a.student.board}) in {a.student.locality},{' '}
                  {a.student.city} · Parent: {a.student.parent.name} ({a.student.parent.mobile})
                </p>
                <p className="text-xs bg-slate-50 rounded-lg px-3 py-2 mt-2 text-slate-700">{a.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`pill ${STATUS_BADGE[a.status] || ''}`}>{a.status}</span>
                <select
                  aria-label={`Application status for ${a.id}`}
                  className="field !w-auto"
                  value={a.status}
                  onChange={(e) => updateStatus(a.id, e.target.value)}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AuditViewer() {
  const [items, S] = useState<any[]>([]);
  useEffect(() => {
    fetch('/api/admin/audit')
      .then((r) => r.json())
      .then((d) => S(d.items || []));
  }, []);

  return (
    <section className="card p-6 mt-7">
      <h2 className="text-xl font-extrabold text-navy">Admin activity audit log</h2>
      <div className="mt-3 divide-y divide-slate-100">
        {items.map((x) => (
          <div className="py-3.5" key={x.id}>
            <div className="flex flex-wrap justify-between gap-2">
              <b className="text-slate-900">
                {x.action} · {x.entity}
              </b>
              <span className="text-xs muted">{new Date(x.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm muted mt-0.5">
              {x.actor?.name || 'System'} · {x.entityId || '—'} · {x.ipAddress || 'IP unavailable'}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
