import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';
import { siteConfig, getWhatsAppUrl } from '@shared/site-config';

const historyItemSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(600),
});

const requestSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a message.').max(500, 'Message is too long (max 500 characters).'),
  roleHint: z.enum(['AUTO', 'PARENT', 'TEACHER']).optional(),
  history: z.array(historyItemSchema).max(8).optional(),
});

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

function detectIntent(message: string, roleHint?: string, sessionRole?: string) {
  const lower = message.toLowerCase();
  const wantsTutor =
    /tutor|teacher|sir|madam|mam|coaching|padhana|seek.*tutor|find.*tutor|home tuition|fees?|price|budget/.test(lower);
  const wantsStudentNeeds =
    /student|bacha|bacho|tuition.*need|student.*board|apply|teach.*student|requirements?|batches?|earn|payout/.test(
      lower
    );
  const wantsTutorSignup =
    /become.*tutor|register.*tutor|teacher.*register|teacher.*signup|tutor.*account|join.*teacher|tutor.*dashboard/.test(
      lower
    );
  const wantsParentFlow =
    /parent|register|signup|enquiry|book|demo|cancel|payment|razorpay|pay|review|otp|verify|dashboard/.test(lower);

  const effectiveRole =
    roleHint && roleHint !== 'AUTO'
      ? roleHint
      : sessionRole === 'TEACHER'
        ? 'TEACHER'
        : sessionRole === 'PARENT'
          ? 'PARENT'
          : wantsStudentNeeds || wantsTutorSignup
            ? 'TEACHER'
            : 'PARENT';

  let modeFilter: 'ONLINE' | 'OFFLINE' | undefined;
  if (/\bonline\b/.test(lower) && !/\b(home|offline)\b/.test(lower)) modeFilter = 'ONLINE';
  if (/\b(home tuition|offline|at home|ghar)\b/.test(lower) && !/\bonline\b/.test(lower)) modeFilter = 'OFFLINE';

  let boardFilter: 'CBSE' | 'ICSE' | 'STATE_BOARD' | 'OTHER' | undefined;
  if (/\bcbse\b/.test(lower)) boardFilter = 'CBSE';
  else if (/\bicse\b/.test(lower)) boardFilter = 'ICSE';
  else if (/\bstate\b/.test(lower)) boardFilter = 'STATE_BOARD';

  const maxFeeMatch = lower.match(/(?:under|below|max|upto|within|less than)\s*₹?\s*(\d{3,6})/);
  const maxFee = maxFeeMatch ? Number(maxFeeMatch[1]) : undefined;

  return { effectiveRole, wantsTutor, wantsStudentNeeds, wantsTutorSignup, wantsParentFlow, modeFilter, boardFilter, maxFee };
}

function findMatchedItems<T extends { id: string; name: string }>(message: string, list: T[]): T[] {
  const lower = message.toLowerCase();
  const matches: T[] = [];
  for (const item of list) {
    const n = item.name.toLowerCase();
    // Exact or word boundary match (e.g. "Class 10" or "10" or "Maths" / "Mathematics")
    if (lower.includes(n)) {
      matches.push(item);
      continue;
    }
    const numMatch = n.match(/^class\s+(\d{1,2})$/);
    if (numMatch && new RegExp(`\\b(class\\s*${numMatch[1]}|${numMatch[1]}th|std\\s*${numMatch[1]})\\b`).test(lower)) {
      matches.push(item);
      continue;
    }
    if (n === 'mathematics' && /\bmaths?\b/.test(lower)) {
      matches.push(item);
    }
  }
  return matches;
}

function findLocationHint(message: string): string | undefined {
  const knownLocations = [
    'ranchi',
    'morabadi',
    'lalpur',
    'kanke',
    'bariatu',
    'doranda',
    'harmu',
    'ratu road',
    'hinoo',
    'argora',
    'kokar',
    'ashok nagar',
    'namkum',
    'booty more',
    'dhurwa',
    'pundag',
    'mesra',
    'ramgarh',
    'hazaribagh',
    'jamshedpur',
    'dhanbad',
    'bokaro',
    'patna',
    'delhi',
    'mumbai',
    'bengaluru',
    'kolkata',
    'pune',
    'hyderabad',
    'chennai',
    'jaipur',
    'lucknow',
  ];
  const lower = message.toLowerCase();
  return knownLocations.find((loc) => lower.includes(loc));
}

