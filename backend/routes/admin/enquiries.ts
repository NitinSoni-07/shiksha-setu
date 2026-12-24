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

export async function GET(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const rawStatus = new URL(req.url).searchParams.get('status')?.trim();
  let statusFilter: z.infer<typeof bookingStatusSchema> | undefined;
  if (rawStatus) {
    const parsedStatus = bookingStatusSchema.safeParse(rawStatus);
    if (!parsedStatus.success) {
      return jsonError('Invalid booking status filter.');
    }
    statusFilter = parsedStatus.data;
  }

  const items = await db.enquiry.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    include: {
      parent: { select: { name: true, mobile: true, email: true } },
      student: { select: { name: true, schoolClass: { select: { name: true } } } },
      teacher: { select: { name: true } },
      subject: { select: { name: true } },
      schoolClass: { select: { name: true } },
    },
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
      select: { id: true, parentId: true },
    });
    if (!existing) {
      return { ok: false as const, error: 'Enquiry not found.', status: 404 as const };
    }

    const item = await tx.enquiry.update({
      where: { id: existing.id },
      data: {
        status: p.data.status,
        ...(p.data.adminNote !== undefined ? { adminNote: p.data.adminNote || null } : {}),
      },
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

    await tx.notification.create({
      data: {
        userId: item.parentId,
        title: 'Tuition enquiry updated',
        body: `Your enquiry status is now ${item.status.replaceAll('_', ' ').toLowerCase()}.`,
      },
    });

    return { ok: true as const, item };
  });

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json({ ok: true });
}
