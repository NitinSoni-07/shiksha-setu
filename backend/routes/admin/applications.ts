import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError, clientIp } from '@backend/lib/http';

const statusSchema = z.enum(['PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED']);

const patchSchema = z.object({
  id: z.string().min(1),
  status: statusSchema,
});

export async function GET(req: Request) {
  const admin = await requireRole('SUPER_ADMIN');
  if (!admin) return jsonError('Forbidden.', 403);

  const rawStatus = new URL(req.url).searchParams.get('status')?.trim();
  let statusFilter: z.infer<typeof statusSchema> | undefined;
  if (rawStatus) {
    const parsed = statusSchema.safeParse(rawStatus);
    if (!parsed.success) return jsonError('Invalid application status filter.');
    statusFilter = parsed.data;
  }

  const items = await db.tutorApplication.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    include: {
      student: {
        select: {
          name: true,
          city: true,
          locality: true,
          board: true,
          preferredMode: true,
          schoolClass: { select: { name: true } },
          parent: { select: { name: true, mobile: true } },
        },
      },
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
  if (!p.success) return jsonError('Invalid application update.');

  const existing = await db.tutorApplication.findUnique({
    where: { id: p.data.id },
    select: { id: true },
  });
  if (!existing) return jsonError('Application not found.', 404);

  const item = await db.tutorApplication.update({
    where: { id: existing.id },
    data: { status: p.data.status },
  });

  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'UPDATE_APPLICATION_STATUS',
      entity: 'TutorApplication',
      entityId: item.id,
      metadata: { status: item.status },
      ipAddress: clientIp(req),
    },
  });

  return NextResponse.json({ ok: true, status: item.status });
}
