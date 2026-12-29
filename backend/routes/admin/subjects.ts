import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { cacheDel, invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError, clientIp } from '@backend/lib/http';

export async function GET() {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden.', 403);
  return NextResponse.json({
    items: await db.subject.findMany({ orderBy: { name: 'asc' } }),
  });
}

export async function POST(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const p = z.object({ name: z.string().trim().min(2).max(80) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid subject.');
  try {
    const item = await db.$transaction(async (tx) => {
      const created = await tx.subject.create({ data: p.data });
      await tx.auditLog.create({
        data: { actorId: a.id, action: 'CREATE', entity: 'Subject', entityId: created.id, ipAddress: clientIp(req) },
      });
      return created;
    });
    await cacheDel('cache:meta');
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return jsonError('Subject already exists.', 409);
  }
}

export async function PATCH(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const p = z
    .object({
      id: z.string(),
      name: z.string().trim().min(2).max(80).optional(),
      active: z.boolean().optional(),
    })
    .refine((x) => x.name !== undefined || x.active !== undefined)
    .safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid subject update.');
  try {
    const item = await db.$transaction(async (tx) => {
      const updated = await tx.subject.update({
        where: { id: p.data.id },
        data: { name: p.data.name, active: p.data.active },
      });
      await tx.auditLog.create({
        data: { actorId: a.id, action: 'UPDATE', entity: 'Subject', entityId: updated.id, ipAddress: clientIp(req) },
      });
      return updated;
    });
    await Promise.all([cacheDel('cache:meta'), invalidateTeacherCaches()]);
    return NextResponse.json({ item });
  } catch {
    return jsonError('Subject update failed; check for duplicates.', 409);
  }
}

export async function DELETE(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Subject ID required.');
  await db.$transaction(async (tx) => {
    await tx.subject.update({ where: { id }, data: { active: false } });
    await tx.auditLog.create({
      data: { actorId: a.id, action: 'DEACTIVATE', entity: 'Subject', entityId: id, ipAddress: clientIp(req) },
    });
  });
  await Promise.all([cacheDel('cache:meta'), invalidateTeacherCaches()]);
  return NextResponse.json({ ok: true });
}
