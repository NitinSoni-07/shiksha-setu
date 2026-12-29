import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { getSession } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

export async function GET() {
  const u = await getSession();
  if (!u || u.role !== 'PARENT') return jsonError('Unauthorized', 401);

  const [students, enquiries, notifications, favourites, reviews] = await Promise.all([
    db.student.findMany({
      where: { parentId: u.id },
      include: {
        schoolClass: true,
        subjects: { include: { subject: { select: { id: true, name: true } } } },
      },
    }),
    db.enquiry.findMany({
      where: { parentId: u.id },
      include: {
        teacher: { select: { id: true, name: true } },
        subject: { select: { name: true } },
        schoolClass: { select: { name: true } },
        student: { select: { name: true, schoolClass: { select: { name: true } } } },
        payments: {
          where: { status: 'PAID' },
          select: { id: true, amount: true, provider: true, paidAt: true, paymentId: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
    db.favourite.findMany({
      where: { parentId: u.id },
      include: { teacher: { select: { id: true, name: true, qualification: true, city: true, photoUrl: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.review.findMany({
      where: { parentId: u.id },
      select: { teacherId: true, rating: true, approved: true },
    }),
  ]);

  return NextResponse.json({ user: u, students, enquiries, notifications, favourites, reviews });
}
