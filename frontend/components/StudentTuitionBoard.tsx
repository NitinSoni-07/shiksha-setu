'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Send,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { TUITION_MODE_LABELS } from '@shared/constants';
import type { StudentNeed } from '@shared/types';

export type { StudentNeed };

type ClassItem = { id: string; name: string };

const MODE_LABELS = TUITION_MODE_LABELS;

const MODE_BADGE: Record<string, string> = {
  ONLINE: '!bg-indigo-50 !text-indigo-700 border border-indigo-200',
  OFFLINE: '!bg-emerald-50 !text-emerald-700 border border-emerald-200',
  BOTH: '!bg-blue-50 !text-blue-700 border border-blue-200',
};

export default function StudentTuitionBoard({
  classes,
  externalFilter,
}: {
  classes: ClassItem[];
  externalFilter?: { classId?: string; board?: string; mode?: string; city?: string; locality?: string; nonce: number };
}) {
  const [items, setItems] = useState<StudentNeed[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'class'>('newest');

  const [classId, setClassId] = useState('');
  const [board, setBoard] = useState('');
  const [mode, setMode] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');

  const [detailItem, setDetailItem] = useState<StudentNeed | null>(null);
  const [applyItem, setApplyItem] = useState<StudentNeed | null>(null);
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});

  // Apply modal form state
  const [applicantName, setApplicantName] = useState('');
  const [applicantMobile, setApplicantMobile] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('1');
  const [subjectNote, setSubjectNote] = useState('');
  const [expectedFee, setExpectedFee] = useState('');
  const [message, setMessage] = useState('I am available to take this class.');
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');

  useEffect(() => {
    if (!externalFilter || externalFilter.nonce === 0) return;
    if (externalFilter.classId !== undefined) setClassId(externalFilter.classId);
    if (externalFilter.board !== undefined) setBoard(externalFilter.board);
    if (externalFilter.mode !== undefined) setMode(externalFilter.mode);
    if (externalFilter.city !== undefined) setCity(externalFilter.city);
    if (externalFilter.locality !== undefined) setLocality(externalFilter.locality);
  }, [externalFilter]);

  async function fetchNeeds(params?: {
    classId?: string;
    board?: string;
    mode?: string;
    city?: string;
    locality?: string;
    sort?: 'newest' | 'oldest' | 'class';
  }) {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      const cId = params?.classId ?? classId;
      const b = params?.board ?? board;
      const m = params?.mode ?? mode;
      const ct = params?.city ?? city;
      const loc = params?.locality ?? locality;
      const s = params?.sort ?? sort;

      if (cId) p.set('classId', cId);
      if (b) p.set('board', b);
      if (m) p.set('mode', m);
      if (ct.trim()) p.set('city', ct.trim());
      if (loc.trim()) p.set('locality', loc.trim());
      if (s) p.set('sort', s);

      const r = await fetch('/api/students/needs?' + p.toString());
      if (r.ok) {
        const d = await r.json();
        setItems(d.items || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNeeds({ classId, board, mode, city, locality, sort });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, board, mode, city, locality, sort]);

  function clearAll() {
    setClassId('');
    setBoard('');
    setMode('');
    setCity('');
    setLocality('');
    setSort('newest');
  }

  function openApply(item: StudentNeed) {
    setDetailItem(null);
    setApplyItem(item);
    setApplyError('');
    setApplySuccess('');
    setMessage('I am available to take this class.');
  }

  async function submitApplication(e: FormEvent) {
    e.preventDefault();
    if (!applyItem) return;
    setApplyBusy(true);
    setApplyError('');
    setApplySuccess('');
    try {
      const r = await fetch('/api/students/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: applyItem.id,
          applicantName,
          applicantMobile,
          qualification,
          experienceYears: Number(experienceYears),
          subjectNote,
          expectedFee: expectedFee ? Number(expectedFee) : '',
          message,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setApplyError(d.error || 'Could not submit your application.');
        return;
      }
      setApplySuccess(d.message || 'Your application has been submitted.');
      setAppliedIds((prev) => ({ ...prev, [applyItem.id]: true }));
      setItems((prev) =>
        prev.map((x) => (x.id === applyItem.id ? { ...x, applicationsCount: x.applicationsCount + 1 } : x))
      );
    } catch {
      setApplyError('Unable to reach the server right now.');
    } finally {
      setApplyBusy(false);
    }
  }

  const activeChips: { label: string; clear: () => void }[] = [];
  if (city.trim()) activeChips.push({ label: `City: ${city.trim()}`, clear: () => setCity('') });
  if (locality.trim()) activeChips.push({ label: `Area: ${locality.trim()}`, clear: () => setLocality('') });
  if (classId) {
    const clsName = classes.find((c) => c.id === classId)?.name || 'Selected class';
    activeChips.push({ label: clsName, clear: () => setClassId('') });
  }
  if (board) activeChips.push({ label: board.replace('_', ' '), clear: () => setBoard('') });
  if (mode) activeChips.push({ label: MODE_LABELS[mode] || mode, clear: () => setMode('') });

  return (
    <section id="for-students" className="container py-16">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
            For teachers &amp; tutors
          </div>
          <h2 className="text-3xl font-extrabold text-navy mt-2">For Students — Tuition Requests Board</h2>
          <p className="muted mt-2 text-sm sm:text-base max-w-2xl">
            Browse all student requirements seeking a tutor across Ranchi and India. View requirement details and apply
            with &ldquo;I am available to take this class.&rdquo;
          </p>
        </div>
        <span className="pill !bg-gradient-to-r !from-emerald-50 !to-teal-50 !text-emerald-700 border border-emerald-200">
          {items.length} tuition requests
        </span>
      </div>

      <div className="grid lg:grid-cols-[285px_1fr] gap-6 items-start">
        {/* Left Refine Search Sidebar */}
        <aside className="card overflow-hidden lg:sticky lg:top-24 border-emerald-100">
          <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-cyan-600 text-white px-5 py-3.5 flex items-center justify-between">
            <h3 className="font-extrabold flex items-center gap-2 text-sm sm:text-base">
              <SlidersHorizontal size={16} className="text-amber-300" /> Refine Search
            </h3>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-bold text-amber-200 hover:text-white"
              >
                Reset all
              </button>
            )}
          </div>
          <div className="p-5">

          {activeChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3 pb-3 border-b border-slate-100">
              {activeChips.map((chip) => (
                <button
                  type="button"
                  key={chip.label}
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 text-xs font-semibold hover:bg-amber-100"
                >
                  {chip.label}
                  <X size={12} />
                </button>
              ))}
            </div>
          )}

          <div className="space-y-4 mt-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              City
              <input
                className="field mt-1.5 font-normal normal-case"
                placeholder="e.g. Ranchi, Delhi"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Locality / Area
              <input
                className="field mt-1.5 font-normal normal-case"
                placeholder="e.g. Morabadi, Lalpur"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
              />
            </label>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Class / Course
              <select
                className="field mt-1.5 font-normal normal-case"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                <option value="">All classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Board</span>
              <div className="space-y-1.5 text-sm">
                {[
                  ['', 'All boards'],
                  ['CBSE', 'CBSE'],
                  ['ICSE', 'ICSE'],
                  ['STATE_BOARD', 'State Board'],
                  ['OTHER', 'Other'],
                ].map(([val, label]) => (
                  <label
                    key={label}
                    className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-navy"
                  >
                    <input
                      type="radio"
                      name="boardFilter"
                      checked={board === val}
                      onChange={() => setBoard(val)}
                      className="accent-blue"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Preferred Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  ['', 'Any'],
                  ['OFFLINE', 'Home'],
                  ['ONLINE', 'Online'],
                ].map(([val, label]) => (
                  <button
                    type="button"
                    key={label}
                    onClick={() => setMode(val)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border transition ${
                      mode === val
                        ? 'bg-navy text-white border-navy'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          </div>
        </aside>

        {/* Right Board */}
        <div>
          <div className="card p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <Filter size={16} className="text-blue" />
              <span className="text-xs sm:text-sm font-semibold text-slate-700">Sort By</span>
              <select
                aria-label="Sort tuition requests"
                className="field !w-auto py-1.5 px-3 text-xs sm:text-sm"
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'oldest' | 'class')}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="class">Class (Nursery–12)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setView('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  view === 'grid' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
                }`}
              >
                <LayoutGrid size={14} /> Grid
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setView('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  view === 'list' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
                }`}
              >
                <List size={14} /> List
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="card p-5 animate-pulse">
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-6 w-48 bg-slate-100 rounded mt-3" />
                  <div className="h-16 w-full bg-slate-100 rounded mt-4" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="font-semibold text-slate-800">No student tuition requests match these filters.</p>
              <p className="text-sm muted mt-1">Try clearing a filter or searching another area.</p>
              {activeChips.length > 0 && (
                <button type="button" onClick={clearAll} className="btn btn-light mt-4">
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className={view === 'grid' ? 'grid md:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-4'}>
              {items.map((item) => {
                const alreadyApplied = Boolean(appliedIds[item.id]);
                return (
                  <article
                    key={item.id}
                    className={`card card-hover p-5 flex relative overflow-hidden ${
                      view === 'list'
                        ? 'flex-col sm:flex-row sm:items-center justify-between gap-5'
                        : 'flex-col justify-between'
                    } hover:border-emerald-300`}
                  >
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                          <Calendar size={13} />
                          {new Date(item.postedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </span>
                        <span className="font-mono text-[11px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {item.refCode}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-navy text-base sm:text-lg mt-3 leading-snug">
                        Tutor Wanted for {item.className}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1.5 flex items-center gap-1.5">
                        <MapPin size={14} className="text-blue shrink-0" />
                        <span className="truncate">
                          {item.locality}, {item.city}
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        <span className="pill">{item.board.replace('_', ' ')}</span>
                        <span className={`pill ${MODE_BADGE[item.preferredMode] || ''}`}>
                          {MODE_LABELS[item.preferredMode] || item.preferredMode}
                        </span>
                      </div>

                      <div className="mt-3.5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 leading-5">
                        Seeking a tutor for <b>{item.className}</b> ({item.board.replace('_', ' ')}) in{' '}
                        <b>
                          {item.locality}, {item.city}
                        </b>
                        .
                        {((item.subjects && item.subjects.length > 0) || item.subjectNote) && (
                          <div className="mt-1.5 font-semibold text-blue">
                            Subjects: {[...(item.subjects || []), item.subjectNote].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] muted mt-2.5 flex items-center gap-1.5">
                        <Users size={12} className="text-blue" />
                        {item.applicationsCount} {item.applicationsCount === 1 ? 'tutor applied' : 'tutors applied'} ·
                        Privacy protected
                      </p>
                    </div>

                    <div
                      className={`flex gap-2.5 ${
                        view === 'list' ? 'sm:flex-col sm:w-40 shrink-0' : 'mt-4 pt-4 border-t border-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="btn btn-light py-2 px-3 text-xs flex-1"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openApply(item)}
                        className={`btn py-2 px-3 text-xs flex-1 ${
                          alreadyApplied ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'btn-primary'
                        }`}
                      >
                        {alreadyApplied ? 'Applied ✓' : 'Apply'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* View Details Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tuition requirement details"
        >
          <div className="card max-w-lg w-full p-6 sm:p-7 relative shadow-2xl">
            <button
              type="button"
              aria-label="Close details"
              onClick={() => setDetailItem(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
            <span className="pill">{detailItem.refCode}</span>
            <h3 className="text-2xl font-extrabold text-navy mt-3">
              Tutor Wanted for {detailItem.className}
            </h3>
            <p className="text-sm muted mt-1 flex items-center gap-1.5">
              <MapPin size={15} className="text-blue" /> {detailItem.locality}, {detailItem.city}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <span className="text-xs muted block">Class</span>
                <b className="text-navy">{detailItem.className}</b>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <span className="text-xs muted block">Board</span>
                <b className="text-navy">{detailItem.board.replace('_', ' ')}</b>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <span className="text-xs muted block">Preferred Mode</span>
                <b className="text-navy">{MODE_LABELS[detailItem.preferredMode] || detailItem.preferredMode}</b>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <span className="text-xs muted block">Posted On</span>
                <b className="text-navy">{new Date(detailItem.postedAt).toLocaleDateString('en-IN')}</b>
              </div>
              {((detailItem.subjects && detailItem.subjects.length > 0) || detailItem.subjectNote) && (
                <div className="bg-blue-50/70 rounded-xl p-3 border border-blue-100 col-span-2">
                  <span className="text-xs muted block">Subjects Needed</span>
                  <b className="text-navy">
                    {[...(detailItem.subjects || []), detailItem.subjectNote].filter(Boolean).join(', ')}
                  </b>
                </div>
              )}
            </div>

            <div className="alert-info mt-4 text-xs">
              Student and parent names and phone numbers are kept private. Submit an application and our admin team
              will review and connect you.
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => openApply(detailItem)}
                className="btn btn-primary flex-1"
              >
                <Send size={15} /> Apply to Take Class
              </button>
              <button type="button" onClick={() => setDetailItem(null)} className="btn btn-light">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Apply for tuition request"
        >
          <form onSubmit={submitApplication} className="card max-w-lg w-full p-6 sm:p-7 relative shadow-2xl max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              aria-label="Close application form"
              onClick={() => setApplyItem(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
            <div className="eyebrow">Tutor application · {applyItem.refCode}</div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-navy mt-1">
              Apply for {applyItem.className} ({applyItem.locality}, {applyItem.city})
            </h3>
            <p className="text-xs muted mt-1">
              Send your availability to take this class. The admin team will review and coordinate with the parent.
            </p>

            <div className="grid sm:grid-cols-2 gap-3.5 mt-5">
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Your full name
                <input
                  className="field mt-1"
                  required
                  placeholder="Tutor full name"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Mobile number
                <input
                  className="field mt-1"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit Indian mobile"
                  value={applicantMobile}
                  onChange={(e) => setApplicantMobile(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Qualification
                <input
                  className="field mt-1"
                  required
                  placeholder="e.g. M.Sc Maths, B.Ed"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Experience (years)
                <input
                  className="field mt-1"
                  type="number"
                  min="0"
                  max="60"
                  required
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Subjects you can teach
                <input
                  className="field mt-1"
                  required
                  placeholder="e.g. Mathematics, Science"
                  value={subjectNote}
                  onChange={(e) => setSubjectNote(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700">
                Expected monthly fee ₹ (optional)
                <input
                  className="field mt-1"
                  type="number"
                  min="1"
                  placeholder="e.g. 2500"
                  value={expectedFee}
                  onChange={(e) => setExpectedFee(e.target.value)}
                />
              </label>
              <label className="text-xs sm:text-sm font-semibold text-slate-700 sm:col-span-2">
                Availability message
                <textarea
                  className="field mt-1"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
            </div>

            {applyError && <div className="alert-error mt-4">{applyError}</div>}
            {applySuccess && (
              <div className="alert-success mt-4 flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>{applySuccess}</span>
              </div>
            )}

            <div className="flex gap-3 mt-5">
              <button type="submit" disabled={applyBusy || Boolean(applySuccess)} className="btn btn-primary flex-1">
                {applyBusy ? 'Sending request…' : applySuccess ? 'Request Sent ✓' : 'Send Request'}
              </button>
              <button type="button" onClick={() => setApplyItem(null)} className="btn btn-light">
                {applySuccess ? 'Done' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
