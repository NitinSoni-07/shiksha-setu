import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';
import {
  EmailVerificationRateLimitError,
  EmailVerificationServiceError,
  normalizeEmail,
  RESEND_COOLDOWN_SECONDS,
  sendVerificationEmail,
} from '@backend/lib/email-verification';

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

export async function POST(req: Request) {
  try {
    const session = await getSession();

    if (session) {
      if (session.role !== 'PARENT') {
        return jsonError('Only parent accounts use email OTP verification.', 403);
      }

      const user = await db.user.findUnique({
        where: { id: session.id },
        select: { id: true, name: true, email: true, emailVerifiedAt: true, status: true },
      });

      if (!user || user.status !== 'ACTIVE') {
        return jsonError('Unauthorized.', 401);
      }

      if (!user.email) {
        return jsonError('Please add an email address to your profile first.', 400);
      }

      if (user.emailVerifiedAt) {
        return NextResponse.json({
          ok: true,
          alreadyVerified: true,
          message: 'Your email address is already verified.',
        });
      }

      const sent = await sendVerificationEmail({
        userId: user.id,
        email: user.email,
        name: user.name,
      });

      return NextResponse.json({
        ok: true,
        message: `Verification OTP sent to ${user.email}. It expires in ${sent.expiresInMinutes} minutes.`,
        cooldownSeconds: sent.cooldownSeconds,
      });
    }

    const parsed = emailSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return jsonError('Enter a valid email address.', 400);
    }

    const email = normalizeEmail(parsed.data.email);
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, role: true, status: true, emailVerifiedAt: true },
    });

    if (!user || user.role !== 'PARENT' || user.status !== 'ACTIVE' || user.emailVerifiedAt || !user.email) {
      return NextResponse.json({
        ok: true,
        message: 'If an unverified parent account exists for this email, a 6-digit verification OTP has been sent.',
        cooldownSeconds: RESEND_COOLDOWN_SECONDS,
      });
    }

    const sent = await sendVerificationEmail({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    return NextResponse.json({
      ok: true,
      message: 'If an unverified parent account exists for this email, a 6-digit verification OTP has been sent.',
      cooldownSeconds: sent.cooldownSeconds,
    });
  } catch (err) {
    if (err instanceof EmailVerificationRateLimitError) {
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
    if (err instanceof EmailVerificationServiceError) {
      return jsonError(err.message, err.statusCode);
    }
    return jsonError('Unable to resend verification email right now.', 500);
  }
}
