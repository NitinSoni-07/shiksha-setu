import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@backend/lib/db';
import { createSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/),
  password: z.string().min(1).max(72),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid mobile number or password.');
  const user = await db.user.findUnique({ where: { mobile: p.data.mobile } });
  if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(p.data.password, user.passwordHash))) {
    return jsonError('Invalid mobile number or password.', 401);
  }
  const token = await createSession(user);
  const isMobile = req.headers.get('x-client-platform') === 'mobile';
  return NextResponse.json({
    ok: true,
    role: user.role,
    ...(isMobile
      ? {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            role: user.role,
            emailVerifiedAt: user.emailVerifiedAt,
          },
        }
      : {}),
  });
}
