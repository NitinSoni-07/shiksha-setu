import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['UNDER_REVIEW', 'CONTACTED', 'CONFIRMED', 'REJECTED']),
  note: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request) {
  const user = await requireRole('TEACHER');
  if (!user) return jsonError('Unauthorized.', 401);

  const teacher = await db.teacher.findUnique({ where: { userId: user.id }, select: { id: true, name: true } });
  if (!teacher) return jsonError('Tutor profile not linked.', 404);

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError('Invalid enquiry update.');

  const result = await db.$transaction(async (tx) => {
    const existing = await tx.enquiry.findFirst({
      where: { id: parsed.data.id, teacherId: teacher.id },
      include: { student: { select: { name: true } }, subject: { select: { name: true } } },
    });
    if (!existing) return { ok: false as const, error: 'Enquiry not found.', status: 404 as const };
    if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
      return { ok: false as const, error: `Cannot update an enquiry that is already ${existing.status.toLowerCase()}.`, status: 409 as const };
    }

    const updated = await tx.enquiry.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.note !== undefined ? { adminNote: parsed.data.note || null } : {}),
      },
      include: {
        parent: { select: { name: true, mobile: true } },
        student: { select: { name: true, city: true, locality: true, board: true, schoolClass: { select: { name: true } } } },
        subject: { select: { name: true } },
        schoolClass: { select: { name: true } },
      },
    });

    await tx.notification.create({
      data: {
        userId: existing.parentId,
        title: 'Tutor responded to enquiry',
        body: `${teacher.name} updated your enquiry for ${existing.student.name}${
          existing.subject ? ` (${existing.subject.name})` : ''
        } to ${parsed.data.status.replaceAll('_', ' ').toLowerCase()}.${
          parsed.data.note ? ` Message: ${parsed.data.note}` : ''
        }`,
      },
    });

    return { ok: true as const, item: updated };
  });

  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json({ ok: true, item: result.item });
}
