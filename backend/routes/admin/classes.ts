import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { cacheDel, invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError, clientIp } from '@backend/lib/http';

const schema = z.object({
  name: z.string().trim().min(2).max(40),
  sortOrder: z.number().int().min(0).max(30),
});

export async function GET() {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden.', 403);
  return NextResponse.json({
    items: await db.schoolClass.findMany({ orderBy: { sortOrder: 'asc' } }),
  });
}

export async function POST(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid class.');
  try {
    const item = await db.$transaction(async (tx) => {
      const created = await tx.schoolClass.create({ data: p.data });
      await tx.auditLog.create({
        data: { actorId: a.id, action: 'CREATE', entity: 'SchoolClass', entityId: created.id, ipAddress: clientIp(req) },
      });
      return created;
    });
    await cacheDel('cache:meta');
    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return jsonError('Class name or display order already exists.', 409);
  }
}

export async function PATCH(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const p = z.object({ id: z.string(), ...schema.shape }).safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid class.');
  try {
    const item = await db.$transaction(async (tx) => {
      const updated = await tx.schoolClass.update({
        where: { id: p.data.id },
        data: { name: p.data.name, sortOrder: p.data.sortOrder },
      });
      await tx.auditLog.create({
        data: { actorId: a.id, action: 'UPDATE', entity: 'SchoolClass', entityId: updated.id, ipAddress: clientIp(req) },
      });
      return updated;
    });
    await Promise.all([cacheDel('cache:meta'), invalidateTeacherCaches()]);
    return NextResponse.json({ item });
  } catch {
    return jsonError('Class cannot be updated; check duplicate values or existing dependencies.', 409);
  }
}

export async function DELETE(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Class ID required.');
  try {
    await db.$transaction(async (tx) => {
      await tx.schoolClass.delete({ where: { id } });
      await tx.auditLog.create({
        data: { actorId: a.id, action: 'DELETE', entity: 'SchoolClass', entityId: id, ipAddress: clientIp(req) },
      });
    });
    await cacheDel('cache:meta');
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError('Cannot delete a class that is assigned to students or teacher offerings.', 409);
  }
}
