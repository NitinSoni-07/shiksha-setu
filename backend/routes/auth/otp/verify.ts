import { z } from 'zod';
import { NextResponse } from 'next/server';
import { verifyOtp } from '@backend/lib/otp';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  purpose: z.enum(['REGISTER', 'PASSWORD_RESET']),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Enter the six-digit OTP.');

  const result = await verifyOtp(p.data.email, p.data.purpose, p.data.code);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json({ ok: true, verified: true });
}
