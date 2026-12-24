import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { consumeVerifiedOtp, normalizeTarget } from '@backend/lib/otp';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(72).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    return jsonError('Invalid reset details. Password must be 10+ characters with uppercase, lowercase and number.');
  }

  const email = normalizeTarget(p.data.email);
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return jsonError('Invalid reset request.', 400);

  const ok = await consumeVerifiedOtp(email, 'PASSWORD_RESET');
  if (!ok) return jsonError('Verify the OTP before resetting your password.', 400);

  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(p.data.password, 12),
      sessionVersion: { increment: 1 },
    },
  });
  await db.passwordResetToken.deleteMany({ where: { userId: user.id } });

  return NextResponse.json({ ok: true, message: 'Password reset. Please sign in.' });
}
