import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import {
  EMAIL_VERIFICATION_EXPIRY_MINUTES,
  MAX_VERIFICATION_EMAILS_PER_HOUR,
  RESEND_COOLDOWN_SECONDS,
} from '@shared/constants';
import { normalizeEmail } from '@shared/validation';
import { db } from './db';

export {
  EMAIL_VERIFICATION_EXPIRY_MINUTES,
  MAX_VERIFICATION_EMAILS_PER_HOUR,
  RESEND_COOLDOWN_SECONDS,
  normalizeEmail,
};

export const MAX_EMAIL_VERIFY_ATTEMPTS = 5;

export class EmailVerificationRateLimitError extends Error {
  constructor(
    public readonly reason: 'COOLDOWN' | 'HOURLY_LIMIT',
    public readonly retryAfterSeconds: number,
    message: string
  ) {
    super(message);
    this.name = 'EmailVerificationRateLimitError';
  }
}

export class EmailVerificationServiceError extends Error {
  constructor(
    public readonly statusCode: 502 | 503,
    message: string
  ) {
    super(message);
    this.name = 'EmailVerificationServiceError';
  }
}

export type VerifyEmailResult =
  | { ok: true; email: string }
  | {
      ok: false;
      status: 400 | 403 | 429 | 503;
      code: 'INVALID' | 'EXPIRED' | 'TOO_MANY_ATTEMPTS' | 'INACTIVE' | 'NOT_FOUND';
      error: string;
    };

export function hashEmailOtp(params: {
  tokenId: string;
  userId: string;
  email: string;
  code: string;
}) {
  const secret = process.env.SESSION_SECRET || '';
  return createHmac('sha256', secret)
    .update(`email-otp:${params.tokenId}:${params.userId}:${params.email}:${params.code}`)
    .digest('hex');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getMailConfig() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new EmailVerificationServiceError(503, 'SESSION_SECRET is not configured.');
  }
  const resendApiKey = process.env.RESEND_API_KEY?.trim() || '';
  const emailFrom = process.env.EMAIL_FROM?.trim() || '';
  const gmailUser = process.env.GMAIL_USER?.trim() || '';
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '') || '';

  const hasResend = Boolean(resendApiKey && emailFrom);
  const hasGmail = Boolean(gmailUser && gmailPass);

  if (!hasResend && !hasGmail) {
    throw new EmailVerificationServiceError(503, 'Email verification service is not configured.');
  }

  return {
    hasResend,
    resendApiKey,
    emailFrom,
    hasGmail,
    gmailUser,
    gmailPass,
  };
}

