import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError, clientIp } from '@backend/lib/http';

const bookingStatusSchema = z.enum([
  'PENDING',
  'UNDER_REVIEW',
  'CONTACTED',
  'CONFIRMED',
  'REJECTED',
  'COMPLETED',
  'CANCELLED',
]);

const patchSchema = z.object({
  id: z.string().min(1),
  status: bookingStatusSchema,
  adminNote: z.string().trim().max(1000).optional(),
});

const ENQUIRY_INCLUDE = {
  parent: { select: { name: true, mobile: true, email: true } },
  student: {
    select: {
      name: true,
      city: true,
      locality: true,
      board: true,
      preferredMode: true,
      schoolClass: { select: { name: true } },
    },
  },
  teacher: { select: { name: true } },
  subject: { select: { name: true } },
  schoolClass: { select: { name: true } },
  payments: {
    where: { status: 'PAID' },
    select: { id: true, amount: true, commissionAmount: true, teacherPayout: true, provider: true },
  },
} as const;

export async function GET(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const url = new URL(req.url);
  const rawStatus = url.searchParams.get('status')?.trim();
  const q = url.searchParams.get('q')?.trim().slice(0, 80);

  let statusFilter: z.infer<typeof bookingStatusSchema> | undefined;
  if (rawStatus) {
    const parsedStatus = bookingStatusSchema.safeParse(rawStatus);
    if (!parsedStatus.success) {
      return jsonError('Invalid booking status filter.');
    }
    statusFilter = parsedStatus.data;
  }

  const items = await db.enquiry.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(q
        ? {
            OR: [
              { parent: { name: { contains: q, mode: 'insensitive' } } },
              { parent: { mobile: { contains: q } } },
              { student: { name: { contains: q, mode: 'insensitive' } } },
              { teacher: { name: { contains: q, mode: 'insensitive' } } },
              { subject: { name: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    include: ENQUIRY_INCLUDE,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return NextResponse.json({ items });
}

export async function PATCH(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const p = patchSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid booking update.');

  const result = await db.$transaction(async (tx) => {
    const existing = await tx.enquiry.findUnique({
      where: { id: p.data.id },
      include: ENQUIRY_INCLUDE,
    });
    if (!existing) {
      return { ok: false as const, error: 'Enquiry not found.', status: 404 as const };
    }

    const nextNote = p.data.adminNote !== undefined ? p.data.adminNote || null : existing.adminNote;
    if (existing.status === p.data.status && (existing.adminNote || null) === nextNote) {
      return { ok: true as const, item: existing, unchanged: true };
    }

    const item = await tx.enquiry.update({
      where: { id: existing.id },
      data: {
        status: p.data.status,
        ...(p.data.adminNote !== undefined ? { adminNote: p.data.adminNote || null } : {}),
      },
      include: ENQUIRY_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'UPDATE_STATUS',
        entity: 'Enquiry',
        entityId: item.id,
        metadata: { status: item.status, hasAdminNote: Boolean(item.adminNote) },
        ipAddress: clientIp(req),
      },
    });

    const subjectPart = item.subject?.name ? ` · ${item.subject.name}` : '';
    const notePart = item.adminNote ? ` Note: ${item.adminNote}` : '';

    await tx.notification.create({
      data: {
        userId: item.parentId,
        title: 'Tuition enquiry updated',
        body: `Enquiry for ${item.student.name}${subjectPart} with ${item.teacher.name} is now ${item.status
          .replaceAll('_', ' ')
          .toLowerCase()}.${notePart}`,
      },
    });

    return { ok: true as const, item, unchanged: false };
  });

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json({ ok: true, item: result.item, unchanged: result.unchanged });
}
