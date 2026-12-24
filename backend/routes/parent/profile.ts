import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.union([z.string().trim().toLowerCase().email().max(254), z.literal('')]).optional(),
});

export async function PATCH(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') return jsonError('Unauthorized.', 401);

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid profile details.');

  const nextEmail = p.data.email || null;
  const emailChanged = (u.email || null) !== nextEmail;

  try {
    const updated = await db.user.update({
      where: { id: u.id },
      data: {
        name: p.data.name,
        email: nextEmail,
        ...(emailChanged ? { emailVerifiedAt: null } : {}),
      },
      select: { id: true, name: true, email: true, mobile: true, emailVerifiedAt: true },
    });
    return NextResponse.json({ user: updated });
  } catch {
    return jsonError('This email address is already in use.', 409);
  }
}
