'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Clock,
  Filter,
  GraduationCap,
  LayoutGrid,
  List,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { TUITION_MODE_LABELS } from '@shared/constants';
import { getTeacherAvatar } from '@shared/site-config';
import type { TeacherDirectoryItem } from '@shared/types';

export type { TeacherDirectoryItem };

type RefItem = { id: string; name: string };

const MODE_LABELS = TUITION_MODE_LABELS;

const MODE_BADGE: Record<string, string> = {
  ONLINE: '!bg-indigo-50 !text-indigo-700 border border-indigo-200',
  OFFLINE: '!bg-emerald-50 !text-emerald-700 border border-emerald-200',
  BOTH: '!bg-blue-50 !text-blue-700 border border-blue-200',
};

export default function TeacherDirectoryBoard({
  classes,
  subjects,
  externalFilter,
}: {
  classes: RefItem[];
  subjects: RefItem[];
  externalFilter?: {
    classId?: string;
    subjectId?: string;
    board?: string;
    mode?: string;
    period?: string;
    city?: string;
    locality?: string;
    experience?: string;
    minFee?: string;
    maxFee?: string;
    nonce: number;
  };
}) {
  const [items, setItems] = useState<TeacherDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState<'recommended' | 'experience' | 'fee_asc' | 'fee_desc'>('recommended');

  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [board, setBoard] = useState('');
  const [mode, setMode] = useState('');
  const [period, setPeriod] = useState('MONTHLY');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [experience, setExperience] = useState('');
  const [minFee, setMinFee] = useState('');
  const [maxFee, setMaxFee] = useState('');

  useEffect(() => {
    if (!externalFilter || externalFilter.nonce === 0) return;
    if (externalFilter.classId !== undefined) setClassId(externalFilter.classId);
    if (externalFilter.subjectId !== undefined) setSubjectId(externalFilter.subjectId);
    if (externalFilter.board !== undefined) setBoard(externalFilter.board);
    if (externalFilter.mode !== undefined) setMode(externalFilter.mode);
    if (externalFilter.period !== undefined) setPeriod(externalFilter.period);
    if (externalFilter.city !== undefined) setCity(externalFilter.city);
    if (externalFilter.locality !== undefined) setLocality(externalFilter.locality);
    if (externalFilter.experience !== undefined) setExperience(externalFilter.experience);
    if (externalFilter.minFee !== undefined) setMinFee(externalFilter.minFee);
    if (externalFilter.maxFee !== undefined) setMaxFee(externalFilter.maxFee);
  }, [externalFilter]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const p = new URLSearchParams({ period, sort });
        if (classId) p.set('classId', classId);
        if (subjectId) p.set('subjectId', subjectId);
        if (board) p.set('board', board);
        if (mode) p.set('mode', mode);
        if (city.trim()) p.set('city', city.trim());
        if (locality.trim()) p.set('locality', locality.trim());
        if (experience) p.set('experience', experience);
        if (minFee) p.set('minFee', minFee);
        if (maxFee) p.set('maxFee', maxFee);

        const r = await fetch('/api/teachers?' + p.toString());
        const d = await r.json();
        if (!active) return;
        if (!r.ok) {
          setError(d.error || 'Could not load matching tutors.');
          setItems([]);
        } else {
          setItems(d.items || []);
        }
      } catch {
        if (active) setError('Unable to load tutors right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [classId, subjectId, board, mode, period, city, locality, experience, minFee, maxFee, sort]);

  function clearAll() {
    setClassId('');
    setSubjectId('');
    setBoard('');
    setMode('');
    setPeriod('MONTHLY');
    setCity('');
    setLocality('');
    setExperience('');
    setMinFee('');
    setMaxFee('');
    setSort('recommended');
  }

  const activeChips: { label: string; clear: () => void }[] = [];
  if (city.trim()) activeChips.push({ label: `City: ${city.trim()}`, clear: () => setCity('') });
  if (locality.trim()) activeChips.push({ label: `Area: ${locality.trim()}`, clear: () => setLocality('') });
  if (classId) {
    activeChips.push({
      label: classes.find((c) => c.id === classId)?.name || 'Class',
      clear: () => setClassId(''),
    });
  }
  if (subjectId) {
    activeChips.push({
      label: subjects.find((s) => s.id === subjectId)?.name || 'Subject',
      clear: () => setSubjectId(''),
    });
  }
  if (board) activeChips.push({ label: board.replace('_', ' '), clear: () => setBoard('') });
  if (mode) activeChips.push({ label: MODE_LABELS[mode] || mode, clear: () => setMode('') });
  if (experience) activeChips.push({ label: `${experience}+ yrs exp`, clear: () => setExperience('') });
  if (minFee || maxFee) {
    activeChips.push({
      label: `Fee: ₹${minFee || '0'}–${maxFee || '∞'}`,
      clear: () => {
        setMinFee('');
        setMaxFee('');
      },
    });
  }

  return (
    <section id="teachers" className="container py-16">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
            For parents &amp; learners
          </div>
          <h2 className="text-3xl font-extrabold text-navy mt-2">For Tutors — Verified Home &amp; Online Tutors</h2>
          <p className="muted mt-2 text-sm sm:text-base max-w-2xl">
            Refine by locality, class, subject, experience, or fee budget. View tutor profiles and send a free demo or
            tuition enquiry.
          </p>
        </div>
        <span className="pill !bg-gradient-to-r !from-blue-50 !to-indigo-50 !text-indigo-700 border border-indigo-200">
          {items.length} found
        </span>
      </div>

      <div className="grid lg:grid-cols-[285px_1fr] gap-6 items-start">
        {/* Left Refine Search Sidebar */}
        <aside className="card overflow-hidden lg:sticky lg:top-24 border-indigo-100">
          <div className="bg-gradient-to-r from-navy via-blue to-indigo-600 text-white px-5 py-3.5 flex items-center justify-between">
            <h3 className="font-extrabold flex items-center gap-2 text-sm sm:text-base">
              <SlidersHorizontal size={16} className="text-amber-300" /> Refine Search
            </h3>
            {activeChips.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs font-bold text-amber-200 hover:text-white">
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

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Subject
              <select
                className="field mt-1.5 font-normal normal-case"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                <option value="">All subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Mode</span>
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

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Experience</span>
              <div className="space-y-1.5 text-sm">
                {[
                  ['', 'Any experience'],
                  ['2', '2+ years'],
                  ['5', '5+ years'],
                  ['10', '10+ years'],
                ].map(([val, label]) => (
                  <label key={label} className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-navy">
                    <input
                      type="radio"
                      name="tutorExpFilter"
                      checked={experience === val}
                      onChange={() => setExperience(val)}
                      className="accent-blue"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Board
              <select
                className="field mt-1.5 font-normal normal-case"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
              >
                <option value="">Any board</option>
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="STATE_BOARD">State Board</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Fee Budget (₹ / {period.toLowerCase()})
              </span>
              <select
                aria-label="Tutor fee period"
                className="field mb-2 text-xs"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="MONTHLY">Monthly</option>
                <option value="WEEKLY">Weekly</option>
                <option value="HOURLY">Hourly</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="field text-xs min-w-0"
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={minFee}
                  onChange={(e) => setMinFee(e.target.value)}
                />
                <input
                  className="field text-xs min-w-0"
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={maxFee}
                  onChange={(e) => setMaxFee(e.target.value)}
                />
              </div>
            </div>
          </div>
          </div>
        </aside>

        {/* Right Tutors Board */}
        <div>
          <div className="card p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <Filter size={16} className="text-blue" />
              <span className="text-xs sm:text-sm font-semibold text-slate-700">Sort By</span>
              <select
                aria-label="Sort tutors"
                className="field !w-auto py-1.5 px-3 text-xs sm:text-sm"
                value={sort}
                onChange={(e) => setSort(e.target.value as 'recommended' | 'experience' | 'fee_asc' | 'fee_desc')}
              >
                <option value="recommended">Verified &amp; Recommended</option>
                <option value="experience">Experience: High to Low</option>
                <option value="fee_asc">Fee: Low to High</option>
                <option value="fee_desc">Fee: High to Low</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                aria-label="Tutors grid view"
                onClick={() => setView('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  view === 'grid' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
                }`}
              >
                <LayoutGrid size={14} /> Grid
              </button>
              <button
                type="button"
                aria-label="Tutors list view"
                onClick={() => setView('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  view === 'list' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
                }`}
              >
                <List size={14} /> List
              </button>
            </div>
          </div>

          {error && <div className="alert-error mb-4">{error}</div>}

          {loading ? (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="card p-5 animate-pulse">
                  <div className="h-12 w-12 bg-slate-200 rounded-xl" />
                  <div className="h-5 w-40 bg-slate-200 rounded mt-3" />
                  <div className="h-16 w-full bg-slate-100 rounded mt-4" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="font-semibold text-slate-800">No tutors match these filters yet.</p>
              <p className="text-sm muted mt-1">Try widening your budget, locality, or subject selection.</p>
              {activeChips.length > 0 && (
                <button type="button" onClick={clearAll} className="btn btn-light mt-4">
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className={view === 'grid' ? 'grid md:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-4'}>
              {items.map((t) => (
                <article
                  key={t.id}
                  className={`card card-hover p-5 flex relative overflow-hidden ${
                    view === 'list'
                      ? 'flex-col sm:flex-row sm:items-center justify-between gap-5'
                      : 'flex-col justify-between'
                  } hover:border-indigo-300`}
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={getTeacherAvatar(t.id, t.photoUrl)}
                          alt={t.name}
                          className="w-12 h-12 rounded-2xl object-cover bg-blue-50 border border-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-extrabold text-navy truncate">{t.name}</h3>
                            {t.verified && (
                              <span className="pill !py-0.5 !px-2 !text-[11px]">
                                <ShieldCheck size={11} /> Verified
                              </span>
                            )}
                          </div>
                          <p className="text-xs muted truncate mt-0.5 flex items-center gap-1">
                            <GraduationCap size={12} className="shrink-0" />
                            {t.qualification}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {t.prices[0] ? (
                          <>
                            <b className="text-base sm:text-lg text-navy tabular-nums">
                              {t.prices.length > 1 ? 'From ' : ''}₹{t.prices[0].amount.toLocaleString('en-IN')}
                            </b>
                            <span className="block text-[11px] muted">/{t.prices[0].period.toLowerCase()}</span>
                          </>
                        ) : (
                          <span className="inline-block text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                            Fee on profile
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-3.5 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                        <Clock size={12} className="text-blue" /> {t.experienceYears} yrs exp
                      </span>
                      <span className={`pill ${MODE_BADGE[t.mode] || ''}`}>
                        {MODE_LABELS[t.mode] || t.mode}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 font-medium mt-3 flex items-center gap-1.5">
                      <MapPin size={14} className="text-blue shrink-0" />
                      <span className="truncate">
                        {t.localities.length ? `${t.localities.join(', ')} · ` : ''}
                        {t.city}
                      </span>
                    </p>

                    <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 flex items-start gap-2">
                      <BookOpen size={14} className="text-blue shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {t.offerings.map((o) => `${o.subject.name} (${o.schoolClass.name})`).join(' · ')}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex gap-2.5 ${
                      view === 'list' ? 'sm:flex-col sm:w-40 shrink-0' : 'mt-4 pt-4 border-t border-slate-100'
                    }`}
                  >
                    <Link href={`/teachers/${t.id}`} className="btn btn-light py-2 px-3 text-xs flex-1">
                      View Profile
                    </Link>
                    <Link href={`/teachers/${t.id}`} className="btn btn-primary py-2 px-3 text-xs flex-1">
                      Send Enquiry
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
