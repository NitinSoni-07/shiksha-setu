import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError, clientIp } from '@backend/lib/http';
import { TEACHER_ADMIN_INCLUDE } from '../teachers';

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
  name: z.string().trim().min(2).max(80).optional(),
  qualification: z.string().trim().min(2).max(160).optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  bio: z.string().trim().min(10).max(2000).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  localities: z.array(z.string().trim().min(1).max(80)).optional(),
  photoUrl: z
    .string()
    .url()
    .refine((v) => v.startsWith('https://res.cloudinary.com/'))
    .nullable()
    .optional(),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']).optional(),
  verified: z.boolean().optional(),
  available: z.boolean().optional(),
  active: z.boolean().optional(),
  qualifications: z.array(qualification).max(20).optional(),
  offerings: z.array(offering).max(100).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError(p.error.issues[0]?.message || 'Invalid teacher details.');
  const { qualifications, offerings, ...data } = p.data;

  try {
    const item = await db.$transaction(async (tx) => {
      await tx.teacher.update({ where: { id }, data });

      if (qualifications) {
        await tx.teacherQualification.deleteMany({ where: { teacherId: id } });
        if (qualifications.length) {
          await tx.teacherQualification.createMany({
            data: qualifications.map((q) => ({ ...q, teacherId: id })),
          });
        }
      }

      if (offerings) {
        await tx.teacherOffering.deleteMany({ where: { teacherId: id } });
        if (offerings.length) {
          await tx.teacherOffering.createMany({
            data: offerings.map((o) => ({ ...o, teacherId: id })),
          });
        }

        // Deactivate any prices whose class+subject offering was removed from the teacher profile.
        const activePrices = await tx.tuitionPrice.findMany({
          where: { teacherId: id, active: true },
          select: { id: true, classId: true, subjectId: true },
        });
        const offeringKeys = new Set(offerings.map((o) => `${o.classId}|${o.subjectId}`));
        const orphanedIds = activePrices
          .filter((pr) => !offeringKeys.has(`${pr.classId}|${pr.subjectId}`))
          .map((pr) => pr.id);
        if (orphanedIds.length) {
          await tx.tuitionPrice.updateMany({
            where: { id: { in: orphanedIds } },
            data: { active: false },
          });
        }
      }

      // If teacher narrows teaching mode from BOTH to ONLINE/OFFLINE, deactivate mismatched fee modes.
      if (data.mode && data.mode !== 'BOTH') {
        await tx.tuitionPrice.updateMany({
          where: { teacherId: id, active: true, mode: { not: data.mode } },
          data: { active: false },
        });
      }

      const updated = await tx.teacher.findUniqueOrThrow({
        where: { id },
        include: TEACHER_ADMIN_INCLUDE,
      });

      await tx.auditLog.create({
        data: { actorId: a.id, action: 'UPDATE', entity: 'Teacher', entityId: id, ipAddress: clientIp(req) },
      });

      return updated;
    });

    await invalidateTeacherCaches(id);
    return NextResponse.json({ ok: true, id, item });
  } catch {
    return jsonError('Teacher update failed. Check profile values and class/subject assignments.', 409);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const { id } = await params;
  await db.$transaction(async (tx) => {
    await tx.teacher.update({ where: { id }, data: { active: false, available: false } });
    await tx.auditLog.create({
      data: { actorId: a.id, action: 'DEACTIVATE', entity: 'Teacher', entityId: id, ipAddress: clientIp(req) },
    });
  });
  await invalidateTeacherCaches(id);
  return NextResponse.json({ ok: true });
}
