import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { jsonError } from '@backend/lib/http';

const schema = z.object({
  studentId: z.string().min(1),
  applicantName: z.string().trim().min(2).max(80),
  applicantMobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  qualification: z.string().trim().min(2).max(120),
  experienceYears: z.coerce.number().int().min(0).max(60),
  subjectNote: z.string().trim().min(2).max(200),
  expectedFee: z.union([z.coerce.number().int().min(1).max(200000), z.literal(''), z.undefined()]).optional(),
  message: z.string().trim().min(5).max(1000),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Please check your application details.');
  }

  const d = parsed.data;
  const feeValue = typeof d.expectedFee === 'number' ? d.expectedFee : null;

  const result = await db.$transaction(async (tx) => {
    const student = await tx.student.findFirst({
      where: { id: d.studentId, parent: { status: 'ACTIVE' } },
      select: {
        id: true,
        parentId: true,
        city: true,
        locality: true,
        schoolClass: { select: { name: true } },
      },
    });
    if (!student) {
      return { ok: false as const, status: 404 as const, error: 'Tuition requirement not found.' };
    }

    const existing = await tx.tutorApplication.findUnique({
      where: {
        studentId_applicantMobile: {
          studentId: student.id,
          applicantMobile: d.applicantMobile,
        },
      },
      select: { id: true },
    });
    if (existing) {
      return {
        ok: false as const,
        status: 409 as const,
        error: 'You have already applied to take this class with this mobile number.',
      };
    }

    const application = await tx.tutorApplication.create({
      data: {
        studentId: student.id,
        applicantName: d.applicantName,
        applicantMobile: d.applicantMobile,
        qualification: d.qualification,
        experienceYears: d.experienceYears,
        subjectNote: d.subjectNote,
        expectedFee: feeValue,
        message: d.message,
      },
      select: { id: true, status: true },
    });

    await tx.notification.create({
      data: {
        userId: student.parentId,
        title: 'Tutor applied for your tuition requirement',
        body: `A tutor (${d.qualification}, ${d.experienceYears} yrs exp) offered to take ${student.schoolClass.name} in ${student.locality}, ${student.city}. Our admin team will review and contact you.`,
      },
    });

    const admins = await tx.user.findMany({
      where: { role: 'SUPER_ADMIN', status: 'ACTIVE' },
      select: { id: true },
    });
    if (admins.length) {
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          title: 'New tutor application',
          body: `${d.applicantName} applied for ${student.schoolClass.name} (${student.locality}, ${student.city}).`,
        })),
      });
    }

    return { ok: true as const, application };
  });

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.application.id,
      status: result.application.status,
      message: 'Your request ("I am available to take this class") has been sent to the admin team.',
    },
    { status: 201 }
  );
}
