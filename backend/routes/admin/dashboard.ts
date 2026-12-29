import { NextResponse } from 'next/server';
import { db } from '@backend/lib/db';
import { requireRole } from '@backend/lib/auth';
import { jsonError } from '@backend/lib/http';

export async function GET() {
  if (!(await requireRole('SUPER_ADMIN'))) return jsonError('Forbidden', 403);

  const [userGroups, teachers, enquiryGroups, recent, paymentAgg] = await Promise.all([
    db.user.groupBy({
      by: ['status'],
      where: { role: 'PARENT' },
      _count: { _all: true },
    }),
    db.teacher.count(),
    db.enquiry.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    db.enquiry.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        parent: { select: { name: true, mobile: true } },
        teacher: { select: { name: true } },
      },
    }),
    db.payment.aggregate({
      where: { status: 'PAID' },
      _sum: { amount: true, commissionAmount: true },
      _count: { _all: true },
    }),
  ]);

  let users = 0;
  let active = 0;
  let inactive = 0;
  for (const g of userGroups) {
    users += g._count._all;
    if (g.status === 'ACTIVE') active += g._count._all;
    else inactive += g._count._all;
  }

  let bookings = 0;
  let pending = 0;
  for (const g of enquiryGroups) {
    bookings += g._count._all;
    if (g.status === 'PENDING') pending += g._count._all;
  }

  return NextResponse.json({
    users,
    active,
    inactive,
    teachers,
    bookings,
    pending,
    recent,
    totalRevenue: paymentAgg._sum.amount || 0,
    totalCommission: paymentAgg._sum.commissionAmount || 0,
    paidBookings: paymentAgg._count._all || 0,
  });
}
