import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const createSchema = z.object({
  studentId: z.string().min(1),
  teacherId: z.string().min(1),
  subjectId: z.string().min(1),
  priceId: z.string().min(1),
  message: z.string().trim().max(1000).optional(),
});

const cancelSchema = z.object({
  id: z.string().min(1),
});

const ACTIVE_ENQUIRY_STATUSES = ['PENDING', 'UNDER_REVIEW', 'CONTACTED', 'CONFIRMED'] as const;

export async function POST(req: Request) {
  const user = await getSession();
  if (!user || user.role !== 'PARENT') {
    return jsonError('Please sign in as a parent to send an enquiry.', 401);
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError('Select a student, subject and available fee option.');
  }

  const { studentId, teacherId, subjectId, priceId, message } = parsed.data;

  const result = await db.$transaction(async (tx) => {
    const student = await tx.student.findFirst({
      where: { id: studentId, parentId: user.id },
      select: { id: true, name: true, classId: true, board: true, preferredMode: true },
    });
    const teacher = await tx.teacher.findFirst({
      where: { id: teacherId, active: true, available: true },
      select: { id: true, name: true, mode: true },
    });
    if (!student || !teacher) {
      return { ok: false as const, error: 'Student or teacher is not available.', status: 404 as const };
    }

    // Serialize concurrent enquiry submissions for the same student to prevent race duplicates.
    await tx.$queryRaw`SELECT id FROM "Student" WHERE id = ${student.id} FOR UPDATE`;

    const offering = await tx.teacherOffering.findFirst({
      where: {
        teacherId: teacher.id,
        classId: student.classId,
        subjectId,
        board: student.board,
        subject: { is: { active: true } },
      },
      select: { id: true, subject: { select: { name: true } } },
    });
    if (!offering) {
      return { ok: false as const, error: 'This tutor does not teach the selected student class, subject and board.', status: 400 as const };
    }

    const price = await tx.tuitionPrice.findFirst({
      where: {
        id: priceId,
        teacherId: teacher.id,
        classId: student.classId,
        subjectId,
        active: true,
        subject: { is: { active: true } },
      },
    });
    if (!price) {
      return { ok: false as const, error: 'The selected fee is no longer available. Refresh the tutor profile.', status: 409 as const };
    }

    if (teacher.mode !== 'BOTH' && price.mode !== teacher.mode) {
      return { ok: false as const, error: 'The selected fee mode no longer matches tutor availability. Refresh the profile.', status: 409 as const };
    }

    if (student.preferredMode !== 'BOTH' && price.mode !== 'BOTH' && price.mode !== student.preferredMode) {
      return { ok: false as const, error: 'Selected tuition mode does not match the student preference.', status: 400 as const };
    }

    const duplicate = await tx.enquiry.findFirst({
      where: {
        parentId: user.id,
        studentId: student.id,
        teacherId: teacher.id,
        subjectId,
        status: { in: [...ACTIVE_ENQUIRY_STATUSES] },
      },
      select: { id: true },
    });
    if (duplicate) {
      return { ok: false as const, error: 'An active enquiry already exists for this student, tutor, and subject.', status: 409 as const };
    }

    const enquiry = await tx.enquiry.create({
      data: {
        parentId: user.id,
        studentId: student.id,
        teacherId: teacher.id,
        classId: student.classId,
        subjectId,
        mode: price.mode,
        pricePeriod: price.period,
        quotedAmount: price.amount,
        message: message || undefined,
      },
    });

    const periodLabel = price.period.toLowerCase();
    const subjectName = offering.subject.name;

    await tx.notification.create({
      data: {
        userId: user.id,
        title: 'Tuition enquiry submitted',
        body: `Your enquiry for ${student.name} (${subjectName}) with ${teacher.name} (₹${price.amount}/${periodLabel}) has been received and is pending admin review.`,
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
          title: 'New tuition enquiry',
          body: `${user.name} submitted an enquiry for ${student.name} (${subjectName}) with ${teacher.name} — ₹${price.amount}/${periodLabel}.`,
        })),
      });
    }

    return { ok: true as const, enquiry };
  });

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json({ ok: true, id: result.enquiry.id, status: result.enquiry.status }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getSession();
  if (!user || user.role !== 'PARENT') {
    return jsonError('Please sign in as a parent to manage enquiries.', 401);
  }

  const parsed = cancelSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError('Enquiry ID is required.');
  }

  const result = await db.$transaction(async (tx) => {
    const existing = await tx.enquiry.findFirst({
      where: { id: parsed.data.id, parentId: user.id },
      select: {
        id: true,
        status: true,
        student: { select: { name: true } },
        teacher: { select: { name: true } },
        subject: { select: { name: true } },
      },
    });
    if (!existing) {
      return { ok: false as const, error: 'Enquiry not found.', status: 404 as const };
    }
    if (existing.status !== 'PENDING') {
      return { ok: false as const, error: 'Only pending enquiries can be cancelled.', status: 409 as const };
    }

    const updated = await tx.enquiry.updateMany({
      where: { id: existing.id, parentId: user.id, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
    if (updated.count !== 1) {
      return { ok: false as const, error: 'Only pending enquiries can be cancelled.', status: 409 as const };
    }

    const detail = `${existing.student.name}${existing.subject ? ` · ${existing.subject.name}` : ''} with ${existing.teacher.name}`;

    await tx.notification.create({
      data: {
        userId: user.id,
        title: 'Tuition enquiry cancelled',
        body: `Your pending enquiry (${detail}) has been cancelled.`,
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
          title: 'Tuition enquiry cancelled',
          body: `${user.name} cancelled a pending enquiry (${detail}).`,
        })),
      });
    }

    return { ok: true as const, id: existing.id };
  });

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return NextResponse.json({ ok: true, id: result.id, status: 'CANCELLED' });
}