function buildFallbackReply(params: {
  message: string;
  intent: ReturnType<typeof detectIntent>;
  tutorCards: TutorCard[];
  studentCards: StudentCard[];
  matchedClasses: string[];
  matchedSubjects: string[];
  locationHint?: string;
}): string {
  const { intent, tutorCards, studentCards, matchedClasses, matchedSubjects, locationHint } = params;

  const filterSummary = [
    matchedClasses.length ? matchedClasses.join(', ') : '',
    matchedSubjects.length ? matchedSubjects.join(', ') : '',
    intent.boardFilter || '',
    intent.modeFilter || '',
    locationHint ? locationHint[0].toUpperCase() + locationHint.slice(1) : '',
    intent.maxFee ? `under ₹${intent.maxFee}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  if (intent.effectiveRole === 'TEACHER' || intent.wantsStudentNeeds || intent.wantsTutorSignup) {
    if (intent.wantsTutorSignup && !intent.wantsStudentNeeds) {
      return `Tutor banne ke liye aap /register/teacher par free account bana sakte hain (Email OTP verify karke). Login ke baad /teacher dashboard me apna profile, classes/subjects aur fees set karein, aur "For Students" board par student requirements ke liye apply kar sakte hain. Online payments par ${siteConfig.platformCommissionPercent}% platform fee ke baad payout directly track hota hai.`;
    }
    if (studentCards.length) {
      return `Yahan${filterSummary ? ` (${filterSummary})` : ''} ${studentCards.length} matching student tuition requirements hain — aap inke ref code aur details niche cards me dekhkar "For Students" board se apply kar sakte hain!`;
    }
    return `Abhi exact filter${filterSummary ? ` (${filterSummary})` : ''} ke saath koi student request nahi mili. Aap "For Students" board par sabhi open requirements dekh sakte hain ya /register/teacher par apna tutor profile register kar sakte hain.`;
  }

  if (tutorCards.length) {
    return `Maine${filterSummary ? ` (${filterSummary})` : ''} ${tutorCards.length} matching tutors dhoondhe hain. Niche diye gaye tutor cards par click karke unki full fees dekh sakte hain aur "Send enquiry" bhej sakte hain!`;
  }

  if (/payment|razorpay|fee|pay|commission/.test(params.message.toLowerCase())) {
    return `${siteConfig.siteName} par har tutor ke profile par Hourly, Weekly aur Monthly fees clearly likhi hoti hain. Enquiry bhejne ke baad aap Parent Dashboard (/parent) se Razorpay / Online checkout ke zariye fee pay kar sakte hain.`;
  }

  if (/enquiry|status|cancel|track|parent|register|otp/.test(params.message.toLowerCase())) {
    return `Parent account banane ke liye /register par jayein (Email 6-digit OTP se verify hota hai). Enquiry bhejne ke baad aap /parent dashboard me status (Pending → Confirmed → Completed) track kar sakte hain ya pending enquiry cancel kar sakte hain.`;
  }

  return `Namaste! Main ${siteConfig.siteName} Assistant hoon. Parents apni class, subject aur locality likhkar tutors dhoondh sakte hain (jaise "Class 10 Maths tutor in Lalpur"), aur Tutors student requests ya tutor registration ke baare me pooch sakte hain.`;
}

function buildActionLinks(intent: ReturnType<typeof detectIntent>, sessionRole?: string): ActionLink[] {
  const actions: ActionLink[] = [];
  if (intent.effectiveRole === 'TEACHER') {
    if (sessionRole === 'TEACHER') {
      actions.push({ label: 'Open Tutor Dashboard', href: '/teacher' });
    } else {
      actions.push({ label: 'Register as Tutor', href: '/register/teacher' });
    }
    actions.push({ label: 'Browse Student Needs', href: '/#for-students' });
  } else {
    actions.push({ label: 'Browse All Tutors', href: '/#teachers' });
    if (sessionRole === 'PARENT') {
      actions.push({ label: 'Open Parent Dashboard', href: '/parent' });
    } else {
      actions.push({ label: 'Create Parent Account', href: '/register' });
    }
  }
  actions.push({ label: 'WhatsApp Support', href: getWhatsAppUrl(), external: true });
  return actions;
}

async function askGemini(params: {
  message: string;
  history: { role: 'user' | 'model'; text: string }[];
  systemContext: string;
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [
    ...params.history.map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemContext }],
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 350,
        },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();
    return text || null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Invalid chat request.');
  }

  const { message, roleHint, history = [] } = parsed.data;
  const session = await getSession().catch(() => null);
  const intent = detectIntent(message, roleHint, session?.role);

  const [classes, subjects] = await Promise.all([
    db.schoolClass.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    db.subject.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ]);

  const matchedClasses = findMatchedItems(message, classes);
  const matchedSubjects = findMatchedItems(message, subjects);
  const locationHint = findLocationHint(message);

  // Fetch matching public tutors when parent-facing or general search
  let tutorCards: TutorCard[] = [];
  if (intent.effectiveRole !== 'TEACHER' || intent.wantsTutor) {
    const classIds = matchedClasses.map((c) => c.id);
    const subjectIds = matchedSubjects.map((s) => s.id);
    const rawTeachers = await db.teacher.findMany({
      where: {
        active: true,
        available: true,
        ...(intent.modeFilter ? { mode: { in: [intent.modeFilter, 'BOTH'] } } : {}),
        ...(locationHint
          ? {
              OR: [
                { city: { contains: locationHint, mode: 'insensitive' } },
                { localities: { hasSome: [locationHint, locationHint[0].toUpperCase() + locationHint.slice(1)] } },
              ],
            }
          : {}),
        ...(classIds.length || subjectIds.length || intent.boardFilter
          ? {
              offerings: {
                some: {
                  ...(classIds.length ? { classId: { in: classIds } } : {}),
                  ...(subjectIds.length ? { subjectId: { in: subjectIds } } : {}),
                  ...(intent.boardFilter ? { board: intent.boardFilter } : {}),
                  subject: { is: { active: true } },
                },
              },
            }
          : {}),
        ...(intent.maxFee
          ? {
              prices: {
                some: {
                  active: true,
                  amount: { lte: intent.maxFee },
                  subject: { is: { active: true } },
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        qualification: true,
        city: true,
        localities: true,
        mode: true,
        verified: true,
        experienceYears: true,
        offerings: {
          where: { subject: { is: { active: true } } },
          select: { subject: { select: { name: true } } },
        },
        prices: {
          where: {
            active: true,
            subject: { is: { active: true } },
            ...(classIds.length ? { classId: { in: classIds } } : {}),
            ...(subjectIds.length ? { subjectId: { in: subjectIds } } : {}),
            ...(intent.maxFee ? { amount: { lte: intent.maxFee } } : {}),
          },
          select: { amount: true, period: true },
          orderBy: { amount: 'asc' },
          take: 1,
        },
      },
      orderBy: [{ verified: 'desc' }, { experienceYears: 'desc' }],
      take: 4,
    });

    tutorCards = rawTeachers.map((t) => ({
      id: t.id,
      name: t.name,
      qualification: t.qualification,
      city: t.city,
      localities: t.localities,
      mode: t.mode,
      verified: t.verified,
      experienceYears: t.experienceYears,
      startingFee: t.prices[0]?.amount,
      period: t.prices[0]?.period,
      subjects: [...new Set(t.offerings.map((o) => o.subject.name))].slice(0, 4),
      href: `/teachers/${t.id}`,
    }));
  }

  // Fetch matching anonymized student requirements for teachers
  let studentCards: StudentCard[] = [];
  if (intent.effectiveRole === 'TEACHER' || intent.wantsStudentNeeds) {
    const classIds = matchedClasses.map((c) => c.id);
    const subjectIds = matchedSubjects.map((s) => s.id);
    const rawStudents = await db.student.findMany({
      where: {
        parent: { status: 'ACTIVE' },
        ...(classIds.length ? { classId: { in: classIds } } : {}),
        ...(intent.boardFilter ? { board: intent.boardFilter } : {}),
        ...(intent.modeFilter ? { preferredMode: { in: [intent.modeFilter, 'BOTH'] } } : {}),
        ...(subjectIds.length ? { subjects: { some: { subjectId: { in: subjectIds } } } } : {}),
        ...(locationHint
          ? {
              OR: [
                { city: { contains: locationHint, mode: 'insensitive' } },
                { locality: { contains: locationHint, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        board: true,
        preferredMode: true,
        city: true,
        locality: true,
        schoolClass: { select: { name: true } },
        subjects: { select: { subject: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    });

    studentCards = rawStudents.map((s) => ({
      id: s.id,
      refCode: `REQ-${s.id.slice(-6).toUpperCase()}`,
      className: s.schoolClass.name,
      board: s.board,
      preferredMode: s.preferredMode,
      city: s.city,
      locality: s.locality,
      subjects: s.subjects.map((sub) => sub.subject.name),
      href: '/#for-students',
    }));
  }

  // Safe personal context (only non-PII counts for the logged-in user)
  let personalSummary = 'Guest visitor (not signed in).';
  if (session) {
    if (session.role === 'PARENT') {
      const [studentCount, enqCount] = await Promise.all([
        db.student.count({ where: { parentId: session.id } }),
        db.enquiry.count({ where: { parentId: session.id } }),
      ]);
      personalSummary = `Signed in as Parent (${session.name.split(' ')[0]}). Students registered: ${studentCount}, Enquiries sent: ${enqCount}.`;
    } else if (session.role === 'TEACHER') {
      const t = await db.teacher.findUnique({
        where: { userId: session.id },
        select: { verified: true, _count: { select: { enquiries: true, prices: true } } },
      });
      personalSummary = t
        ? `Signed in as Teacher (${session.name.split(' ')[0]}). Verified: ${t.verified}, Enquiries: ${t._count.enquiries}, Fee options: ${t._count.prices}.`
        : `Signed in as Teacher (${session.name.split(' ')[0]}).`;
    } else {
      personalSummary = `Signed in as Admin.`;
    }
  }

  const systemContext = [
    `You are the helpful AI Assistant for ${siteConfig.siteName} (${siteConfig.tagline}).`,
    `Primary city: ${siteConfig.primaryCity}. Support phone: ${siteConfig.supportPhone}. Support email: ${siteConfig.supportEmail}. Platform commission on online fee payments: ${siteConfig.platformCommissionPercent}%.`,
    `Routes you can mention: / (search tutors & student board), /register (parent signup with Email OTP & student subjects), /register/teacher (tutor signup), /login (parent/tutor/admin login), /parent (parent dashboard & online fee payment), /teacher (tutor dashboard), /contact, /about.`,
    `User context: ${personalSummary} Active role perspective: ${intent.effectiveRole}.`,
    `Available classes: ${classes.map((c) => c.name).join(', ') || 'None yet'}.`,
    `Available subjects: ${subjects.map((s) => s.name).join(', ') || 'None yet'}.`,
    `Matched live tutors from DB: ${JSON.stringify(tutorCards)}`,
    `Matched live anonymized student requests from DB: ${JSON.stringify(studentCards)}`,
    `Rules: Reply briefly (2-5 sentences) in the same language as the user (English, Hindi, or Hinglish). Only state tutors, fees, and student requests present in the JSON above—never invent tutors, fees, phone numbers, or emails. Never expose private PII. Mention clicking the cards below when relevant.`,
  ].join('\n');

  const geminiReply = await askGemini({ message, history, systemContext });
  const reply =
    geminiReply ||
    buildFallbackReply({
      message,
      intent,
      tutorCards,
      studentCards,
      matchedClasses: matchedClasses.map((c) => c.name),
      matchedSubjects: matchedSubjects.map((s) => s.name),
      locationHint,
    });

  return NextResponse.json({
    ok: true,
    mode: geminiReply ? 'GEMINI_AI' : 'SMART_FALLBACK',
    effectiveRole: intent.effectiveRole,
    reply,
    tutorCards,
    studentCards,
    actions: buildActionLinks(intent, session?.role),
  });
}
