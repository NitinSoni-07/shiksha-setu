import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const schema = z.union([
  z.object({ id: z.string().min(1) }),
  z.object({ all: z.literal(true) }),
]);

export async function PATCH(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') {
    return jsonError('Unauthorized.', 401);
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError('Invalid notification update request.');
  }

  if ('all' in parsed.data) {
    const result = await db.notification.updateMany({
      where: { userId: u.id, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ ok: true, updated: result.count });
  }

  const existing = await db.notification.findFirst({
    where: { id: parsed.data.id, userId: u.id },
    select: { id: true, readAt: true },
  });
  if (!existing) {
    return jsonError('Notification not found.', 404);
  }

  if (!existing.readAt) {
    await db.notification.updateMany({
      where: { id: existing.id, userId: u.id, readAt: null },
      data: { readAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}
