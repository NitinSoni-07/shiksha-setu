import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError, clientIp } from '@backend/lib/http';

const qualification = z.object({
  institution: z.string().trim().min(2).max(160),
  degree: z.string().trim().min(2).max(120),
  year: z.number().int().min(1950).max(2100).optional(),
});

const offering = z.object({
  classId: z.string(),
  subjectId: z.string(),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']),
});

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  qualification: z.string().trim().min(2).max(160),
  experienceYears: z.number().int().min(0).max(60),
  bio: z.string().trim().min(10).max(2000),
  city: z.string().trim().min(2).max(80),
  localities: z.array(z.string().trim().min(1).max(80)).max(30),
  photoUrl: z
    .string()
    .url()
    .refine((v) => v.startsWith('https://res.cloudinary.com/'))
    .optional()
    .or(z.literal('')),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  verified: z.boolean().default(false),
  available: z.boolean().default(true),
  active: z.boolean().default(true),
  qualifications: z.array(qualification).max(20).optional(),
  offerings: z.array(offering).max(100).optional(),
});

export const TEACHER_ADMIN_INCLUDE = {
  qualifications: true,
  offerings: { include: { schoolClass: true, subject: true } },
  prices: { include: { schoolClass: true, subject: true } },
} as const;

export async function GET() {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden.', 403);
  const items = await db.teacher.findMany({
    include: TEACHER_ADMIN_INCLUDE,
    orderBy: { createdAt: 'desc' },
    take: 500,
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError(p.error.issues[0]?.message || 'Invalid teacher details.');
  const { qualifications, offerings, ...base } = p.data;
  try {
    const item = await db.$transaction(async (tx) => {
      const created = await tx.teacher.create({
        data: {
          ...base,
          photoUrl: base.photoUrl || null,
          qualifications: { create: qualifications || [] },
          offerings: { create: offerings || [] },
        },
        include: TEACHER_ADMIN_INCLUDE,
      });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: 'CREATE', entity: 'Teacher', entityId: created.id, ipAddress: clientIp(req) },
      });
      return created;
    });
    await invalidateTeacherCaches(item.id);
    return NextResponse.json({ ok: true, id: item.id, item }, { status: 201 });
  } catch {
    return jsonError('Teacher could not be created. Check class/subject selections and duplicate offerings.', 409);
  }
}
