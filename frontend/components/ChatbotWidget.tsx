'use client';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot,
  GraduationCap,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getTeacherAvatar, siteConfig } from '@shared/site-config';

type RoleHint = 'AUTO' | 'PARENT' | 'TEACHER';

type TutorCard = {
  id: string;
  name: string;
  qualification: string;
  city: string;
  localities: string[];
  mode: string;
  verified: boolean;
  experienceYears: number;
  startingFee?: number;
  period?: string;
  subjects: string[];
  href: string;
};

type StudentCard = {
  id: string;
  refCode: string;
  className: string;
  board: string;
  preferredMode: string;
  city: string;
  locality: string;
  subjects: string[];
  href: string;
};

type ActionLink = {
  label: string;
  href: string;
  external?: boolean;
};

type ChatMessage = {
  id: string;
  role: 'user' | 'model';
  text: string;
  mode?: 'GEMINI_AI' | 'SMART_FALLBACK';
  tutorCards?: TutorCard[];
  studentCards?: StudentCard[];
  actions?: ActionLink[];
};

const STORAGE_KEY = 'ss_chatbot_history_v1';

const WELCOME_MSG: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: `Namaste! Main ${siteConfig.siteName} AI Assistant hoon. Parents tutor dhoondh sakte hain, aur Tutors student tuition requirements ya signup ke baare me pooch sakte hain.`,
  actions: [
    { label: 'Find Tutors', href: '/#teachers' },
    { label: 'Student Board', href: '/#for-students' },
    { label: 'Tutor Signup', href: '/register/teacher' },
  ],
};

const QUICK_PROMPTS: Record<RoleHint, string[]> = {
  AUTO: ['Find Class 10 Maths tutor', 'Show open student requirements', 'How to pay tuition fee online?'],
  PARENT: [
    'Find Class 10 Maths tutor in Ranchi',
    'Online tutors under ₹3000',
    'How do I track or cancel my enquiry?',
  ],
  TEACHER: [
    'Show student tuition requests',
    'How do I register and verify as a tutor?',
    'How do tutor payouts & commission work?',
  ],
};

export default function ChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [roleHint, setRoleHint] = useState<RoleHint>('AUTO');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-16));
        }
      }
    } catch {
      /* ignore sessionStorage error */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-16)));
    } catch {
      /* ignore sessionStorage error */
    }
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (pathname?.startsWith('/admin')) return null;

  async function sendMessage(textRaw: string) {
    const text = textRaw.trim();
    if (!text || busy) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 550) }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          roleHint,
          history: nextHistory.slice(0, -1),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'model',
            text: data.error || 'Abhi reply generate nahi ho paya. Thodi der baad try karein.',
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply,
          mode: data.mode,
          tutorCards: data.tutorCards || [],
          studentCards: data.studentCards || [],
          actions: data.actions || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'model',
          text: 'Network error — please try again in a moment.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  function clearChat() {
    setMessages([WELCOME_MSG]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Tutor & Parent Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-navy via-blue to-indigo-600 text-white font-bold text-xs sm:text-sm px-4 py-3 shadow-xl shadow-blue/30 hover:scale-105 transition-transform border border-white/15"
        >
          <Bot size={18} className="text-amber-300" />
          <span>AI Assistant</span>
        </button>
      )}

      {open && (
        <section
          aria-label="AI Assistant Chat"
          className="fixed bottom-4 right-3 sm:right-5 z-50 w-[calc(100vw-1.5rem)] sm:w-[400px] h-[560px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0F2147] via-[#1E40AF] to-[#4F46E5] text-white px-4 py-3.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 grid place-items-center">
                  <Sparkles size={18} className="text-amber-300" />
                </span>
                <div>
                  <h2 className="font-extrabold text-sm leading-tight">{siteConfig.siteName} Assistant</h2>
                  <p className="text-[11px] text-blue-100/85">Parent &amp; Tutor Live Support</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearChat}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Role Selector */}
            <div className="grid grid-cols-3 gap-1.5 mt-3 bg-white/10 p-1 rounded-xl text-[11px] font-bold">
              {(
                [
                  ['AUTO', 'All / Auto'],
                  ['PARENT', "I'm a Parent"],
                  ['TEACHER', "I'm a Tutor"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRoleHint(val)}
                  className={`py-1 px-2 rounded-lg transition ${
                    roleHint === val ? 'bg-white text-navy shadow-sm' : 'text-white/85 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-5 shadow-sm ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-blue to-indigo-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200/90 rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                </div>

                {/* Live Tutor Cards */}
                {m.tutorCards && m.tutorCards.length > 0 && (
                  <div className="w-full space-y-2 mt-2">
                    {m.tutorCards.map((t) => (
                      <Link
                        key={t.id}
                        href={t.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2.5 bg-white border border-slate-200 hover:border-blue rounded-xl p-2.5 transition shadow-xs"
                      >
                        <img
                          src={getTeacherAvatar(t.id)}
                          alt={t.name}
                          className="w-10 h-10 rounded-xl object-cover bg-blue-50 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <b className="text-xs text-navy truncate">{t.name}</b>
                            {t.verified && <ShieldCheck size={12} className="text-blue shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                            <MapPin size={10} className="text-blue shrink-0" />
                            {t.localities[0] ? `${t.localities[0]}, ` : ''}
                            {t.city} · {t.mode}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          {t.startingFee ? (
                            <span className="text-xs font-extrabold text-navy block">
                              ₹{t.startingFee.toLocaleString('en-IN')}
                              <span className="text-[10px] font-normal text-slate-500">/{t.period?.toLowerCase()}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-blue">View →</span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Live Student Requirement Cards */}
                {m.studentCards && m.studentCards.length > 0 && (
                  <div className="w-full space-y-2 mt-2">
                    {m.studentCards.map((s) => (
                      <Link
                        key={s.id}
                        href={s.href}
                        onClick={() => setOpen(false)}
                        className="block bg-white border border-emerald-200 hover:border-emerald-400 rounded-xl p-2.5 transition shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-navy">
                            <GraduationCap size={13} className="text-emerald-600" />
                            {s.className} · {s.board}
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            {s.refCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {s.locality}, {s.city} · {s.preferredMode}
                          {s.subjects.length ? ` · ${s.subjects.join(', ')}` : ''}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Action Links */}
                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.actions.map((a) =>
                      a.external ? (
                        <a
                          key={a.label}
                          href={a.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        >
                          {a.label} ↗
                        </a>
                      ) : (
                        <Link
                          key={a.label}
                          href={a.href}
                          onClick={() => setOpen(false)}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue border border-blue-200 hover:bg-blue-100"
                        >
                          {a.label} →
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl px-3.5 py-2 w-fit">
                <Users size={13} className="animate-pulse text-blue" /> Thinking…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
            {QUICK_PROMPTS[roleHint].map((q) => (
              <button
                key={q}
                type="button"
                disabled={busy}
                onClick={() => sendMessage(q)}
                className="shrink-0 text-[11px] font-semibold bg-slate-100 hover:bg-blue-50 hover:text-blue text-slate-700 px-2.5 py-1 rounded-full transition"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-2.5 bg-white border-t border-slate-200 flex gap-2 shrink-0">
            <input
              className="field !py-2 text-xs flex-1"
              maxLength={500}
              placeholder={
                roleHint === 'TEACHER'
                  ? 'Ask about student needs, signup, payouts…'
                  : 'Ask e.g. "Class 10 Maths tutor in Lalpur"'
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="btn btn-primary !py-2 !px-3.5 shrink-0"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
