import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';
import { verifyEmailOtp } from '@backend/lib/email-verification';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email.'),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Enter a valid 6-digit OTP.', 400);
  }

  const targetEmail = parsed.data.email || (await getSession())?.email || '';
  if (!targetEmail) {
    return jsonError('Enter your registered email address and 6-digit OTP.', 400);
  }

  const result = await verifyEmailOtp({
    email: targetEmail,
    code: parsed.data.code,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    email: result.email,
    message: 'Email address verified successfully.',
  });
}
