'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Clock, GraduationCap, Heart, MapPin, ShieldCheck, Star } from 'lucide-react';
import { getTeacherAvatar } from '@shared/site-config';

export default function TeacherDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [teacher, T] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [students, S] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [studentId, SI] = useState('');
  const [subjectId, Subject] = useState('');
  const [priceId, Price] = useState('');
  const [message, M] = useState('');
  const [notice, N] = useState('');
  const [noticeErr, setNoticeErr] = useState(false);
  const [busy, B] = useState(false);
  const [logged, L] = useState(false);
  const [fav, F] = useState(false);

  useEffect(() => {
    fetch(`/api/teachers/${id}`)
      .then((r) => {
        if (r.status === 404) setNotFound(true);
        return r.json();
      })
      .then((d) => T(d.teacher || null))
      .catch(() => setNotFound(true));

    fetch('/api/parent/dashboard')
      .then(async (r) => {
        if (r.ok) {
          L(true);
          const d = await r.json();
          S(d.students || []);
          setEnquiries(d.enquiries || []);
          if (d.students?.[0]) SI(d.students[0].id);
          fetch('/api/favourites')
            .then((res) => (res.ok ? res.json() : null))
            .then((x) => F((x?.items || []).some((v: any) => v.teacher.id === id)))
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [id]);

  const selectedStudent = students.find((s) => s.id === studentId);
  const offerings = useMemo(
    () =>
      teacher && selectedStudent
        ? teacher.offerings.filter(
            (o: any) => o.classId === selectedStudent.classId && o.board === selectedStudent.board
          )
        : [],
    [teacher, selectedStudent]
  );

  const prices = useMemo(() => {
    const o = offerings.find((x: any) => x.subjectId === subjectId);
    if (!o || !selectedStudent) return [];
    return teacher.prices.filter(
      (p: any) =>
        p.classId === o.classId &&
        p.subjectId === o.subjectId &&
        (selectedStudent.preferredMode === 'BOTH' || p.mode === 'BOTH' || p.mode === selectedStudent.preferredMode)
    );
  }, [teacher, offerings, subjectId, selectedStudent]);

  const activeExistingEnquiry = useMemo(() => {
    if (!teacher || !studentId || !subjectId) return null;
    const activeStatuses = new Set(['PENDING', 'UNDER_REVIEW', 'CONTACTED', 'CONFIRMED']);
    return (
      enquiries.find(
        (e: any) =>
          e.teacher?.id === teacher.id &&
          e.studentId === studentId &&
          e.subjectId === subjectId &&
          activeStatuses.has(e.status)
      ) || null
    );
  }, [enquiries, teacher, studentId, subjectId]);

  useEffect(() => {
    if (!offerings.some((o: any) => o.subjectId === subjectId)) Subject(offerings[0]?.subjectId || '');
  }, [offerings, subjectId]);

  useEffect(() => {
    if (!prices.some((p: any) => p.id === priceId)) Price(prices[0]?.id || '');
  }, [prices, priceId]);

  async function enquire() {
    if (busy) return;
    B(true);
    N('');
    setNoticeErr(false);
    try {
      const r = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacherId: id, studentId, subjectId, priceId, message }),
      });
      const d = await r.json();
      setNoticeErr(!r.ok);
      N(
        r.ok
          ? 'Enquiry submitted. Track its status in your parent dashboard.'
          : d.error || 'Could not submit enquiry.'
      );
      if (r.ok) {
        setTimeout(() => router.push('/parent'), 1000);
      } else {
        B(false);
      }
    } catch {
      setNoticeErr(true);
      N('Could not submit enquiry.');
      B(false);
    }
  }

  async function favourite() {
    setNoticeErr(false);
    const r = await fetch(fav ? `/api/favourites?teacherId=${id}` : '/api/favourites', {
      method: fav ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...(fav ? {} : { body: JSON.stringify({ teacherId: id }) }),
    });
    const d = await r.json();
    if (r.ok) F(!fav);
    else {
      setNoticeErr(true);
      N(d.error || 'Please sign in first.');
    }
  }

  if (notFound) {
    return (
      <main className="container py-20">
        <div className="card p-8 max-w-lg mx-auto text-center">
          <h1 className="text-2xl font-extrabold text-navy">Tutor not found</h1>
          <p className="muted mt-2 text-sm">This tutor profile may be inactive or unavailable.</p>
          <Link href="/" className="btn btn-primary mt-5">
            ← Back to search
          </Link>
        </div>
      </main>
    );
  }

  if (!teacher) {
    return (
      <main className="container py-20">
        <Link href="/" className="text-sm font-semibold text-blue hover:underline">
          ← Back to search
        </Link>
        <div className="card p-8 mt-6 animate-pulse">
          <div className="h-7 w-56 bg-slate-200 rounded" />
          <div className="h-4 w-80 bg-slate-100 rounded mt-3" />
          <div className="h-24 w-full bg-slate-100 rounded mt-6" />
        </div>
      </main>
    );
  }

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
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link href="/" className="text-slate-600 hover:text-navy">
              Find tutors
            </Link>
            {logged ? (
              <Link href="/parent" className="btn btn-light py-2 px-3.5 text-xs">
                Parent dashboard
              </Link>
            ) : (
              <Link href="/login" className="btn btn-primary py-2 px-3.5 text-xs">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="container py-8 sm:py-10">
        <Link href="/" className="text-sm font-semibold text-blue hover:underline">
          ← Back to search
        </Link>

        <div className="grid lg:grid-cols-[1.2fr_.8fr] gap-6 mt-5 items-start">
          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap gap-5 items-center">
              <img
                src={getTeacherAvatar(teacher.id, teacher.photoUrl)}
                alt={teacher.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover bg-blue-50 border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <div className="flex gap-2.5 items-center flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-navy">{teacher.name}</h1>
                  {teacher.verified && (
                    <span className="pill">
                      <ShieldCheck size={13} /> Verified
                    </span>
                  )}
                </div>
                <p className="muted mt-1.5 text-sm sm:text-base">{teacher.qualification}</p>
                <div className="flex flex-wrap gap-2 mt-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    <Clock size={13} className="text-blue" /> {teacher.experienceYears} years experience
                  </span>
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    <MapPin size={13} className="text-blue" /> {teacher.city}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {teacher.mode}
                  </span>
                </div>
              </div>
            </div>

            <p className="leading-7 text-slate-700 mt-7 pt-6 border-t border-slate-100">{teacher.bio}</p>

            <h2 className="font-extrabold text-lg text-navy mt-8">Qualifications</h2>
            <div className="mt-3 space-y-2">
              {teacher.qualifications.length ? (
                teacher.qualifications.map((q: any) => (
                  <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-2.5 text-sm" key={q.id}>
                    <b className="text-slate-900">{q.degree}</b>
                    <span className="muted">
                      {' '}
                      · {q.institution} {q.year || ''}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm muted">{teacher.qualification}</p>
              )}
            </div>

            <h2 className="font-extrabold text-lg text-navy mt-8">Classes and subjects</h2>
            <div className="flex flex-wrap gap-2 mt-3">
              {teacher.offerings.map((o: any) => (
                <span className="pill" key={o.id}>
                  {o.schoolClass.name} · {o.subject.name} · {o.board}
                </span>
              ))}
            </div>

            <h2 className="font-extrabold text-lg text-navy mt-8">Teaching locations and modes</h2>
            <p className="text-sm muted mt-2">
              {teacher.city}: {teacher.localities.join(', ') || 'Location details on enquiry'} · {teacher.mode}
            </p>

            <h2 className="font-extrabold text-lg text-navy mt-8">All listed fees</h2>
            {teacher.prices.length ? (
              <div className="grid sm:grid-cols-2 gap-3 mt-3">
                {teacher.prices.map((p: any) => {
                  const canSelect =
                    selectedStudent &&
                    selectedStudent.classId === p.classId &&
                    offerings.some((o: any) => o.subjectId === p.subjectId) &&
                    (selectedStudent.preferredMode === 'BOTH' ||
                      p.mode === 'BOTH' ||
                      p.mode === selectedStudent.preferredMode);
                  const isSelected = priceId === p.id;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        if (canSelect) {
                          Subject(p.subjectId);
                          Price(p.id);
                        }
                      }}
                      className={`text-left rounded-xl p-4 border transition ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue ring-1 ring-blue/30'
                          : 'bg-slate-50 border-slate-200/80'
                      } ${canSelect ? 'hover:border-blue cursor-pointer' : 'cursor-default'}`}
                    >
                      <b className="text-lg text-navy tabular-nums">
                        ₹{p.amount.toLocaleString('en-IN')} / {p.period.toLowerCase()}
                      </b>
                      <p className="text-xs muted mt-1">
                        {p.schoolClass.name} · {p.subject.name} · {p.mode}
                      </p>
                      {canSelect && (
                        <span className="inline-block text-[11px] font-bold text-blue mt-1.5">
                          {isSelected ? 'Selected for enquiry' : 'Click to select for enquiry'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm muted mt-2">No fees listed yet for this tutor.</p>
            )}

            <h2 className="font-extrabold text-lg text-navy mt-8">Parent reviews</h2>
            {teacher.reviews.length ? (
              <div className="mt-3 divide-y divide-slate-100">
                {teacher.reviews.map((r: any, i: number) => (
                  <div className="py-3.5" key={i}>
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} size={14} fill="currentColor" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-800 mt-1.5">{r.comment}</p>
                    <p className="text-xs muted mt-1">{r.parent.name}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm muted mt-2">No approved reviews yet.</p>
            )}
          </section>

          <aside className="card p-6 lg:sticky lg:top-24">
            <h2 className="text-xl font-extrabold text-navy">Send a tuition enquiry</h2>
            <p className="text-sm muted mt-1.5">The admin team will review your request and contact you.</p>
            {logged ? (
              <>
                {students.length ? (
                  <>
                    <label className="block text-sm font-semibold text-slate-700 mt-5">
                      Student
                      <select
                        className="field mt-1.5"
                        value={studentId}
                        onChange={(e) => SI(e.target.value)}
                      >
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} · {s.schoolClass.name} · {s.board}
                          </option>
                        ))}
                      </select>
                    </label>
                    {offerings.length ? (
                      <>
                        <label className="block text-sm font-semibold text-slate-700 mt-4">
                          Subject
                          <select
                            className="field mt-1.5"
                            value={subjectId}
                            onChange={(e) => Subject(e.target.value)}
                          >
                            {offerings.map((o: any) => (
                              <option key={o.id} value={o.subjectId}>
                                {o.subject.name} · {o.board}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-sm font-semibold text-slate-700 mt-4">
                          Fee option
                          <select
                            className="field mt-1.5"
                            value={priceId}
                            onChange={(e) => Price(e.target.value)}
                            disabled={!prices.length}
                          >
                            {prices.length ? (
                              prices.map((p: any) => (
                                <option key={p.id} value={p.id}>
                                  ₹{p.amount.toLocaleString('en-IN')} / {p.period.toLowerCase()} · {p.mode}
                                </option>
                              ))
                            ) : (
                              <option value="">No matching fee option</option>
                            )}
                          </select>
                        </label>
                        {prices.length === 0 && (
                          <div className="alert-info mt-3">
                            No active fee matches {selectedStudent.name}&apos;s mode ({selectedStudent.preferredMode}) for this
                            subject yet. Try another subject or update student mode in your Parent Dashboard.
                          </div>
                        )}
                        {activeExistingEnquiry && (
                          <div className="alert-info mt-3">
                            You already have an active ({activeExistingEnquiry.status.replaceAll('_', ' ').toLowerCase()})
                            enquiry for {selectedStudent.name} in this subject.{' '}
                            <Link href="/parent" className="font-bold underline">
                              View in dashboard
                            </Link>
                          </div>
                        )}
                        <label className="block text-sm font-semibold text-slate-700 mt-4">
                          <span className="flex justify-between">
                            <span>Message (optional)</span>
                            <span className="text-xs muted font-normal">{message.length}/1000</span>
                          </span>
                          <textarea
                            className="field mt-1.5"
                            rows={3}
                            maxLength={1000}
                            value={message}
                            onChange={(e) => M(e.target.value)}
                            placeholder="Share your preferred schedule or learning needs."
                          />
                        </label>
                        <button
                          type="button"
                          className="btn btn-primary w-full mt-5"
                          disabled={busy || !studentId || !subjectId || !priceId || Boolean(activeExistingEnquiry)}
                          onClick={enquire}
                        >
                          {busy ? 'Sending…' : activeExistingEnquiry ? 'Enquiry already active' : 'Send enquiry'}
                        </button>
                      </>
                    ) : (
                      <div className="alert-info mt-4">
                        This tutor does not currently list a subject for the selected student&apos;s class and board.
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm muted mt-5">Add a student to your parent account before sending an enquiry.</p>
                )}
                <button type="button" className="btn btn-light w-full mt-3" onClick={favourite}>
                  <Heart size={16} className={fav ? 'fill-red-500 text-red-500' : ''} />
                  {fav ? 'Remove favourite' : 'Save to favourites'}
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-primary w-full mt-6">
                  Sign in to enquire
                </Link>
                <Link href="/register" className="btn btn-light w-full mt-3">
                  Create parent account
                </Link>
              </>
            )}
            {notice && <div className={`${noticeErr ? 'alert-error' : 'alert-success'} mt-4`}>{notice}</div>}
          </aside>
        </div>
      </div>
    </main>
  );
}
