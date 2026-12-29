import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

const studentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  classId: z.string(),
  city: z.string().trim().min(2).max(80),
  locality: z.string().trim().min(2).max(100),
  preferredMode: z.enum(['ONLINE', 'OFFLINE', 'BOTH']),
  board: z.enum(['CBSE', 'ICSE', 'STATE_BOARD', 'OTHER']),
  subjectIds: z.array(z.string().min(1)).max(20).optional(),
  subjectNote: z.string().trim().max(200).optional(),
});

async function validateSubjectIds(subjectIds?: string[]) {
  const unique = [...new Set(subjectIds || [])];
  if (!unique.length) return unique;
  const rows = await db.subject.findMany({
    where: { id: { in: unique }, active: true },
    select: { id: true },
  });
  return rows.length === unique.length ? unique : null;
}

export async function POST(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') return jsonError('Unauthorized.', 401);

  const p = studentSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid student details.');

  const c = await db.schoolClass.findUnique({ where: { id: p.data.classId } });
  if (!c) return jsonError('Select a valid class.');

  const validSubjectIds = await validateSubjectIds(p.data.subjectIds);
  if (validSubjectIds === null) return jsonError('Select valid active subjects.');

  const { subjectIds: _s, subjectNote, ...rest } = p.data;
  const item = await db.student.create({
    data: {
      ...rest,
      subjectNote: subjectNote || null,
      parentId: u.id,
      ...(validSubjectIds.length
        ? { subjects: { create: validSubjectIds.map((subjectId) => ({ subjectId })) } }
        : {}),
    },
    include: { schoolClass: true, subjects: { include: { subject: { select: { id: true, name: true } } } } },
  });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') return jsonError('Unauthorized.', 401);

  const p = studentSchema.extend({ id: z.string() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return jsonError('Invalid student details.');

  const { id, subjectIds, subjectNote, ...data } = p.data;
  const exists = await db.student.findFirst({ where: { id, parentId: u.id }, select: { id: true } });
  if (!exists) return jsonError('Student not found.', 404);

  const cls = await db.schoolClass.findUnique({ where: { id: data.classId }, select: { id: true } });
  if (!cls) return jsonError('Select a valid class.');

  const validSubjectIds = subjectIds !== undefined ? await validateSubjectIds(subjectIds) : undefined;
  if (validSubjectIds === null) return jsonError('Select valid active subjects.');

  const item = await db.$transaction(async (tx) => {
    if (validSubjectIds !== undefined) {
      await tx.studentSubject.deleteMany({ where: { studentId: id } });
      if (validSubjectIds.length) {
        await tx.studentSubject.createMany({
          data: validSubjectIds.map((subjectId) => ({ studentId: id, subjectId })),
        });
      }
    }
    return tx.student.update({
      where: { id },
      data: {
        ...data,
        ...(subjectNote !== undefined ? { subjectNote: subjectNote || null } : {}),
      },
      include: { schoolClass: true, subjects: { include: { subject: { select: { id: true, name: true } } } } },
    });
  });

  return NextResponse.json({ item });
}

export async function DELETE(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') return jsonError('Unauthorized.', 401);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Student ID required.');
  const item = await db.student.findFirst({ where: { id, parentId: u.id }, select: { id: true } });
  if (!item) return jsonError('Student not found.', 404);
  const hasEnquiries = await db.enquiry.count({ where: { studentId: id } });
  if (hasEnquiries) return jsonError('A student with enquiry history cannot be deleted.', 409);
  await db.student.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
