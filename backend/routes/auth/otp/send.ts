import { z } from 'zod';
import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { issueOtp, normalizeTarget, OtpProviderError, OtpRateLimitError } from '@backend/lib/otp';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  purpose: z.enum(['REGISTER', 'PASSWORD_RESET']),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Enter a valid email address.');

  const email = normalizeTarget(p.data.email);
  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (p.data.purpose === 'REGISTER' && exists) {
    return jsonError('This email address is already registered.', 409);
  }

  try {
    const { cooldownSeconds } = await issueOtp(email, p.data.purpose);
    return NextResponse.json({
      ok: true,
      message:
        p.data.purpose === 'PASSWORD_RESET'
          ? 'If the account exists, an OTP has been sent to your email.'
          : 'OTP sent to your email. It expires in five minutes.',
      cooldownSeconds,
    });
  } catch (err) {
    if (err instanceof OtpRateLimitError) {
      return NextResponse.json(
        {
          error: err.message,
          reason: err.reason,
          retryAfterSeconds: err.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(err.retryAfterSeconds) },
        }
      );
    }
    if (err instanceof OtpProviderError) {
      return jsonError(err.message, err.statusCode);
    }
    console.error('[otp-send]', err instanceof Error ? err.message : 'OTP delivery failed');
    return jsonError('Could not deliver OTP email right now. Please try again.', 503);
  }
}
