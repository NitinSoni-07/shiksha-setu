import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  period: z.enum(['HOURLY', 'WEEKLY', 'MONTHLY']),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  amount: z.number().int().min(1, 'Fee must be at least ₹1.').max(1000000),
});

const PRICE_INCLUDE = { schoolClass: true, subject: true } as const;

export async function POST(req: Request) {
  const user = await requireRole('TEACHER');
  if (!user) return jsonError('Unauthorized.', 401);

  const teacher = await db.teacher.findUnique({ where: { userId: user.id }, select: { id: true, mode: true } });
  if (!teacher) return jsonError('Tutor profile not linked.', 404);

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError(p.error.issues[0]?.message || 'Invalid fee details.');

  if (teacher.mode !== 'BOTH' && p.data.mode !== teacher.mode) {
    return jsonError(`Fee mode must match your teaching mode (${teacher.mode}).`, 400);
  }

  const offering = await db.teacherOffering.findFirst({
    where: {
      teacherId: teacher.id,
      classId: p.data.classId,
      subjectId: p.data.subjectId,
      subject: { is: { active: true } },
    },
    select: { id: true },
  });
  if (!offering) return jsonError('Add this class and subject to your profile first.', 400);

  const prices = await db.$transaction(async (tx) => {
    await tx.tuitionPrice.upsert({
      where: {
        teacherId_classId_subjectId_period_mode: {
          teacherId: teacher.id,
          classId: p.data.classId,
          subjectId: p.data.subjectId,
          period: p.data.period,
          mode: p.data.mode,
        },
      },
      update: { amount: p.data.amount, active: true },
      create: { ...p.data, teacherId: teacher.id },
    });
    return tx.tuitionPrice.findMany({
      where: { teacherId: teacher.id },
      include: PRICE_INCLUDE,
      orderBy: { amount: 'asc' },
    });
  });

  await invalidateTeacherCaches(teacher.id);
  return NextResponse.json({ ok: true, prices });
}

export async function DELETE(req: Request) {
  const user = await requireRole('TEACHER');
  if (!user) return jsonError('Unauthorized.', 401);

  const teacher = await db.teacher.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!teacher) return jsonError('Tutor profile not linked.', 404);

  const id = new URL(req.url).searchParams.get('id')?.trim();
  if (!id) return jsonError('Price ID required.');

  const existing = await db.tuitionPrice.findFirst({ where: { id, teacherId: teacher.id }, select: { id: true } });
  if (!existing) return jsonError('Fee record not found.', 404);

  await db.tuitionPrice.update({ where: { id }, data: { active: false } });
  const prices = await db.tuitionPrice.findMany({
    where: { teacherId: teacher.id },
    include: PRICE_INCLUDE,
    orderBy: { amount: 'asc' },
  });

  await invalidateTeacherCaches(teacher.id);
  return NextResponse.json({ ok: true, prices });
}
