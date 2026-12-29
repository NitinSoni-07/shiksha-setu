import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError, clientIp } from '@backend/lib/http';

const schema = z.object({
  teacherId: z.string().min(1),
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  period: z.enum(['HOURLY', 'WEEKLY', 'MONTHLY']),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  amount: z.number().int().min(1, 'Fee must be at least ₹1.').max(1000000, 'Fee cannot exceed ₹10,00,000.'),
});

const PRICE_INCLUDE = {
  schoolClass: true,
  subject: true,
} as const;

export async function POST(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError(p.error.issues[0]?.message || 'Invalid pricing details.');

  const teacher = await db.teacher.findUnique({
    where: { id: p.data.teacherId },
    select: { id: true, mode: true },
  });
  if (!teacher) return jsonError('Teacher not found.', 404);

  if (teacher.mode !== 'BOTH' && p.data.mode !== teacher.mode) {
    return jsonError(`Fee mode must match teacher availability (${teacher.mode}).`, 400);
  }

  const offering = await db.teacherOffering.findFirst({
    where: {
      teacherId: p.data.teacherId,
      classId: p.data.classId,
      subjectId: p.data.subjectId,
      subject: { is: { active: true } },
    },
    select: { id: true },
  });
  if (!offering) {
    return jsonError('Add this active class and subject to the teacher profile before setting a fee.', 400);
  }

  const { price, prices } = await db.$transaction(async (tx) => {
    const upserted = await tx.tuitionPrice.upsert({
      where: {
        teacherId_classId_subjectId_period_mode: {
          teacherId: p.data.teacherId,
          classId: p.data.classId,
          subjectId: p.data.subjectId,
          period: p.data.period,
          mode: p.data.mode,
        },
      },
      update: { amount: p.data.amount, active: true },
      create: p.data,
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'UPSERT_PRICE',
        entity: 'TuitionPrice',
        entityId: upserted.id,
        metadata: p.data,
        ipAddress: clientIp(req),
      },
    });

    const allPrices = await tx.tuitionPrice.findMany({
      where: { teacherId: p.data.teacherId },
      include: PRICE_INCLUDE,
      orderBy: { amount: 'asc' },
    });

    return { price: upserted, prices: allPrices };
  });

  await invalidateTeacherCaches(p.data.teacherId);
  return NextResponse.json({ ok: true, id: price.id, prices });
}

export async function DELETE(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const id = new URL(req.url).searchParams.get('id')?.trim();
  if (!id) return jsonError('Price ID required.');

  const existing = await db.tuitionPrice.findUnique({
    where: { id },
    select: { id: true, teacherId: true },
  });
  if (!existing) return jsonError('Fee record not found.', 404);

  const prices = await db.$transaction(async (tx) => {
    await tx.tuitionPrice.update({ where: { id }, data: { active: false } });
    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'DEACTIVATE_PRICE',
        entity: 'TuitionPrice',
        entityId: id,
        ipAddress: clientIp(req),
      },
    });
    return tx.tuitionPrice.findMany({
      where: { teacherId: existing.teacherId },
      include: PRICE_INCLUDE,
      orderBy: { amount: 'asc' },
    });
  });

  await invalidateTeacherCaches(existing.teacherId);
  return NextResponse.json({ ok: true, teacherId: existing.teacherId, prices });
}
