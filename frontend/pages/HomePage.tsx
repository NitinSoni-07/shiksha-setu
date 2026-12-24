'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ShieldCheck,
  MapPin,
  Clock,
  GraduationCap,
  CheckCircle2,
  Search,
  Menu,
  X,
  Users,
  IndianRupee,
  ChevronDown,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import StudentTuitionBoard from '@frontend/components/StudentTuitionBoard';
import TeacherDirectoryBoard from '@frontend/components/TeacherDirectoryBoard';

type ClassItem = { id: string; name: string };
type SubjectItem = { id: string; name: string };

const RANCHI_AREAS = [
  'Morabadi',
  'Lalpur',
  'Kanke',
  'Bariatu',
  'Doranda',
  'Harmu',
  'Ratu Road',
  'Hinoo',
  'Argora',
  'Kokar',
  'Ashok Nagar',
  'Namkum',
  'Booty More',
  'Dhurwa',
  'Pundag',
  'Mesra',
  'Tatisilwai',
  'Ormanjhi',
  'Tupudana',
  'Khelgaon',
];

const RANCHI_NEARBY_CITIES = ['Ranchi', 'Ramgarh', 'Khunti', 'Bundu', 'Hazaribagh', 'Gumla', 'Lohardaga'];

const ALL_INDIA_CITIES = [
  'Ranchi',
  'Jamshedpur',
  'Dhanbad',
  'Bokaro',
  'Patna',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Kolkata',
  'Chennai',
  'Jaipur',
  'Lucknow',
  'Ahmedabad',
  'Chandigarh',
  'Bhopal',
  'Indore',
  'Bhubaneswar',
  'Guwahati',
];

const STAGE_GRADIENTS = [
  'from-amber-400 to-orange-500 text-white',
  'from-sky-500 to-blue-600 text-white',
  'from-emerald-500 to-teal-600 text-white',
  'from-indigo-500 to-violet-600 text-white',
  'from-rose-500 to-pink-600 text-white',
];

const SUBJECT_ACCENTS = [
  'hover:border-blue-400 hover:bg-blue-50/70 hover:text-blue-800',
  'hover:border-emerald-400 hover:bg-emerald-50/70 hover:text-emerald-800',
  'hover:border-violet-400 hover:bg-violet-50/70 hover:text-violet-800',
  'hover:border-amber-400 hover:bg-amber-50/70 hover:text-amber-800',
  'hover:border-rose-400 hover:bg-rose-50/70 hover:text-rose-800',
];

