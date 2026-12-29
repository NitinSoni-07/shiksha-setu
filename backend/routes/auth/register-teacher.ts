import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@backend/lib/db';
import { createSession } from '@backend/lib/auth';
import { invalidateTeacherCaches } from '@backend/lib/cache';
import { jsonError } from '@backend/lib/http';
import {
  EMAIL_VERIFICATION_EXPIRY_MINUTES,
  EmailVerificationServiceError,
  normalizeEmail,
  sendVerificationEmail,
} from '@backend/lib/email-verification';
import { INDIAN_MOBILE_REGEX, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants';

const offeringSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']),
});

const schema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  mobile: z
    .string()
    .trim()
    .regex(INDIAN_MOBILE_REGEX, 'Enter a valid 10-digit Indian mobile number starting with 6–9.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
  qualification: z.string().trim().min(2, 'Enter your highest qualification.').max(160),
  experienceYears: z.coerce.number().int().min(0).max(60),
  bio: z.string().trim().min(10, 'Write at least 10 characters about your teaching experience.').max(2000),
  city: z.string().trim().min(2, 'Enter your city.').max(80),
  localities: z.array(z.string().trim().min(1).max(80)).min(1, 'Add at least one locality.').max(30),
  mode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  offerings: z.array(offeringSchema).max(50).optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || 'Please check the tutor registration details.');
    }

    const d = parsed.data;
    const email = normalizeEmail(d.email);

    const exists = await db.user.findFirst({
      where: { OR: [{ mobile: d.mobile }, { email }] },
      select: { id: true },
    });
    if (exists) return jsonError('An account with this mobile number or email already exists.', 409);

    const passwordHash = await bcrypt.hash(d.password, 12);

    const { user, teacher } = await db.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: d.name,
          mobile: d.mobile,
          email,
          passwordHash,
          role: 'TEACHER',
          status: 'ACTIVE',
        },
        select: { id: true, name: true, email: true, role: true, sessionVersion: true },
      });

      const createdTeacher = await tx.teacher.create({
        data: {
          userId: createdUser.id,
          name: d.name,
          qualification: d.qualification,
          experienceYears: d.experienceYears,
          bio: d.bio,
          city: d.city,
          localities: d.localities,
          mode: d.mode,
          verified: false,
          active: true,
          available: true,
          ...(d.offerings?.length ? { offerings: { create: d.offerings } } : {}),
        },
        select: { id: true },
      });

      return { user: createdUser, teacher: createdTeacher };
    });

    await Promise.all([createSession(user), invalidateTeacherCaches(teacher.id)]);

    let emailSent = false;
    let emailError = '';
    let cooldownSeconds = 0;

    try {
      const sent = await sendVerificationEmail({
        userId: user.id,
        email,
        name: user.name,
      });
      emailSent = true;
      cooldownSeconds = sent.cooldownSeconds;
    } catch (err) {
      emailSent = false;
      emailError =
        err instanceof EmailVerificationServiceError
          ? err.message
          : 'Could not send verification email right now. You can resend it from your dashboard.';
    }

    return NextResponse.json(
      {
        ok: true,
        email,
        emailSent,
        emailError: emailSent ? undefined : emailError,
        cooldownSeconds: emailSent ? cooldownSeconds : 0,
        expiresInMinutes: EMAIL_VERIFICATION_EXPIRY_MINUTES,
      },
      { status: 201 }
    );
  } catch {
    return jsonError('Unable to complete tutor registration right now.', 500);
  }
}
