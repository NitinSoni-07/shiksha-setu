import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@backend/lib/db';
import { createSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';
import {
  EMAIL_VERIFICATION_EXPIRY_MINUTES,
  EmailVerificationServiceError,
  normalizeEmail,
  RESEND_COOLDOWN_SECONDS,
  sendVerificationEmail,
} from '@backend/lib/email-verification';
import { INDIAN_MOBILE_REGEX, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants';

const schema = z.object({
  parentName: z.string().trim().min(2, 'Parent full name must be at least 2 characters.').max(80),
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
  studentName: z.string().trim().min(2, 'Student name must be at least 2 characters.').max(80),
  classId: z.string().min(1, 'Please select the student class.'),
  city: z.string().trim().min(2, 'City must be at least 2 characters.').max(80),
  locality: z.string().trim().min(2, 'Locality must be at least 2 characters.').max(100),
  preferredMode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']).default('CBSE'),
  subjectIds: z.array(z.string().min(1)).max(20).optional(),
  subjectNote: z.string().trim().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || 'Please check the registration details.');
    }

    const d = parsed.data;
    const email = normalizeEmail(d.email);

    const exists = await db.user.findFirst({
      where: { OR: [{ mobile: d.mobile }, { email }] },
      select: { id: true },
    });
    if (exists) return jsonError('An account with this mobile number or email already exists.', 409);

    const classExists = await db.schoolClass.findUnique({ where: { id: d.classId } });
    if (!classExists) return jsonError('Please select a valid class.');

    const uniqueSubjectIds = [...new Set(d.subjectIds || [])];
    if (uniqueSubjectIds.length) {
      const validSubjects = await db.subject.findMany({
        where: { id: { in: uniqueSubjectIds }, active: true },
        select: { id: true },
      });
      if (validSubjects.length !== uniqueSubjectIds.length) {
        return jsonError('Please select valid active subjects.');
      }
    }

    const user = await db.user.create({
      data: {
        name: d.parentName,
        mobile: d.mobile,
        email,
        passwordHash: await bcrypt.hash(d.password, 12),
        emailVerifiedAt: null,
        mobileVerifiedAt: null,
        students: {
          create: {
            name: d.studentName,
            classId: d.classId,
            city: d.city,
            locality: d.locality,
            preferredMode: d.preferredMode,
            board: d.board,
            subjectNote: d.subjectNote || null,
            ...(uniqueSubjectIds.length
              ? { subjects: { create: uniqueSubjectIds.map((subjectId) => ({ subjectId })) } }
              : {}),
          },
        },
      },
      select: { id: true, name: true, email: true, role: true, sessionVersion: true },
    });

    await createSession(user);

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
          : 'Could not send verification email right now. You can resend it below.';
    }

    return NextResponse.json(
      {
        ok: true,
        email,
        emailSent,
        emailError: emailSent ? undefined : emailError,
        cooldownSeconds: emailSent ? cooldownSeconds : RESEND_COOLDOWN_SECONDS > 0 ? 0 : 0,
        expiresInMinutes: EMAIL_VERIFICATION_EXPIRY_MINUTES,
      },
      { status: 201 }
    );
  } catch {
    return jsonError('Unable to complete registration right now.', 500);
  }
}