export default function Home() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [locationTab, setLocationTab] = useState<'ranchi' | 'india'>('ranchi');

  const [teacherSync, setTeacherSync] = useState<{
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
  }>({ nonce: 0 });

  const [boardSync, setBoardSync] = useState<{
    classId?: string;
    board?: string;
    mode?: string;
    city?: string;
    locality?: string;
    nonce: number;
  }>({ nonce: 0 });

  const [classId, setClassId] = useState('');
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState('');
  const [board, setBoard] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [experience, setExperience] = useState('');
  const [period, setPeriod] = useState('MONTHLY');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    fetch('/api/meta')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.classes) setClasses(d.classes);
        if (d?.subjects) setSubjects(d.subjects);
      })
      .catch(() => {});
  }, []);

  const hasActiveFilters = Boolean(
    classId || subject || mode || board || city || locality || experience || min || max || period !== 'MONTHLY'
  );

  function resetFilters() {
    setClassId('');
    setSubject('');
    setMode('');
    setBoard('');
    setCity('');
    setLocality('');
    setExperience('');
    setPeriod('MONTHLY');
    setMin('');
    setMax('');
    setTeacherSync((prev) => ({
      classId: '',
      subjectId: '',
      board: '',
      mode: '',
      period: 'MONTHLY',
      city: '',
      locality: '',
      experience: '',
      minFee: '',
      maxFee: '',
      nonce: prev.nonce + 1,
    }));
  }

  function runTeacherSearch() {
    setTeacherSync((prev) => ({
      classId,
      subjectId: subject,
      board,
      mode,
      period,
      city,
      locality,
      experience,
      minFee: min,
      maxFee: max,
      nonce: prev.nonce + 1,
    }));
    document.getElementById('teachers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selectLocationAndSearch(nextCity: string, nextLocality = '', nextMode = mode) {
    setCity(nextCity);
    setLocality(nextLocality);
    setMode(nextMode);
    setTeacherSync((prev) => ({
      classId,
      subjectId: subject,
      board,
      mode: nextMode,
      period,
      city: nextCity,
      locality: nextLocality,
      experience,
      minFee: min,
      maxFee: max,
      nonce: prev.nonce + 1,
    }));
    setBoardSync((prev) => ({
      classId,
      board,
      mode: nextMode,
      city: nextCity,
      locality: nextLocality,
      nonce: prev.nonce + 1,
    }));
    document.getElementById('teachers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function jumpToStudentBoard() {
    setBoardSync((prev) => ({ classId, board, mode, city, locality, nonce: prev.nonce + 1 }));
    document.getElementById('for-students')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <main>
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
        <div className="container h-[72px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-navy via-blue to-indigo-600 text-white grid place-items-center shadow-md shadow-blue/25">
              <GraduationCap size={22} />
            </span>
            <span className="font-extrabold text-xl tracking-tight text-navy">
              Shiksha<span className="bg-gradient-to-r from-blue to-violet-600 bg-clip-text text-transparent">Setu</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-2 text-sm font-semibold text-slate-600">
            <a href="#teachers" className="px-3 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue transition-colors">
              For Tutors
            </a>
            <a href="#for-students" className="px-3 py-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 transition-colors">
              For Students
            </a>
            <a href="#locations" className="px-3 py-1.5 rounded-lg hover:bg-amber-50 hover:text-amber-700 transition-colors">
              Locations
            </a>
            <a href="#classes" className="px-3 py-1.5 rounded-lg hover:bg-violet-50 hover:text-violet-700 transition-colors">
              Classes
            </a>
          </nav>
          <div className="hidden md:flex items-center gap-2.5">
            <Link className="btn btn-light" href="/login">
              Log in
            </Link>
            <Link className="btn bg-gradient-to-r from-blue to-indigo-600 text-white shadow-md shadow-blue/25 hover:brightness-110" href="/register">
              Get started <ArrowRight size={16} />
            </Link>
          </div>
          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle menu"
          >
            {mobile ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {mobile && (
          <div className="md:hidden border-t border-slate-100 bg-white px-5 py-4 flex flex-col gap-3 text-sm font-semibold text-slate-700">
            <a href="#teachers" onClick={() => setMobile(false)} className="py-1.5">
              For Tutors
            </a>
            <a href="#for-students" onClick={() => setMobile(false)} className="py-1.5">
              For Students
            </a>
            <a href="#locations" onClick={() => setMobile(false)} className="py-1.5">
              Locations
            </a>
            <a href="#classes" onClick={() => setMobile(false)} className="py-1.5">
              Classes
            </a>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <Link href="/login" className="btn btn-light">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Create account
              </Link>
            </div>
          </div>
        )}
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B1736] via-[#1B3A8A] to-[#4338CA] text-white">
        <div className="absolute -left-24 -bottom-24 w-96 h-96 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -right-24 -top-32 w-[520px] h-[520px] rounded-full border border-white/10 pointer-events-none" />
        <div className="absolute right-12 top-16 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="absolute left-1/2 top-1/3 w-72 h-72 rounded-full bg-fuchsia-500/15 blur-3xl pointer-events-none" />
        <div className="container relative py-14 md:py-24 grid lg:grid-cols-[1.05fr_.95fr] gap-10 lg:gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 px-4 py-1.5 text-xs sm:text-sm text-amber-100">
              <Sparkles size={15} className="text-amber-300 shrink-0" />
              Ranchi &amp; Nearby · Online across All India
            </div>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl leading-[1.08] font-extrabold tracking-tight">
              The right tutor can{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300 bg-clip-text text-transparent">
                change everything.
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-blue-100/90 max-w-xl leading-7 sm:leading-8">
              Search verified tutors or browse student tuition requests across Ranchi, nearby towns, and all over India.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#teachers"
                className="btn bg-gradient-to-r from-amber-400 to-orange-400 text-navy font-extrabold shadow-lg shadow-amber-500/25 hover:brightness-105"
              >
                <Search size={17} /> Search Teacher
              </a>
              <button
                type="button"
                onClick={jumpToStudentBoard}
                className="btn bg-gradient-to-r from-emerald-400 to-teal-400 text-navy font-extrabold shadow-lg shadow-emerald-500/20 hover:brightness-105"
              >
                <Users size={17} /> Search Student
              </button>
              <a href="#locations" className="btn bg-white/10 backdrop-blur-sm border border-white/25 text-white hover:bg-white/20">
                <MapPin size={17} className="text-amber-300" /> Browse Locations
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-blue-100/90">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-300 shrink-0" /> Admin-verified profiles
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-amber-300 shrink-0" /> Clear upfront pricing
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-cyan-300 shrink-0" /> Privacy-safe student board
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[30px] bg-gradient-to-tr from-cyan-400/25 via-indigo-400/25 to-amber-400/25 blur-xl pointer-events-none" />
            <div
              className="relative bg-white text-slate-900 rounded-[24px] overflow-hidden shadow-2xl border border-white/70"
              id="search"
            >
              <div className="h-1.5 bg-gradient-to-r from-blue-600 via-violet-500 to-amber-400" />
              <div className="p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="eyebrow">Quick search</div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-navy mt-1">Find your perfect tutor</h2>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 text-white grid place-items-center shadow-sm shrink-0">
                    <Search size={20} />
                  </div>
                </div>

              <div className="grid sm:grid-cols-2 gap-3.5 mt-5">
                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Class
                  <select className="field mt-1.5" value={classId} onChange={(e) => setClassId(e.target.value)}>
                    <option value="">All classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Subject
                  <select className="field mt-1.5" value={subject} onChange={(e) => setSubject(e.target.value)}>
                    <option value="">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Tuition mode
                  <select className="field mt-1.5" value={mode} onChange={(e) => setMode(e.target.value)}>
                    <option value="">Any mode</option>
                    <option value="OFFLINE">Home tuition</option>
                    <option value="ONLINE">Online</option>
                  </select>
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Fee period
                  <select className="field mt-1.5" value={period} onChange={(e) => setPeriod(e.target.value)}>
                    <option value="HOURLY">Hourly</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Board
                  <select className="field mt-1.5" value={board} onChange={(e) => setBoard(e.target.value)}>
                    <option value="">Any board</option>
                    <option>CBSE</option>
                    <option>ICSE</option>
                    <option value="STATE_BOARD">State Board</option>
                  </select>
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  City
                  <input
                    className="field mt-1.5"
                    placeholder="e.g. Ranchi, Delhi, Mumbai"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Locality / Area
                  <input
                    className="field mt-1.5"
                    placeholder="e.g. Morabadi, Lalpur"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                  />
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700">
                  Min experience (yrs)
                  <input
                    className="field mt-1.5"
                    type="number"
                    min="0"
                    placeholder="Any"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </label>

                <label className="text-xs sm:text-sm font-semibold text-slate-700 sm:col-span-2">
                  Budget range (₹)
                  <div className="grid grid-cols-2 gap-2.5 mt-1.5">
                    <input
                      className="field min-w-0"
                      type="number"
                      min="0"
                      placeholder="Min ₹"
                      value={min}
                      onChange={(e) => setMin(e.target.value)}
                    />
                    <input
                      className="field min-w-0"
                      type="number"
                      min="0"
                      placeholder="Max ₹"
                      value={max}
                      onChange={(e) => setMax(e.target.value)}
                    />
                  </div>
                </label>
              </div>

              <div className="flex gap-2.5 mt-5">
                <button type="button" onClick={runTeacherSearch} className="btn btn-primary flex-1">
                  Search tutors <ArrowRight size={17} />
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="btn btn-light"
                    title="Reset filters"
                    aria-label="Reset filters"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-3 text-center">No payment required to send an enquiry.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-gradient-to-b from-slate-50 via-indigo-50/25 to-white">
        <TeacherDirectoryBoard classes={classes} subjects={subjects} externalFilter={teacherSync} />
      </div>

      <div className="bg-gradient-to-b from-emerald-50/45 via-white to-teal-50/35 border-y border-emerald-100/80">
        <StudentTuitionBoard classes={classes} externalFilter={boardSync} />
      </div>

      <section id="locations" className="bg-gradient-to-br from-indigo-50/75 via-sky-50/55 to-amber-50/55 py-16">
        <div className="container">
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                Ranchi, nearby &amp; pan-India
              </div>
              <h2 className="text-3xl font-extrabold text-navy mt-2">Browse by location</h2>
              <p className="muted mt-2 text-sm sm:text-base max-w-2xl">
                Pick a neighbourhood in Ranchi, a nearby Jharkhand town, or any major city across India to filter
                tutors and student tuition requests instantly.
              </p>
            </div>
            <div className="flex gap-2 p-1.5 bg-white/90 border border-slate-200 rounded-xl shadow-sm">
              <button
                type="button"
                onClick={() => setLocationTab('ranchi')}
                className={`py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition ${
                  locationTab === 'ranchi'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-navy'
                }`}
              >
                Ranchi &amp; Nearby
              </button>
              <button
                type="button"
                onClick={() => setLocationTab('india')}
                className={`py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition ${
                  locationTab === 'india'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-navy'
                }`}
              >
                All Over India
              </button>
            </div>
          </div>

          {locationTab === 'ranchi' ? (
            <div className="mt-8 grid lg:grid-cols-[1.3fr_.7fr] gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-extrabold text-navy flex items-center gap-2">
                    <MapPin size={18} className="text-blue" /> All Over Ranchi
                  </h3>
                  <button
                    type="button"
                    onClick={() => selectLocationAndSearch('Ranchi', '')}
                    className="text-xs font-bold text-blue hover:underline"
                  >
                    Search all of Ranchi →
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {RANCHI_AREAS.map((area) => {
                    const active = city.toLowerCase() === 'ranchi' && locality.toLowerCase() === area.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={area}
                        onClick={() => selectLocationAndSearch('Ranchi', area)}
                        className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                          active
                            ? 'bg-blue text-white border-blue'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue hover:text-blue'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="font-extrabold text-navy flex items-center gap-2 mb-4">
                  <MapPin size={18} className="text-amber-500" /> Ranchi &amp; Nearby Towns
                </h3>
                <div className="flex flex-wrap gap-2">
                  {RANCHI_NEARBY_CITIES.map((c) => {
                    const active = city.toLowerCase() === c.toLowerCase() && !locality;
                    return (
                      <button
                        type="button"
                        key={c}
                        onClick={() => selectLocationAndSearch(c, '')}
                        className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                          active
                            ? 'bg-blue text-white border-blue'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue hover:text-blue'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => selectLocationAndSearch('', '', 'ONLINE')}
                  className="btn bg-gradient-to-r from-blue-600 to-violet-600 text-white w-full mt-5 text-xs sm:text-sm shadow-md shadow-indigo-500/20"
                >
                  <Sparkles size={16} /> Online tuition (All over India)
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-extrabold text-navy flex items-center gap-2">
                  <Sparkles size={18} className="text-blue" /> Major Cities Across India
                </h3>
                <button
                  type="button"
                  onClick={() => selectLocationAndSearch('', '', 'ONLINE')}
                  className="btn bg-gradient-to-r from-blue-600 to-violet-600 text-white py-2 px-3.5 text-xs shadow-sm"
                >
                  <Sparkles size={15} /> All-India Online Only
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {ALL_INDIA_CITIES.map((c) => {
                  const active = city.toLowerCase() === c.toLowerCase() && !locality;
                  return (
                    <button
                      type="button"
                      key={c}
                      onClick={() => selectLocationAndSearch(c, '')}
                      className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold border text-left transition ${
                        active
                          ? 'bg-blue text-white border-blue'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue hover:text-blue'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="classes" className="container py-16 md:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <div className="eyebrow">Learning for every stage</div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-navy mt-2">Browse tuition by class</h2>
          <p className="muted mt-3">Select a class to filter matching tutors from early learning to Class 12.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-10">
          {['Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)].map((c, i) => {
            const found = classes.find((x) => x.name === c);
            const active = Boolean(found && classId === found.id);
            const badgeGrad = STAGE_GRADIENTS[Math.min(Math.floor(i / 3), STAGE_GRADIENTS.length - 1)];
            return (
              <button
                type="button"
                key={c}
                onClick={() => {
                  if (found) {
                    setClassId(found.id);
                    setTeacherSync((prev) => ({
                      classId: found.id,
                      subjectId: subject,
                      board,
                      mode,
                      period,
                      city,
                      locality,
                      experience,
                      minFee: min,
                      maxFee: max,
                      nonce: prev.nonce + 1,
                    }));
                  }
                  document.getElementById('teachers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`card card-hover p-4 sm:p-5 text-left ${
                  active ? 'border-blue ring-2 ring-blue/25 bg-blue-50/50' : 'hover:border-indigo-300'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${badgeGrad} grid place-items-center font-extrabold text-sm shadow-sm`}>
                  {i < 3 ? '★' : i - 2}
                </div>
                <h3 className="font-bold text-slate-900 mt-3">{c}</h3>
                <p className="text-xs muted mt-1">Explore tutors</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="container pb-16">
        <div className="flex flex-wrap justify-between items-end gap-3">
          <div>
            <div className="eyebrow">Find the right subject</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy mt-2">Browse tuition by subject</h2>
          </div>
          <p className="muted text-sm">Select a subject to filter tutors immediately.</p>
        </div>
        <div className="flex flex-wrap gap-2.5 mt-6">
          {subjects.map((s, idx) => {
            const active = subject === s.id;
            const accent = SUBJECT_ACCENTS[idx % SUBJECT_ACCENTS.length];
            return (
              <button
                type="button"
                key={s.id}
                onClick={() => {
                  setSubject(s.id);
                  setTeacherSync((prev) => ({
                    classId,
                    subjectId: s.id,
                    board,
                    mode,
                    period,
                    city,
                    locality,
                    experience,
                    minFee: min,
                    maxFee: max,
                    nonce: prev.nonce + 1,
                  }));
                  document.getElementById('teachers')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`card px-5 py-3 text-sm font-semibold transition ${
                  active
                    ? 'border-blue bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue/20'
                    : `text-slate-800 ${accent}`
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-16 md:py-20" id="how">
        <div className="container">
          <div className="text-center max-w-xl mx-auto">
            <div className="eyebrow">Simple process</div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-navy mt-2">Good learning, made simple</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            {[
              {
                n: '01',
                grad: 'from-sky-500 to-blue-600',
                icon: <Search size={22} />,
                t: 'Search your way',
                d: 'Choose class, subject, location, mode and a fee range that works for you.',
              },
              {
                n: '02',
                grad: 'from-violet-500 to-purple-600',
                icon: <Users size={22} />,
                t: 'Compare tutors',
                d: 'Review qualifications, experience, teaching options and transparent fees.',
              },
              {
                n: '03',
                grad: 'from-emerald-500 to-teal-600',
                icon: <CheckCircle2 size={22} />,
                t: 'Send an enquiry',
                d: 'Our team reviews your request and contacts you to coordinate the next step.',
              },
            ].map((x) => (
              <div className="card card-hover p-7" key={x.n}>
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${x.grad} text-white grid place-items-center shadow-md`}>
                    {x.icon}
                  </div>
                  <span className="text-3xl font-black text-slate-200">{x.n}</span>
                </div>
                <h3 className="text-xl font-extrabold text-navy mt-6">{x.t}</h3>
                <p className="muted leading-7 mt-2 text-sm sm:text-base">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-16 md:py-20" id="why">
        <div className="grid md:grid-cols-2 gap-10 md:gap-12 items-center">
          <div>
            <div className="eyebrow">Why ShikshaSetu</div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-navy mt-2">
              A clearer way to choose a tutor.
            </h2>
            <p className="muted mt-4 leading-7 sm:leading-8">
              Tutor profiles and fees are managed by our platform team. Parents get a straightforward way to compare
              options without negotiating through dozens of listings.
            </p>
            <div className="mt-7 space-y-3.5">
              {[
                'Admin-reviewed tutor profiles',
                'Transparent class and subject pricing',
                'Online and offline tuition options',
                'One place to track your enquiry',
              ].map((s) => (
                <div className="flex gap-3 items-center" key={s}>
                  <CheckCircle2 className="text-emerald-500 shrink-0" size={20} />
                  <span className="font-semibold text-slate-800">{s}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-6">
              <ShieldCheck className="text-blue" size={26} />
              <h3 className="font-extrabold text-navy mt-4">Verified profiles</h3>
              <p className="text-sm muted mt-1.5">Managed by the admin team.</p>
            </div>
            <div className="card p-6 sm:mt-6">
              <IndianRupee className="text-amber-500" size={26} />
              <h3 className="font-extrabold text-navy mt-4">Clear fees</h3>
              <p className="text-sm muted mt-1.5">See prices before enquiring.</p>
            </div>
            <div className="card p-6">
              <Clock className="text-blue" size={26} />
              <h3 className="font-extrabold text-navy mt-4">Track requests</h3>
              <p className="text-sm muted mt-1.5">Follow each enquiry status.</p>
            </div>
            <div className="card p-6 sm:mt-6">
              <MapPin className="text-amber-500" size={26} />
              <h3 className="font-extrabold text-navy mt-4">Local &amp; pan-India</h3>
              <p className="text-sm muted mt-1.5">Ranchi areas &amp; all-India online.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container pb-16">
        <div className="max-w-2xl mx-auto">
          <div className="text-center">
            <div className="eyebrow">Common questions</div>
            <h2 className="text-3xl font-extrabold text-navy mt-2">Frequently asked questions</h2>
          </div>
          <div className="mt-8 space-y-3">
            {[
              {
                q: 'How do I book a tutor?',
                a: 'Create a parent account, select a tutor and the matching class, subject and fee option, then send an enquiry. Our admin team will review it and contact you.',
              },
              {
                q: 'Can tutors change their own fees?',
                a: 'No. Teacher profiles, availability and fees are managed by the ShikshaSetu admin team.',
              },
              {
                q: 'Do I pay when I send an enquiry?',
                a: 'No payment is collected by this enquiry flow. The admin team will contact you to discuss next steps.',
              },
              {
                q: 'Can I choose online or home tuition?',
                a: 'Yes. Available teaching modes and their fees are shown on each tutor profile.',
              },
            ].map((x) => (
              <details className="card p-5 group" key={x.q}>
                <summary className="font-bold text-slate-900 cursor-pointer list-none flex items-center justify-between gap-3">
                  <span>{x.q}</span>
                  <ChevronDown size={18} className="text-slate-400 group-open:rotate-180 transition-transform shrink-0" />
                </summary>
                <p className="muted mt-3 text-sm sm:text-base leading-7">{x.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gradient-to-r from-[#0F2147] via-[#2457D6] to-[#6D28D9] text-white py-16">
        <div className="container text-center">
          <div className="eyebrow text-amber-300">Start today</div>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-2">Make the next learning step count.</h2>
          <p className="text-blue-100/85 mt-3">Create a parent account and send your first tuition enquiry.</p>
          <Link href="/register" className="btn bg-gradient-to-r from-amber-400 to-orange-400 text-navy font-extrabold shadow-lg mt-7 hover:brightness-105">
            Create free account <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <footer className="bg-[#0b192d] text-white/75 py-9">
        <div className="container flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
          <div>
            <div className="text-white font-extrabold text-xl">ShikshaSetu</div>
            <p className="text-sm mt-1.5 text-white/60">Connecting learners with the right tutors.</p>
          </div>
          <div className="flex gap-6 text-sm font-medium">
            <Link href="/login" className="hover:text-white transition-colors">
              Parent login
            </Link>
            <Link href="/register" className="hover:text-white transition-colors">
              Register
            </Link>
            <a href="#locations" className="hover:text-white transition-colors">
              Locations
            </a>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} ShikshaSetu. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
