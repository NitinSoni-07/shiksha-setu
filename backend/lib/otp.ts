import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { db } from './db';

const OTP_EXPIRY_MINUTES = 5;
const MAX_VERIFY_ATTEMPTS = 5;

export class OtpRateLimitError extends Error {
  constructor(
    public readonly reason: 'COOLDOWN' | 'HOURLY_LIMIT',
    public readonly retryAfterSeconds: number,
    message: string
  ) {
    super(message);
    this.name = 'OtpRateLimitError';
  }
}

export class OtpProviderError extends Error {
  constructor(
    public readonly statusCode: 502 | 503,
    message: string
  ) {
    super(message);
    this.name = 'OtpProviderError';
  }
}

export type VerifyOtpResult =
  | { ok: true }
  | { ok: false; status: 400 | 429 | 503; error: string };

export function normalizeTarget(email: string) {
  return email.trim().toLowerCase();
}

export function otpHash(value: string) {
  return createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('hex');
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim() || '';
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '') || '';
  if (!user || !pass) {
    throw new OtpProviderError(503, 'Gmail OTP service is not configured.');
  }
  return { user, pass };
}

async function sendGmailOtp(toEmail: string, code: string, purpose: 'REGISTER' | 'PASSWORD_RESET') {
  const { user, pass } = getGmailConfig();
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const actionLabel =
    purpose === 'PASSWORD_RESET' ? 'reset your ShikshaSetu password' : 'verify your ShikshaSetu parent account';

  try {
    await transporter.sendMail({
      from: `"ShikshaSetu" <${user}>`,
      to: toEmail,
      subject: 'Your ShikshaSetu OTP Verification Code',
      text: `Your ShikshaSetu verification code to ${actionLabel} is ${code}. It expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 8px;color:#10233F;">ShikshaSetu Verification</h2>
          <p style="margin:0 0 18px;font-size:14px;color:#475569;">Use the code below to ${actionLabel}:</p>
          <div style="font-size:28px;font-weight:800;letter-spacing:6px;text-align:center;padding:14px 20px;border-radius:12px;background:#eff4ff;color:#2457D6;">
            ${code}
          </div>
          <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
            This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request this, you can safely ignore this email.
          </p>
        </div>
      `,
    });
  } catch (err) {
    const codeName = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : 'SMTP_ERROR';
    console.error('[gmail-otp-send]', `code=${codeName}`);
    if (codeName === 'EAUTH') {
      throw new OtpProviderError(502, 'Gmail authentication failed. Check GMAIL_USER and GMAIL_APP_PASSWORD.');
    }
    throw new OtpProviderError(503, 'Could not deliver OTP email right now. Please try again.');
  }
}

export async function issueOtp(email: string, purpose: 'REGISTER' | 'PASSWORD_RESET') {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new OtpProviderError(503, 'SESSION_SECRET is not configured.');
  }

  // Validate Gmail SMTP configuration before checking/recording challenges.
  getGmailConfig();

  const target = normalizeTarget(email);
  const now = Date.now();
  const oneHourAgo = new Date(now - 60 * 60 * 1000);

  // OtpChallenge.mobile stores the normalized verification target (email).
  const recentChallenges = await db.otpChallenge.findMany({
    where: { mobile: target, purpose, createdAt: { gt: oneHourAgo } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true },
  });

  const latest = recentChallenges[0];
  if (latest) {
    const elapsedMs = now - latest.createdAt.getTime();
    if (elapsedMs < 60 * 1000) {
      const retryAfterSeconds = Math.max(1, Math.ceil((60 * 1000 - elapsedMs) / 1000));
      throw new OtpRateLimitError(
        'COOLDOWN',
        retryAfterSeconds,
        `Please wait ${retryAfterSeconds} second${retryAfterSeconds === 1 ? '' : 's'} before requesting another OTP.`
      );
    }
  }

  if (recentChallenges.length >= 3) {
    const oldestInWindow = recentChallenges[recentChallenges.length - 1];
    const resetMs = oldestInWindow.createdAt.getTime() + 60 * 60 * 1000 - now;
    const retryAfterSeconds = Math.max(1, Math.ceil(resetMs / 1000));
    const waitMins = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    throw new OtpRateLimitError(
      'HOURLY_LIMIT',
      retryAfterSeconds,
      `Hourly OTP limit reached (max 3 per hour). Please try again in ${waitMins} minute${waitMins === 1 ? '' : 's'}.`
    );
  }

  const code = String(randomInt(100000, 1000000));

  // Send via Gmail SMTP first so failed deliveries never trigger cooldown or consume hourly quota.
  await sendGmailOtp(target, code, purpose);

  const created = await db.otpChallenge.create({
    data: {
      mobile: target,
      purpose,
      codeHash: otpHash(`${target}:${purpose}:${code}`),
      expiresAt: new Date(now + OTP_EXPIRY_MINUTES * 60 * 1000),
    },
    select: { id: true },
  });

  await db.otpChallenge.updateMany({
    where: { mobile: target, purpose, consumedAt: null, id: { not: created.id } },
    data: { consumedAt: new Date() },
  });

  return { cooldownSeconds: 60 };
}

export async function verifyOtp(
  email: string,
  purpose: 'REGISTER' | 'PASSWORD_RESET',
  code: string
): Promise<VerifyOtpResult> {
  const target = normalizeTarget(email);
  const challenge = await db.otpChallenge.findFirst({
    where: { mobile: target, purpose, verifiedAt: null, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    return { ok: false, status: 400, error: 'No active OTP request found. Please request a new OTP.' };
  }

  if (challenge.expiresAt <= new Date()) {
    return { ok: false, status: 400, error: 'OTP has expired. Please request a new OTP.' };
  }

  if (challenge.attempts >= MAX_VERIFY_ATTEMPTS) {
    return { ok: false, status: 429, error: 'Too many incorrect OTP attempts. Please request a new OTP.' };
  }

  const attemptClaim = await db.otpChallenge.updateMany({
    where: {
      id: challenge.id,
      verifiedAt: null,
      consumedAt: null,
      attempts: { lt: MAX_VERIFY_ATTEMPTS },
    },
    data: { attempts: { increment: 1 } },
  });

  if (attemptClaim.count !== 1) {
    return { ok: false, status: 429, error: 'Too many incorrect OTP attempts. Please request a new OTP.' };
  }

  const expected = Buffer.from(challenge.codeHash);
  const actual = Buffer.from(otpHash(`${target}:${purpose}:${code}`));
  const ok = expected.length === actual.length && timingSafeEqual(expected, actual);

  if (!ok) {
    return { ok: false, status: 400, error: 'Incorrect or invalid OTP.' };
  }

  const marked = await db.otpChallenge.updateMany({
    where: { id: challenge.id, verifiedAt: null, consumedAt: null },
    data: { verifiedAt: new Date() },
  });

  if (marked.count !== 1) {
    return { ok: false, status: 400, error: 'OTP has already been used. Please request a new OTP.' };
  }

  return { ok: true };
}

export async function consumeVerifiedOtp(email: string, purpose: 'REGISTER' | 'PASSWORD_RESET') {
  const target = normalizeTarget(email);
  const challenge = await db.otpChallenge.findFirst({
    where: {
      mobile: target,
      purpose,
      verifiedAt: { not: null },
      consumedAt: null,
      expiresAt: { gt: new Date() },
      createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (!challenge) return false;
  const updated = await db.otpChallenge.updateMany({
    where: { id: challenge.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  return updated.count === 1;
}
