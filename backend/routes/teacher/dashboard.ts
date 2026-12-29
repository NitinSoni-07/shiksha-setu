import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError } from '@backend/lib/http';

const offeringSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']),
});

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  qualification: z.string().trim().min(2).max(160).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  bio: z.string().trim().min(10).max(2000).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  localities: z.array(z.string().trim().min(1).max(80)).min(1).max(30).optional(),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']).optional(),
  available: z.boolean().optional(),
  offerings: z.array(offeringSchema).max(100).optional(),
});

const TEACHER_INCLUDE = {
  qualifications: true,
  offerings: { include: { schoolClass: true, subject: true } },
  prices: { include: { schoolClass: true, subject: true }, orderBy: { amount: 'asc' as const } },
  reviews: {
    where: { approved: true },
    select: { id: true, rating: true, comment: true, createdAt: true, parent: { select: { name: true } } },
    orderBy: { createdAt: 'desc' as const },
    take: 20,
  },
} as const;

export async function GET() {
  const user = await requireRole('TEACHER');
  if (!user) return jsonError('Unauthorized.', 401);

  const teacher = await db.teacher.findUnique({
    where: { userId: user.id },
    include: TEACHER_INCLUDE,
  });
  if (!teacher) return jsonError('Tutor profile not linked.', 404);

  const [enquiries, payments, notifications] = await Promise.all([
    db.enquiry.findMany({
      where: { teacherId: teacher.id },
      include: {
        parent: { select: { name: true, mobile: true } },
        student: { select: { name: true, city: true, locality: true, board: true, schoolClass: { select: { name: true } } } },
        subject: { select: { name: true } },
        schoolClass: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.payment.findMany({
      where: { teacherId: teacher.id, status: 'PAID' },
      orderBy: { paidAt: 'desc' },
      take: 50,
    }),
    db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return NextResponse.json({ user, teacher, enquiries, payments, notifications });
}

export async function PATCH(req: Request) {
  const user = await requireRole('TEACHER');
  if (!user) return jsonError('Unauthorized.', 401);

  const existing = await db.teacher.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!existing) return jsonError('Tutor profile not linked.', 404);

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid profile update.');

  const { offerings, ...data } = parsed.data;

  try {
    const teacher = await db.$transaction(async (tx) => {
      await tx.teacher.update({ where: { id: existing.id }, data });

      if (data.name) {
        await tx.user.update({ where: { id: user.id }, data: { name: data.name } });
      }

      if (offerings) {
        await tx.teacherOffering.deleteMany({ where: { teacherId: existing.id } });
        if (offerings.length) {
          await tx.teacherOffering.createMany({
            data: offerings.map((o) => ({ ...o, teacherId: existing.id })),
          });
        }

        const activePrices = await tx.tuitionPrice.findMany({
          where: { teacherId: existing.id, active: true },
          select: { id: true, classId: true, subjectId: true },
        });
        const keys = new Set(offerings.map((o) => `${o.classId}|${o.subjectId}`));
        const orphanedIds = activePrices.filter((pr) => !keys.has(`${pr.classId}|${pr.subjectId}`)).map((pr) => pr.id);
        if (orphanedIds.length) {
          await tx.tuitionPrice.updateMany({ where: { id: { in: orphanedIds } }, data: { active: false } });
        }
      }

      if (data.mode && data.mode !== 'BOTH') {
        await tx.tuitionPrice.updateMany({
          where: { teacherId: existing.id, active: true, mode: { not: data.mode } },
          data: { active: false },
        });
      }

      return tx.teacher.findUniqueOrThrow({ where: { id: existing.id }, include: TEACHER_INCLUDE });
    });

    await invalidateTeacherCaches(existing.id);
    return NextResponse.json({ ok: true, teacher });
  } catch {
    return jsonError('Could not update profile. Check class/subject selections.', 409);
  }
}