async function sendViaGmailSmtp(params: {
  gmailUser: string;
  gmailPass: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: params.gmailUser, pass: params.gmailPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    await transporter.sendMail({
      from: `"ShikshaSetu" <${params.gmailUser}>`,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  } catch (err) {
    const codeName =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : 'SMTP_ERROR';
    console.error('[gmail-verify-send]', `code=${codeName}`);
    if (codeName === 'EAUTH') {
      throw new EmailVerificationServiceError(
        502,
        'Gmail authentication failed. Check GMAIL_USER and GMAIL_APP_PASSWORD in .env.'
      );
    }
    throw new EmailVerificationServiceError(
      503,
      'Could not deliver verification OTP email via Gmail right now. Please try again.'
    );
  }
}

export async function sendVerificationEmail(params: {
  userId: string;
  email: string;
  name: string;
}) {
  const cfg = getMailConfig();
  const targetEmail = normalizeEmail(params.email);
  const now = Date.now();
  const oneHourAgo = new Date(now - 60 * 60 * 1000);

  const recentTokens = await db.emailVerificationToken.findMany({
    where: { userId: params.userId, createdAt: { gt: oneHourAgo } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true },
  });

  const latest = recentTokens[0];
  if (latest) {
    const elapsedMs = now - latest.createdAt.getTime();
    if (elapsedMs < RESEND_COOLDOWN_SECONDS * 1000) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((RESEND_COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000)
      );
      throw new EmailVerificationRateLimitError(
        'COOLDOWN',
        retryAfterSeconds,
        `Please wait ${retryAfterSeconds} second${retryAfterSeconds === 1 ? '' : 's'} before requesting another OTP.`
      );
    }
  }

  if (recentTokens.length >= MAX_VERIFICATION_EMAILS_PER_HOUR) {
    const oldest = recentTokens[recentTokens.length - 1];
    const resetMs = oldest.createdAt.getTime() + 60 * 60 * 1000 - now;
    const retryAfterSeconds = Math.max(1, Math.ceil(resetMs / 1000));
    const waitMins = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    throw new EmailVerificationRateLimitError(
      'HOURLY_LIMIT',
      retryAfterSeconds,
      `Hourly verification email limit reached (max ${MAX_VERIFICATION_EMAILS_PER_HOUR} per hour). Please try again in ${waitMins} minute${waitMins === 1 ? '' : 's'}.`
    );
  }

  const code = String(randomInt(100000, 1000000));
  const tokenId = randomUUID();
  const tokenHash = hashEmailOtp({
    tokenId,
    userId: params.userId,
    email: targetEmail,
    code,
  });
  const expiresAt = new Date(now + EMAIL_VERIFICATION_EXPIRY_MINUTES * 60 * 1000);
  const safeName = escapeHtml(params.name.trim() || 'Parent');

  const subject = 'Your ShikshaSetu Email Verification OTP';
  const text = `Hello ${params.name.trim() || 'Parent'},\n\nYour ShikshaSetu email verification OTP is: ${code}\n\nEnter this 6-digit code on the website to verify your email address. This code expires in ${EMAIL_VERIFICATION_EXPIRY_MINUTES} minutes. Do not share this code with anyone.`;
  const html = `
        <div style="font-family:Segoe UI,Arial,sans-serif;max-width:500px;margin:0 auto;padding:28px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 10px;color:#10233F;">ShikshaSetu Email Verification</h2>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
            Hello ${safeName}, enter the 6-digit OTP below on ShikshaSetu to verify your email address:
          </p>
          <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px 20px;border-radius:12px;background:#eff4ff;color:#2457D6;margin:18px 0;">
            ${code}
          </div>
          <p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:#64748b;">
            This OTP expires in <strong>${EMAIL_VERIFICATION_EXPIRY_MINUTES} minutes</strong>.
          </p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
            Do not share this code with anyone. If you did not create a ShikshaSetu account, you can safely ignore this email.
          </p>
        </div>
      `;

  let delivered = false;

  if (cfg.hasResend) {
    const resend = new Resend(cfg.resendApiKey);
    try {
      const { data, error } = await resend.emails.send({
        from: `ShikshaSetu <${cfg.emailFrom}>`,
        to: [targetEmail],
        subject,
        text,
        html,
      });

      if (!error && data?.id) {
        delivered = true;
      } else {
        const errStatus =
          error && typeof error === 'object' && 'statusCode' in error
            ? Number((error as { statusCode?: unknown }).statusCode)
            : 0;
        console.error(
          '[resend-verify-send]',
          error?.name || 'RESEND_ERROR',
          error?.message || 'Empty response id'
        );

        if (cfg.hasGmail) {
          await sendViaGmailSmtp({
            gmailUser: cfg.gmailUser,
            gmailPass: cfg.gmailPass,
            to: targetEmail,
            subject,
            text,
            html,
          });
          delivered = true;
        } else if (errStatus === 403 && error?.name === 'validation_error') {
          throw new EmailVerificationServiceError(
            502,
            'Resend sandbox (onboarding@resend.dev) cannot send to this email. Verify a custom domain in Resend, or configure GMAIL_USER and GMAIL_APP_PASSWORD in .env.'
          );
        } else {
          throw new EmailVerificationServiceError(
            502,
            'Unable to send verification OTP right now. Please try again shortly.'
          );
        }
      }
    } catch (err) {
      if (err instanceof EmailVerificationServiceError) throw err;
      if (cfg.hasGmail) {
        await sendViaGmailSmtp({
          gmailUser: cfg.gmailUser,
          gmailPass: cfg.gmailPass,
          to: targetEmail,
          subject,
          text,
          html,
        });
        delivered = true;
      } else {
        console.error(
          '[resend-verify-send]',
          err instanceof Error ? err.message : 'Unexpected Resend error'
        );
        throw new EmailVerificationServiceError(
          503,
          'Email verification service is temporarily unavailable. Please try again.'
        );
      }
    }
  } else if (cfg.hasGmail) {
    await sendViaGmailSmtp({
      gmailUser: cfg.gmailUser,
      gmailPass: cfg.gmailPass,
      to: targetEmail,
      subject,
      text,
      html,
    });
    delivered = true;
  }

  if (!delivered) {
    throw new EmailVerificationServiceError(
      502,
      'Unable to send verification OTP right now. Please try again shortly.'
    );
  }

  await db.$transaction(async (tx) => {
    await tx.emailVerificationToken.updateMany({
      where: { userId: params.userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.emailVerificationToken.create({
      data: {
        id: tokenId,
        userId: params.userId,
        email: targetEmail,
        tokenHash,
        expiresAt,
      },
    });
  });

  return {
    cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    expiresInMinutes: EMAIL_VERIFICATION_EXPIRY_MINUTES,
  };
}

export async function verifyEmailOtp(params: {
  email: string;
  code: string;
}): Promise<VerifyEmailResult> {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    return {
      ok: false,
      status: 503,
      code: 'INVALID',
      error: 'Verification service is not configured.',
    };
  }

  const targetEmail = normalizeEmail(params.email);
  const code = params.code.trim();
  if (!targetEmail || !/^\d{6}$/.test(code)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID',
      error: 'Enter a valid email address and 6-digit OTP.',
    };
  }

  const record = await db.emailVerificationToken.findFirst({
    where: { email: targetEmail, usedAt: null },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, email: true, emailVerifiedAt: true, status: true },
      },
    },
  });

  if (!record) {
    return {
      ok: false,
      status: 400,
      code: 'NOT_FOUND',
      error: 'No active verification OTP found. Please request a new OTP.',
    };
  }

  if (record.user.status !== 'ACTIVE') {
    return {
      ok: false,
      status: 403,
      code: 'INACTIVE',
      error: 'This account is inactive.',
    };
  }

  const now = new Date();
  if (record.expiresAt <= now) {
    return {
      ok: false,
      status: 400,
      code: 'EXPIRED',
      error: `This OTP has expired (${EMAIL_VERIFICATION_EXPIRY_MINUTES}-minute limit). Please click Resend OTP.`,
    };
  }

  if (record.attempts >= MAX_EMAIL_VERIFY_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      code: 'TOO_MANY_ATTEMPTS',
      error: 'Too many incorrect OTP attempts. Please request a new OTP.',
    };
  }

  if (!record.user.email || normalizeEmail(record.user.email) !== record.email) {
    return {
      ok: false,
      status: 400,
      code: 'NOT_FOUND',
      error: 'This OTP no longer matches your current email address. Please request a new OTP.',
    };
  }

  const attemptClaim = await db.emailVerificationToken.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      attempts: { lt: MAX_EMAIL_VERIFY_ATTEMPTS },
    },
    data: { attempts: { increment: 1 } },
  });

  if (attemptClaim.count !== 1) {
    return {
      ok: false,
      status: 429,
      code: 'TOO_MANY_ATTEMPTS',
      error: 'Too many incorrect OTP attempts. Please request a new OTP.',
    };
  }

  const expected = Buffer.from(record.tokenHash);
  const actual = Buffer.from(
    hashEmailOtp({
      tokenId: record.id,
      userId: record.userId,
      email: record.email,
      code,
    })
  );

  const match = expected.length === actual.length && timingSafeEqual(expected, actual);
  if (!match) {
    const remaining = Math.max(0, MAX_EMAIL_VERIFY_ATTEMPTS - (record.attempts + 1));
    return {
      ok: false,
      status: 400,
      code: 'INVALID',
      error:
        remaining > 0
          ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Incorrect OTP. Maximum attempts reached — please request a new OTP.',
    };
  }

  const consumed = await db.$transaction(async (tx) => {
    const res = await tx.emailVerificationToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (res.count !== 1) return false;

    await tx.emailVerificationToken.updateMany({
      where: { userId: record.userId, usedAt: null, id: { not: record.id } },
      data: { usedAt: now },
    });

    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: now },
    });

    return true;
  });

  if (!consumed) {
    return {
      ok: false,
      status: 400,
      code: 'EXPIRED',
      error: 'This OTP was already used or expired. Please request a new OTP.',
    };
  }

  return { ok: true, email: record.email };
}
