import { NextResponse } from 'next/server';
import { requireRole } from '@backend/lib/auth';
import { db } from '@backend/lib/db';
import { jsonError } from '@backend/lib/http';

const cell = (v: unknown) => {
  const raw = String(v ?? '');
  const s = /^[\s\u0000-\u001f]*[=+@-]/.test(raw) ? `'${raw}` : raw;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden.', 403);
  const type = new URL(req.url).searchParams.get('type');
  let rows: string[][];
  let name: string;

  if (type === 'users') {
    const data = await db.user.findMany({
      where: { role: 'PARENT' },
      select: {
        name: true,
        mobile: true,
        email: true,
        emailVerifiedAt: true,
        status: true,
        createdAt: true,
        students: {
          select: {
            name: true,
            board: true,
            preferredMode: true,
            city: true,
            locality: true,
            subjectNote: true,
            schoolClass: { select: { name: true } },
            subjects: { select: { subject: { select: { name: true } } } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });
    rows = [
      ['Name', 'Mobile', 'Email', 'Email Verified', 'Status', 'Students (Name - Class - Board - Location)', 'Registered'],
      ...data.map((x) => [
        x.name,
        x.mobile,
        x.email || '',
        x.emailVerifiedAt ? 'Yes' : 'No',
        x.status,
        x.students
          .map((s) => {
            const subNames = s.subjects.map((sb) => sb.subject.name);
            if (s.subjectNote) subNames.push(s.subjectNote);
            const subStr = subNames.length ? ` | Subjects: ${subNames.join(', ')}` : '';
            return `${s.name} - ${s.schoolClass.name} (${s.board}, ${s.preferredMode}${subStr}, ${s.locality}, ${s.city})`;
          })
          .join(' | '),
        x.createdAt.toISOString(),
      ]),
    ];
    name = 'parents';
  } else if (type === 'bookings') {
    const data = await db.enquiry.findMany({
      include: {
        parent: { select: { name: true, mobile: true } },
        student: { select: { name: true, schoolClass: { select: { name: true } } } },
        teacher: { select: { name: true } },
        subject: { select: { name: true } },
        schoolClass: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });
    rows = [
      ['Parent', 'Mobile', 'Student', 'Class', 'Subject', 'Teacher', 'Mode', 'Fee period', 'Quoted fee INR', 'Status', 'Created'],
      ...data.map((x) => [
        x.parent.name,
        x.parent.mobile,
        x.student.name,
        x.schoolClass?.name || x.student.schoolClass.name,
        x.subject?.name || '',
        x.teacher.name,
        x.mode || '',
        x.pricePeriod || '',
        String(x.quotedAmount ?? ''),
        x.status,
        x.createdAt.toISOString(),
      ]),
    ];
    name = 'enquiries';
  } else {
    return jsonError('Use type=users or type=bookings.');
  }

  const csv = '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="shikshasetu-${name}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
