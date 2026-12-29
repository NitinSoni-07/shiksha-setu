import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError, clientIp } from '@backend/lib/http';

export async function GET(req: Request) {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden.', 403);
  const q = new URL(req.url).searchParams.get('q')?.trim() || '';

  const items = await db.user.findMany({
    where: {
      role: 'PARENT',
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { mobile: { contains: q } },
              { email: { contains: q, mode: 'insensitive' } },
              {
                students: {
                  some: {
                    OR: [
                      { name: { contains: q, mode: 'insensitive' } },
                      { schoolClass: { name: { contains: q, mode: 'insensitive' } } },
                      { subjectNote: { contains: q, mode: 'insensitive' } },
                      { subjects: { some: { subject: { name: { contains: q, mode: 'insensitive' } } } } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      emailVerifiedAt: true,
      status: true,
      createdAt: true,
      students: {
        select: {
          id: true,
          name: true,
          board: true,
          preferredMode: true,
          city: true,
          locality: true,
          subjectNote: true,
          schoolClass: { select: { name: true } },
          subjects: { select: { subject: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'asc' },
      },
      _count: { select: { students: true, enquiries: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return NextResponse.json({ items });
}

export async function PATCH(req: Request) {
  const a = await requireRole('SUPER_ADMIN');
  if (!a) return jsonError('Forbidden.', 403);
  const p = z
    .object({ id: z.string(), status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']) })
    .safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid user status.');

  const target = await db.user.findUnique({ where: { id: p.data.id }, select: { role: true } });
  if (!target || target.role !== 'PARENT') return jsonError('Parent account not found.', 404);

  const item = await db.$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id: p.data.id }, data: { status: p.data.status } });
    await tx.auditLog.create({
      data: {
        actorId: a.id,
        action: 'SET_USER_STATUS',
        entity: 'User',
        entityId: updated.id,
        metadata: { status: updated.status },
        ipAddress: clientIp(req),
      },
    });
    return updated;
  });

  return NextResponse.json({ ok: true, status: item.status });
}
